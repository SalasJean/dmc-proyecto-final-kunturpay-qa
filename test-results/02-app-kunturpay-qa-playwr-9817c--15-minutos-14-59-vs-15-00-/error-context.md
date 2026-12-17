# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-app-kunturpay\qa-playwright\tests\01-api-p1-idempotencia-estados.spec.ts >> Suite 01 — R-01 (P1): Idempotencia, Maquina de Estados, Timeout CCE y Compensacion >> TC-005 — BVA 3-pt reversa automatica en frontera exacta de 15 minutos (14:59 vs 15:00)
- Location: 02-app-kunturpay\qa-playwright\tests\01-api-p1-idempotencia-estados.spec.ts:123:3

# Error details

```
Error: apiRequestContext.post: connect ECONNREFUSED 127.0.0.1:54321
Call log:
  - → POST http://127.0.0.1:54321/qa/reset
    - user-agent: Playwright/1.66.0 (x64; windows 10.0) node/24.22
    - accept: */*
    - accept-encoding: gzip,deflate,br

```

# Test source

```ts
  1  | import { randomUUID } from 'node:crypto';
  2  | import { readFileSync } from 'node:fs';
  3  | import { join, dirname } from 'node:path';
  4  | import { fileURLToPath } from 'node:url';
  5  | import type { APIRequestContext } from '@playwright/test';
  6  | 
  7  | const __filename = fileURLToPath(import.meta.url);
  8  | const __dirname = dirname(__filename);
  9  | 
  10 | export const API_URL = process.env.API_URL ?? 'http://127.0.0.1:54321';
  11 | 
  12 | const DATASET_PATH = join(
  13 |   __dirname,
  14 |   '..',
  15 |   '..',
  16 |   '..',
  17 |   '01-proyecto',
  18 |   '04-etapa-04-implementacion-ambiente-datos',
  19 |   '05-datasets-sinteticos-kunturpay.json',
  20 | );
  21 | 
  22 | const NFR_PATH = join(
  23 |   __dirname,
  24 |   '..',
  25 |   '..',
  26 |   '..',
  27 |   '01-proyecto',
  28 |   '04-etapa-04-implementacion-ambiente-datos',
  29 |   '07-lote-carga-nfr-1000-tx.json',
  30 | );
  31 | 
  32 | export const DATASET = JSON.parse(readFileSync(DATASET_PATH, 'utf8'));
  33 | export const NFR_BATCH = JSON.parse(readFileSync(NFR_PATH, 'utf8'));
  34 | 
  35 | export function getQrFixture(qrId: string): { qr_id: string; payload_emvco: string; monto_pen: string | null } {
  36 |   const q = DATASET.qr_emvco_fixtures.find((x: { qr_id: string }) => x.qr_id === qrId);
  37 |   if (!q) throw new Error(`QR fixture not found: ${qrId}`);
  38 |   return q;
  39 | }
  40 | 
  41 | export async function qaReset(request: APIRequestContext): Promise<void> {
> 42 |   const res = await request.post(`${API_URL}/qa/reset`);
     |                             ^ Error: apiRequestContext.post: connect ECONNREFUSED 127.0.0.1:54321
  43 |   if (!res.ok()) throw new Error(`QA reset failed: ${res.status()}`);
  44 | }
  45 | 
  46 | export async function qaClock(
  47 |   request: APIRequestContext,
  48 |   body: { set_iso?: string; advance_seconds?: number; reset?: boolean },
  49 | ): Promise<{ server_time_utc5: string }> {
  50 |   const res = await request.post(`${API_URL}/qa/clock`, { data: body });
  51 |   return (await res.json()) as { server_time_utc5: string };
  52 | }
  53 | 
  54 | export async function apiLogin(
  55 |   request: APIRequestContext,
  56 |   dni = '70000001',
  57 |   pin = '482910',
  58 |   deviceId = 'DEV-IOS-001',
  59 | ): Promise<{ status: number; body: Record<string, any> }> {
  60 |   const res = await request.post(`${API_URL}/v1/auth/login`, {
  61 |     headers: {
  62 |       'X-Device-Id': deviceId,
  63 |       'X-Correlation-ID': randomUUID(),
  64 |     },
  65 |     data: { dni, pin },
  66 |   });
  67 |   return { status: res.status(), body: (await res.json()) as Record<string, any> };
  68 | }
  69 | 
  70 | export function authHeaders(token: string, deviceId = 'DEV-IOS-001', extra?: Record<string, string>) {
  71 |   return {
  72 |     Authorization: `Bearer ${token}`,
  73 |     'X-Device-Id': deviceId,
  74 |     'X-Correlation-ID': randomUUID(),
  75 |     ...extra,
  76 |   };
  77 | }
  78 | 
```