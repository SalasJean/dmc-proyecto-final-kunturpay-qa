import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { APIRequestContext } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const API_URL = process.env.API_URL ?? 'http://127.0.0.1:54321';

const DATASET_PATH = join(
  __dirname,
  '..',
  '..',
  '..',
  '01-proyecto',
  '04-etapa-04-implementacion-ambiente-datos',
  '05-datasets-sinteticos-kunturpay.json',
);

const NFR_PATH = join(
  __dirname,
  '..',
  '..',
  '..',
  '01-proyecto',
  '04-etapa-04-implementacion-ambiente-datos',
  '07-lote-carga-nfr-1000-tx.json',
);

export const DATASET = JSON.parse(readFileSync(DATASET_PATH, 'utf8'));
export const NFR_BATCH = JSON.parse(readFileSync(NFR_PATH, 'utf8'));

export function getQrFixture(qrId: string): { qr_id: string; payload_emvco: string; monto_pen: string | null } {
  const q = DATASET.qr_emvco_fixtures.find((x: { qr_id: string }) => x.qr_id === qrId);
  if (!q) throw new Error(`QR fixture not found: ${qrId}`);
  return q;
}

export async function qaReset(request: APIRequestContext): Promise<void> {
  const res = await request.post(`${API_URL}/qa/reset`);
  if (!res.ok()) throw new Error(`QA reset failed: ${res.status()}`);
}

export async function qaClock(
  request: APIRequestContext,
  body: { set_iso?: string; advance_seconds?: number; reset?: boolean },
): Promise<{ server_time_utc5: string }> {
  const res = await request.post(`${API_URL}/qa/clock`, { data: body });
  return (await res.json()) as { server_time_utc5: string };
}

export async function apiLogin(
  request: APIRequestContext,
  dni = '70000001',
  pin = '482910',
  deviceId = 'DEV-IOS-001',
): Promise<{ status: number; body: Record<string, any> }> {
  const res = await request.post(`${API_URL}/v1/auth/login`, {
    headers: {
      'X-Device-Id': deviceId,
      'X-Correlation-ID': randomUUID(),
    },
    data: { dni, pin },
  });
  return { status: res.status(), body: (await res.json()) as Record<string, any> };
}

export function authHeaders(token: string, deviceId = 'DEV-IOS-001', extra?: Record<string, string>) {
  return {
    Authorization: `Bearer ${token}`,
    'X-Device-Id': deviceId,
    'X-Correlation-ID': randomUUID(),
    ...extra,
  };
}
