# Entregable 05 — Reporte Completo de Ejecución y Cierre de Pruebas QA

- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Release Q3)
- **Alumno:** Jean Salas Yupanqui | **Institución:** DMC — Especialización en QA & Testing Engineering
- **Repositorio GitHub:** https://github.com/SalasJean/dmc-proyecto-final-kunturpay-qa
- **Entorno Ejecutado:** Fullstack TypeScript — Backend Node.js `v24.22.3` + Express 5 + Frontend React 19 Vite PWA (`http://127.0.0.1:54321`, `America/Lima UTC-5`)
- **Build Certificado:** `v2.0.0-local` (Ronda 1) → **`v2.0.1-local`** (Ronda 2 — Retest y Regresión Final)
- **Framework de Automatización:** Playwright + TypeScript (`5` POMs + `APIRequestContext`, **cero Python**)
- **Fecha de Cierre:** 2026-12-17
- **Directorio de Evidencias Individuales:** `01-proyecto/05-etapa-05-ejecucion-defectos-evidencias/evidencias/` (`53` carpetas `TC-001`..`TC-053` + `4` carpetas `SBTM-001`..`SBTM-004`, `20` capturas PNG reales, `0` fugas PII)

---

## 1. Resumen Ejecutivo y Dictamen Oficial (`GO`)

> **DICTAMEN OFICIAL DE LIBERACIÓN:** **`GO`** *(Aprobado para Pre-Producción / Despliegue Progresivo Canary)*
>
> **Resumen cuantitativo final (`v2.0.1-local`):** Se ejecutaron el **`100.0%`** de los casos diseñados: **`53/53` casos formales `PASSED`** (`39/39 P1`, `9/9 P2`, `4/4 P3`, `1/1 P4`) y **`4/4` sesiones exploratorias SBTM `PASSED`** (**`57/57` pruebas aprobadas en `47.6 segundos`**). Los **`2` hallazgos** detectados en la Ronda 1 (`DEF-001` en backend OTP `60s` y `DEF-002` en testware por expiración de sesión a `5m`) fueron corregidos, re-testeados y cerrados con **`0` defectos abiertos** y **`0%` de cobros duplicados**.

### 1.1 Panel de Métricas por Prioridad RBT (Ronda 2 Final)

| Prioridad RBT | Planificados | Ejecutados | PASSED | FAILED | BLOCKED | SKIPPED | % Avance | % Éxito |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **P1 (Crítico)** | 39 | 39 | 39 | 0 | 0 | 0 | 100.0% | 100.0% |
| **P2 (Alto)** | 9 | 9 | 9 | 0 | 0 | 0 | 100.0% | 100.0% |
| **P3 (Medio)** | 4 | 4 | 4 | 0 | 0 | 0 | 100.0% | 100.0% |
| **P4 (Bajo)** | 1 | 1 | 1 | 0 | 0 | 0 | 100.0% | 100.0% |
| **TOTAL FORMALES** | **53** | **53** | **53** | **0** | **0** | **0** | **100.0%** | **100.0%** |
| **SBTM Exploratorio** | **4** | **4** | **4** | **0** | **0** | **0** | **100.0%** | **100.0%** |
| **GRAN TOTAL SUITE** | **57** | **57** | **57** | **0** | **0** | **0** | **100.0%** | **100.0%** |

- **Evolución de Rondas:** Ronda 1 (`v2.0.0-local`): `51/53 PASSED` (`2 FAILED`: `TC-005`, `TC-021`) + `4/4 SBTM` → Fix `v2.0.1-local` → Ronda 2 Final: **`53/53 PASSED` + `4/4 SBTM` (`100.0%`)**.
- **Efectividad Shift-Left:** `40` hallazgos prevenidos en Etapa 01 vs. `2` en ejecución dinámica = **`95.2%` prevención temprana** (`0.0%` tasa de reapertura).

---

## 2. Evaluación Formal de Criterios de Salida (*Exit Criteria* — Plan RBT)

| ID | Criterio de Salida (Etapa 02) | Meta | Valor Obtenido | Estado |
| :---: | :--- | :---: | :---: | :---: |
| **EC-OUT-01** | Defectos Bloqueantes o Críticos abiertos | `0` | **`0`** (`2` detectados R1, `2` cerrados R2) | **CUMPLE** |
| **EC-OUT-02** | Cobertura y aprobación en casos `P1` (`0%` duplicidad) | `100%` | **`39/39` (`100.0%`) `PASSED`** | **CUMPLE** |
| **EC-OUT-03** | Cobertura y aprobación en `P2` y seguridad (`R-02..R-04`) | `>= 95%` / `0` fallos seg. | **`9/9` (`100.0%`) `PASSED`** / `0` fallos | **CUMPLE** |
| **EC-OUT-04** | Retest `100%` cerrados + Regresión `P1` en verde | `100%` | **`2/2` Retest PASS + `53/53` Regresión PASS** | **CUMPLE** |
| **EC-OUT-05** | Ejecución de Charters exploratorios SBTM | `4/4` | **`4/4` (`100.0%`) `PASSED`** | **CUMPLE** |
| **EC-OUT-06** | Evidencias trazables `TC-XXX/` y política Zero-PII | `100%` / `0` fugas | **`53/53` carpetas + `20` PNGs · `0` fugas** | **CUMPLE** |

---

## 3. Detalle Completo de Ejecución por Caso de Prueba (`TC-001` a `TC-053`)

| ID | Prio | Ronda | Título | Estado | Resultado Esperado | Resultado Obtenido | Defecto | Evidencia (`evidencias/...`) |
| :---: | :---: | :---: | :--- | :---: | :--- | :--- | :---: | :--- |
| **TC-001** | P1 | R2 | Pago atómico exitoso con UUID v4 en `<= 3.0s` | **PASSED** | `HTTP 200`; `EXITOSA`; `<= 3.0s`; saldo `S/ 900.00` | `HTTP 200`; `EXITOSA`; `13 ms`; saldo `S/ 900.00` | - | `evidencias/TC-001/` |
| **TC-002** | P1 | R2 | Prevenir cobro doble ante triple-tap `< 300ms` | **PASSED** | `1x 200` + `2x 409`; 1 débito (saldo `S/ 750.00`) | `200, 409, 409`; saldo final exacto `S/ 750.00` | - | `evidencias/TC-002/` |
| **TC-003** | P1 | R2 | Transición a `PENDIENTE_VERIFICACION` tras CCE `> 5s` | **PASSED** | `HTTP 202`; `PENDIENTE_VERIFICACION`; retenido `S/ 200` | `HTTP 202`; `PENDIENTE_VERIFICACION`; disponible `S/ 800`; retenido `S/ 200` | - | `evidencias/TC-003/` |
| **TC-004** | P1 | R2 | Reconciliación exitosa desde pendiente en `<= 15m` | **PASSED** | `PENDIENTE_VERIFICACION -> EXITOSA`; retenido `S/ 0` | `HTTP 200`; `EXITOSA`; retenido `S/ 0.00` | - | `evidencias/TC-004/` |
| **TC-005** | P1 | R2 Retest | Reversa automática exacta al vencer `15:00 min` | **PASSED** | `14m59s=PENDIENTE`; `15m00s=REVERSADA`; saldo `S/ 1,000` | `14m59s=PENDIENTE`; `15m00s=REVERSADA`; saldo `S/ 1,000.00` | **DEF-002** *(Cerrado)* | `evidencias/TC-005/` |
| **TC-006** | P1 | R2 | Recuperar pago tras cierre forzado PWA sin nuevo UUID | **PASSED** | Reapertura recupera estado desde `GET /v1/transfers/{key}` | Modal recuperado automáticamente en `PENDIENTE_VERIFICACION` (UI PNG) | - | `evidencias/TC-006/` |
| **TC-007** | P1 | R2 | Rechazar transiciones prohibidas `EXITOSA↔REVERSADA` | **PASSED** | Ambos rechazados `HTTP 409 TRANSICION_ESTADO_INVALIDA` | `EXITOSA->REV: 409`; `REV->EXITOSA: 409` | - | `evidencias/TC-007/` |
| **TC-008** | P1 | R2 | Atomicidad cuando destino rechaza (`DESTINO_BLOQUEADO`) | **PASSED** | `HTTP 422 DESTINO_BLOQUEADO`; saldo `S/ 1,000.00` | `HTTP 422 DESTINO_BLOQUEADO`; saldo intacto `S/ 1,000.00` | - | `evidencias/TC-008/` |
| **TC-009** | P1 | R2 | Login exitoso en teclado aleatorio con `device_id` válido | **PASSED** | Home visible con saldo `S/ 1,000.00` en `DEV-IOS-001` | Login exitoso vía teclado aleatorio; saldo `S/ 1,000.00` (UI PNG) | - | `evidencias/TC-009/` |
| **TC-010** | P1 | R2 | Permutación aleatoria `0–9` en cada carga de login | **PASSED** | Dígitos `0..9` completos y órdenes distintos | 4 cargas = 4 permutaciones únicas verificadas (UI PNG) | - | `evidencias/TC-010/` |
| **TC-011** | P1 | R2 | Reorganización automática del teclado en `119s` vs `120s` | **PASSED** | `119s`: mismo orden; `>= 120s`: reorganizado | `t119s` intacto; `t121s` reorganizado (`reshuffles=1`, UI PNG) | - | `evidencias/TC-011/` |
| **TC-012** | P1 | R2 | Rechazo en tiempo real de Dispositivo B con A activo | **PASSED** | `DEV-B -> HTTP 403 SESION_ACTIVA_OTRO_DISPOSITIVO` | `DEV-A=200`; `DEV-B=403`; sesión A intacta | - | `evidencias/TC-012/` |
| **TC-013** | P1 | R2 | Impedir acceso dual ante login concurrente `< 100ms` | **PASSED** | `DEV-IOS-001=200`; `DEV-AND-002=403` | `DEV-IOS-001=200`; `DEV-AND-002=403` | - | `evidencias/TC-013/` |
| **TC-014** | P1 | R2 | Bloqueo temporal `15 min` en el 3er intento fallido | **PASSED** | `f1/f2=401`; `f3` y posterior `=429 BLOQUEO_TEMPORAL_15M` | `f1=401, f2=401, f3=429, validWhileLocked=429` | - | `evidencias/TC-014/` |
| **TC-015** | P1 | R2 | Restablecimiento automático en frontera `14:59` vs `15:00` | **PASSED** | `14m59s=429`; `15m00s=200` | `14m59s=429`; `15m00s=200` | - | `evidencias/TC-015/` |
| **TC-016** | P1 | R2 | Rechazo spoofing `device_id` (`403`) y timeout sesión `5m` (`401`) | **PASSED** | Spoofing `403`; inactividad `301s -> 401` | Spoofing `403 (ACCESO_NO_AUTORIZADO)`; inactividad `401` | - | `evidencias/TC-016/` |
| **TC-017** | P1 | R2 | Pago presencial QR estático en vivo por `S/ 150.00` | **PASSED** | Monto editable, sin 2FA, constancia `EXITOSA` | Pago QR estático `S/ 150.00 EXITOSA` (UI PNG) | - | `evidencias/TC-017/` |
| **TC-018** | P1 | R2 | Bloqueo `readonly` de monto en QR dinámico `S/ 85.50` | **PASSED** | Input `readonly=true` en `85.50`; pago `EXITOSA` | Campo `readonly` verificado; comprobante `S/ 85.50` (UI PNG) | - | `evidencias/TC-018/` |
| **TC-019** | P1 | R2 | Prohibición de carga QR por galería en UI y API (`CC-02`) | **PASSED** | `0 input[type=file]` en DOM; API `GALLERY -> 403` | `input[type=file]=0`; API `GALLERY=403` (UI PNG) | - | `evidencias/TC-019/` |
| **TC-020** | P1 | R2 | Umbral 2FA en UI QR: `299.99` directo vs `300.00` exige 2FA | **PASSED** | `299.99` directo; `300.00` dispara modal biometría/OTP | `299.99 EXITOSA`; `300.00` disparó `modal-2fa` y aprobó (UI PNG) | - | `evidencias/TC-020/` |
| **TC-021** | P1 | R2 Retest | Fallback directo OTP y BVA 3-pt `59s / 60s / 61s` | **PASSED** | `59s=200`; `60s=200`; `61s=401 OTP_EXPIRADO` | `59s=200`; `60s=200`; `61s=401 (OTP_EXPIRADO)` | **DEF-001** *(Cerrado)* | `evidencias/TC-021/` |
| **TC-022** | P1 | R2 | Bloqueo de operaciones `15 min` tras 3 fallos 2FA | **PASSED** | `f1/f2=401`; `f3=429`; pago menor `S/ 10 -> 429` | `f1=401, f2=401, f3=429, small=429 (OPERACIONES_BLOQUEADAS_15M)` | - | `evidencias/TC-022/` |
| **TC-023** | P1 | R2 | Rechazar QR EMVCo con checksum CRC-16 alterado | **PASSED** | `HTTP 400 QR_CRC_INVALIDO` | `HTTP 400 QR_CRC_INVALIDO` | - | `evidencias/TC-023/` |
| **TC-024** | P1 | R2 | Bloquear phishing, XSS y tampering QR dinámico (`85.50→1.00`) | **PASSED** | Sin redirección; XSS bloqueado; tampering `400 QR_MONTO_ALTERADO` | Phishing/XSS bloqueados en UI; tampering API `400` (UI PNG) | - | `evidencias/TC-024/` |
| **TC-025** | P1 | R2 | Transferencia P2P en UI con nombre enmascarado (`César M.`) | **PASSED** | Nombre enmascarado + billetera `Plin`; `EXITOSA S/ 120` | Destinatario `César M.` (`Plin`); `S/ 120.00 EXITOSA` (UI PNG) | - | `evidencias/TC-025/` |
| **TC-026** | P1 | R2 | Normalización `+51`/espacios/guiones y rechazo inválidos | **PASSED** | Válidos `200 (900000002)`; inválidos `400` | `v1=200, v2=200, i1=400, i2=400` | - | `evidencias/TC-026/` |
| **TC-027** | P1 | R2 | BVA 3-pt monto mínimo (`-5, 0, 0.99, 1.00, 1.01`) | **PASSED** | `-5/0/0.99=400`; `1.00/1.01=200` | `neg=400, zero=400, 0.99=400, 1.00=200, 1.01=200` | - | `evidencias/TC-027/` |
| **TC-028** | P1 | R2 | BVA 3-pt monto máximo (`499.99/500.00/500.01`) y decimales | **PASSED** | `499.99/500.00=200`; `500.01/100.125/100,50=400` | `499.99=200, 500.00=200, 500.01=400, dec3=400, comma=400` | - | `evidencias/TC-028/` |
| **TC-029** | P1 | R2 | Saldo exacto (`120.50`) vs déficit 1 centavo (`120.51`) | **PASSED** | `120.51=422`; `120.50=200`; saldo final `S/ 0.00` | `120.51=422`; `120.50=200`; saldo `S/ 0.00` | - | `evidencias/TC-029/` |
| **TC-030** | P1 | R2 | BVA 3-pt umbral 2FA `>= S/ 300.00` en P2P (`CC-01`) | **PASSED** | `299.99=200`; `300 sin 2FA=403`; `300/300.01 con 2FA/OTP=200` | `299.99=200; 300 sin 2FA=403; 300 2FA=200; 300.01 OTP=200` | - | `evidencias/TC-030/` |
| **TC-031** | P1 | R2 | Bloquear bypass 2FA (`450.00`) e IDOR `account_origin_id` | **PASSED** | Ambos rechazados server-side con `HTTP 403` | `Bypass 2FA=403`; `IDOR=403` | - | `evidencias/TC-031/` |
| **TC-032** | P1 | R2 | BVA tope diario inclusivo `S/ 2,000.00` (`1500+500` vs `+1`) | **PASSED** | `2,000.00=200`; `2,001.00=422 LIMITE_DIARIO_EXCEDIDO` | `Exact2000=200`; `Exceed=422`; `daily=2000.00` | - | `evidencias/TC-032/` |
| **TC-033** | P1 | R2 | Reserva cupo diario en `PENDIENTE` y liberación tras `REVERSADA` | **PASSED** | Pendiente `202`; nuevo intento `422`; post-reversa `200` | `Pend=202`; `DurantePend=422`; `PostReversa=200` | - | `evidencias/TC-033/` |
| **TC-034** | P1 | R2 | Reinicio diario exacto `00:00:00 America/Lima (UTC-5)` | **PASSED** | `23:59:59 UTC-5=422`; `00:00:01 UTC-5=200` | `23:59:59=422`; `00:00:01=200` | - | `evidencias/TC-034/` |
| **TC-035** | P1 | R2 | Tope operativo `40 pagos/hora` bloqueando intento `#41` | **PASSED** | `#39=200`; `#40=200`; `#41=429 LIMITE_FRECUENCIA_HORARIA` | `#39=200`; `#40=200`; `#41=429` | - | `evidencias/TC-035/` |
| **TC-036** | P1 | R2 | Evitar sobregiro ante 2 UUIDs paralelos sobre `S/ 500.00` | **PASSED** | `1x 200` + `1x 422`; saldo final exacto `S/ 100.00` | `200, 422`; saldo final exacto `S/ 100.00` | - | `evidencias/TC-036/` |
| **TC-037** | P2 | R2 | Registro oficial PWA con OTP simulado, Unicode y `device_id` | **PASSED** | Cuenta creada con Unicode y vinculada a `DEV-IOS-003` | Registro completado OTP `654321` en `DEV-IOS-003` (UI PNG) | - | `evidencias/TC-037/` |
| **TC-038** | P2 | R2 | BVA 2-pt de DNI, clave y rechazo de XSS en nombre manual | **PASSED** | Todos rechazados con `HTTP 400` | `dni7=400, dni9=400, pin5=400, xss=400` | - | `evidencias/TC-038/` |
| **TC-039** | P2 | R2 | Impedir registro duplicado por DNI o celular (`HTTP 409`) | **PASSED** | Ambos retornan `HTTP 409 CUENTA_YA_REGISTRADA` | `dupDni=409`; `dupPhone=409` | - | `evidencias/TC-039/` |
| **TC-040** | P2 | R2 | Rechazar registro cuando OTP es erróneo o expira (`> 60s`) | **PASSED** | `OTP_INVALIDO` / `OTP_EXPIRADO` sin crear cuenta | Ambos rechazos verificados en UI PWA (UI PNG) | - | `evidencias/TC-040/` |
| **TC-041** | P2 | R2 | Validar SLA `P95 <= 3.0s`, `>= 99.5%` éxito y `0` duplicidad | **PASSED** | `P95 <= 3000ms`; éxito `>= 99.5%`; `0` duplicados | **`P95=6 ms`**; éxito `100.0%`; duplicados `0` (`n=35`) | - | `evidencias/TC-041/` |
| **TC-042** | P2 | R2 | Compatibilidad PWA móvil iOS/Android + fallback OTP | **PASSED** | Render íntegro, panel OTP directo y `0` errores consola | Viewport `375x812` + Android sin biometría OK; `0` errores (UI PNG) | - | `evidencias/TC-042/` |
| **TC-043** | P3 | R2 | Constancia `8` dígitos y ventana exacta `30` días (4 estados) | **PASSED** | Visibles días `1..30` (4 estados); excluido día `31` | 4 estados `<= 30d` visibles; día 31 excluido (UI PNG) | - | `evidencias/TC-043/` |
| **TC-044** | P3 | R2 | Preservar pago `EXITOSA` ante caída Push/Email (`HTTP 503`) | **PASSED** | `HTTP 200 EXITOSA`; encolado `QUEUED_RETRY` | `HTTP 200 EXITOSA`; `4` eventos en `QUEUED_RETRY` | - | `evidencias/TC-044/` |
| **TC-045** | P3 | R2 | Aviso claro ante destinatario no afiliado (`900000099`) | **PASSED** | `HTTP 404 DESTINATARIO_NO_AFILIADO`; envío bloqueado | Feedback visible y formulario bloqueado (UI PNG) | - | `evidencias/TC-045/` |
| **TC-046** | P3 | R2 | Guía sin crash cuando usuario deniega permiso de cámara | **PASSED** | Panel informativo sin galería + retorno a P2P | `camera-denied-panel` sin `input[type=file]`; P2P ok (UI PNG) | - | `evidencias/TC-046/` |
| **TC-047** | P4 | R2 | Smoke compartir comprobante WhatsApp/Correo (4 estados) | **PASSED** | Compartir habilitado mostrando estado real inalterable | WhatsApp (`EXITOSA`) y Correo (`REVERSADA`) verificados (UI PNG) | - | `evidencias/TC-047/` |
| **TC-048** | P1 | R2 | Rechazar reuso de `idempotency_key` con monto alterado | **PASSED** | `HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH`; saldo `S/ 850` | `HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH`; saldo `S/ 850.00` | - | `evidencias/TC-048/` |
| **TC-049** | P1 | R2 | Bloquear reuso de QR dinámico `USADO` y `VENCIDO` | **PASSED** | `USADO=422 QR_YA_PAGADO`; `VENCIDO=422 QR_EXPIRADO` | `USADO=422`; `VENCIDO=422` | - | `evidencias/TC-049/` |
| **TC-050** | P1 | R2 | Protección SQLi en buscador (`400`) e IDOR tx/historial (`403`) | **PASSED** | `SQLi=400`; `IDOR_TX=403`; `IDOR_HIST=403` | `SQLi=400`; `IDOR_TX=403`; `IDOR_HIST=403` | - | `evidencias/TC-050/` |
| **TC-051** | P2 | R2 | Exactitud decimal acumulada (`100.10 - 3 x 33.33 = 0.11`) | **PASSED** | Saldo final exacto `S/ 0.11` (cero error flotante) | Saldo final exacto **`S/ 0.11`** | - | `evidencias/TC-051/` |
| **TC-052** | P2 | R2 | Tolerar latencia intermedia CCE (`3.3s`) sin falso corte | **PASSED** | No aborta al cruzar `3.0s`; `HTTP 200 EXITOSA` | Latencia `3,317 ms`; `HTTP 200 EXITOSA` | - | `evidencias/TC-052/` |
| **TC-053** | P2 | R2 | Bloquear envío en modo avión sin encolar pagos en PWA | **PASSED** | Banner offline, botón `disabled` y `0` envíos al reconectar | Offline bloqueado y `0` envíos al reconectar (UI PNG) | - | `evidencias/TC-053/` |

---

## 4. Resultados de Sesiones Exploratorias SBTM (`SBTM-001` a `SBTM-004`)

| Sesión | Charter | Riesgos | Misión Explorada | TBS (T/B/S %) | Defectos | Estado | Evidencia |
| :---: | :---: | :---: | :--- | :---: | :---: | :---: | :--- |
| **SBTM-001** | `CH-01` | `R-01` | Concurrencia multi-pendiente (`2 x S/ 200`) y reversa selectiva | `75 / 15 / 10` | 0 | **PASSED** | `evidencias/SBTM-001/` |
| **SBTM-002** | `CH-02` | `R-02`, `R-06` | Limpieza parcial del teclado tras `120s` y rechazo de token clonado | `70 / 20 / 10` | 0 | **PASSED** | `evidencias/SBTM-002/` |
| **SBTM-003** | `CH-03` | `R-03`, `R-04` | Rechazo QR moneda USD `840` y remoción de atributo `readonly` en DOM | `75 / 15 / 10` | 0 | **PASSED** | `evidencias/SBTM-003/` |
| **SBTM-004** | `CH-04` | `R-05`, `R-07` | Viewport compacto `375x667` y verificación Zero-PII cache post-logout | `75 / 15 / 10` | 0 | **PASSED** | `evidencias/SBTM-004/` |

---

## 5. Registro de Defectos Detectados y Cerrados (ISTQB §5.5)

| ID | Módulo / Trazabilidad | Severidad / Prioridad | Diagnóstico de Causa Raíz y Corrección | Estado |
| :---: | :--- | :---: | :--- | :---: |
| **DEF-001** | Backend Auth 2FA (`TC-021` / `RF-04` / `R-03`) | **Alta / Urgente** | En `v2.0.0-local`, `backend/src/store.ts` evaluaba `(nowMs() - issued_at_ms) / 1000 > 60` en punto flotante; ~12 ms de latencia generaban `60.012 > 60` (falso `HTTP 401 OTP_EXPIRADO` en el segundo `60` exacto). Corregido en `v2.0.1-local` con `Math.floor(...) > 60`. Retest `59s=200, 60s=200, 61s=401`. | **Cerrado (R2)** |
| **DEF-002** | Testware / Sesión (`TC-005` / `RF-05`, `RF-08` / `R-01`) | **Baja Producto / Alta Testware** | Al avanzar el reloj virtual `15 min` para validar reversa automática, el servidor expiró correctamente la sesión tras `5 min` (`SUPUESTO-03`), devolviendo `HTTP 401` al consultar saldo sin re-autenticar. Se actualizó `TC-005` para re-loguear y verificar saldo restaurado `S/ 1,000.00`. | **Cerrado (R2)** |

---

## 6. Cierre de Matriz de Trazabilidad (RTM Final `100%`) y Riesgos Residuales

- **RTM Cerrada (`10/10` Riesgos RBT Mitigados):** `R-01 (9/9)`, `R-02 (8/8)`, `R-03 (9/9)`, `R-04 (9/9)`, `R-05 (5/5)`, `R-06 (4/4)`, `R-07 (4/4)`, `R-08 (2/2)`, `R-09 (2/2)`, `R-10 (1/1)` = **`53/53 PASSED` (`100.0%`)**.
- **Riesgos Residuales Aceptados para Pre-Producción (Plan RBT Etapa 02):**
  1. **`RR-01` (Alta — `RP-04`):** Escala física de `250,000` concurrentes → Mitigar con prueba de estrés k6 en Pre-Producción + **Canary Rollout** (`5% → 25% → 100%`).
  2. **`RR-02` (Media — `RP-05`):** Transporte SMS productivo de operadores → Ejecutar *Smoke Test* contra gateway SMS real en Pre-Producción.
  3. **`RR-03` (Baja — `RP-03`):** Hardware biométrico físico en modelos iOS/Android antiguos → Fallback automático a OTP `60s` ya certificado + verificación rápida en 2 equipos físicos en Go-Live.
