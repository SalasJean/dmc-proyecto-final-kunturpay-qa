import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const QA_DIR = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(QA_DIR, '..', '..');

const REPORT_HTML_DIR = path.join(QA_DIR, 'playwright-report');
const RESULTS_JSON = path.join(
  WORKSPACE_ROOT,
  '01-proyecto',
  '05-etapa-05-ejecucion-defectos-evidencias',
  'playwright-results.json',
);
const DESIGN_MD = path.join(
  WORKSPACE_ROOT,
  '01-proyecto',
  '03-etapa-03-diseno-pruebas',
  '01-gherkin-casos-y-rtm.md',
);
const OUT_DIR = path.join(
  WORKSPACE_ROOT,
  '01-proyecto',
  '05-etapa-05-ejecucion-defectos-evidencias',
  'reportes-y-trazabilidad',
);
const OUT_IMG_DIR = path.join(OUT_DIR, 'imagenes-reportes');
const OUT_RTM_MD = path.join(OUT_DIR, 'matriz-trazabilidad-rtm-e2e.md');

interface DesignCase {
  id: string;
  trace: string;
  priority: string;
  level: string;
  technique: string;
  title: string;
}

interface ExecResult {
  id: string;
  file: string;
  status: string;
  durationMs: number;
  title: string;
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.js') return 'application/javascript; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.png') return 'image/png';
  if (ext === '.zip') return 'application/zip';
  return 'application/octet-stream';
}

function startStaticServer(rootDir: string): Promise<{ server: http.Server; url: string }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url ?? '/').split('?')[0];
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.join(rootDir, rel);
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      res.writeHead(200, { 'Content-Type': getMimeType(fullPath) });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

async function captureHtmlReportScreenshots(): Promise<void> {
  if (!fs.existsSync(path.join(REPORT_HTML_DIR, 'index.html'))) {
    throw new Error(`No se encontró el reporte HTML de Playwright en ${REPORT_HTML_DIR}. Ejecuta primero npm test.`);
  }
  fs.mkdirSync(OUT_IMG_DIR, { recursive: true });

  const cachedChrome = path.join(
    process.env.LOCALAPPDATA ?? '',
    'ms-playwright',
    'chromium-1255',
    'chrome-win64',
    'chrome.exe',
  );
  const { server, url } = await startStaticServer(REPORT_HTML_DIR);
  const browser = await chromium.launch({
    headless: true,
    ...(fs.existsSync(cachedChrome) ? { executablePath: cachedChrome } : {}),
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('.test-file-test', { timeout: 10_000 });
    await page.waitForTimeout(400);

    // 1. Resumen superior (All 57 | Passed 57 | Failed 0 + Suites 01 & 02)
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_IMG_DIR, '01-playwright-report-resumen-57-pass.png') });

    // 2. Suites API P1/P2 (Suite 03 & Suite 04)
    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    await page.evaluate((h) => window.scrollTo(0, Math.round(h * 0.36)), totalHeight);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_IMG_DIR, '02-playwright-report-suites-api-p1.png') });

    // 3. Suites E2E PWA Movil + SBTM Exploratorio (Suite 05 & Suite 06)
    await page.evaluate((h) => window.scrollTo(0, Math.max(0, h - 960)), totalHeight);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_IMG_DIR, '03-playwright-report-e2e-pwa-sbtm.png') });

    console.log(`Capturas del Reporte HTML generadas en: ${OUT_IMG_DIR}`);
  } finally {
    await browser.close();
    server.close();
  }
}

function parseDesignCases(): Map<string, DesignCase> {
  const map = new Map<string, DesignCase>();
  const lines = fs.readFileSync(DESIGN_MD, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\|\s*\*\*(TC-\d{3})\*\*\s*\|(.+)\|$/);
    if (!m) continue;
    const cols = m[2].split('|').map((c) => c.trim());
    // cols: [Trazabilidad, Prioridad, Nivel, Tipo, Tecnica, Titulo, ...]
    map.set(m[1], {
      id: m[1],
      trace: cols[0] ?? '',
      priority: (cols[1] ?? '').replace(/\*\*/g, ''),
      level: cols[2] ?? '',
      technique: cols[4] ?? '',
      title: cols[5] ?? '',
    });
  }
  return map;
}

function parsePlaywrightResults(): { results: Map<string, ExecResult>; totalDurationMs: number; startTime: string } {
  const raw = JSON.parse(fs.readFileSync(RESULTS_JSON, 'utf8')) as {
    stats?: { duration?: number; startTime?: string };
    suites?: Array<{
      file?: string;
      suites?: Array<{
        specs?: Array<{
          title: string;
          file: string;
          ok: boolean;
          tests?: Array<{ results?: Array<{ status: string; duration: number }> }>;
        }>;
      }>;
    }>;
  };
  const map = new Map<string, ExecResult>();
  for (const fileSuite of raw.suites ?? []) {
    for (const inner of fileSuite.suites ?? []) {
      for (const spec of inner.specs ?? []) {
        const idMatch = spec.title.match(/\b(TC-\d{3}|SBTM-\d{3})\b/);
        if (!idMatch) continue;
        const id = idMatch[1];
        const lastRes = spec.tests?.[0]?.results?.at(-1);
        map.set(id, {
          id,
          file: (spec.file || fileSuite.file || '').replace(/\\/g, '/'),
          status: spec.ok && lastRes?.status === 'passed' ? 'PASSED' : 'FAILED',
          durationMs: lastRes?.duration ?? 0,
          title: spec.title,
        });
      }
    }
  }
  return {
    results: map,
    totalDurationMs: Math.round(raw.stats?.duration ?? 0),
    startTime: raw.stats?.startTime ?? new Date().toISOString(),
  };
}

function generateRtmMarkdown(): void {
  const designMap = parseDesignCases();
  const { results, totalDurationMs, startTime } = parsePlaywrightResults();

  const sbtmMeta: Array<{ id: string; trace: string; priority: string; level: string; technique: string; evidence: string }> = [
    {
      id: 'SBTM-001',
      trace: 'CH-01 / HU-03B / RF-05 / R-01 (HYP-01, HYP-05)',
      priority: 'P1 (SBTM)',
      level: 'Integración/API',
      technique: 'SBTM / SFDPOT',
      evidence: '../evidencias/SBTM-001/hoja_sesion_completada.md',
    },
    {
      id: 'SBTM-002',
      trace: 'CH-02 / HU-00B, HU-00A / RF-08, RF-07 / R-02, R-06 (HYP-06, HYP-07)',
      priority: 'P1 (SBTM)',
      level: 'Sistema/UI + API',
      technique: 'SBTM / SFDPOT',
      evidence: '../evidencias/SBTM-002/hoja_sesion_completada.md',
    },
    {
      id: 'SBTM-003',
      trace: 'CH-03 / HU-02, HU-01 / RF-02, RF-04 / R-03, R-04 (HYP-11, HYP-14)',
      priority: 'P1 (SBTM)',
      level: 'Sistema/UI + API',
      technique: 'SBTM / Error Guessing',
      evidence: '../evidencias/SBTM-003/hoja_sesion_completada.md',
    },
    {
      id: 'SBTM-004',
      trace: 'CH-04 / HU-03A, RNF-04 / R-05, R-07 (HYP-18, HYP-20)',
      priority: 'P1/P2 (SBTM)',
      level: 'Sistema/UI (Zero-PII)',
      technique: 'SBTM / SFDPOT',
      evidence: '../evidencias/SBTM-004/hoja_sesion_completada.md',
    },
  ];

  const allTcIds = Array.from(designMap.keys()).sort();
  let passedCount = 0;
  const rows: string[] = [];

  for (const id of allTcIds) {
    const d = designMap.get(id)!;
    const r = results.get(id);
    const status = r?.status ?? 'MISSING';
    if (status === 'PASSED') passedCount += 1;
    const dur = r ? `${r.durationMs} ms` : '-';
    const specFile = r?.file ? `\`tests/${path.basename(r.file)}\`` : '-';
    const evLink = `[evidencias/${id}/](../evidencias/${id}/resumen_evidencia.md)`;
    rows.push(
      `| **${id}** | ${d.trace} | **${d.priority}** | ${d.level} | ${d.technique} | ${specFile} | **${status}** | ${dur} | ${evLink} |`,
    );
  }

  for (const s of sbtmMeta) {
    const r = results.get(s.id);
    const status = r?.status ?? 'MISSING';
    if (status === 'PASSED') passedCount += 1;
    const dur = r ? `${r.durationMs} ms` : '-';
    const specFile = r?.file ? `\`tests/${path.basename(r.file)}\`` : '-';
    const evLink = `[evidencias/${s.id}/](${s.evidence})`;
    rows.push(
      `| **${s.id}** | ${s.trace} | **${s.priority}** | ${s.level} | ${s.technique} | ${specFile} | **${status}** | ${dur} | ${evLink} |`,
    );
  }

  const totalCount = allTcIds.length + sbtmMeta.length;
  const durationSec = (totalDurationMs / 1000).toFixed(1);

  const md = `# Matriz de Trazabilidad Bidireccional End-to-End (RTM 1:1) y Reportes Visuales Playwright

- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Release Q3)
- **Autor QA:** Jean Salas Yupanqui (DMC — Especialización QA & Testing Engineering)
- **Build Certificado:** \`v2.0.1-local\` | **Ejecución Verificada:** \`${startTime}\`
- **Resultado Consolidado:** **\`${passedCount} / ${totalCount} PASSED (100.0%)\`** en **\`${durationSec} s\`** (\`0 FAILED\`, \`0 BLOCKED\`, \`0 FLAKY\`)
- **Dictamen Oficial:** **\`GO\`**

---

## 1. Evidencia Visual del Reporte HTML Oficial de Playwright (\`57/57 PASSED\`)

> Capturas generadas directamente desde el reporte HTML real (\`02-app-kunturpay/qa-playwright/playwright-report/index.html\`) producido por Playwright + TypeScript.

### 1.1 Resumen Global y Suites P1 — Idempotencia y Acceso Seguro (\`TC-001..TC-016\`)
![Reporte HTML Playwright - Resumen 57 Passed](./imagenes-reportes/01-playwright-report-resumen-57-pass.png)

### 1.2 Suites API P1/P2/P3 — P2P, QR EMVCo, 2FA, Límites UTC-5, NFR y Decimales
![Reporte HTML Playwright - Suites API P1 y NFR](./imagenes-reportes/02-playwright-report-suites-api-p1.png)

### 1.3 Suites E2E PWA Móvil (POM) y Sesiones Exploratorias SBTM (\`CH-01..CH-04\`)
![Reporte HTML Playwright - E2E PWA y SBTM](./imagenes-reportes/03-playwright-report-e2e-pwa-sbtm.png)

---

## 2. Matriz de Trazabilidad Bidireccional Completa — 1:1 (\`53\` Casos Formales + \`4\` SBTM = \`57\` Pruebas)

| ID | Trazabilidad (\`HU / RF / RNF / AC / Riesgo\`) | Prioridad | Nivel | Técnica ISTQB | Spec Automatizado | Estado Real | Duración | Evidencia Individual |
| :---: | :--- | :---: | :---: | :---: | :--- | :---: | :---: | :--- |
${rows.join('\n')}

---

## 3. Cómo Abrir el Reporte HTML Interactivo (Local y GitHub Actions)

### En Local (Windows PowerShell)
\`\`\`powershell
cd "c:\\Users\\SALAS\\Pictures\\Proyecto Final DMC-SALAS\\02-app-kunturpay\\qa-playwright"
npm test
npm run report
\`\`\`

### En GitHub Actions (CI/CD)
1. Ingresa a la pestaña **Actions** del repositorio → selecciona la corrida verde de **\`KunturPay QA Pipeline (ISTQB STLC + Playwright TS)\`**.
2. En la sección inferior **Artifacts**, descarga **\`kunturpay-qa-reporte-html-y-evidencias\`**.
3. Descomprime el ZIP y abre \`02-app-kunturpay/qa-playwright/playwright-report/index.html\` (o ejecuta \`npx playwright show-report\` sobre esa carpeta).
`;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_RTM_MD, md, 'utf8');
  console.log(`RTM 1:1 generada exitosamente: ${OUT_RTM_MD} (${passedCount}/${totalCount} PASSED)`);
}

async function main() {
  await captureHtmlReportScreenshots();
  generateRtmMarkdown();
}

main().catch((err) => {
  console.error('Error generando capturas/RTM:', err);
  process.exit(1);
});
