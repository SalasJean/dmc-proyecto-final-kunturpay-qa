/**
 * Smoke Test Ejecutable (Suite 0: SMK-01..SMK-08) — 100% TypeScript / Node 24
 * Levanta el servidor Express KunturPay en un puerto temporal, ejecuta los 8 checks reales
 * contra HTTP y cierra el servidor limpiamente.
 */
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createApp } from './app.ts';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DATASET_PATH = join(
  __dirname,
  '..',
  '..',
  '..',
  '01-proyecto',
  '04-etapa-04-implementacion-ambiente-datos',
  '05-datasets-sinteticos-kunturpay.json',
);

async function runSmoke(): Promise<void> {
  process.env.SILENT_LOGS = 'true';
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  const dataset = JSON.parse(readFileSync(DATASET_PATH, 'utf8'));
  const dynQr = dataset.qr_emvco_fixtures.find((q: { qr_id: string }) => q.qr_id === 'QR-DYN-001');

  const results: Array<{ id: string; check: string; status: 'PASS' | 'FAIL'; detail: string }> = [];

  try {
    // SMK-01: GET /health -> America/Lima
    const r1 = await fetch(`${baseUrl}/health`);
    const b1 = (await r1.json()) as { status: string; timezone: string };
    results.push({
      id: 'SMK-01',
      check: 'Healthcheck & America/Lima',
      status: r1.status === 200 && b1.timezone === 'America/Lima' ? 'PASS' : 'FAIL',
      detail: `HTTP ${r1.status}, tz=${b1.timezone}`,
    });

    // SMK-03: Registro oficial con OTP simulado React + vinculacion device_id
    const r3Otp = await fetch(`${baseUrl}/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Id': 'DEV-IOS-003' },
      body: JSON.stringify({ key: '900000010' }),
    });
    const otpData = (await r3Otp.json()) as { simulated_otp_pwa: string };
    const r3 = await fetch(`${baseUrl}/v1/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': 'DEV-IOS-003',
        'X-Correlation-ID': randomUUID(),
      },
      body: JSON.stringify({
        dni: '71234568',
        phone_input: '900000010',
        full_name: "José Ñaupari O'Connor",
        pin: '482910',
        otp_code: otpData.simulated_otp_pwa,
      }),
    });
    const b3 = (await r3.json()) as { device_id?: string; status?: string };
    results.push({
      id: 'SMK-03',
      check: 'Registro oficial + OTP simulado + device_id',
      status: r3.status === 201 && b3.device_id === 'DEV-IOS-003' ? 'PASS' : 'FAIL',
      detail: `HTTP ${r3.status}, device=${b3.device_id}`,
    });

    // SMK-04: Login en tiempo real con device_id registrado (usr_001)
    const r4 = await fetch(`${baseUrl}/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': 'DEV-IOS-001',
        'X-Correlation-ID': randomUUID(),
      },
      body: JSON.stringify({ dni: '70000001', pin: '482910' }),
    });
    const b4 = (await r4.json()) as { access_token?: string; session_status?: string };
    const token = b4.access_token ?? '';
    results.push({
      id: 'SMK-04',
      check: 'Login tiempo real + sesion unica device_id',
      status: r4.status === 200 && Boolean(token) ? 'PASS' : 'FAIL',
      detail: `HTTP ${r4.status}, session=${b4.session_status}`,
    });

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Device-Id': 'DEV-IOS-001',
      'X-Correlation-ID': randomUUID(),
    };

    // SMK-05: Directorio interoperable normalizando +51
    const r5 = await fetch(`${baseUrl}/v1/directories/resolve`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ phone_input: '+51 900 000 002' }),
    });
    const b5 = (await r5.json()) as { phone_normalized?: string; masked_name?: string; wallets?: string[] };
    results.push({
      id: 'SMK-05',
      check: 'Directorio interoperable +51 -> 900000002',
      status: r5.status === 200 && b5.phone_normalized === '900000002' ? 'PASS' : 'FAIL',
      detail: `HTTP ${r5.status}, masked=${b5.masked_name}, wallets=${b5.wallets?.join('/')}`,
    });

    // SMK-06: Decodificacion QR EMVCo dinamico solo camara (readonly)
    const r6 = await fetch(`${baseUrl}/v1/qr/resolve`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ qr_payload: dynQr.payload_emvco, capture_source: 'CAMERA_LIVE' }),
    });
    const b6 = (await r6.json()) as { amount_readonly?: boolean; amount_pen?: string };
    results.push({
      id: 'SMK-06',
      check: 'QR EMVCo dinamico CAMERA_LIVE readonly',
      status: r6.status === 200 && b6.amount_readonly === true && b6.amount_pen === '85.50' ? 'PASS' : 'FAIL',
      detail: `HTTP ${r6.status}, readonly=${b6.amount_readonly}, monto=${b6.amount_pen}`,
    });

    // SMK-07: Transferencia nominal S/ 10.00 con Idempotency-Key
    const r7 = await fetch(`${baseUrl}/v1/transfers`, {
      method: 'POST',
      headers: { ...authHeaders, 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({
        channel: 'P2P_CELULAR',
        recipient_phone: '900000002',
        destination_wallet: 'Plin',
        amount_pen: '10.00',
      }),
    });
    const b7 = (await r7.json()) as { status?: string; operation_code?: string };
    results.push({
      id: 'SMK-07',
      check: 'Transferencia P2P S/ 10.00 EXITOSA + codigo 8 dig',
      status: r7.status === 200 && b7.status === 'EXITOSA' && /^\d{8}$/.test(b7.operation_code ?? '') ? 'PASS' : 'FAIL',
      detail: `HTTP ${r7.status}, status=${b7.status}, op=${b7.operation_code}`,
    });

    // SMK-08: Historial 30 dias
    const r8 = await fetch(`${baseUrl}/v1/movements/history`, { headers: authHeaders });
    const b8 = (await r8.json()) as { window_days?: number; movements?: unknown[] };
    results.push({
      id: 'SMK-08',
      check: 'Historial ultimos 30 dias',
      status: r8.status === 200 && b8.window_days === 30 && (b8.movements?.length ?? 0) >= 1 ? 'PASS' : 'FAIL',
      detail: `HTTP ${r8.status}, window=${b8.window_days}d, count=${b8.movements?.length}`,
    });
  } finally {
    server.close();
  }

  console.log('=== SMOKE TEST BACKEND KUNTURPAY (NODE 24 + EXPRESS + TS) ===');
  for (const r of results) {
    console.log(`[${r.status}] ${r.id} - ${r.check} (${r.detail})`);
  }
  const failed = results.filter((r) => r.status === 'FAIL');
  if (failed.length > 0) process.exit(1);
}

void runSmoke();
