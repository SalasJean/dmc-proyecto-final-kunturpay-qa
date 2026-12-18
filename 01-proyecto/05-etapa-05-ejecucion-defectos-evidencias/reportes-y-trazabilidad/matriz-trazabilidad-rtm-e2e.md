# Matriz de Trazabilidad Bidireccional End-to-End (RTM 1:1) y Reportes Visuales Playwright

- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Release Q3)
- **Autor QA:** Jean Salas Yupanqui (DMC — Especialización QA & Testing Engineering)
- **Build Certificado:** `v2.0.1-local` | **Ejecución Verificada:** `2026-12-18T00:02:09.597Z`
- **Resultado Consolidado:** **`57 / 57 PASSED (100.0%)`** en **`41.1 s`** (`0 FAILED`, `0 BLOCKED`, `0 FLAKY`)
- **Dictamen Oficial:** **`GO`**

---

## 1. Evidencia Visual del Reporte HTML Oficial de Playwright (`57/57 PASSED`)

> Capturas generadas directamente desde el reporte HTML real (`02-app-kunturpay/qa-playwright/playwright-report/index.html`) producido por Playwright + TypeScript.

### 1.1 Resumen Global y Suites P1 — Idempotencia y Acceso Seguro (`TC-001..TC-016`)
![Reporte HTML Playwright - Resumen 57 Passed](./imagenes-reportes/01-playwright-report-resumen-57-pass.png)

### 1.2 Suites API P1/P2/P3 — P2P, QR EMVCo, 2FA, Límites UTC-5, NFR y Decimales
![Reporte HTML Playwright - Suites API P1 y NFR](./imagenes-reportes/02-playwright-report-suites-api-p1.png)

### 1.3 Suites E2E PWA Móvil (POM) y Sesiones Exploratorias SBTM (`CH-01..CH-04`)
![Reporte HTML Playwright - E2E PWA y SBTM](./imagenes-reportes/03-playwright-report-e2e-pwa-sbtm.png)

---

## 2. Matriz de Trazabilidad Bidireccional Completa — 1:1 (`53` Casos Formales + `4` SBTM = `57` Pruebas)

| ID | Trazabilidad (`HU / RF / RNF / AC / Riesgo`) | Prioridad | Nivel | Técnica ISTQB | Spec Automatizado | Estado Real | Duración | Evidencia Individual |
| :---: | :--- | :---: | :---: | :---: | :--- | :---: | :---: | :--- |
| **TC-001** | HU-03B / RF-05 / AC-12 / R-01 | **P1** | Integración/API | Transición de Estados | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 108 ms | [evidencias/TC-001/](../evidencias/TC-001/resumen_evidencia.md) |
| **TC-002** | HU-03B / RF-05 / AC-12 / R-01 / EC-04 | **P1** | Integración/API | Caso de Uso/E2E | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 94 ms | [evidencias/TC-002/](../evidencias/TC-002/resumen_evidencia.md) |
| **TC-003** | HU-03B / RF-05 / AC-13 / R-01 / EC-10 | **P1** | Integración/API | Transición de Estados | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 59 ms | [evidencias/TC-003/](../evidencias/TC-003/resumen_evidencia.md) |
| **TC-004** | HU-03B / RF-05 / AC-13 / R-01 | **P1** | Integración/API | Transición de Estados | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 80 ms | [evidencias/TC-004/](../evidencias/TC-004/resumen_evidencia.md) |
| **TC-005** | HU-03B / RF-05 / AC-13 / R-01 | **P1** | Integración/API | BVA-3pt | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 94 ms | [evidencias/TC-005/](../evidencias/TC-005/resumen_evidencia.md) |
| **TC-006** | HU-03B / RF-05 / AC-12 / R-01 / ALT-05 | **P1** | Sistema/UI | Caso de Uso/E2E | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 3788 ms | [evidencias/TC-006/](../evidencias/TC-006/resumen_evidencia.md) |
| **TC-007** | HU-03B / RF-05 / AC-13 / R-01 | **P1** | Integración/API | Transición de Estados | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 86 ms | [evidencias/TC-007/](../evidencias/TC-007/resumen_evidencia.md) |
| **TC-008** | HU-03B / RF-05 / AC-13 / R-01 / ALT-02 | **P1** | Integración/API | Transición de Estados | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 54 ms | [evidencias/TC-008/](../evidencias/TC-008/resumen_evidencia.md) |
| **TC-009** | HU-00B / RF-08 / AC-03 / R-02 | **P1** | Sistema/UI | Tabla de Decisión | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1404 ms | [evidencias/TC-009/](../evidencias/TC-009/resumen_evidencia.md) |
| **TC-010** | HU-00B / RF-08 / AC-03 / R-02 | **P1** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1104 ms | [evidencias/TC-010/](../evidencias/TC-010/resumen_evidencia.md) |
| **TC-011** | HU-00B / RF-08 / AC-03 / R-02 / EC-17 | **P1** | Sistema/UI | BVA-3pt | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 840 ms | [evidencias/TC-011/](../evidencias/TC-011/resumen_evidencia.md) |
| **TC-012** | HU-00B / RF-08 / AC-04 / R-02 | **P1** | Integración/API | Tabla de Decisión | `tests/02-api-p1-acceso-seguro.spec.ts` | **PASSED** | 71 ms | [evidencias/TC-012/](../evidencias/TC-012/resumen_evidencia.md) |
| **TC-013** | HU-00B / RF-08 / AC-04 / R-02 / EC-16 | **P1** | Integración/API | Caso de Uso/E2E | `tests/02-api-p1-acceso-seguro.spec.ts` | **PASSED** | 44 ms | [evidencias/TC-013/](../evidencias/TC-013/resumen_evidencia.md) |
| **TC-014** | HU-00B / RF-08 / AC-05 / R-02 | **P1** | Integración/API | BVA-3pt | `tests/02-api-p1-acceso-seguro.spec.ts` | **PASSED** | 68 ms | [evidencias/TC-014/](../evidencias/TC-014/resumen_evidencia.md) |
| **TC-015** | HU-00B / RF-08 / AC-05 / R-02 / EC-17 | **P1** | Integración/API | BVA-3pt | `tests/02-api-p1-acceso-seguro.spec.ts` | **PASSED** | 100 ms | [evidencias/TC-015/](../evidencias/TC-015/resumen_evidencia.md) |
| **TC-016** | HU-00B / RF-08 / AC-04 / R-02 / EC-17 | **P1** | Integración/API | EP | `tests/02-api-p1-acceso-seguro.spec.ts` | **PASSED** | 66 ms | [evidencias/TC-016/](../evidencias/TC-016/resumen_evidencia.md) |
| **TC-017** | HU-02 / RF-02 / AC-08 / R-03 | **P1** | Sistema/UI | Tabla de Decisión | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 3128 ms | [evidencias/TC-017/](../evidencias/TC-017/resumen_evidencia.md) |
| **TC-018** | HU-02 / RF-02 / AC-08 / R-03 | **P1** | Sistema/UI | Tabla de Decisión | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1566 ms | [evidencias/TC-018/](../evidencias/TC-018/resumen_evidencia.md) |
| **TC-019** | HU-02 / RF-02 / AC-08 / R-03 | **P1** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1301 ms | [evidencias/TC-019/](../evidencias/TC-019/resumen_evidencia.md) |
| **TC-020** | HU-02 / RF-04 / AC-09 / R-03 / EC-02 | **P1** | Sistema/UI | BVA-3pt | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1764 ms | [evidencias/TC-020/](../evidencias/TC-020/resumen_evidencia.md) |
| **TC-021** | HU-02 / RF-04 / AC-09 / R-03 / EC-07 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 115 ms | [evidencias/TC-021/](../evidencias/TC-021/resumen_evidencia.md) |
| **TC-022** | HU-02 / RF-04 / AC-09 / R-03 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 70 ms | [evidencias/TC-022/](../evidencias/TC-022/resumen_evidencia.md) |
| **TC-023** | HU-02 / RF-02 / AC-09 / R-03 / EC-09 | **P1** | Integración/API | EP | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 50 ms | [evidencias/TC-023/](../evidencias/TC-023/resumen_evidencia.md) |
| **TC-024** | HU-02 / RF-02 / AC-09 / R-03 / EC-12 | **P1** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1622 ms | [evidencias/TC-024/](../evidencias/TC-024/resumen_evidencia.md) |
| **TC-025** | HU-01 / RF-01 / AC-06 / R-04 | **P1** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1395 ms | [evidencias/TC-025/](../evidencias/TC-025/resumen_evidencia.md) |
| **TC-026** | HU-01 / RF-01 / AC-06 / R-04 / EC-08 | **P1** | Integración/API | EP | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 94 ms | [evidencias/TC-026/](../evidencias/TC-026/resumen_evidencia.md) |
| **TC-027** | HU-01 / RF-03 / AC-07 / R-04 / EC-01 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 81 ms | [evidencias/TC-027/](../evidencias/TC-027/resumen_evidencia.md) |
| **TC-028** | HU-01 / RF-03 / AC-07 / R-04 / EC-01 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 73 ms | [evidencias/TC-028/](../evidencias/TC-028/resumen_evidencia.md) |
| **TC-029** | HU-01 / RF-03 / AC-07 / R-04 / EC-03 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 68 ms | [evidencias/TC-029/](../evidencias/TC-029/resumen_evidencia.md) |
| **TC-030** | HU-01 / RF-04 / AC-07 / R-04 / EC-02 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 81 ms | [evidencias/TC-030/](../evidencias/TC-030/resumen_evidencia.md) |
| **TC-031** | HU-01 / RF-04 / AC-07 / R-04 / EC-13 | **P1** | Integración/API | EP | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 52 ms | [evidencias/TC-031/](../evidencias/TC-031/resumen_evidencia.md) |
| **TC-032** | HU-03A / RF-03 / AC-10 / R-05 / EC-03 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 58 ms | [evidencias/TC-032/](../evidencias/TC-032/resumen_evidencia.md) |
| **TC-033** | HU-03A / RF-03 / AC-10 / R-05 | **P1** | Integración/API | Transición de Estados | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 69 ms | [evidencias/TC-033/](../evidencias/TC-033/resumen_evidencia.md) |
| **TC-034** | HU-03A / RF-03 / AC-10 / R-05 / EC-06 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 161 ms | [evidencias/TC-034/](../evidencias/TC-034/resumen_evidencia.md) |
| **TC-035** | HU-03A / RF-03 / AC-11 / R-05 | **P1** | Integración/API | BVA-3pt | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 414 ms | [evidencias/TC-035/](../evidencias/TC-035/resumen_evidencia.md) |
| **TC-036** | HU-03A / RF-03 / AC-10 / R-05 / EC-05 | **P1** | Integración/API | Caso de Uso/E2E | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 77 ms | [evidencias/TC-036/](../evidencias/TC-036/resumen_evidencia.md) |
| **TC-037** | HU-00A / RF-07 / AC-01 / R-06 | **P2** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1058 ms | [evidencias/TC-037/](../evidencias/TC-037/resumen_evidencia.md) |
| **TC-038** | HU-00A / RF-07 / AC-02 / R-06 / EC-14 | **P2** | Integración/API | BVA-2pt | `tests/04-api-p2-p3-registro-nfr.spec.ts` | **PASSED** | 68 ms | [evidencias/TC-038/](../evidencias/TC-038/resumen_evidencia.md) |
| **TC-039** | HU-00A / RF-07 / AC-02 / R-06 / EC-15 | **P2** | Integración/API | EP | `tests/04-api-p2-p3-registro-nfr.spec.ts` | **PASSED** | 43 ms | [evidencias/TC-039/](../evidencias/TC-039/resumen_evidencia.md) |
| **TC-040** | HU-00A / RF-07 / AC-01 / R-06 / EC-15 | **P2** | Sistema/UI | BVA-2pt | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1163 ms | [evidencias/TC-040/](../evidencias/TC-040/resumen_evidencia.md) |
| **TC-041** | RNF-01 / RF-05 / RF-08 / R-07 | **P2** | Integración/API | Caso de Uso/E2E | `tests/04-api-p2-p3-registro-nfr.spec.ts` | **PASSED** | 356 ms | [evidencias/TC-041/](../evidencias/TC-041/resumen_evidencia.md) |
| **TC-042** | RNF-04 / RF-02 / RF-08 / R-07 | **P2** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1558 ms | [evidencias/TC-042/](../evidencias/TC-042/resumen_evidencia.md) |
| **TC-043** | HU-03C / RF-06 / AC-14 / R-08 | **P3** | Sistema/UI | BVA-2pt | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1235 ms | [evidencias/TC-043/](../evidencias/TC-043/resumen_evidencia.md) |
| **TC-044** | HU-03C / RF-06 / AC-14 / R-08 / ALT-06 | **P3** | Integración/API | Caso de Uso/E2E | `tests/04-api-p2-p3-registro-nfr.spec.ts` | **PASSED** | 68 ms | [evidencias/TC-044/](../evidencias/TC-044/resumen_evidencia.md) |
| **TC-045** | HU-01 / RF-01 / AC-06 / R-09 / ALT-01 | **P3** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1221 ms | [evidencias/TC-045/](../evidencias/TC-045/resumen_evidencia.md) |
| **TC-046** | HU-02 / RF-02 / AC-08 / R-09 / ALT-03 | **P3** | Sistema/UI | EP | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1344 ms | [evidencias/TC-046/](../evidencias/TC-046/resumen_evidencia.md) |
| **TC-047** | HU-03C / RF-06 / AC-14 / R-10 | **P4** | Sistema/UI | Caso de Uso/E2E | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1465 ms | [evidencias/TC-047/](../evidencias/TC-047/resumen_evidencia.md) |
| **TC-048** | HU-03B / RF-05 / AC-12 / R-01 / COND-17 | **P1** | Integración/API | EP | `tests/01-api-p1-idempotencia-estados.spec.ts` | **PASSED** | 64 ms | [evidencias/TC-048/](../evidencias/TC-048/resumen_evidencia.md) |
| **TC-049** | HU-02 / RF-02 / AC-08 / R-03 / COND-12 | **P1** | Integración/API | Transición de Estados | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 66 ms | [evidencias/TC-049/](../evidencias/TC-049/resumen_evidencia.md) |
| **TC-050** | HU-01, HU-03C / RF-01, RF-06 / R-04 / COND-07 | **P1** | Integración/API | EP | `tests/03-api-p1-p2p-qr-limites.spec.ts` | **PASSED** | 119 ms | [evidencias/TC-050/](../evidencias/TC-050/resumen_evidencia.md) |
| **TC-051** | HU-01 / RF-03 / AC-07 / R-04 / COND-08 | **P2** | Integración/API | EP | `tests/04-api-p2-p3-registro-nfr.spec.ts` | **PASSED** | 90 ms | [evidencias/TC-051/](../evidencias/TC-051/resumen_evidencia.md) |
| **TC-052** | HU-03B / RF-05 / AC-13 / R-07 / COND-18 | **P2** | Integración/API | BVA-2pt / Pairwise | `tests/04-api-p2-p3-registro-nfr.spec.ts` | **PASSED** | 3352 ms | [evidencias/TC-052/](../evidencias/TC-052/resumen_evidencia.md) |
| **TC-053** | HU-03B / RF-05 / RNF-02 / R-07 / COND-19 | **P2** | Sistema/UI | Caso de Uso/E2E | `tests/05-e2e-pwa-mobile-pom.spec.ts` | **PASSED** | 1508 ms | [evidencias/TC-053/](../evidencias/TC-053/resumen_evidencia.md) |
| **SBTM-001** | CH-01 / HU-03B / RF-05 / R-01 (HYP-01, HYP-05) | **P1 (SBTM)** | Integración/API | SBTM / SFDPOT | `tests/06-sbtm-exploratory-probes.spec.ts` | **PASSED** | 53 ms | [evidencias/SBTM-001/](../evidencias/SBTM-001/hoja_sesion_completada.md) |
| **SBTM-002** | CH-02 / HU-00B, HU-00A / RF-08, RF-07 / R-02, R-06 (HYP-06, HYP-07) | **P1 (SBTM)** | Sistema/UI + API | SBTM / SFDPOT | `tests/06-sbtm-exploratory-probes.spec.ts` | **PASSED** | 790 ms | [evidencias/SBTM-002/](../evidencias/SBTM-002/hoja_sesion_completada.md) |
| **SBTM-003** | CH-03 / HU-02, HU-01 / RF-02, RF-04 / R-03, R-04 (HYP-11, HYP-14) | **P1 (SBTM)** | Sistema/UI + API | SBTM / Error Guessing | `tests/06-sbtm-exploratory-probes.spec.ts` | **PASSED** | 1519 ms | [evidencias/SBTM-003/](../evidencias/SBTM-003/hoja_sesion_completada.md) |
| **SBTM-004** | CH-04 / HU-03A, RNF-04 / R-05, R-07 (HYP-18, HYP-20) | **P1/P2 (SBTM)** | Sistema/UI (Zero-PII) | SBTM / SFDPOT | `tests/06-sbtm-exploratory-probes.spec.ts` | **PASSED** | 1444 ms | [evidencias/SBTM-004/](../evidencias/SBTM-004/hoja_sesion_completada.md) |

---

## 3. Cómo Abrir el Reporte HTML Interactivo (Local y GitHub Actions)

### En Local (Windows PowerShell)
```powershell
cd "c:\Users\SALAS\Pictures\Proyecto Final DMC-SALAS\02-app-kunturpay\qa-playwright"
npm test
npm run report
```

### En GitHub Actions (CI/CD)
1. Ingresa a la pestaña **Actions** del repositorio → selecciona la corrida verde de **`KunturPay QA Pipeline (ISTQB STLC + Playwright TS)`**.
2. En la sección inferior **Artifacts**, descarga **`kunturpay-qa-reporte-html-y-evidencias`**.
3. Descomprime el ZIP y abre `02-app-kunturpay/qa-playwright/playwright-report/index.html` (o ejecuta `npx playwright show-report` sobre esa carpeta).
