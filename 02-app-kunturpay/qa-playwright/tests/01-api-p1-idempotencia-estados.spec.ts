import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { API_URL, apiLogin, authHeaders, qaClock, qaReset } from '../helpers/qaClient.ts';
import { saveCaseEvidence } from '../helpers/evidence.ts';

test.describe('Suite 01 — R-01 (P1): Idempotencia, Maquina de Estados, Timeout CCE y Compensacion', () => {
  test.beforeEach(async ({ request }) => {
    await qaReset(request);
  });

  test('TC-001 — Pago atomico exitoso con idempotency_key UUID v4 en <= 3.0s', async ({ request }) => {
    const login = await apiLogin(request);
    const key = randomUUID();
    const start = Date.now();
    const res = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': key }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '100.00' },
    });
    const elapsedMs = Date.now() - start;
    const body = await res.json();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(res.status()).toBe(200);
    expect(body.status).toBe('EXITOSA');
    expect(elapsedMs).toBeLessThanOrEqual(3000);
    expect(me.available_balance_pen).toBe('900.00');

    saveCaseEvidence('TC-001', {
      priority: 'P1',
      title: 'Ejecutar pago atomico exitoso con idempotency_key UUID v4 en <= 3.0s',
      expected: 'HTTP 200 OK; EXITOSA; <= 3.0s; saldo S/ 900.00',
      actual: `HTTP ${res.status()}; ${body.status}; ${elapsedMs}ms; saldo S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { status: res.status(), elapsedMs, body, me },
    });
  });

  test('TC-002 — Triple-tap concurrente en < 300ms con mismo idempotency_key (0% cobro doble)', async ({ request }) => {
    const login = await apiLogin(request);
    const key = randomUUID();
    const send = () =>
      request.post(`${API_URL}/v1/transfers`, {
        headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': key }),
        data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '250.00' },
      });

    const responses = await Promise.all([send(), send(), send()]);
    const statuses = responses.map((r) => r.status()).sort();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(statuses).toEqual([200, 409, 409]);
    expect(me.available_balance_pen).toBe('750.00');

    saveCaseEvidence('TC-002', {
      priority: 'P1',
      title: 'Prevenir cobro doble ante triple-tap concurrente en < 300ms',
      expected: '1x HTTP 200 + 2x HTTP 409; 1 solo debito (saldo S/ 750.00)',
      actual: `Statuses=${statuses.join(',')}; saldo final S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { statuses, me },
    });
  });

  test('TC-003 — Timeout CCE > 5s transiciona a PENDIENTE_VERIFICACION (HTTP 202) reteniendo saldo', async ({ request }) => {
    const login = await apiLogin(request);
    const key = randomUUID();
    const res = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': key,
        'X-Mock-CCE-Profile': 'TIMEOUT_STILL_PENDING',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '200.00' },
    });
    const body = await res.json();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(res.status()).toBe(202);
    expect(body.status).toBe('PENDIENTE_VERIFICACION');
    expect(me.available_balance_pen).toBe('800.00');
    expect(me.retained_balance_pen).toBe('200.00');

    saveCaseEvidence('TC-003', {
      priority: 'P1',
      title: 'Transicionar a PENDIENTE_VERIFICACION cuando CCE excede timeout de 5s',
      expected: 'HTTP 202; PENDIENTE_VERIFICACION; retenido S/ 200.00',
      actual: `HTTP ${res.status()}; ${body.status}; disponible S/ ${me.available_balance_pen}; retenido S/ ${me.retained_balance_pen}`,
      status: 'PASSED',
      requestResponse: { status: res.status(), body, me },
    });
  });

  test('TC-004 — Reconciliacion exitosa desde PENDIENTE_VERIFICACION dentro de 15 min', async ({ request }) => {
    const login = await apiLogin(request);
    const key = randomUUID();
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': key,
        'X-Mock-CCE-Profile': 'TIMEOUT_THEN_CONFIRMED',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '200.00' },
    });

    await qaClock(request, { advance_seconds: 240 }); // 4 minutos
    const rec = await request.post(`${API_URL}/qa/reconcile/${key}`, { data: { decision: 'CONFIRMED' } });
    const recBody = await rec.json();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(rec.status()).toBe(200);
    expect(recBody.status).toBe('EXITOSA');
    expect(me.retained_balance_pen).toBe('0.00');
    expect(me.available_balance_pen).toBe('800.00');

    saveCaseEvidence('TC-004', {
      priority: 'P1',
      title: 'Completar reconciliacion exitosa desde PENDIENTE_VERIFICACION dentro de 15 min',
      expected: 'PENDIENTE_VERIFICACION -> EXITOSA en min 4; retenido S/ 0.00',
      actual: `HTTP ${rec.status()}; ${recBody.status}; retenido S/ ${me.retained_balance_pen}`,
      status: 'PASSED',
      requestResponse: { recBody, me },
    });
  });

  test('TC-005 — BVA 3-pt reversa automatica en frontera exacta de 15 minutos (14:59 vs 15:00)', async ({ request }) => {
    const login = await apiLogin(request);
    const key = randomUUID();
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': key,
        'X-Mock-CCE-Profile': 'TIMEOUT_15M_REVERSAL',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '200.00' },
    });

    await qaClock(request, { advance_seconds: 899 }); // 14:59
    const at1459 = await request.post(`${API_URL}/qa/reconcile/${key}`, { data: { decision: 'AUTO_CHECK' } });
    const b1459 = await at1459.json();

    await qaClock(request, { advance_seconds: 1 }); // 15:00 exactos
    const at1500 = await request.post(`${API_URL}/qa/reconcile/${key}`, { data: { decision: 'AUTO_CHECK' } });
    const b1500 = await at1500.json();
    // Tras 15 min de inactividad la sesion expira por SUPUESTO-03 (5 min); re-autenticar para consultar saldo restaurado
    const relogin = await apiLogin(request);
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(relogin.body.access_token) })).json();

    expect(b1459.status).toBe('PENDIENTE_VERIFICACION');
    expect(b1500.status).toBe('REVERSADA');
    expect(me.available_balance_pen).toBe('1000.00');
    expect(me.retained_balance_pen).toBe('0.00');

    saveCaseEvidence('TC-005', {
      priority: 'P1',
      title: 'Ejecutar reversa automatica al vencer plazo maximo de reconciliacion de 15 min',
      expected: '14m59s=PENDIENTE_VERIFICACION; 15m00s=REVERSADA y saldo restaurado S/ 1000.00',
      actual: `14m59s=${b1459.status}; 15m00s=${b1500.status}; saldo S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { b1459, b1500, me },
    });
  });

  test('TC-007 — Rechazar transiciones de estado prohibidas sobre operaciones finalizadas', async ({ request }) => {
    const login = await apiLogin(request);
    const keyOk = randomUUID();
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': keyOk }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '50.00' },
    });

    const illegal1 = await request.post(`${API_URL}/qa/reconcile/${keyOk}`, { data: { decision: 'REJECTED' } });
    const illegal1Body = await illegal1.json();

    const keyRev = randomUUID();
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': keyRev,
        'X-Mock-CCE-Profile': 'TIMEOUT_15M_REVERSAL',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '50.00' },
    });
    await request.post(`${API_URL}/qa/reconcile/${keyRev}`, { data: { decision: 'REJECTED' } });
    const illegal2 = await request.post(`${API_URL}/qa/reconcile/${keyRev}`, { data: { decision: 'CONFIRMED' } });
    const illegal2Body = await illegal2.json();

    expect(illegal1.status()).toBe(409);
    expect(illegal1Body.error_code).toBe('TRANSICION_ESTADO_INVALIDA');
    expect(illegal2.status()).toBe(409);
    expect(illegal2Body.error_code).toBe('TRANSICION_ESTADO_INVALIDA');

    saveCaseEvidence('TC-007', {
      priority: 'P1',
      title: 'Rechazar transiciones prohibidas EXITOSA->REVERSADA y REVERSADA->EXITOSA',
      expected: 'Ambos rechazados con HTTP 409 TRANSICION_ESTADO_INVALIDA',
      actual: `EXITOSA->REV: HTTP ${illegal1.status()} (${illegal1Body.error_code}); REV->EXITOSA: HTTP ${illegal2.status()} (${illegal2Body.error_code})`,
      status: 'PASSED',
      requestResponse: { illegal1Body, illegal2Body },
    });
  });

  test('TC-008 — Atomicidad ante rechazo CCE por cuenta destino bloqueada (ALT-02)', async ({ request }) => {
    const login = await apiLogin(request);
    const res = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': randomUUID(),
        'X-Mock-CCE-Profile': 'DEST_ACCOUNT_BLOCKED',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000098', destination_wallet: 'KunturPay', amount_pen: '150.00' },
    });
    const body = await res.json();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(res.status()).toBe(422);
    expect(body.error_code).toBe('DESTINO_BLOQUEADO');
    expect(me.available_balance_pen).toBe('1000.00');

    saveCaseEvidence('TC-008', {
      priority: 'P1',
      title: 'Garantizar atomicidad cuando banco destino rechaza por cuenta bloqueada',
      expected: 'HTTP 422 DESTINO_BLOQUEADO; saldo origen intacto S/ 1000.00',
      actual: `HTTP ${res.status()} ${body.error_code}; saldo S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { status: res.status(), body, me },
    });
  });

  test('TC-048 — Rechazar reuso de idempotency_key con payload o monto alterado', async ({ request }) => {
    const login = await apiLogin(request);
    const key = randomUUID();
    const r1 = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': key }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '150.00' },
    });
    const r2 = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': key }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '200.00' },
    });
    const b2 = await r2.json();
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(r1.status()).toBe(200);
    expect(r2.status()).toBe(409);
    expect(b2.error_code).toBe('IDEMPOTENCY_PAYLOAD_MISMATCH');
    expect(me.available_balance_pen).toBe('850.00');

    saveCaseEvidence('TC-048', {
      priority: 'P1',
      title: 'Rechazar reuso de idempotency_key con monto alterado (150.00 -> 200.00)',
      expected: 'HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH; saldo S/ 850.00',
      actual: `HTTP ${r2.status()} ${b2.error_code}; saldo S/ ${me.available_balance_pen}`,
      status: 'PASSED',
      requestResponse: { r1Status: r1.status(), r2Status: r2.status(), b2, me },
    });
  });
});
