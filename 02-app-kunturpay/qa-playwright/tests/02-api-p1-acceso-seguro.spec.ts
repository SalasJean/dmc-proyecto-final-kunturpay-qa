import { test, expect } from '@playwright/test';
import { API_URL, apiLogin, authHeaders, qaClock, qaReset } from '../helpers/qaClient.ts';
import { saveCaseEvidence } from '../helpers/evidence.ts';

test.describe('Suite 02 — R-02 (P1): Acceso Seguro, Sesion Unica device_id y Bloqueo 15 min', () => {
  test.beforeEach(async ({ request }) => {
    await qaReset(request);
  });

  test('TC-012 — Rechazar en tiempo real login desde Dispositivo B mientras Dispositivo A este activo', async ({ request }) => {
    const devA = await apiLogin(request, '70000001', '482910', 'DEV-IOS-001');
    const devB = await apiLogin(request, '70000001', '482910', 'DEV-AND-002');
    const checkA = await request.get(`${API_URL}/v1/account/me`, {
      headers: authHeaders(devA.body.access_token, 'DEV-IOS-001'),
    });

    expect(devA.status).toBe(200);
    expect(devB.status).toBe(403);
    expect(devB.body.error_code).toBe('SESION_ACTIVA_OTRO_DISPOSITIVO');
    expect(checkA.status()).toBe(200);

    saveCaseEvidence('TC-012', {
      priority: 'P1',
      title: 'Rechazar en tiempo real inicio de sesion desde Dispositivo B con A activo',
      expected: 'DEV-AND-002 -> HTTP 403 SESION_ACTIVA_OTRO_DISPOSITIVO; DEV-IOS-001 sigue activo',
      actual: `DEV-A=${devA.status}; DEV-B=${devB.status} (${devB.body.error_code}); checkA=${checkA.status()}`,
      status: 'PASSED',
      requestResponse: { devA, devB, checkAStatus: checkA.status() },
    });
  });

  test('TC-013 — Impedir acceso dual ante login concurrente en < 100ms desde 2 dispositivos', async ({ request }) => {
    const [rA, rB] = await Promise.all([
      apiLogin(request, '70000001', '482910', 'DEV-IOS-001'),
      apiLogin(request, '70000001', '482910', 'DEV-AND-002'),
    ]);

    expect(rA.status).toBe(200);
    expect(rB.status).toBe(403);
    expect(rB.body.error_code).toBe('SESION_ACTIVA_OTRO_DISPOSITIVO');

    saveCaseEvidence('TC-013', {
      priority: 'P1',
      title: 'Impedir acceso dual ante login concurrente desde dos dispositivos',
      expected: 'DEV-IOS-001=HTTP 200; DEV-AND-002=HTTP 403',
      actual: `DEV-IOS-001=${rA.status}; DEV-AND-002=${rB.status} (${rB.body.error_code})`,
      status: 'PASSED',
      requestResponse: { rA, rB },
    });
  });

  test('TC-014 — Aplicar bloqueo temporal 15 min exactamente en el 3er intento fallido', async ({ request }) => {
    const f1 = await apiLogin(request, '70000001', '111111', 'DEV-IOS-001');
    const f2 = await apiLogin(request, '70000001', '222222', 'DEV-IOS-001');
    const f3 = await apiLogin(request, '70000001', '333333', 'DEV-IOS-001');
    const validAfterLock = await apiLogin(request, '70000001', '482910', 'DEV-IOS-001');

    expect(f1.status).toBe(401);
    expect(f2.status).toBe(401);
    expect(f3.status).toBe(429);
    expect(f3.body.error_code).toBe('BLOQUEO_TEMPORAL_15M');
    expect(validAfterLock.status).toBe(429);

    saveCaseEvidence('TC-014', {
      priority: 'P1',
      title: 'Aplicar bloqueo temporal de 15 minutos en el 3er intento fallido de clave',
      expected: 'Intentos 1-2=HTTP 401; Intento 3 y posterior=HTTP 429 BLOQUEO_TEMPORAL_15M',
      actual: `f1=${f1.status}, f2=${f2.status}, f3=${f3.status} (${f3.body.error_code}), validWhileLocked=${validAfterLock.status}`,
      status: 'PASSED',
      requestResponse: { f1, f2, f3, validAfterLock },
    });
  });

  test('TC-015 — BVA 3-pt restablecimiento automatico de bloqueo en 14:59 vs 15:00 min', async ({ request }) => {
    await apiLogin(request, '70000001', '111111', 'DEV-IOS-001');
    await apiLogin(request, '70000001', '222222', 'DEV-IOS-001');
    await apiLogin(request, '70000001', '333333', 'DEV-IOS-001');

    await qaClock(request, { advance_seconds: 899 }); // 14m 59s
    const at1459 = await apiLogin(request, '70000001', '482910', 'DEV-IOS-001');

    await qaClock(request, { advance_seconds: 1 }); // 15m 00s exactos
    const at1500 = await apiLogin(request, '70000001', '482910', 'DEV-IOS-001');

    expect(at1459.status).toBe(429);
    expect(at1500.status).toBe(200);

    saveCaseEvidence('TC-015', {
      priority: 'P1',
      title: 'Verificar restablecimiento automatico del bloqueo temporal en 14:59 vs 15:00 min',
      expected: '14m59s=HTTP 429; 15m00s=HTTP 200',
      actual: `14m59s=${at1459.status}; 15m00s=${at1500.status}`,
      status: 'PASSED',
      requestResponse: { at1459, at1500 },
    });
  });

  test('TC-016 — Rechazar spoofing de device_id y expirar sesion tras 5 min de inactividad (SUPUESTO-03)', async ({
    request,
  }) => {
    const login = await apiLogin(request, '70000001', '482910', 'DEV-IOS-001');
    const spoofed = await request.get(`${API_URL}/v1/account/me`, {
      headers: authHeaders(login.body.access_token, 'DEV-HACK-999'),
    });
    const spoofBody = await spoofed.json();

    await qaClock(request, { advance_seconds: 301 }); // > 5 min inactividad
    const expired = await request.get(`${API_URL}/v1/account/me`, {
      headers: authHeaders(login.body.access_token, 'DEV-IOS-001'),
    });

    expect(spoofed.status()).toBe(403);
    expect(spoofBody.error_code).toBe('ACCESO_NO_AUTORIZADO');
    expect(expired.status()).toBe(401);

    saveCaseEvidence('TC-016', {
      priority: 'P1',
      title: 'Rechazar spoofing de device_id (HTTP 403) y expirar sesion inactiva > 5 min (HTTP 401)',
      expected: 'Spoofing=HTTP 403; inactividad 301s=HTTP 401',
      actual: `Spoofing=HTTP ${spoofed.status()} (${spoofBody.error_code}); inactividad=HTTP ${expired.status()}`,
      status: 'PASSED',
      requestResponse: { spoofStatus: spoofed.status(), spoofBody, expiredStatus: expired.status() },
    });
  });
});
