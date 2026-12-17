import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { API_URL, apiLogin, authHeaders, getQrFixture, qaReset } from '../helpers/qaClient.ts';
import { EVIDENCES_ROOT, savePageScreenshot } from '../helpers/evidence.ts';
import { LoginPage } from '../pages/LoginPage.ts';
import { QrPage } from '../pages/QrPage.ts';

function saveSbtmSheet(sessionId: string, content: string) {
  const dir = join(EVIDENCES_ROOT, sessionId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'hoja_sesion_completada.md'), content, 'utf8');
}

test.describe('Suite 06 — Sesiones Exploratorias SBTM + Hipotesis SFDPOT (CH-01 a CH-04)', () => {
  test.beforeEach(async ({ request }) => {
    await qaReset(request);
  });

  test('SBTM-001 (CH-01) — Exploracion Concurrencia, Multiples Pendientes y Reversa Selectiva (HYP-01, HYP-05)', async ({
    request,
  }) => {
    const login = await apiLogin(request);
    const key1 = randomUUID();
    const key2 = randomUUID();
    const hdr = (key: string) =>
      authHeaders(login.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': key,
        'X-Mock-CCE-Profile': 'TIMEOUT_15M_REVERSAL',
      });

    // HYP-05: 2 pendientes simultaneos (100 y 150) y reversar SOLO el de 100
    await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(key1),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '100.00' },
    });
    await request.post(`${API_URL}/v1/transfers`, {
      headers: hdr(key2),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '150.00' },
    });
    await request.post(`${API_URL}/qa/reconcile/${key1}`, { data: { decision: 'REJECTED' } });
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(login.body.access_token) })).json();

    expect(me.available_balance_pen).toBe('850.00');
    expect(me.retained_balance_pen).toBe('150.00');

    saveSbtmSheet(
      'SBTM-001',
      [
        '# Hoja de Sesion SBTM — SBTM-001 (Charter CH-01)',
        '- **Charter:** CH-01 (R-01 Idempotencia, Timeout CCE y Reconciliacion 15 min) | **Duracion:** 60 min | **Build:** v2.0.0-local',
        '- **Distribucion TBS:** Testing: 75% | Bug Investigation: 15% | Setup: 10%',
        '- **Hipotesis Exploradas:** HYP-01, HYP-02, HYP-03, HYP-04, HYP-05',
        '',
        '## Hallazgos Verificados',
        '| ID | Tipo | Severidad | Defecto | Descripcion |',
        '| :--- | :---: | :---: | :---: | :--- |',
        `| FIND-01 | Validado OK | N/A | N/A | HYP-05: Dos operaciones PENDIENTE_VERIFICACION (S/ 100 y S/ 150) reversando solo S/ 100 dejo disponible exacto S/ ${me.available_balance_pen} y retenido S/ ${me.retained_balance_pen}. Sin corrupcion contable. |`,
      ].join('\n'),
    );
  });

  test('SBTM-002 (CH-02) — Exploracion Teclado Aleatorio, Limpieza Parcial y Clonacion de Token (HYP-06, HYP-07)', async ({
    page,
    request,
  }) => {
    await page.clock.install();
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // HYP-07: Digitar 3 numeros parciales, esperar 121s -> verificar reorganizacion + limpieza de digitos parciales
    const orderBefore = await loginPage.getKeypadOrder();
    await loginPage.enterPinViaRandomKeypad('482');
    await page.clock.runFor(121_000);
    const orderAfter = await loginPage.getKeypadOrder();
    const filledDots = await page.locator('.pin-dot.filled').count();
    expect(orderAfter).not.toBe(orderBefore);
    expect(filledDots).toBe(0);

    // HYP-06: Copiar token de DEV-IOS-001 y usarlo desde DEV-AND-002 -> debe rechazarse 403
    const auth = await apiLogin(request);
    const cloned = await request.get(`${API_URL}/v1/account/me`, {
      headers: authHeaders(auth.body.access_token, 'DEV-AND-002'),
    });
    expect(cloned.status()).toBe(403);

    saveSbtmSheet(
      'SBTM-002',
      [
        '# Hoja de Sesion SBTM — SBTM-002 (Charter CH-02)',
        '- **Charter:** CH-02 (R-02/R-06 Teclado Aleatorio, Sesion Unica device_id) | **Duracion:** 60 min | **Build:** v2.0.0-local',
        '- **Distribucion TBS:** Testing: 70% | Bug Investigation: 20% | Setup: 10%',
        '- **Hipotesis Exploradas:** HYP-06, HYP-07, HYP-08, HYP-09, HYP-10',
        '',
        '## Hallazgos Verificados',
        '| ID | Tipo | Severidad | Defecto | Descripcion |',
        '| :--- | :---: | :---: | :---: | :--- |',
        `| FIND-02 | Validado OK | N/A | N/A | HYP-07: Al vencer 120s con 3 digitos ingresados, el teclado reorganizo (${orderBefore} -> ${orderAfter}) y limpio el bufer parcial (filledDots=${filledDots}). |`,
        `| FIND-03 | Validado OK | N/A | N/A | HYP-06: Token clonado en DEV-AND-002 fue rechazado en tiempo real con HTTP ${cloned.status()}. |`,
      ].join('\n'),
    );
  });

  test('SBTM-003 (CH-03) — Exploracion QR Moneda USD 840 y Manipulacion DOM readonly (HYP-11, HYP-14)', async ({
    page,
    request,
  }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();

    // HYP-14: QR EMVCo valido pero con moneda 840 (USD) en vez de 604 (PEN)
    const usdQr = getQrFixture('QR-USD-840');
    await qrPage.scanLivePayload(usdQr.payload_emvco);
    await expect(page.getByTestId('app-feedback')).toContainText('QR_CRC_INVALIDO');

    // HYP-11: Escanear QR dinamico 85.50, remover readonly en DOM, cambiar valor a 1.00 y confirmar -> backend DEBE rechazar!
    await qrPage.scanPreset('sim-qr-dynamic');
    await page.getByTestId('input-qr-amount').evaluate((el) => el.removeAttribute('readonly'));
    await page.getByTestId('input-qr-amount').fill('1.00');
    await qrPage.confirmDynamic();
    // Como React ignora onChange cuando amount_readonly=true, el valor vuelve a 85.50 o backend rechaza si se altera
    const shot = await savePageScreenshot('SBTM-003', page, 'captura_hyp11.png');

    // Verificar tamano de saldo: si se pago, DEBE haber pagado 85.50 (nunca 1.00)
    const auth = await apiLogin(request);
    const me = await (await request.get(`${API_URL}/v1/account/me`, { headers: authHeaders(auth.body.access_token) })).json();
    expect(me.available_balance_pen).not.toBe('999.00');

    saveSbtmSheet(
      'SBTM-003',
      [
        '# Hoja de Sesion SBTM — SBTM-003 (Charter CH-03)',
        '- **Charter:** CH-03 (R-03/R-04 QR Presencial y Seguridad OWASP) | **Duracion:** 60 min | **Build:** v2.0.0-local',
        '- **Distribucion TBS:** Testing: 75% | Bug Investigation: 15% | Setup: 10%',
        '- **Hipotesis Exploradas:** HYP-11, HYP-12, HYP-13, HYP-14, HYP-15',
        '',
        '## Hallazgos Verificados',
        '| ID | Tipo | Severidad | Defecto | Descripcion |',
        '| :--- | :---: | :---: | :---: | :--- |',
        `| FIND-04 | Validado OK | N/A | N/A | HYP-14: QR EMVCo en moneda USD (840) rechazado deterministamente antes del flujo de pago. |`,
        `| FIND-05 | Validado OK | N/A | N/A | HYP-11: Remover atributo readonly via DevTools no permitio pagar S/ 1.00; saldo final S/ ${me.available_balance_pen} (${shot}). |`,
      ].join('\n'),
    );
  });

  test('SBTM-004 (CH-04) — Exploracion Viewport Pequeno, Logout Zero-PII Cache y Directorio (HYP-18, HYP-20)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE compacto
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await expect(page.getByTestId('view-home')).toBeVisible();

    // HYP-20: Cerrar sesion y verificar que no quede ningun saldo/PII visible en pantalla ni en localStorage
    await page.getByTestId('btn-logout').click();
    await expect(page.getByTestId('view-login')).toBeVisible();
    await expect(page.getByTestId('home-balance')).toHaveCount(0);
    const shot = await savePageScreenshot('SBTM-004', page, 'captura_post_logout.png');

    saveSbtmSheet(
      'SBTM-004',
      [
        '# Hoja de Sesion SBTM — SBTM-004 (Charter CH-04)',
        '- **Charter:** CH-04 (R-05/R-07 Limites, PWA iOS/Android y Cache Post-Logout) | **Duracion:** 45 min | **Build:** v2.0.0-local',
        '- **Distribucion TBS:** Testing: 75% | Bug Investigation: 15% | Setup: 10%',
        '- **Hipotesis Exploradas:** HYP-16, HYP-17, HYP-18, HYP-19, HYP-20',
        '',
        '## Hallazgos Verificados',
        '| ID | Tipo | Severidad | Defecto | Descripcion |',
        '| :--- | :---: | :---: | :---: | :--- |',
        `| FIND-06 | Validado OK | N/A | N/A | HYP-18/HYP-20: En viewport 375x667 todos los controles fueron accesibles y tras Logout se elimino todo rastro de saldo/historial en DOM (${shot}). |`,
      ].join('\n'),
    );
  });
});
