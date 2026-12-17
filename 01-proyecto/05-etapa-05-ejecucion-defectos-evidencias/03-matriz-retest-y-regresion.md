# Matriz de Confirmación (*Re-testing*) y Pruebas de Regresión (Etapa 05)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Fecha:** 2026-12-16
- **Build Original:** `v2.0.0-local` | **Build Corregida:** `v2.0.1-local`

---

## 1. Pruebas de Confirmación (*Re-testing* de Defectos Corregidos)

| ID Defecto | Caso Base | Prioridad | Build Original | Build Corregida | Resultado Retest (Ronda 2) | Nuevo Estado Defecto | Evidencia Ronda 1 → Ronda 2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **DEF-001** | `TC-021` | **P1** | `v2.0.0-local` (FAILED) | `v2.0.1-local` | **PASSED** (`59s=200`, `60s=200`, `61s=401`) | **Cerrado** | `evidencias/TC-021/ronda1_failed.md` → `resumen_evidencia.md` |
| **DEF-002** | `TC-005` | **P1** | `v2.0.0-local` (FAILED) | `v2.0.1-local` | **PASSED** (`14:59=PEND`, `15:00=REV`, saldo `1000.00`) | **Cerrado** | `evidencias/TC-005/ronda1_failed.md` → `resumen_evidencia.md` |

---

## 2. Pruebas de Regresión Completa (TIA + Suite Completa en Ronda 2)

| Suite / Módulo Impactado | Casos / Sesiones Ejecutados | Build | PASSED | FAILED | Nuevos Defectos Introducidos | Evidencia |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Suite 01 — Idempotencia y Estados (`R-01`)** | `TC-001..005, TC-007, TC-008, TC-048` (8) | `v2.0.1-local` | **8** | 0 | Ninguno | `evidencias/TC-001..008, TC-048/` |
| **Suite 02 — Acceso Seguro y `device_id` (`R-02`)** | `TC-012..016` (5) | `v2.0.1-local` | **5** | 0 | Ninguno | `evidencias/TC-012..016/` |
| **Suite 03 — P2P, QR EMVCo, 2FA, Límites (`R-03..05`)** | `TC-021..023, TC-026..036, TC-049, TC-050` (16) | `v2.0.1-local` | **16** | 0 | Ninguno | `evidencias/TC-021..036, TC-049..050/` |
| **Suite 04 — Registro API, NFR, Decimales (`R-06..08`)** | `TC-038, TC-039, TC-041, TC-044, TC-051, TC-052` (6) | `v2.0.1-local` | **6** | 0 | Ninguno | `evidencias/TC-038..041, TC-044, TC-051..052/` |
| **Suite 05 — E2E PWA Móvil POM (Chromium)** | `TC-006, 009..011, 017..020, 024..025, 037, 040, 042..043, 045..047, 053` (18) | `v2.0.1-local` | **18** | 0 | Ninguno | `evidencias/TC-XXX/captura_ui.png` |
| **Suite 06 — Exploratorio SBTM (`CH-01..04`)** | `SBTM-001..SBTM-004` (4) | `v2.0.1-local` | **4** | 0 | Ninguno | `evidencias/SBTM-001..004/` |
| **TOTAL REGRESIÓN RONDA 2** | **53 casos + 4 sesiones SBTM = 57 pruebas** | `v2.0.1-local` | **57** | **0** | **0 regresiones** | `playwright-results.json` (47.6s) |
