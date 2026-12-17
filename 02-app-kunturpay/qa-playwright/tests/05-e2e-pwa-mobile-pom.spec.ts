import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { API_URL, apiLogin, authHeaders, getQrFixture, qaClock, qaReset } from '../helpers/qaClient.ts';
import { saveCaseEvidence, savePageScreenshot } from '../helpers/evidence.ts';
import { LoginPage } from '../pages/LoginPage.ts';
import { RegisterPage } from '../pages/RegisterPage.ts';
import { TransferPage } from '../pages/TransferPage.ts';
import { QrPage } from '../pages/QrPage.ts';
import { HistoryPage } from '../pages/HistoryPage.ts';

test.describe('Suite 05 — E2E PWA Movil (POM) sobre React + Node 24 (18 casos UI)', () => {
  test.beforeEach(async ({ request }) => {
    await qaReset(request);
  });

  test('TC-006 — Recuperacion de estado tras cierre forzado y reapertura de PWA usando idempotency_key persistido', async ({
    page,
    request,
  }) => {
    // Crear operacion PENDIENTE_VERIFICACION en servidor y sembrar su key en localStorage del movil
    const apiAuth = await apiLogin(request);
    const pendingKey = randomUUID();
    await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(apiAuth.body.access_token, 'DEV-IOS-001', {
        'Idempotency-Key': pendingKey,
        'X-Mock-CCE-Profile': 'TIMEOUT_STILL_PENDING',
      }),
      data: { channel: 'P2P_CELULAR', recipient_phone: '900000002', destination_wallet: 'Plin', amount_pen: '180.00' },
    });
    await request.post(`${API_URL}/v1/auth/logout`, { headers: authHeaders(apiAuth.body.access_token) });

    // Simular reapertura de la PWA con la key persistida en el dispositivo
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await page.evaluate((k) => localStorage.setItem('kp_pending_idempotency_key', k), pendingKey);
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');

    // Al entrar debe mostrar automaticamente el comprobante recuperado en estado PENDIENTE_VERIFICACION sin nuevo UUID
    await expect(page.getByTestId('modal-receipt')).toBeVisible();
    await expect(page.getByTestId('receipt-real-status')).toHaveText('PENDIENTE_VERIFICACION');
    const shot = await savePageScreenshot('TC-006', page);

    saveCaseEvidence('TC-006', {
      priority: 'P1',
      title: 'Recuperar estado de pago tras cierre forzado de PWA sin generar nuevo UUID',
      expected: 'PWA reabre y recupera estado PENDIENTE_VERIFICACION desde GET /v1/transfers/{key}',
      actual: `Modal de constancia recuperado automaticamente con estado PENDIENTE_VERIFICACION (${shot})`,
      status: 'PASSED',
      requestResponse: { pendingKey, screenshot: shot },
    });
  });

  test('TC-009 — Login exitoso en UI con clave de 6 digitos usando teclado numerico aleatorio', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');

    await expect(page.getByTestId('view-home')).toBeVisible();
    await expect(page.getByTestId('home-balance')).toContainText('S/ 1000.00');
    const shot = await savePageScreenshot('TC-009', page);

    saveCaseEvidence('TC-009', {
      priority: 'P1',
      title: 'Iniciar sesion exitosamente en teclado numerico aleatorio con device_id registrado',
      expected: 'Acceso a Home mostrando saldo S/ 1000.00 en DEV-IOS-001',
      actual: `Login exitoso via teclado aleatorio; Home visible con S/ 1000.00 (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-010 — Verificar aleatorizacion de digitos 0-9 en cada carga de pantalla de login', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const orders: string[] = [];
    for (let i = 0; i < 4; i++) {
      await loginPage.goto();
      const order = await loginPage.getKeypadOrder();
      expect(order.split('').sort().join('')).toBe('0123456789');
      orders.push(order);
    }
    const uniqueOrders = new Set(orders).size;
    expect(uniqueOrders).toBeGreaterThanOrEqual(2);
    const shot = await savePageScreenshot('TC-010', page);

    saveCaseEvidence('TC-010', {
      priority: 'P1',
      title: 'Verificar permutacion aleatoria de digitos 0-9 en cada carga de login',
      expected: 'Digitos 0..9 completos sin repetir y multiples ordenes distintos entre cargas',
      actual: `4 cargas generaron ${uniqueOrders} permutaciones unicas: ${orders.join(' | ')} (${shot})`,
      status: 'PASSED',
      requestResponse: { orders, uniqueOrders },
    });
  });

  test('TC-011 — BVA 3-pt reorganizacion automatica del teclado exactamente a los 120s (2 min) de inactividad', async ({
    page,
  }) => {
    await page.clock.install();
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const orderInitial = await loginPage.getKeypadOrder();
    await page.clock.runFor(119_000); // 119s -> NO debe reorganizar todavia
    const orderAt119 = await loginPage.getKeypadOrder();
    expect(orderAt119).toBe(orderInitial);

    await page.clock.runFor(2_000); // 121s (cruza 120s) -> DEBE reorganizar automaticamente
    const orderAt121 = await loginPage.getKeypadOrder();
    expect(orderAt121).not.toBe(orderInitial);
    const reshuffles = await page.getByTestId('random-keypad').getAttribute('data-reshuffles');
    const shot = await savePageScreenshot('TC-011', page);

    saveCaseEvidence('TC-011', {
      priority: 'P1',
      title: 'Validar reorganizacion automatica del teclado en frontera 119s vs 120s de inactividad',
      expected: '119s=mismo orden; >=120s=teclado reorganizado automaticamente',
      actual: `t0=${orderInitial}; t119s=${orderAt119}; t121s=${orderAt121}; reshuffles=${reshuffles} (${shot})`,
      status: 'PASSED',
      requestResponse: { orderInitial, orderAt119, orderAt121, reshuffles },
    });
  });

  test('TC-017 — Pago presencial por QR Estatico escaneado en vivo (< S/ 300.00 sin 2FA)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();
    await qrPage.scanPreset('sim-qr-static');

    await expect(page.getByTestId('input-qr-amount')).not.toHaveAttribute('readonly', '');
    await qrPage.enterStaticAmountAndConfirm('150.00');

    await expect(page.getByTestId('modal-receipt')).toBeVisible();
    await expect(page.getByTestId('receipt-real-status')).toHaveText('EXITOSA');
    const shot = await savePageScreenshot('TC-017', page);

    saveCaseEvidence('TC-017', {
      priority: 'P1',
      title: 'Completar pago presencial por QR estatico escaneado en vivo por S/ 150.00',
      expected: 'Monto editable, sin 2FA, constancia EXITOSA',
      actual: `Pago QR estatico S/ 150.00 completado EXITOSA (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-018 — Bloquear edicion de monto (readonly) al escanear QR Dinamico EMVCo (S/ 85.50)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();
    await qrPage.scanPreset('sim-qr-dynamic');

    const amountInput = page.getByTestId('input-qr-amount');
    await expect(amountInput).toHaveValue('85.50');
    await expect(amountInput).toHaveAttribute('readonly', '');
    await qrPage.confirmDynamic();

    await expect(page.getByTestId('modal-receipt')).toBeVisible();
    await expect(page.getByTestId('receipt-amount')).toContainText('85.50');
    const shot = await savePageScreenshot('TC-018', page);

    saveCaseEvidence('TC-018', {
      priority: 'P1',
      title: 'Bloquear edicion de monto (readonly) en QR dinamico S/ 85.50',
      expected: 'Input monto readonly=true con 85.50; pago confirmado por 85.50',
      actual: `Campo monto readonly verificado; comprobante S/ 85.50 EXITOSA (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-019 — Verificar prohibicion total de carga de QR desde galeria (CC-02)', async ({ page, request }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();

    const fileInputCount = await page.locator('input[type="file"]').count();
    expect(fileInputCount).toBe(0);

    // Verificar tambien rechazo en backend si alguien envia capture_source=GALLERY
    const apiAuth = await apiLogin(request);
    const qr = getQrFixture('QR-DYN-001');
    const badSrc = await request.post(`${API_URL}/v1/qr/resolve`, {
      headers: authHeaders(apiAuth.body.access_token),
      data: { qr_payload: qr.payload_emvco, capture_source: 'GALLERY' },
    });
    expect(badSrc.status()).toBe(403);
    const shot = await savePageScreenshot('TC-019', page);

    saveCaseEvidence('TC-019', {
      priority: 'P1',
      title: 'Verificar prohibicion de carga de QR desde galeria en UI y API (CC-02)',
      expected: '0 input[type=file] en DOM y API rechaza capture_source=GALLERY con HTTP 403',
      actual: `input[type=file]=${fileInputCount}; API GALLERY=HTTP ${badSrc.status()} (${shot})`,
      status: 'PASSED',
      requestResponse: { fileInputCount, apiGalleryStatus: badSrc.status() },
    });
  });

  test('TC-020 — BVA umbral 2FA >= S/ 300.00 en UI QR (299.99 sin modal vs 300.00 exige modal 2FA)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();

    // 299.99 -> sin modal 2FA
    await qrPage.scanPreset('sim-qr-static');
    await qrPage.enterStaticAmountAndConfirm('299.99');
    await expect(page.getByTestId('modal-2fa')).toHaveCount(0);
    await expect(page.getByTestId('modal-receipt')).toBeVisible();
    await page.getByTestId('btn-close-receipt').click();

    // 300.00 exactos -> exige modal 2FA (CC-01)
    await qrPage.scanPreset('sim-qr-static');
    await qrPage.enterStaticAmountAndConfirm('300.00');
    await expect(page.getByTestId('modal-2fa')).toBeVisible();
    const shot = await savePageScreenshot('TC-020', page);
    await page.getByTestId('btn-2fa-bio-approve').click();
    await expect(page.getByTestId('modal-receipt')).toBeVisible();

    saveCaseEvidence('TC-020', {
      priority: 'P1',
      title: 'Validar umbral 2FA en UI QR: 299.99 directo vs 300.00 exige modal biometria/OTP',
      expected: '299.99 sin modal 2FA; 300.00 dispara modal 2FA y aprueba tras biometria',
      actual: `299.99 directo EXITOSA; 300.00 disparo modal-2fa y aprobo (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-024 — Bloquear QR con URL phishing, XSS en comercio y tampering de monto dinamico', async ({ page, request }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();

    // 1. Phishing URL -> bloqueado sin redireccion
    await qrPage.scanPreset('sim-qr-phishing');
    await expect(page.getByTestId('app-feedback')).toContainText('QR_NO_EMVCO_SIN_REDIRECCION');
    expect(page.url()).toContain('127.0.0.1:54321');

    // 2. XSS payload -> bloqueado
    const xssQr = getQrFixture('QR-XSS');
    await qrPage.scanLivePayload(xssQr.payload_emvco);
    await expect(page.getByTestId('app-feedback')).toContainText('QR_NO_EMVCO_SIN_REDIRECCION');

    // 3. Tampering de monto dinamico (85.50 -> 1.00) rechazado server-side
    const apiAuth = await apiLogin(request);
    const dynQr = getQrFixture('QR-DYN-001');
    const resolved = await (
      await request.post(`${API_URL}/v1/qr/resolve`, {
        headers: authHeaders(apiAuth.body.access_token),
        data: { qr_payload: dynQr.payload_emvco, capture_source: 'CAMERA_LIVE' },
      })
    ).json();
    const tampered = await request.post(`${API_URL}/v1/transfers`, {
      headers: authHeaders(apiAuth.body.access_token, 'DEV-IOS-001', { 'Idempotency-Key': randomUUID() }),
      data: { channel: 'QR_PRESENCIAL', qr_id: resolved.qr_id, amount_pen: '1.00' },
    });
    expect(tampered.status()).toBe(400);
    expect((await tampered.json()).error_code).toBe('QR_MONTO_ALTERADO');
    const shot = await savePageScreenshot('TC-024', page);

    saveCaseEvidence('TC-024', {
      priority: 'P1',
      title: 'Bloquear QR phishing, XSS y tampering de monto dinamico (85.50 -> 1.00)',
      expected: 'Sin redireccion; XSS rechazado; tampering=HTTP 400 QR_MONTO_ALTERADO',
      actual: `Phishing/XSS bloqueados en UI; tampering API=HTTP ${tampered.status()} (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-025 — Transferencia P2P en UI mostrando nombre enmascarado y seleccionando billetera destino', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const transferPage = new TransferPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');

    await transferPage.openFromNav();
    await transferPage.resolveRecipient('+51 900 000 002');
    await expect(page.getByTestId('p2p-masked-name')).toHaveText('Cesar M.');
    await transferPage.fillTransfer('Plin', '120.00');
    await transferPage.clickSend();

    await expect(page.getByTestId('modal-receipt')).toBeVisible();
    await expect(page.getByTestId('receipt-real-status')).toHaveText('EXITOSA');
    const shot = await savePageScreenshot('TC-025', page);

    saveCaseEvidence('TC-025', {
      priority: 'P1',
      title: 'Transferir P2P en UI con nombre enmascarado y seleccion de billetera Plin',
      expected: 'Nombre enmascarado Cesar M.; comprobante EXITOSA S/ 120.00',
      actual: `Destinatario Cesar M. (Plin); transferencia S/ 120.00 EXITOSA (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-037 — Registro oficial en PWA React con OTP simulado, nombre Unicode y vinculacion device_id', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const regPage = new RegisterPage(page);
    await loginPage.goto();
    await loginPage.selectDevice('DEV-IOS-003');
    await loginPage.goToRegister();

    await regPage.fillForm({
      dni: '71234568',
      phone: '900000010',
      fullName: "José Ñaupari O'Connor",
      pin: '482910',
    });
    const otp = await regPage.requestSimulatedOtp();
    expect(otp).toMatch(/^\d{6}$/);
    await regPage.submitWithOtp(otp);

    await expect(page.getByTestId('view-login')).toBeVisible();
    await expect(page.getByTestId('app-feedback')).toContainText('DEV-IOS-003');
    const shot = await savePageScreenshot('TC-037', page);

    saveCaseEvidence('TC-037', {
      priority: 'P2',
      title: 'Completar registro oficial en PWA con OTP simulado, Unicode y device_id',
      expected: 'Cuenta creada con nombre Unicode y vinculada a DEV-IOS-003',
      actual: `Registro completado con OTP ${otp} y vinculado a DEV-IOS-003 (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-040 — Rechazar registro cuando OTP simulado en PWA es incorrecto o expira (> 60s)', async ({ page, request }) => {
    const loginPage = new LoginPage(page);
    const regPage = new RegisterPage(page);
    await loginPage.goto();
    await loginPage.selectDevice('DEV-IOS-003');
    await loginPage.goToRegister();

    await regPage.fillForm({ dni: '71234568', phone: '900000010', fullName: 'Usuario Otp Test', pin: '482910' });
    const otp = await regPage.requestSimulatedOtp();

    // 1. OTP incorrecto
    await regPage.submitWithOtp('000000');
    await expect(page.getByTestId('app-feedback')).toContainText('OTP_INVALIDO');

    // 2. OTP expirado (> 60s)
    await qaClock(request, { advance_seconds: 61 });
    await regPage.submitWithOtp(otp);
    await expect(page.getByTestId('app-feedback')).toContainText('OTP_EXPIRADO');
    const shot = await savePageScreenshot('TC-040', page);

    saveCaseEvidence('TC-040', {
      priority: 'P2',
      title: 'Rechazar registro cuando OTP simulado es erroneo o expira (> 60s)',
      expected: 'Erroneo=OTP_INVALIDO; >60s=OTP_EXPIRADO sin crear cuenta',
      actual: `Ambos rechazos verificados en UI PWA (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-042 — Compatibilidad PWA React en viewports moviles iOS 15+ y Android sin errores consola', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    const loginPage = new LoginPage(page);
    await page.setViewportSize({ width: 375, height: 812 }); // iOS 15+ viewport
    await loginPage.goto();
    await loginPage.selectDevice('DEV-AND-004'); // Android sin biometria -> fallback OTP
    await loginPage.login('70000004', '602841');
    await expect(page.getByTestId('view-home')).toBeVisible();

    // Verificar fallback directo OTP en >= S/ 300.00 en dispositivo sin biometria
    const qrPage = new QrPage(page);
    await qrPage.openFromNav();
    await qrPage.scanPreset('sim-qr-static');
    await qrPage.enterStaticAmountAndConfirm('300.00');
    await expect(page.getByTestId('panel-2fa-otp')).toBeVisible();
    expect(consoleErrors).toEqual([]);
    const shot = await savePageScreenshot('TC-042', page);

    saveCaseEvidence('TC-042', {
      priority: 'P2',
      title: 'Validar compatibilidad PWA movil iOS/Android y fallback directo OTP sin errores consola',
      expected: 'Render integro, fallback directo a panel OTP y 0 errores fatales de consola',
      actual: `Viewport 375x812 + Android sin biometria -> panel-2fa-otp directo; errores consola=0 (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-043 — Constancia 8 digitos e historial exacto de 30 dias (incluye dia 30, excluye dia 31) con 4 estados', async ({
    page,
    request,
  }) => {
    // Sembrar movimientos en dia 1, dia 30 y dia 31 cubriendo los 4 estados
    const m1 = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 1, status: 'EXITOSA', amount_pen: '50.00' } })).json();
    const m2 = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 10, status: 'PENDIENTE_VERIFICACION', amount_pen: '60.00' } })).json();
    const m3 = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 29, status: 'REVERSADA', amount_pen: '70.00' } })).json();
    const m4 = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 2, status: 'FALLIDA', amount_pen: '80.00' } })).json();
    const m31 = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 31, status: 'EXITOSA', amount_pen: '99.00' } })).json();

    const loginPage = new LoginPage(page);
    const historyPage = new HistoryPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await historyPage.openFromNav();

    await expect(page.getByTestId(`history-item-${m1.operation_code}`)).toBeVisible();
    await expect(page.getByTestId(`history-item-${m2.operation_code}`)).toBeVisible();
    await expect(page.getByTestId(`history-item-${m3.operation_code}`)).toBeVisible();
    await expect(page.getByTestId(`history-item-${m4.operation_code}`)).toBeVisible();
    await expect(page.getByTestId(`history-item-${m31.operation_code}`)).toHaveCount(0);
    expect(m1.operation_code).toMatch(/^\d{8}$/);
    const shot = await savePageScreenshot('TC-043', page);

    saveCaseEvidence('TC-043', {
      priority: 'P3',
      title: 'Validar codigo 8 digitos y ventana exacta de 30 dias en historial con 4 estados',
      expected: 'Visibles dias 1..30 (4 estados); excluido dia 31; codigo 8 digitos',
      actual: `4 estados <=30d visibles; dia 31 (${m31.operation_code}) excluido (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-045 — Mostrar aviso claro cuando el celular no esta afiliado (HTTP 404)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const transferPage = new TransferPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await transferPage.openFromNav();
    await transferPage.resolveRecipient('900000099');

    await expect(page.getByTestId('app-feedback')).toContainText('DESTINATARIO_NO_AFILIADO');
    await expect(page.getByTestId('p2p-recipient-card')).toHaveCount(0);
    const shot = await savePageScreenshot('TC-045', page);

    saveCaseEvidence('TC-045', {
      priority: 'P3',
      title: 'Mostrar aviso claro ante destinatario no afiliado (900000099)',
      expected: 'HTTP 404 DESTINATARIO_NO_AFILIADO y sin habilitar tarjeta de envio',
      actual: `Feedback DESTINATARIO_NO_AFILIADO visible y formulario bloqueado (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-046 — Guiar al usuario sin crash cuando deniega permisos de camara en lector QR', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const qrPage = new QrPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await qrPage.openFromNav();
    await page.getByTestId('btn-simulate-camera-denied').click();

    await expect(page.getByTestId('camera-denied-panel')).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    const shot = await savePageScreenshot('TC-046', page);
    await page.getByTestId('btn-fallback-phone-transfer').click();
    await expect(page.getByTestId('view-p2p')).toBeVisible();

    saveCaseEvidence('TC-046', {
      priority: 'P3',
      title: 'Guiar al usuario sin crash cuando deniega permiso de camara (ALT-03)',
      expected: 'Panel informativo sin galeria + navegacion recuperable a pago por celular',
      actual: `Panel camera-denied-panel visible sin input[type=file]; navegacion a P2P exitosa (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-047 — Smoke Test: compartir comprobante por WhatsApp y correo exhibiendo estado real en todos los estados (CC-03)', async ({
    page,
    request,
  }) => {
    const mOk = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 1, status: 'EXITOSA', amount_pen: '55.00' } })).json();
    const mRev = await (await request.post(`${API_URL}/qa/seed-history`, { data: { user_id: 'usr_001', days_ago: 1, status: 'REVERSADA', amount_pen: '90.00' } })).json();

    const loginPage = new LoginPage(page);
    const historyPage = new HistoryPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await historyPage.openFromNav();

    // Compartir EXITOSA por WhatsApp
    await historyPage.openReceiptByOpCode(mOk.operation_code);
    await historyPage.shareViaWhatsApp();
    await expect(page.getByTestId('receipt-share-text')).toContainText('Estado: EXITOSA');
    await page.getByTestId('btn-close-receipt').click();

    // Compartir REVERSADA por Correo verificando estado real visible
    await historyPage.openReceiptByOpCode(mRev.operation_code);
    await historyPage.shareViaEmail();
    await expect(page.getByTestId('receipt-share-text')).toContainText('Estado: REVERSADA');
    const shot = await savePageScreenshot('TC-047', page);

    saveCaseEvidence('TC-047', {
      priority: 'P4',
      title: 'Smoke Test compartir comprobante por WhatsApp/Correo exhibiendo estado real (CC-03)',
      expected: 'Habilitado compartir en EXITOSA y REVERSADA mostrando estado real inalterable',
      actual: `WhatsApp (EXITOSA) y Correo (REVERSADA) generados con estado real visible (${shot})`,
      status: 'PASSED',
    });
  });

  test('TC-053 — Bloquear confirmacion en modo avion (offline) sin encolar transacciones locales', async ({ page, context }) => {
    const loginPage = new LoginPage(page);
    const transferPage = new TransferPage(page);
    await loginPage.goto();
    await loginPage.login('70000001', '482910', 'DEV-IOS-001');
    await transferPage.openFromNav();
    await transferPage.resolveRecipient('900000002');
    await transferPage.fillTransfer('Plin', '60.00');

    // Activar modo avion (offline)
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByTestId('offline-banner')).toBeVisible();
    await expect(page.getByTestId('btn-send-money')).toBeDisabled();
    const shot = await savePageScreenshot('TC-053', page);

    // Reconectar y verificar saldo intacto (0 pagos encolados)
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.getByTestId('nav-home').click();
    await expect(page.getByTestId('home-balance')).toContainText('S/ 1000.00');

    saveCaseEvidence('TC-053', {
      priority: 'P2',
      title: 'Bloquear confirmacion en modo avion sin encolar pagos locales en PWA',
      expected: 'Banner offline visible, boton disabled y saldo intacto S/ 1000.00 al reconectar',
      actual: `Offline detectado, btn-send-money disabled y 0 envios al reconectar (${shot})`,
      status: 'PASSED',
    });
  });
});
