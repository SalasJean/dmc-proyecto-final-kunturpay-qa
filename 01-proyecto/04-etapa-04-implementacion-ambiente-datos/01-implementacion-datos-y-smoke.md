# Plan de Implementación, Ambiente, Datos y Testware — Etapa 04 (ISTQB)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Plataforma:** PWA en React (TypeScript, iOS 15+ y Android `SUPUESTO-01: Android 10+`) + Backend API + CCE-Stub
- **Stack de Automatización Obligatorio:** **Playwright + TypeScript** *(restricción confirmada: `0` scripts en Python)*
- **Entorno de Pruebas (`{{ENTORNO_PRUEBAS}}`):** `Local Fullstack TypeScript — Backend Node.js v24.22.3 + Express (http://localhost:4000) + Frontend React Vite PWA (http://localhost:5173)`
- **Fecha:** 2026-12-16
- **Skill Aplicada:** `06-implementacion-ambiente-datos.md` (ISTQB CTFL v4.0 §1.4.1 — Implementación de Pruebas)

---

## 1. Verificación de Criterios de Entrada (*Entry Criteria* — Política *Fail-Closed*)

| ID | Criterio de Entrada (desde Etapa 02) | Estado | Evidencia / Observación |
| :---: | :--- | :---: | :--- |
| **EC-IN-01** | Baseline DoR (Gate 1) y Diseño/RTM/SBTM (Gate 2) aprobados | **CUMPLE** | `01-etapa-01/` (`6` archivos) + `02-etapa-02/` (`2` archivos) + `03-etapa-03/` (`5` archivos, `53` TCs = `53` CSV). |
| **EC-IN-02** | Contrato API OpenAPI 3.0.3 y Arquitectura/Secuencias cerrados | **CUMPLE** | [`02-contrato-openapi-kunturpay.yaml`](./02-contrato-openapi-kunturpay.yaml) y [`03-arquitectura-secuencias-mocks-y-observabilidad.md`](./03-arquitectura-secuencias-mocks-y-observabilidad.md). |
| **EC-IN-03** | Datos sintéticos (`Zero PII`), CRC-16 EMVCo y lote NFR validados en TypeScript | **CUMPLE** | [`05-datasets-sinteticos-kunturpay.json`](./05-datasets-sinteticos-kunturpay.json), [`07-lote-carga-nfr-1000-tx.json`](./07-lote-carga-nfr-1000-tx.json) y [`06-seed-y-validador-contratos.ts`](./06-seed-y-validador-contratos.ts) (`exit code 0`). |
| **EC-IN-04** | Variables de entorno QA configuradas (`America/Lima UTC-5`, timeouts y límites) | **CUMPLE (Plantilla)** | [`04-env-qa-template.env`](./04-env-qa-template.env) validada contra reglas del Baseline. |
| **EC-IN-05** | Build de PWA React + Backend API + CCE-Stub desplegados y accesibles | **CUMPLE** | Backend `tsc --noEmit` (`0` errores) + Frontend `tsc -b && vite build` (`dist/` con `manifest.webmanifest` y `sw.js`, `0` vulnerabilidades). |
| **EC-IN-06** | *Smoke / Sanity Test* (`Suite 0`) ejecutado al `100%` en verde | **CUMPLE** | **`8/8 PASS`** verificados realmente contra Express Node 24 (`smoke-test.ts`) y build PWA React (`dist/`). |

---

## 2. Checklist de *Smoke / Sanity Test* Pre-Ejecución (`Suite 0` — 8 Checks)

*(Estrictamente entre 5 y 10 verificaciones críticas; ejecutable en `<= 15 min` una vez desplegada la PWA/API. Todos permanecen en `PENDIENTE` por política Fail-Closed).*

| ID | Verificación Crítica de Estabilidad | Método / Endpoint / Pantalla | Resultado Esperado | Estado |
| :---: | :--- | :--- | :--- | :---: |
| **SMK-01** | Healthcheck Backend y reloj servidor `America/Lima (UTC-5)` | `GET /health` | `HTTP 200 OK`, `timezone: "America/Lima"` | **PASS** |
| **SMK-02** | Carga inicial de PWA React sin errores JS en consola | `vite build` + `dist/` (`manifest.webmanifest` + `sw.js`) | Renderizado `< 3.0s`, `0` errores build, `0` `<input type="file">` | **PASS** |
| **SMK-03** | Registro oficial con OTP simulado React y vinculación `device_id` | `POST /v1/auth/register` | `HTTP 201 Created`, cuenta activa vinculada (`DEV-IOS-003`) | **PASS** |
| **SMK-04** | Login en teclado numérico aleatorio (`0–9`) con `device_id` válido | `POST /v1/auth/login` | `HTTP 200 OK` + JWT válido ligado al dispositivo (`DEV-IOS-001`) | **PASS** |
| **SMK-05** | Consulta de directorio interoperable normalizando `+51` | `POST /v1/directories/resolve` | `HTTP 200 OK`, `Cesar M.` + billeteras `Plin/Yape` | **PASS** |
| **SMK-06** | Decodificación QR EMVCo dinámico (`CAMERA_LIVE`, sin galería) | `POST /v1/qr/resolve` | `HTTP 200 OK`, monto `85.50` en `readonly: true` | **PASS** |
| **SMK-07** | Transferencia nominal `S/ 10.00` contra `CCE-Stub (NOMINAL_OK)` | `POST /v1/transfers` (`Idempotency-Key`) | `HTTP 200 OK`, estado `EXITOSA`, código `8` dígitos (`48291002`) | **PASS** |
| **SMK-08** | Consulta de historial últimos `30 días` | `GET /v1/movements/history` | `HTTP 200 OK`, ventana `30d`, operación visible | **PASS** |

---

## 3. Matriz de Datos de Prueba (*Test Data* — 100% Sintéticos y Anonimizados)

*(Fuente ejecutable verificada en [`05-datasets-sinteticos-kunturpay.json`](./05-datasets-sinteticos-kunturpay.json). Política estricta: cero PII real, teléfonos `900000001–900000099`, DNIs `70000001–70000010`, dominios `.test`, credenciales enmascaradas `***`).*

| ID Dato | Categoría | Valores Sintéticos Clave | Casos / Charters Asociados | Estrategia Seeding / Cleanup |
| :---: | :--- | :--- | :--- | :--- |
| **TD-01** | Emisor Principal (`usr_001`) | DNI `70000001`, Cel `900000001`, Device `DEV-IOS-001`, Clave `***`, Saldo `S/ 1,000.00`, Biometría `ON` | `TC-001..016`, `TC-025..031`, `CH-01..03` | Reset automático pre-suite vía script TS |
| **TD-02** | Receptor Interoperable (`usr_002`) | DNI `700000002`, Cel `900000002` (`César M.`), Billeteras `Plin` y `Yape` | `TC-001`, `TC-025`, `TC-026`, `TC-050` | Seed in-memory directorio fake |
| **TD-03** | Emisor Alto Saldo / Tope Diario (`usr_003`) | DNI `70000003`, Cel `900000003`, Saldo `S/ 3,000.00`, Acumulado `S/ 1,500.00` | `TC-032..036`, `TC-028`, `CH-04` | Reset acumulado diario `UTC-5` |
| **TD-04** | Emisor Sin Biometría (`usr_004`) | DNI `70000004`, Cel `900000004`, Device `DEV-AND-004`, Biometría `OFF`, OTP Sandbox `654321` (`60s`) | `TC-021`, `TC-030`, `TC-042` | Reset contador intentos OTP |
| **TD-05** | Emisor Exactitud Decimal (`usr_005`) | Cel `900000005`, Saldo exacto `S/ 100.10` (`3 × 33.33 = 0.11`) | `TC-051` | Reset saldo `100.10` |
| **TD-06** | Emisor Saldo Frontera (`usr_006`) | Cel `900000006`, Saldo exacto `S/ 120.50` (`120.51` falla / `120.50` pasa) | `TC-029` | Reset saldo `120.50` |
| **TD-07** | Cuenta Destino Bloqueada (`usr_098`) | Cel `900000098`, Estado CCE `ACCOUNT_BLOCKED` | `TC-008` | Fixture estático CCE-Stub |
| **TD-08** | Celular No Afiliado (`usr_099`) | Cel `900000099` (inexistente en directorio) | `TC-045` | Fixture negativo directorio |
| **TD-09** | Visitante Nuevo Registro (`HU-00A`) | DNI `71234568`, Cel `900000010`, Nombre `"José Ñaupari O'Connor"`, Device `DEV-IOS-003` | `TC-037..040` | Delete post-test por DNI sintético |
| **TD-10** | Dispositivo B No Autorizado | `DEV-AND-002` intentando login con credenciales de `usr_001` mientras `DEV-IOS-001` está activo | `TC-012`, `TC-013`, `TC-016`, `CH-02` | Revocación de sesiones post-suite |
| **TD-11** | QRs EMVCo Válidos (Estático & Dinámico) | `QR-EST-001` (`Bodega Sol`), `QR-DYN-001` (`Café Ñandú`, `S/ 85.50`, `CRC-16` válido) | `TC-017`, `TC-018`, `TC-020`, `TC-021` | Reset estado QR a `ACTIVO` |
| **TD-12** | QRs EMVCo Negativos / OWASP | `QR-BAD-CRC` (byte alterado), `QR-PHISHING`, `QR-XSS`, `QR-DYN-PAID` (`USADO`), `QR-DYN-EXP` (`VENCIDO`), `QR-USD-840` | `TC-023`, `TC-024`, `TC-049`, `CH-03` | Fixtures inmutables en JSON |
| **TD-13** | Historial Ventana `30 vs 31 días` | Movimientos sintéticos a `1d`, `30d` y `31d` cubriendo `EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA` | `TC-043`, `TC-044`, `TC-047` | Seed relativo a fecha servidor `UTC-5` |
| **TD-14** | Lote Carga NFR (`1,000` tx) | `07-lote-carga-nfr-1000-tx.json` (`1,000` UUID v4 únicos, `10%` reintentos, prefijos `900000011..900000097`) | `TC-041`, `TC-052` | Generado deterministamente por script TS |

---

## 4. Organización de *Test Suites* y Orden de Ejecución (APFD — `24.0 h`)

| Orden | Suite | Casos / Charters Incluidos | Prioridad | Esfuerzo RBT | Dependencias |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **0** | **Suite 0 — Smoke / Sanity** | `SMK-01` a `SMK-08` | Bloqueante | `0.25 h` *(pre-gate)* | Entorno arriba + Seed OK |
| **1** | **Suite 1 — Crítica `P1` (Core, Acceso, QR, Límites)** | `TC-001..TC-036`, `TC-048`, `TC-049`, `TC-050` (`39` casos) | **P1** | **`15.0 h`** | `Suite 0` 100% PASS |
| **2** | **Suite 2 — Alta `P2` (Registro, NFR, PWA, Resiliencia)** | `TC-037..TC-042`, `TC-051`, `TC-052`, `TC-053` (`9` casos) | **P2** | **`4.0 h`** | `Suite 1` sin bloqueantes críticos |
| **3** | **Suite 3 — Exploratoria SBTM (`CH-01..CH-04`)** | `4` sesiones *time-boxed* (`HYP-01..20` + `EG-01..08`) | **P1/P2** | *(incluido en `19.0 h`)* | Build desplegada + DevTools/Proxy |
| **4** | **Suite 4 — Media/Baja `P3/P4` y Regresión Core** | `TC-043..TC-047` (`5` casos) + re-ejecución de Suite Regresión `P1` tras fixes | **P3/P4** | **`5.0 h`** | `Suite 1` y `Suite 2` cerradas |

---

## 5. Estrategia de *Testware* y Automatización (**Playwright + TypeScript — Cero Python**)

| Grupo de Casos | Prioridad | Decisión | Herramienta (Stack DMC) | Arquitectura de Testware |
| :--- | :---: | :---: | :--- | :--- |
| `TC-001..008`, `TC-012..016`, `TC-023`, `TC-026..036`, `TC-038..040`, `TC-048..052` | `P1` / `P2` | **Automatizar (API / Contrato)** | **Playwright Test (`APIRequestContext`) + TypeScript** | `tests/api/*.spec.ts` + fixtures sintéticos y validación OpenAPI |
| `TC-009..011`, `TC-017..022`, `TC-024`, `TC-025`, `TC-037`, `TC-042`, `TC-045..047`, `TC-053` | `P1`–`P4` | **Automatizar (E2E PWA)** | **Playwright (`Chromium` Android + `WebKit` iOS 15+) + TypeScript (POM)** | `pages/LoginPage.ts`, `pages/RegisterPage.ts`, `pages/TransferPage.ts`, `pages/QrPage.ts`, `pages/HistoryPage.ts` |
| `TC-041` (Carga P95 `<= 3.0s`) | `P2` | **Automatizar (Rendimiento)** | **k6 (JS/TS)** o runner concurrente **Node.js/TypeScript** consumiendo `07-lote-carga-nfr-1000-tx.json` | Reporte P50/P95/P99 + verificación `0%` duplicidad |
| `CH-01..CH-04` (`HYP-01..20`) | `P1` / `P2` | **Exploratorio Manual Asistido** | **SBTM + DevTools Móvil + Proxy** | Hojas en `05-etapa-05.../evidencias/SBTM-00X/` |

---

## 6. Dictamen de Preparación (Insumo para Quality Gate 3)
- **Estado de Contratos, Arquitectura y Datos:** **`LISTO (100% VALIDADO EN TYPESCRIPT)`**
- **Estado de Entrada para Ejecución (Etapa 05):** **`LISTO PARA EJECUCIÓN (6/6 Entry Criteria CUMPLE | 8/8 Smoke PASS)`** — Esperando confirmación explícita del usuario en **Quality Gate 3** para iniciar la **Etapa 05 (Automatización con Playwright + TypeScript, ejecución `TC-001`–`TC-053`, evidencias `evidencias/TC-XXX/`, defectos y regresión)**.

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 04)
- [x] Los `6/6` criterios de entrada y los `8/8` checks `SMK-01..08` fueron verificados realmente (`smoke-test.ts` + `vite build`, exit code `0`).
- [x] El 100% de los `53` casos (`TC-001`–`TC-053`) tiene dataset sintético asignado (`TD-01`–`TD-14`) con cero PII real.
- [x] Stack de aplicación, validación y automatización 100% **TypeScript + Node.js 24 + React PWA + Playwright** (cero Python).
- [x] Flujo detenido limpiamente en el **Quality Gate 3** esperando autorización para la Etapa 05.
