import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const EVIDENCES_ROOT = join(
  __dirname,
  '..',
  '..',
  '..',
  '01-proyecto',
  '05-etapa-05-ejecucion-defectos-evidencias',
  'evidencias',
);

/** Enmascara tokens, PINs y secretos antes de guardar evidencia (Regla Zero PII / Secretos) */
export function sanitizeEvidence(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer ***')
      .replace(/kp_[0-9a-f-]{36}/gi, 'kp_***');
  }
  if (Array.isArray(value)) return value.map(sanitizeEvidence);
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const lk = k.toLowerCase();
      if (lk.includes('token') || lk.includes('pin') || lk.includes('password') || lk.includes('secret')) {
        out[k] = '***';
      } else {
        out[k] = sanitizeEvidence(v);
      }
    }
    return out;
  }
  return value;
}

export function saveCaseEvidence(
  tcId: string,
  payload: {
    priority: 'P1' | 'P2' | 'P3' | 'P4';
    title: string;
    expected: string;
    actual: string;
    status: 'PASSED' | 'FAILED' | 'BLOCKED';
    requestResponse?: unknown;
    notes?: string;
  },
): string {
  const dir = join(EVIDENCES_ROOT, tcId);
  mkdirSync(dir, { recursive: true });

  if (payload.requestResponse !== undefined) {
    writeFileSync(
      join(dir, 'request_response.json'),
      JSON.stringify(sanitizeEvidence(payload.requestResponse), null, 2) + '\n',
      'utf8',
    );
  }

  const md = [
    `# Evidencia de Ejecucion — ${tcId}`,
    `- **Prioridad RBT:** ${payload.priority}`,
    `- **Titulo:** ${payload.title}`,
    `- **Estado:** ${payload.status}`,
    `- **Timestamp:** ${new Date().toISOString()}`,
    `- **Resultado Esperado:** ${payload.expected}`,
    `- **Resultado Obtenido:** ${payload.actual}`,
    ...(payload.notes ? [`- **Notas:** ${payload.notes}`] : []),
    '',
  ].join('\n');

  writeFileSync(join(dir, 'resumen_evidencia.md'), md, 'utf8');
  return `evidencias/${tcId}/`;
}

export async function savePageScreenshot(tcId: string, page: Page, filename = 'captura_ui.png'): Promise<string> {
  const dir = join(EVIDENCES_ROOT, tcId);
  mkdirSync(dir, { recursive: true });
  const fullPath = join(dir, filename);
  await page.screenshot({ path: fullPath, fullPage: true });
  return `evidencias/${tcId}/${filename}`;
}
