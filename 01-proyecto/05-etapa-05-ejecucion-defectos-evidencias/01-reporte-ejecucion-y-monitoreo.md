# Reporte de Ejecución y Monitoreo Continuo (Etapa 05)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Entorno:** Local Fullstack TypeScript — Backend Node.js v24.22.3 + Express 5 + Frontend React 19 Vite PWA (`http://127.0.0.1:54321`, `America/Lima UTC-5`)
- **Build:** `v2.0.0-local` (Ronda 1) → `v2.0.1-local` (Ronda 2 Retest + Regresión)
- **Herramienta de Ejecución:** Playwright + TypeScript (POM + `APIRequestContext`, Chromium móvil iPhone 13 / Android, **cero Python**)
- **Fecha:** 2026-12-16

---

## 1. Panel de Seguimiento y Control Continuo (ISTQB §5.3 — Ronda 2 Final)

| Prioridad RBT | Planificados | Ejecutados | PASSED | FAILED | BLOCKED | SKIPPED | % Avance | % Éxito |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **P1** | 39 | 39 | 39 | 0 | 0 | 0 | 100.0% | 100.0% |
| **P2** | 9 | 9 | 9 | 0 | 0 | 0 | 100.0% | 100.0% |
| **P3** | 4 | 4 | 4 | 0 | 0 | 0 | 100.0% | 100.0% |
| **P4** | 1 | 1 | 1 | 0 | 0 | 0 | 100.0% | 100.0% |
| **TOTAL** | **53** | **53** | **53** | **0** | **0** | **0** | **100.0%** | **100.0%** |

- **Evolución Ronda 1 → Ronda 2:**
  - **Ronda 1 (`v2.0.0-local`):** `51/53` casos formales `PASSED` (`96.2%`), `2 FAILED` (`TC-005` y `TC-021`) + `4/4` SBTM `PASSED`.
  - **Ronda 2 (`v2.0.1-local`):** **`53/53` casos formales `PASSED` (`100.0%`)** + **`4/4` sesiones SBTM `PASSED`** (`57/57` en `47.6s`, `0` defectos abiertos).
- **Estado de Criterios de Suspensión:** `No activados` (tasa de bloqueo `0%`, `Smoke Test` `8/8 PASS`).
- **Concentración de Defectos (*Defect Clustering*):** `1` defecto real de backend en frontera de tiempo OTP (`RF-04`, `DEF-001`) y `1` hallazgo de interacción de expiración de sesión en script QA (`SUPUESTO-03`, `DEF-002`); ambos corregidos y cerrados en Ronda 2.
- **Acciones de Control Aplicadas:** (1) Reasignación de puerto local `4000 → 54321` por puerto reservado Windows; (2) Enlace directo a binario local `chromium-1255` en `playwright.config.ts`; (3) Fix en `backend/src/store.ts` (`DEF-001`) y re-login tras `15 min` en `TC-005` (`DEF-002`), seguido de corrida completa de regresión.

---

## 2. Detalle de Ejecución por Caso de Prueba (`TC-001` a `TC-053`)

| ID | Prioridad | Ronda | Título | Estado | Duración | Resultado Esperado | Resultado Obtenido | Defecto | Evidencia |
| :---: | :---: | :---: | :--- | :---: | :---: | :--- | :--- | :---: | :--- |
| **TC-001** | P1 | R2 (Regresion) | Ejecutar pago atomico exitoso con idempotency_key UUID v4 en <= 3.0s | **PASSED** | 0ms | HTTP 200 OK; EXITOSA; <= 3.0s; saldo S/ 900.00 | HTTP 200; EXITOSA; 13ms; saldo S/ 900.00 | - | `evidencias/TC-001/ (md + json)` |
| **TC-002** | P1 | R2 (Regresion) | Prevenir cobro doble ante triple-tap concurrente en < 300ms | **PASSED** | 0ms | 1x HTTP 200 + 2x HTTP 409; 1 solo debito (saldo S/ 750.00) | Statuses=200,409,409; saldo final S/ 750.00 | - | `evidencias/TC-002/ (md + json)` |
| **TC-003** | P1 | R2 (Regresion) | Transicionar a PENDIENTE_VERIFICACION cuando CCE excede timeout de 5s | **PASSED** | 0ms | HTTP 202; PENDIENTE_VERIFICACION; retenido S/ 200.00 | HTTP 202; PENDIENTE_VERIFICACION; disponible S/ 800.00; retenido S/ 200.00 | - | `evidencias/TC-003/ (md + json)` |
| **TC-004** | P1 | R2 (Regresion) | Completar reconciliacion exitosa desde PENDIENTE_VERIFICACION dentro de 15 min | **PASSED** | 0ms | PENDIENTE_VERIFICACION -> EXITOSA en min 4; retenido S/ 0.00 | HTTP 200; EXITOSA; retenido S/ 0.00 | - | `evidencias/TC-004/ (md + json)` |
| **TC-005** | P1 | R2 (Retest) | Ejecutar reversa automatica al vencer plazo maximo de reconciliacion de 15 min | **PASSED** | 0ms | 14m59s=PENDIENTE_VERIFICACION; 15m00s=REVERSADA y saldo restaurado S/ 1000.00 | 14m59s=PENDIENTE_VERIFICACION; 15m00s=REVERSADA; saldo S/ 1000.00 | DEF-002 (Cerrado R2) | `evidencias/TC-005/ (md + json)` |
| **TC-006** | P1 | R2 (Regresion) | Recuperar estado de pago tras cierre forzado de PWA sin generar nuevo UUID | **PASSED** | 0ms | PWA reabre y recupera estado PENDIENTE_VERIFICACION desde GET /v1/transfers/{key} | Modal de constancia recuperado automaticamente con estado PENDIENTE_VERIFICACION (evidencias/TC-006/captura_ui.png) | - | `evidencias/TC-006/ (md + png)` |
| **TC-007** | P1 | R2 (Regresion) | Rechazar transiciones prohibidas EXITOSA->REVERSADA y REVERSADA->EXITOSA | **PASSED** | 0ms | Ambos rechazados con HTTP 409 TRANSICION_ESTADO_INVALIDA | EXITOSA->REV: HTTP 409 (TRANSICION_ESTADO_INVALIDA); REV->EXITOSA: HTTP 409 (TRANSICION_ESTADO_INVALIDA) | - | `evidencias/TC-007/ (md + json)` |
| **TC-008** | P1 | R2 (Regresion) | Garantizar atomicidad cuando banco destino rechaza por cuenta bloqueada | **PASSED** | 0ms | HTTP 422 DESTINO_BLOQUEADO; saldo origen intacto S/ 1000.00 | HTTP 422 DESTINO_BLOQUEADO; saldo S/ 1000.00 | - | `evidencias/TC-008/ (md + json)` |
| **TC-009** | P1 | R2 (Regresion) | Iniciar sesion exitosamente en teclado numerico aleatorio con device_id registrado | **PASSED** | 0ms | Acceso a Home mostrando saldo S/ 1000.00 en DEV-IOS-001 | Login exitoso via teclado aleatorio; Home visible con S/ 1000.00 (evidencias/TC-009/captura_ui.png) | - | `evidencias/TC-009/ (md + png)` |
| **TC-010** | P1 | R2 (Regresion) | Verificar permutacion aleatoria de digitos 0-9 en cada carga de login | **PASSED** | 0ms | Digitos 0..9 completos sin repetir y multiples ordenes distintos entre cargas | 4 cargas generaron 4 permutaciones unicas: 0819752643 / 8796304521 / 2798645310 / 8427031569 (evidencias/TC-010/captura_ui.png) | - | `evidencias/TC-010/ (md + png)` |
| **TC-011** | P1 | R2 (Regresion) | Validar reorganizacion automatica del teclado en frontera 119s vs 120s de inactividad | **PASSED** | 0ms | 119s=mismo orden; >=120s=teclado reorganizado automaticamente | t0=7593106248; t119s=7593106248; t121s=6943815720; reshuffles=1 (evidencias/TC-011/captura_ui.png) | - | `evidencias/TC-011/ (md + png)` |
| **TC-012** | P1 | R2 (Regresion) | Rechazar en tiempo real inicio de sesion desde Dispositivo B con A activo | **PASSED** | 0ms | DEV-AND-002 -> HTTP 403 SESION_ACTIVA_OTRO_DISPOSITIVO; DEV-IOS-001 sigue activo | DEV-A=200; DEV-B=403 (SESION_ACTIVA_OTRO_DISPOSITIVO); checkA=200 | - | `evidencias/TC-012/ (md + json)` |
| **TC-013** | P1 | R2 (Regresion) | Impedir acceso dual ante login concurrente desde dos dispositivos | **PASSED** | 0ms | DEV-IOS-001=HTTP 200; DEV-AND-002=HTTP 403 | DEV-IOS-001=200; DEV-AND-002=403 (SESION_ACTIVA_OTRO_DISPOSITIVO) | - | `evidencias/TC-013/ (md + json)` |
| **TC-014** | P1 | R2 (Regresion) | Aplicar bloqueo temporal de 15 minutos en el 3er intento fallido de clave | **PASSED** | 0ms | Intentos 1-2=HTTP 401; Intento 3 y posterior=HTTP 429 BLOQUEO_TEMPORAL_15M | f1=401, f2=401, f3=429 (BLOQUEO_TEMPORAL_15M), validWhileLocked=429 | - | `evidencias/TC-014/ (md + json)` |
| **TC-015** | P1 | R2 (Regresion) | Verificar restablecimiento automatico del bloqueo temporal en 14:59 vs 15:00 min | **PASSED** | 0ms | 14m59s=HTTP 429; 15m00s=HTTP 200 | 14m59s=429; 15m00s=200 | - | `evidencias/TC-015/ (md + json)` |
| **TC-016** | P1 | R2 (Regresion) | Rechazar spoofing de device_id (HTTP 403) y expirar sesion inactiva > 5 min (HTTP 401) | **PASSED** | 0ms | Spoofing=HTTP 403; inactividad 301s=HTTP 401 | Spoofing=HTTP 403 (ACCESO_NO_AUTORIZADO); inactividad=HTTP 401 | - | `evidencias/TC-016/ (md + json)` |
| **TC-017** | P1 | R2 (Regresion) | Completar pago presencial por QR estatico escaneado en vivo por S/ 150.00 | **PASSED** | 0ms | Monto editable, sin 2FA, constancia EXITOSA | Pago QR estatico S/ 150.00 completado EXITOSA (evidencias/TC-017/captura_ui.png) | - | `evidencias/TC-017/ (md + png)` |
| **TC-018** | P1 | R2 (Regresion) | Bloquear edicion de monto (readonly) en QR dinamico S/ 85.50 | **PASSED** | 0ms | Input monto readonly=true con 85.50; pago confirmado por 85.50 | Campo monto readonly verificado; comprobante S/ 85.50 EXITOSA (evidencias/TC-018/captura_ui.png) | - | `evidencias/TC-018/ (md + png)` |
| **TC-019** | P1 | R2 (Regresion) | Verificar prohibicion de carga de QR desde galeria en UI y API (CC-02) | **PASSED** | 0ms | 0 input[type=file] en DOM y API rechaza capture_source=GALLERY con HTTP 403 | input[type=file]=0; API GALLERY=HTTP 403 (evidencias/TC-019/captura_ui.png) | - | `evidencias/TC-019/ (md + png)` |
| **TC-020** | P1 | R2 (Regresion) | Validar umbral 2FA en UI QR: 299.99 directo vs 300.00 exige modal biometria/OTP | **PASSED** | 0ms | 299.99 sin modal 2FA; 300.00 dispara modal 2FA y aprueba tras biometria | 299.99 directo EXITOSA; 300.00 disparo modal-2fa y aprobo (evidencias/TC-020/captura_ui.png) | - | `evidencias/TC-020/ (md + png)` |
| **TC-021** | P1 | R2 (Retest) | Fallback directo OTP sin biometria y BVA 3-pt expiracion 59s/60s/61s | **PASSED** | 0ms | 59s=200; 60s=200; 61s=401 OTP_EXPIRADO | 59s=200; 60s=200; 61s=401 (OTP_EXPIRADO) | DEF-001 (Cerrado R2) | `evidencias/TC-021/ (md + json)` |
| **TC-022** | P1 | R2 (Regresion) | Bloquear operaciones 15 min tras 3 fallos 2FA (incluso pagos menores S/ 10.00) | **PASSED** | 0ms | f1/f2=401; f3=429; pago S/ 10.00 posterior=429 OPERACIONES_BLOQUEADAS_15M | f1=401, f2=401, f3=429, small=429 (OPERACIONES_BLOQUEADAS_15M) | - | `evidencias/TC-022/ (md + json)` |
| **TC-023** | P1 | R2 (Regresion) | Rechazar QR EMVCo con checksum CRC alterado | **PASSED** | 0ms | HTTP 400 QR_CRC_INVALIDO | HTTP 400 QR_CRC_INVALIDO | - | `evidencias/TC-023/ (md + json)` |
| **TC-024** | P1 | R2 (Regresion) | Bloquear QR phishing, XSS y tampering de monto dinamico (85.50 -> 1.00) | **PASSED** | 0ms | Sin redireccion; XSS rechazado; tampering=HTTP 400 QR_MONTO_ALTERADO | Phishing/XSS bloqueados en UI; tampering API=HTTP 400 (evidencias/TC-024/captura_ui.png) | - | `evidencias/TC-024/ (md + png)` |
| **TC-025** | P1 | R2 (Regresion) | Transferir P2P en UI con nombre enmascarado y seleccion de billetera Plin | **PASSED** | 0ms | Nombre enmascarado Cesar M.; comprobante EXITOSA S/ 120.00 | Destinatario Cesar M. (Plin); transferencia S/ 120.00 EXITOSA (evidencias/TC-025/captura_ui.png) | - | `evidencias/TC-025/ (md + png)` |
| **TC-026** | P1 | R2 (Regresion) | Normalizar formatos +51/espacios/guiones y rechazar celulares invalidos | **PASSED** | 0ms | Validos=200 (900000002); invalidos=400 | v1=200, v2=200, i1=400, i2=400 | - | `evidencias/TC-026/ (md + json)` |
| **TC-027** | P1 | R2 (Regresion) | Validar BVA 3-pt monto minimo (-5.00, 0.00, 0.99, 1.00, 1.01) | **PASSED** | 0ms | -5.00/0.00/0.99=400; 1.00/1.01=200 | {"neg":400,"zero":400,"p099":400,"p100":200,"p101":200} | - | `evidencias/TC-027/ (md + json)` |
| **TC-028** | P1 | R2 (Regresion) | Validar BVA 3-pt monto maximo (499.99/500.00/500.01) y > 2 decimales | **PASSED** | 0ms | 499.99/500.00=200; 500.01/100.125/100,50=400 | {"p49999":200,"p50000":200,"p50001":400,"dec3":400,"comma":400} | - | `evidencias/TC-028/ (md + json)` |
| **TC-029** | P1 | R2 (Regresion) | Validar transferencia con saldo exacto (120.50) vs deficit 1 centavo (120.51) | **PASSED** | 0ms | 120.51=422; 120.50=200; saldo final S/ 0.00 | 120.51=422; 120.50=200; saldo S/ 0.00 | - | `evidencias/TC-029/ (md + json)` |
| **TC-030** | P1 | R2 (Regresion) | BVA 3-pt umbral 2FA >= S/ 300.00 en P2P (CC-01) | **PASSED** | 0ms | 299.99 sin 2FA=200; 300.00 sin 2FA=403; 300.00/300.01 con 2FA/OTP=200 | 299.99=200; 300 sin 2FA=403; 300 con 2FA=200; 300.01 OTP=200 | - | `evidencias/TC-030/ (md + json)` |
| **TC-031** | P1 | R2 (Regresion) | Bloquear bypass 2FA por tampering (450.00 sin 2FA) e IDOR account_origin_id | **PASSED** | 0ms | Ambos rechazados server-side con HTTP 403 | Bypass 2FA=403; IDOR=403 | - | `evidencias/TC-031/ (md + json)` |
| **TC-032** | P1 | R2 (Regresion) | Validar BVA limite diario inclusivo S/ 2,000.00 (1500+500 OK, +1.00 rechazado 422) | **PASSED** | 0ms | 2,000.00=HTTP 200; 2,001.00=HTTP 422 LIMITE_DIARIO_EXCEDIDO | Exact2000=200; Exceed=422; daily=2000.00 | - | `evidencias/TC-032/ (md + json)` |
| **TC-033** | P1 | R2 (Regresion) | Reservar cupo diario en PENDIENTE_VERIFICACION y liberar tras REVERSADA | **PASSED** | 0ms | Pendiente=202; nuevo intento=422; tras REVERSADA=200 | Pend=202; DurantePend=422; PostReversa=200 | - | `evidencias/TC-033/ (md + json)` |
| **TC-034** | P1 | R2 (Regresion) | Reiniciar limite diario exactamente a las 00:00:00 America/Lima (UTC-5) | **PASSED** | 0ms | 23:59:59 UTC-5=HTTP 422; 00:00:01 UTC-5=HTTP 200 | 23:59:59=422; 00:00:01=200 | - | `evidencias/TC-034/ (md + json)` |
| **TC-035** | P1 | R2 (Regresion) | Validar tope operativo de 40 pagos/hora bloqueando el intento #41 | **PASSED** | 0ms | #39=200; #40=200; #41=429 LIMITE_FRECUENCIA_HORARIA | #39=200; #40=200; #41=429 | - | `evidencias/TC-035/ (md + json)` |
| **TC-036** | P1 | R2 (Regresion) | Evitar sobregiro ante 2 peticiones concurrentes con distinto UUID sobre saldo S/ 500.00 | **PASSED** | 0ms | 1x HTTP 200 + 1x HTTP 422; saldo final exacto S/ 100.00 | Statuses=200,422; saldo final S/ 100.00 | - | `evidencias/TC-036/ (md + json)` |
| **TC-037** | P2 | R2 (Regresion) | Completar registro oficial en PWA con OTP simulado, Unicode y device_id | **PASSED** | 0ms | Cuenta creada con nombre Unicode y vinculada a DEV-IOS-003 | Registro completado con OTP 654321 y vinculado a DEV-IOS-003 (evidencias/TC-037/captura_ui.png) | - | `evidencias/TC-037/ (md + png)` |
| **TC-038** | P2 | R2 (Regresion) | Validar BVA 2-pt de DNI, clave y rechazo de XSS en nombre manual | **PASSED** | 0ms | Todos rechazados con HTTP 400 | dni7=400, dni9=400, pin5=400, xss=400 | - | `evidencias/TC-038/ (md + json)` |
| **TC-039** | P2 | R2 (Regresion) | Impedir registro duplicado por DNI o celular ya registrado (HTTP 409) | **PASSED** | 0ms | Ambos retornan HTTP 409 CUENTA_YA_REGISTRADA | dupDni=409; dupPhone=409 | - | `evidencias/TC-039/ (md + json)` |
| **TC-040** | P2 | R2 (Regresion) | Rechazar registro cuando OTP simulado es erroneo o expira (> 60s) | **PASSED** | 0ms | Erroneo=OTP_INVALIDO; >60s=OTP_EXPIRADO sin crear cuenta | Ambos rechazos verificados en UI PWA (evidencias/TC-040/captura_ui.png) | - | `evidencias/TC-040/ (md + png)` |
| **TC-041** | P2 | R2 (Regresion) | Validar SLA P95 <= 3.0s, >= 99.5% exito y 0% duplicidad en carga controlada | **PASSED** | 0ms | P95 <= 3000ms; exito >= 99.5%; duplicados = 0 | P95=6ms; exito=100.0%; duplicados=0 (n=35) | - | `evidencias/TC-041/ (md + json)` |
| **TC-042** | P2 | R2 (Regresion) | Validar compatibilidad PWA movil iOS/Android y fallback directo OTP sin errores consola | **PASSED** | 0ms | Render integro, fallback directo a panel OTP y 0 errores fatales de consola | Viewport 375x812 + Android sin biometria -> panel-2fa-otp directo; errores consola=0 (evidencias/TC-042/captura_ui.png) | - | `evidencias/TC-042/ (md + png)` |
| **TC-043** | P3 | R2 (Regresion) | Validar codigo 8 digitos y ventana exacta de 30 dias en historial con 4 estados | **PASSED** | 0ms | Visibles dias 1..30 (4 estados); excluido dia 31; codigo 8 digitos | 4 estados <=30d visibles; dia 31 (48291006) excluido (evidencias/TC-043/captura_ui.png) | - | `evidencias/TC-043/ (md + png)` |
| **TC-044** | P3 | R2 (Regresion) | Preservar pago EXITOSO cuando proveedor Push/Email devuelve HTTP 503 | **PASSED** | 0ms | HTTP 200 EXITOSA; notificaciones encoladas en QUEUED_RETRY | HTTP 200 EXITOSA; eventos_spy=4 (QUEUED_RETRY) | - | `evidencias/TC-044/ (md + json)` |
| **TC-045** | P3 | R2 (Regresion) | Mostrar aviso claro ante destinatario no afiliado (900000099) | **PASSED** | 0ms | HTTP 404 DESTINATARIO_NO_AFILIADO y sin habilitar tarjeta de envio | Feedback DESTINATARIO_NO_AFILIADO visible y formulario bloqueado (evidencias/TC-045/captura_ui.png) | - | `evidencias/TC-045/ (md + png)` |
| **TC-046** | P3 | R2 (Regresion) | Guiar al usuario sin crash cuando deniega permiso de camara (ALT-03) | **PASSED** | 0ms | Panel informativo sin galeria + navegacion recuperable a pago por celular | Panel camera-denied-panel visible sin input[type=file]; navegacion a P2P exitosa (evidencias/TC-046/captura_ui.png) | - | `evidencias/TC-046/ (md + png)` |
| **TC-047** | P4 | R2 (Regresion) | Smoke Test compartir comprobante por WhatsApp/Correo exhibiendo estado real (CC-03) | **PASSED** | 0ms | Habilitado compartir en EXITOSA y REVERSADA mostrando estado real inalterable | WhatsApp (EXITOSA) y Correo (REVERSADA) generados con estado real visible (evidencias/TC-047/captura_ui.png) | - | `evidencias/TC-047/ (md + png)` |
| **TC-048** | P1 | R2 (Regresion) | Rechazar reuso de idempotency_key con monto alterado (150.00 -> 200.00) | **PASSED** | 0ms | HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH; saldo S/ 850.00 | HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH; saldo S/ 850.00 | - | `evidencias/TC-048/ (md + json)` |
| **TC-049** | P1 | R2 (Regresion) | Bloquear reuso de QR dinamico USADO y QR dinamico VENCIDO | **PASSED** | 0ms | USADO=422 QR_YA_PAGADO; VENCIDO=422 QR_EXPIRADO | USADO=422 (QR_YA_PAGADO); VENCIDO=422 (QR_EXPIRADO) | - | `evidencias/TC-049/ (md + json)` |
| **TC-050** | P1 | R2 (Regresion) | Proteger buscador contra SQLi (HTTP 400) y bloquear IDOR en tx/historial ajeno (HTTP 403) | **PASSED** | 0ms | SQLi=400; IDOR tx=403; IDOR historial=403 | SQLi=400; IDOR_TX=403; IDOR_HIST=403 | - | `evidencias/TC-050/ (md + json)` |
| **TC-051** | P2 | R2 (Regresion) | Verificar exactitud decimal acumulada (100.10 - 3 x 33.33 = 0.11 exactos) | **PASSED** | 0ms | Saldo final exacto S/ 0.11 (sin desfase flotante) | Saldo final exacto S/ 0.11 | - | `evidencias/TC-051/ (md + json)` |
| **TC-052** | P2 | R2 (Regresion) | Tolerar latencia intermedia CCE (3.3s) sin falso corte al cruzar 3.0s | **PASSED** | 0ms | No aborta al cruzar 3.0s; retorna HTTP 200 EXITOSA | Latencia=3317ms; HTTP 200 EXITOSA | - | `evidencias/TC-052/ (md + json)` |
| **TC-053** | P2 | R2 (Regresion) | Bloquear confirmacion en modo avion sin encolar pagos locales en PWA | **PASSED** | 0ms | Banner offline visible, boton disabled y saldo intacto S/ 1000.00 al reconectar | Offline detectado, btn-send-money disabled y 0 envios al reconectar (evidencias/TC-053/captura_ui.png) | - | `evidencias/TC-053/ (md + png)` |

---

## 3. Resumen de Sesiones Exploratorias (SBTM — `CH-01` a `CH-04`)

| ID Sesión | Charter | Riesgos Cubiertos | TBS (T/B/S %) | Defectos Escalados | Resultado | Evidencia |
| :---: | :---: | :--- | :---: | :---: | :---: | :--- |
| **SBTM-001** | CH-01 | R-01 (Concurrencia, múltiples pendientes y reversa selectiva) | 75 / 15 / 10 | Ninguno | PASSED (0ms) | `evidencias/SBTM-001/hoja_sesion_completada.md` |
| **SBTM-002** | CH-02 | R-02/R-06 (Teclado aleatorio 120s limpieza parcial + token clonado) | 70 / 20 / 10 | Ninguno | PASSED (0ms) | `evidencias/SBTM-002/hoja_sesion_completada.md` |
| **SBTM-003** | CH-03 | R-03/R-04 (QR USD 840 + remoción DOM readonly) | 75 / 15 / 10 | Ninguno | PASSED (0ms) | `evidencias/SBTM-003/hoja_sesion_completada.md` + `captura_hyp11.png` |
| **SBTM-004** | CH-04 | R-05/R-07 (Viewport 375x667 + logout Zero-PII cache) | 75 / 15 / 10 | Ninguno | PASSED (0ms) | `evidencias/SBTM-004/hoja_sesion_completada.md` + `captura_post_logout.png` |

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 05)
- [x] Ningún caso fue marcado `PASSED` sin ejecución real y evidencia individual guardada en `evidencias/TC-XXX/` (`53/53` carpetas + `4/4` carpetas SBTM verificadas en disco).
- [x] Todas las evidencias pasaron por sanitización de tokens/secretos (`***`) y usan únicamente teléfonos sintéticos `900000001–900000099`.
- [x] Cada fallo de Ronda 1 generó su ficha ISTQB §5.5 (`DEF-001`, `DEF-002`), fue corregido, re-ejecutado y cerrado en Ronda 2 con regresión completa al `100%`.
- [x] Aritmética exacta verificada: `39 (P1) + 9 (P2) + 4 (P3) + 1 (P4) = 53` casos (`53 PASSED`, `0 FAILED`, `0 BLOCKED`, `0 SKIPPED`).
