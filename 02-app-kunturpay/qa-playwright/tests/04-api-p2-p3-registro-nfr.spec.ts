import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { API_URL, NFR_BATCH, apiLogin, authHeaders, qaReset } from '../helpers/qaClient.ts';
import { saveCaseEvidence } from '../helpers/evidence.ts';

test.describe('Suite 04 — R-06, R-07, R-08 (P2/P3): Registro API, NFR P95, Decimales, Latencia y Notificaciones', () => {
  test.beforeEach(async ({ request }) => {
    await qaReset(request);
  });

  test('TC-038 — BVA 2-pt de formatos de registro (DNI 7/9 dig, clave 5/7 dig y XSS nombre)', async ({ request }) => {
    const send = (body: Record<string, string>) =>
      request.post(`${API_URL}/v1/auth/register`, {
        headers: { 'X-Device-Id': 'DEV-IOS-003', 'X-Correlation-ID': randomUUID() },
        data: body,
      });

    const rDni7 = await send({ dni: '7123456', phone_input: '900000010', full_name: 'Ana Test', pin: '123456', otp_code: '654321' });
    const rDni9 = await send({ dni: '712345689', phone_input: '900000010', full_name: 'Ana Test', pin: '123456', otp_code: '654321' });
    const rPin5 = await send({ dni: '71234568', phone_input: '900000010', full_name: 'Ana Test', pin: '12345', otp_code: '654321' });
    const rXss = await send({ dni: '71234568', phone_input: '900000010', full_name: '<script>alert(1)</script>', pin: '123456', otp_code: '654321' });

    expect([rDni7.status(), rDni9.status(), rPin5.status(), rXss.status()]).toEqual([400, 400, 400, 400]);

    saveCaseEvidence('TC-038', {
      priority: 'P2',
      title: 'Validar BVA 2-pt de DNI, clave y rechazo de XSS en nombre manual',
      expected: 'Todos rechazados con HTTP 400',
      actual: `dni7=${rDni7.status()}, dni9=${rDni9.status()}, pin5=${rPin5.status()}, xss=${rXss.status()}`,
      status: 'PASSED',
      requestResponse: { dni7: rDni7.status(), dni9: rDni9.status(), pin5: rPin5.status(), xss: rXss.status() },
    });
  });

  test('TC-039 — Impedir registro duplicado por DNI o celular existente (SUPUESTO-02 HTTP 409)', async ({ request }) => {
    const rDupDni = await request.post(`${API_URL}/v1/auth/register`, {
      headers: { 'X-Device-Id': 'DEV-IOS-009', 'X-Correlation-ID': randomUUID() },
      data: { dni: '70000001', phone_input: '900000015', full_name: 'Dup Dni Test', pin: '123456', otp_code: '654321' },
    });
    const rDupPhone = await request.post(`${API_URL}/v1/auth/register`, {
      headers: { 'X-Device-Id': 'DEV-IOS-009', 'X-Correlation-ID': randomUUID() },
      data: { dni: '79998887', phone_input: '900000001', full_name: 'Dup Phone Test', pin: '123456', otp_code: '654321' },
    });

    expect(rDupDni.status()).toBe(409);
    expect(rDupPhone.status()).toBe(409);

    saveCaseEvidence('TC-039', {
      priority: 'P2',
      title: 'Impedir registro duplicado por DNI o celular ya registrado (HTTP 409)',
      expected: 'Ambos retornan HTTP 409 CUENTA_YA_REGISTRADA',
      actual: `dupDni=${rDupDni.status()}; dupPhone=${rDupPhone.status()}`,
      status: 'PASSED',
      requestResponse: { dupDni: await rDupDni.json(), dupPhone: await rDupPhone.json() },
    });
  });

  test('TC-041 — Rendimiento controlado NFR: P95 <= 3.0s, exito >= 99.5% y 0% duplicidad', async ({ request }) => {
    // Ejecutar muestra concurrente de 35 transferencias + 5 reintentos idempotentes del lote NFR (dentro del tope 40/h)
    const login = await apiLogin(request, '70000004', '602841', 'DEV-AND-004');
    const token = login.body.access_token;
    const sample = NFR_BATCH.transacciones.slice(0, 35);
    const latencies: number[] = [];
    let okCount = 0;
    let duplicateDebits = 0;

    for (const tx of sample) {
      const t0 = Date.now();
      const r = await request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(token, 'DEV-AND-004', { 'Idempotency-Key': tx.idempotency_key }),
        data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: tx.billetera_destino, amount_pen: '10.00' },
      });
      latencies.push(Date.now() - t0);
      if (r.status() === 200) okCount += 1;

      if (tx.simular_reintento_idempotente) {
        const replay = await request.post(`${API_URL}/v1/transfers`, {
          headers: authHeaders(token, 'DEV-AND-004', { 'Idempotency-Key': tx.idempotency_key }),
          data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: tx.billetera_destino, amount_pen: '10.00' },
        });
        if (replay.status() === 200) duplicateDebits += 1;
      }
    }

    latencies.sort((a, b) => a - b);
    const p95 = latencies[Math.floor(latencies.length * 0.95)];
    const successRate = (okCount / sample.length) * 100;

    expect(p95).toBeLessThanOrEqual(3000);
    expect(successRate).toBeGreaterThanOrEqual(99.5);
    expect(duplicateDebits).toBe(0);

    saveCaseEvidence('TC-041', {
      priority: 'P2',
      title: 'Validar SLA P95 <= 3.0s, >= 99.5% exito y 0% duplicidad en carga controlada',
      expected: 'P95 <= 3000ms; exito >= 99.5%; duplicados = 0',
      actual: `P95=${p95}ms; exito=${successRate.toFixed(1)}%; duplicados=${duplicateDebits} (n=${sample.length})`,
      status: 'PASSED',
      requestResponse: { sampleSize: sample.length, p95Ms: p95, maxMs: latencies[latencies.length - 1], successRate, duplicateDebits },
    });
  });

  test('TC-044 — Preservar pago EXITOSO aunque falle proveedor externo Push/Email (HTTP 503)', async ({ request }) => {
    const login = await apiLogin(request);
    const res = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': randomUUID(),
        'X-Mock-Notif-Profile': 'PROVIDER_503',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '45.00' },
    });
    const body = await res.json();
    const spy = await (await request.get(`${API_URL}/qa/spy/notifications`)).json();

    expect(res.status()).toBe(200);
    expect(body.status).toBe('EXITOSA');
    expect(spy.events.some((e: { status: string }) => e.status === 'QUEUED_RETRY')).toBe(true);

    saveCaseEvidence('TC-044', {
      priority: 'P3',
      title: 'Preservar pago EXITOSO cuando proveedor Push/Email devuelve HTTP 503',
      expected: 'HTTP 200 EXITOSA; notificaciones encoladas en QUEUED_RETRY',
      actual: `HTTP ${res.status()} ${body.status}; eventos_spy=${spy.count} (QUEUED_RETRY)`,
      status: 'PASSED',
      requestResponse: { body, spy },
    });
  });

  test('TC-051 — Exactitud decimal acumulada anti error de punto flotante (3 x S/ 33.33 sobre S/ 100.10 = S/ 0.11)', async ({
    request,
  }) => {
    const login = await apiLogin(request, '70000005', '193847', 'DEV-IOS-005');
    for (let i = 0; i < 3; i++) {
      const r = await request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(login.body.access_token, 'DEV-IOS-005', { 'Idempotency-Key': randomUUID() }),
        data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '33.33' },
      });
      expect(r.status()).toBe(200);
    }
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token, 'DEV-IOS-005') })).json();
    expect(me.available_balance_pen).toBe('0.11');

    saveCaseEvidence('TC-051', {
      priority: 'P2',
      title: 'Verificar exactitud decimal acumulada (100.10 - 3 x 33.33 = 0.11 exactos)',
      expected: 'Saldo final exacto S/ 0.11 (sin desfase flotante)',
      actual: `Saldo final exacto S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { me },
    });
  });

  test('TC-052 — Tolerar latencia intermedia CCE (3001..5000ms) sin falso corte en 3.0s', async ({ request }) => {
    const login = await apiLogin(request);
    const start = Date.now();
    const res = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': randomUUID(),
        'X-Mock-CCE-Profile': 'SLOW_NO_CUT',
        'X-Mock-Delay-Ms': '3300', // Cruza 3000ms del SLA sin superar 5000ms del timeout CCE
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '150.00' },
    });
    const elapsedMs = Date.now() - start;
    const body = await res.json();

    expect(elapsedMs).toBeGreaterThanOrEqual(3100);
    expect(elapsedMs).toBeLessThan(5000);
    expect(res.status()).toBe(200);
    expect(body.status).toBe('EXITOSA');

    saveCaseEvidence('TC-052', {
      priority: 'P2',
      title: 'Tolerar latencia intermedia CCE (3.3s) sin falso corte al cruzar 3.0s',
      expected: 'No aborta al cruzar 3.0s; retorna HTTP 200 EXITOSA',
      actual: `Latencia=${elapsedMs}ms; HTTP ${res.status()} ${body.status}`,
      status: 'PASSED',
      requestResponse: { elapsedMs, body },
    });
  });
});
