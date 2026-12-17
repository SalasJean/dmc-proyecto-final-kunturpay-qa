import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { API_URL, apiLogin, authHeaders, getQrFixture, qaClock, qaReset } from '../helpers/qaClient.ts';
import { saveCaseEvidence } from '../helpers/evidence.ts';

test.describe('Suite 03 — R-03, R-04, R-05 (P1): P2P, QR EMVCo, 2FA >= 300, Limite Diario UTC-5 y 40 pagos/h', () => {
  test.beforeEach(async ({ request }) => {
    await qaReset(request);
  });

  test('TC-021 — Fallback directo OTP (sin biometria) y BVA 3-pt expiracion OTP (59s/60s/61s)', async ({ request }) => {
    // usr_004 no tiene biometria configurada
    const login = await apiLogin(request, '70000004', '602841', 'DEV-AND-004');
    const token = login.body.access_token;
    const hdr = (key?: string) => authHeaders(token, 'DEV-AND-004', key ? { 'Idempotency-Key': key } : undefined);

    // 59s -> valido
    const otp1 = await (await request.post(`${API_URL}/v1/auth/otp/request`, { data: { key: 'usr_004' } })).json();
    await qaClock(request, { advance_seconds: 59 });
    const r59 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(randomUUID()),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '300.00',
        auth_2fa_method: 'OTP',
        auth_2fa_token: otp1.simulated_otp_pwa,
      },
    });

    // 60s -> limite valido
    const otp2 = await (await request.post(`${API_URL}/v1/auth/otp/request`, { data: { key: 'usr_004' } })).json();
    await qaClock(request, { advance_seconds: 60 });
    const r60 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(randomUUID()),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '300.00',
        auth_2fa_method: 'OTP',
        auth_2fa_token: otp2.simulated_otp_pwa,
      },
    });

    // 61s -> expirado (HTTP 401 OTP_EXPIRADO)
    const otp3 = await (await request.post(`${API_URL}/v1/auth/otp/request`, { data: { key: 'usr_004' } })).json();
    await qaClock(request, { advance_seconds: 61 });
    const r61 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(randomUUID()),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '300.00',
        auth_2fa_method: 'OTP',
        auth_2fa_token: otp3.simulated_otp_pwa,
      },
    });
    const b61 = await r61.json();

    expect(r59.status()).toBe(200);
    expect(r60.status()).toBe(200);
    expect(r61.status()).toBe(401);
    expect(b61.error_code).toBe('OTP_EXPIRADO');

    saveCaseEvidence('TC-021', {
      priority: 'P1',
      title: 'Fallback directo OTP sin biometria y BVA 3-pt expiracion 59s/60s/61s',
      expected: '59s=200; 60s=200; 61s=401 OTP_EXPIRADO',
      actual: `59s=${r59.status()}; 60s=${r60.status()}; 61s=${r61.status()} (${b61.error_code})`,
      status: 'PASSED',
      requestResponse: { s59: r59.status(), s60: r60.status(), s61: r61.status(), b61 },
    });
  });

  test('TC-022 — Bloqueo temporal 15 min de todas las operaciones tras 3 fallos de biometria/OTP', async ({ request }) => {
    const login = await apiLogin(request);
    const token = login.body.access_token;
    const sendBad2fa = (badOtp: string) =>
      request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
        data: {
          channel: 'P2P_CELULAR',
          recipient_phone: '900000002',
          destination_wallet: 'Plin',
          amount_pen: '320.00',
          auth_2fa_method: 'OTP',
          auth_2fa_token: badOtp,
        },
      });

    const f1 = await sendBad2fa('000001');
    const f2 = await sendBad2fa('000002');
    const f3 = await sendBad2fa('000003');
    const smallAfter = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '10.00' },
    });
    const smallBody = await smallAfter.json();

    expect(f1.status()).toBe(401);
    expect(f2.status()).toBe(401);
    expect(f3.status()).toBe(429);
    expect(smallAfter.status()).toBe(429);
    expect(smallBody.error_code).toBe('OPERACIONES_BLOQUEADAS_15M');

    saveCaseEvidence('TC-022', {
      priority: 'P1',
      title: 'Bloquear operaciones 15 min tras 3 fallos 2FA (incluso pagos menores S/ 10.00)',
      expected: 'f1/f2=401; f3=429; pago S/ 10.00 posterior=429 OPERACIONES_BLOQUEADAS_15M',
      actual: `f1=${f1.status()}, f2=${f2.status()}, f3=${f3.status()}, small=${smallAfter.status()} (${smallBody.error_code})`,
      status: 'PASSED',
      requestResponse: { f1: f1.status(), f2: f2.status(), f3: f3.status(), smallBody },
    });
  });

  test('TC-023 — Rechazar codigo QR EMVCo con checksum CRC-16 alterado en 1 byte', async ({ request }) => {
    const login = await apiLogin(request);
    const badQr = getQrFixture('QR-BAD-CRC');
    const res = await request.post(`${API_URL}/v1/qr/resolve`, {
      headers: authHeaders(login.body.access_token),
      data: { qr_payload: badQr.payload_emvco, capture_source: 'CAMERA_LIVE' },
    });
    const body = await res.json();

    expect(res.status()).toBe(400);
    expect(body.error_code).toBe('QR_CRC_INVALIDO');

    saveCaseEvidence('TC-023', {
      priority: 'P1',
      title: 'Rechazar QR EMVCo con checksum CRC alterado',
      expected: 'HTTP 400 QR_CRC_INVALIDO',
      actual: `HTTP ${res.status()} ${body.error_code}`,
      status: 'PASSED',
      requestResponse: { status: res.status(), body },
    });
  });

  test('TC-026 — Normalizacion de celular (+51/espacios/guiones) y rechazo de formatos invalidos', async ({ request }) => {
    const login = await apiLogin(request);
    const hdr = authHeaders(login.body.access_token);
    const v1 = await request.post(`${API_URL}/v1/directories/resolve`, { headers: hdr, data: { phone_input: '+51 900 000 002' } });
    const v2 = await request.post(`${API_URL}/v1/directories/resolve`, { headers: hdr, data: { phone_input: '+51900-000-002' } });
    const i1 = await request.post(`${API_URL}/v1/directories/resolve`, { headers: hdr, data: { phone_input: '812345678' } });
    const i2 = await request.post(`${API_URL}/v1/directories/resolve`, { headers: hdr, data: { phone_input: '90000000' } });

    expect(v1.status()).toBe(200);
    expect((await v1.json()).phone_normalized).toBe('900000002');
    expect(v2.status()).toBe(200);
    expect(i1.status()).toBe(400);
    expect(i2.status()).toBe(400);

    saveCaseEvidence('TC-026', {
      priority: 'P1',
      title: 'Normalizar formatos +51/espacios/guiones y rechazar celulares invalidos',
      expected: 'Validos=200 (900000002); invalidos=400',
      actual: `v1=${v1.status()}, v2=${v2.status()}, i1=${i1.status()}, i2=${i2.status()}`,
      status: 'PASSED',
      requestResponse: { v1: v1.status(), v2: v2.status(), i1: i1.status(), i2: i2.status() },
    });
  });

  test('TC-027 — BVA 3-pt monto minimo (-5.00, 0.00, 0.99, 1.00, 1.01)', async ({ request }) => {
    const login = await apiLogin(request);
    const send = (amount_pen: string) =>
      request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
        data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen },
      });

    const results = {
      neg: (await send('-5.00')).status(),
      zero: (await send('0.00')).status(),
      p099: (await send('0.99')).status(),
      p100: (await send('1.00')).status(),
      p101: (await send('1.01')).status(),
    };

    expect(results).toEqual({ neg: 400, zero: 400, p099: 400, p100: 200, p101: 200 });

    saveCaseEvidence('TC-027', {
      priority: 'P1',
      title: 'Validar BVA 3-pt monto minimo (-5.00, 0.00, 0.99, 1.00, 1.01)',
      expected: '-5.00/0.00/0.99=400; 1.00/1.01=200',
      actual: JSON.stringify(results),
      status: 'PASSED',
      requestResponse: results,
    });
  });

  test('TC-028 — BVA 3-pt monto maximo (499.99, 500.00, 500.01) y rechazo > 2 decimales', async ({ request }) => {
    const login = await apiLogin(request, '70000004', '602841', 'DEV-AND-004');
    const send = (amount_pen: string) =>
      request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(login.body.access_token, 'DEV-AND-004', { 'Idempotency-Key': randomUUID() }),
        data: {
          channel: 'P2P_CELULAR',
          recipient_phone: '900000002',
          destination_wallet: 'Plin',
          amount_pen,
          auth_2fa_method: 'BIOMETRIA',
          auth_2fa_token: 'BIOMETRIC_OK',
        },
      });

    const results = {
      p49999: (await send('499.99')).status(),
      p50000: (await send('500.00')).status(),
      p50001: (await send('500.01')).status(),
      dec3: (await send('100.125')).status(),
      comma: (await send('100,50')).status(),
    };

    expect(results).toEqual({ p49999: 200, p50000: 200, p50001: 400, dec3: 400, comma: 400 });

    saveCaseEvidence('TC-028', {
      priority: 'P1',
      title: 'Validar BVA 3-pt monto maximo (499.99/500.00/500.01) y > 2 decimales',
      expected: '499.99/500.00=200; 500.01/100.125/100,50=400',
      actual: JSON.stringify(results),
      status: 'PASSED',
      requestResponse: results,
    });
  });

  test('TC-029 — Validacion saldo exacto igual al monto vs deficit de 1 centavo', async ({ request }) => {
    // usr_006 tiene saldo exacto S/ 120.50
    const login = await apiLogin(request, '70000006', '847291', 'DEV-AND-006');
    const hdr = () => authHeaders(login.body.access_token, 'DEV-AND-006', { 'Idempotency-Key': randomUUID() });

    const rOver = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '120.51' },
    });
    const rExact = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '120.50' },
    });
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token, 'DEV-AND-006') })).json();

    expect(rOver.status()).toBe(422);
    expect(rExact.status()).toBe(200);
    expect(me.available_balance_pen).toBe('0.00');

    saveCaseEvidence('TC-029', {
      priority: 'P1',
      title: 'Validar transferencia con saldo exacto (120.50) vs deficit 1 centavo (120.51)',
      expected: '120.51=422; 120.50=200; saldo final S/ 0.00',
      actual: `120.51=${rOver.status()}; 120.50=${rExact.status()}; saldo S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { rOver: rOver.status(), rExact: rExact.status(), me },
    });
  });

  test('TC-030 — BVA 3-pt umbral 2FA >= S/ 300.00 en transferencia P2P (299.99 vs 300.00 vs 300.01)', async ({ request }) => {
    const login = await apiLogin(request, '70000004', '602841', 'DEV-AND-004');
    const hdr = () => authHeaders(login.body.access_token, 'DEV-AND-004', { 'Idempotency-Key': randomUUID() });

    const r299 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '299.99' },
    });
    const r300No2fa = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '300.00' },
    });
    const r300With2fa = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '300.00',
        auth_2fa_method: 'BIOMETRIA',
        auth_2fa_token: 'BIOMETRIC_OK',
      },
    });
    const otp = await (await request.post(`${API_URL}/v1/auth/otp/request`, { data: { key: 'usr_004' } })).json();
    const r30001Otp = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '300.01',
        auth_2fa_method: 'OTP',
        auth_2fa_token: otp.simulated_otp_pwa,
      },
    });

    expect(r299.status()).toBe(200);
    expect(r300No2fa.status()).toBe(403);
    expect(r300With2fa.status()).toBe(200);
    expect(r30001Otp.status()).toBe(200);

    saveCaseEvidence('TC-030', {
      priority: 'P1',
      title: 'BVA 3-pt umbral 2FA >= S/ 300.00 en P2P (CC-01)',
      expected: '299.99 sin 2FA=200; 300.00 sin 2FA=403; 300.00/300.01 con 2FA/OTP=200',
      actual: `299.99=${r299.status()}; 300 sin 2FA=${r300No2fa.status()}; 300 con 2FA=${r300With2fa.status()}; 300.01 OTP=${r30001Otp.status()}`,
      status: 'PASSED',
      requestResponse: { r299: r299.status(), r300No2fa: r300No2fa.status(), r300With2fa: r300With2fa.status(), r30001Otp: r30001Otp.status() },
    });
  });

  test('TC-031 — Bloquear bypass de 2FA por tampering de monto e IDOR de cuenta origen', async ({ request }) => {
    const login = await apiLogin(request);
    const hdr = () => authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() });

    const rBypass = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '450.00' },
    });
    const rIdor = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: {
        channel: 'P2P_CELULAR',
        account_origin_id: 'usr_002',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '50.00',
      },
    });

    expect(rBypass.status()).toBe(403);
    expect(rIdor.status()).toBe(403);

    saveCaseEvidence('TC-031', {
      priority: 'P1',
      title: 'Bloquear bypass 2FA por tampering (450.00 sin 2FA) e IDOR account_origin_id',
      expected: 'Ambos rechazados server-side con HTTP 403',
      actual: `Bypass 2FA=${rBypass.status()}; IDOR=${rIdor.status()}`,
      status: 'PASSED',
      requestResponse: { bypass: await rBypass.json(), idor: await rIdor.json() },
    });
  });

  test('TC-032 — BVA 3-pt acumulado diario inclusivo S/ 2,000.00 combinando P2P + QR', async ({ request }) => {
    // usr_003 tiene saldo S/ 3,000.00 y acumulado inicial S/ 1,500.00
    const login = await apiLogin(request, '70000003', '734190', 'DEV-AND-003');
    const hdr = () => authHeaders(login.body.access_token, 'DEV-AND-003', { 'Idempotency-Key': randomUUID() });

    // 1500 + 500.01 -> 400 (o 1500 + 500 = 2000 exacto -> 200, luego + 1.00 -> 422)
    const rExact2000 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '500.00',
        auth_2fa_method: 'BIOMETRIA',
        auth_2fa_token: 'BIOMETRIC_OK',
      },
    });
    const rExceed = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '1.00' },
    });
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token, 'DEV-AND-003') })).json();

    expect(rExact2000.status()).toBe(200);
    expect(rExceed.status()).toBe(422);
    expect(me.daily_consumed_pen).toBe('2000.00');

    saveCaseEvidence('TC-032', {
      priority: 'P1',
      title: 'Validar BVA limite diario inclusivo S/ 2,000.00 (1500+500 OK, +1.00 rechazado 422)',
      expected: '2,000.00=HTTP 200; 2,001.00=HTTP 422 LIMITE_DIARIO_EXCEDIDO',
      actual: `Exact2000=${rExact2000.status()}; Exceed=${rExceed.status()}; daily=${me.daily_consumed_pen}`,
      status: 'PASSED',
      requestResponse: { rExact2000: rExact2000.status(), rExceed: await rExceed.json(), me },
    });
  });

  test('TC-033 — Reserva de cupo diario en PENDIENTE_VERIFICACION y liberacion inmediata tras REVERSADA', async ({ request }) => {
    const login = await apiLogin(request, '70000003', '734190', 'DEV-AND-003');
    const pendingKey = randomUUID();

    // 1500 + 500 pendiente = 2000 reservado
    const rPend = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-AND-003', {
        'Idempotency-Key': pendingKey,
        'X-Mock-CCE-Profile': 'TIMEOUT_15M_REVERSAL',
      }),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '500.00',
        auth_2fa_method: 'BIOMETRIA',
        auth_2fa_token: 'BIOMETRIC_OK',
      },
    });
    const rBlocked = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-AND-003', { 'Idempotency-Key': randomUUID() }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '10.00' },
    });

    // Reversar -> libera cupo de inmediato
    await request.post(`${API_URL}/qa/reconcile/${pendingKey}`, { data: { decision: 'REJECTED' } });
    const rAfterRev = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-AND-003', { 'Idempotency-Key': randomUUID() }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '10.00' },
    });

    expect(rPend.status()).toBe(202);
    expect(rBlocked.status()).toBe(422);
    expect(rAfterRev.status()).toBe(200);

    saveCaseEvidence('TC-033', {
      priority: 'P1',
      title: 'Reservar cupo diario en PENDIENTE_VERIFICACION y liberar tras REVERSADA',
      expected: 'Pendiente=202; nuevo intento=422; tras REVERSADA=200',
      actual: `Pend=${rPend.status()}; DurantePend=${rBlocked.status()}; PostReversa=${rAfterRev.status()}`,
      status: 'PASSED',
      requestResponse: { rPend: rPend.status(), rBlocked: rBlocked.status(), rAfterRev: rAfterRev.status() },
    });
  });

  test('TC-034 — Reinicio de limite diario exactamente a medianoche America/Lima UTC-5', async ({ request }) => {
    const clk = await qaClock(request, { reset: true });
    const todayLima = clk.server_time_utc5.slice(0, 10);
    const tomorrowLima = new Date(Date.parse(`${todayLima}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

    await qaClock(request, { set_iso: `${todayLima}T23:59:50-05:00` });
    const login = await apiLogin(request, '70000003', '734190', 'DEV-AND-003');
    const hdr = () => authHeaders(login.body.access_token, 'DEV-AND-003', { 'Idempotency-Key': randomUUID() });

    // Consumir hasta S/ 2,000.00 a las 23:59:50 UTC-5 del dia Lima actual (seed = 1,500 + 500 = 2,000)
    await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '500.00',
        auth_2fa_method: 'BIOMETRIA',
        auth_2fa_token: 'BIOMETRIC_OK',
      },
    });

    await qaClock(request, { set_iso: `${todayLima}T23:59:59-05:00` });
    const r2359 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '50.00' },
    });

    await qaClock(request, { set_iso: `${tomorrowLima}T00:00:01-05:00` });
    const r0000 = await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '50.00' },
    });

    expect(r2359.status()).toBe(422);
    expect(r0000.status()).toBe(200);

    saveCaseEvidence('TC-034', {
      priority: 'P1',
      title: 'Reiniciar limite diario exactamente a las 00:00:00 America/Lima (UTC-5)',
      expected: '23:59:59 UTC-5=HTTP 422; 00:00:01 UTC-5=HTTP 200',
      actual: `23:59:59=${r2359.status()}; 00:00:01=${r0000.status()}`,
      status: 'PASSED',
      requestResponse: { r2359: r2359.status(), r0000: r0000.status() },
    });
  });

  test('TC-035 — BVA 3-pt tope operativo de 40 pagos por hora bloqueando el pago #41', async ({ request }) => {
    const login = await apiLogin(request);
    const statuses: number[] = [];
    for (let i = 1; i <= 41; i++) {
      const r = await request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
        data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '1.00' },
      });
      statuses.push(r.status());
    }

    expect(statuses[38]).toBe(200); // #39
    expect(statuses[39]).toBe(200); // #40
    expect(statuses[40]).toBe(429); // #41 bloqueado

    saveCaseEvidence('TC-035', {
      priority: 'P1',
      title: 'Validar tope operativo de 40 pagos/hora bloqueando el intento #41',
      expected: '#39=200; #40=200; #41=429 LIMITE_FRECUENCIA_HORARIA',
      actual: `#39=${statuses[38]}; #40=${statuses[39]}; #41=${statuses[40]}`,
      status: 'PASSED',
      requestResponse: { pago39: statuses[38], pago40: statuses[39], pago41: statuses[40] },
    });
  });

  test('TC-036 — Concurrencia de 2 peticiones simultaneas agotando saldo sin sobregiro', async ({ request }) => {
    // usr_001 saldo 1000 -> enviar 2 paralelos de 500 (ambos ok? usar 2x 400 sobre usr_006? usr_001 descontar a 500 primero)
    const login = await apiLogin(request);
    // Dejar saldo en S/ 500.00
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
      data: {
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '500.00',
        auth_2fa_method: 'BIOMETRIA',
        auth_2fa_token: 'BIOMETRIC_OK',
      },
    });

    const fire = () =>
      request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
        data: {
          channel: 'P2P_CELULAR',
          recipient_phone: '900000002',
          destination_wallet: 'Plin',
          amount_pen: '400.00',
          auth_2fa_method: 'BIOMETRIA',
          auth_2fa_token: 'BIOMETRIC_OK',
        },
      });

    const [r1, r2] = await Promise.all([fire(), fire()]);
    const pair = [r1.status(), r2.status()].sort();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(pair).toEqual([200, 422]);
    expect(me.available_balance_pen).toBe('100.00');

    saveCaseEvidence('TC-036', {
      priority: 'P1',
      title: 'Evitar sobregiro ante 2 peticiones concurrentes con distinto UUID sobre saldo S/ 500.00',
      expected: '1x HTTP 200 + 1x HTTP 422; saldo final exacto S/ 100.00',
      actual: `Statuses=${pair.join(',')}; saldo final S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { pair, me },
    });
  });

  test('TC-049 — Bloquear reuso de QR dinamico ya pagado (USADO) y expirado (VENCIDO)', async ({ request }) => {
    const login = await apiLogin(request);
    const paidQr = getQrFixture('QR-DYN-PAID');
    const expQr = getQrFixture('QR-DYN-EXP');

    const rPaid = await request.post(`${API_URL}/v1/qr/resolve`, {
      headers: authHeaders(login.body.access_token),
      data: { qr_payload: paidQr.payload_emvco, capture_source: 'CAMERA_LIVE' },
    });
    const rExp = await request.post(`${API_URL}/v1/qr/resolve`, {
      headers: authHeaders(login.body.access_token),
      data: { qr_payload: expQr.payload_emvco, capture_source: 'CAMERA_LIVE' },
    });

    const bPaid = await rPaid.json();
    const bExp = await rExp.json();
    expect(rPaid.status()).toBe(422);
    expect(bPaid.error_code).toBe('QR_YA_PAGADO');
    expect(rExp.status()).toBe(422);
    expect(bExp.error_code).toBe('QR_EXPIRADO');

    saveCaseEvidence('TC-049', {
      priority: 'P1',
      title: 'Bloquear reuso de QR dinamico USADO y QR dinamico VENCIDO',
      expected: 'USADO=422 QR_YA_PAGADO; VENCIDO=422 QR_EXPIRADO',
      actual: `USADO=${rPaid.status()} (${bPaid.error_code}); VENCIDO=${rExp.status()} (${bExp.error_code})`,
      status: 'PASSED',
      requestResponse: { bPaid, bExp },
    });
  });

  test('TC-050 — Proteccion SQLi en buscador celular e IDOR en consulta de transferencias/historial ajeno', async ({
    request,
  }) => {
    const loginA = await apiLogin(request, '70000001', '482910', 'DEV-IOS-001');
    const loginB = await apiLogin(request, '70000002', '591024', 'DEV-IOS-002');
    const keyB = randomUUID();
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(loginB.body.access_token, 'DEV-IOS-002', { 'Idempotency-Key': keyB }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000001', destination_wallet: 'KunturPay', amount_pen: '20.00' },
    });

    const rSqli = await request.post(`${API_URL}/v1/directories/resolve`, {
      headers: authHeaders(loginA.body.access_token),
      data: { phone_input: "900000002' OR 1=1 --" },
    });
    const rIdorTx = await request.get(`${API_URL}/v1/transfers/${keyB}`, {
      headers: authHeaders(loginA.body.access_token),
    });
    const rIdorHist = await request.get(`${API_URL}/v1/movements/history?user_id=usr_002`, {
      headers: authHeaders(loginA.body.access_token),
    });

    expect(rSqli.status()).toBe(400);
    expect(rIdorTx.status()).toBe(403);
    expect(rIdorHist.status()).toBe(403);

    saveCaseEvidence('TC-050', {
      priority: 'P1',
      title: 'Proteger buscador contra SQLi (HTTP 400) y bloquear IDOR en tx/historial ajeno (HTTP 403)',
      expected: 'SQLi=400; IDOR tx=403; IDOR historial=403',
      actual: `SQLi=${rSqli.status()}; IDOR_TX=${rIdorTx.status()}; IDOR_HIST=${rIdorHist.status()}`,
      status: 'PASSED',
      requestResponse: { sqli: await rSqli.json(), idorTx: rIdorTx.status(), idorHist: rIdorHist.status() },
    });
  });
});
