# Catálogo de Flujos Alternativos, Edge Cases y RNF — ISO/IEC 25010 (Etapa 01B)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" (Q3)
- **Dominio:** Fintech / Pagos Inmediatos Interoperables (Perú — CCE, INDECOPI/SBS)
- **Fecha:** 2026-12-15
- **Skill Aplicada:** `02-auditor-edge-cases-rnf.md` (complementa `01-auditoria-hu-invest-dor.md` sin duplicar INVEST)
- **Fuentes Ancladas:**
  - `[FUENTE-CTX]`: `00-insumos/01-contexto-negocio-y-rf-kunturpay.md`
  - `[FUENTE-HU]`: `00-insumos/02-hu-iniciales-con-deuda-de-calidad.md`

---

## 1. Escenarios Alternativos y Flujos Huérfanos

| ID | HU / RF | Escenario Alternativo / Huérfano | Disparador | Riesgo Potencial | Comportamiento Esperado / Estado |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **ALT-01** | HU-01 / RF-01 | Número celular no afiliado a ninguna billetera interoperable | Usuario ingresa `987654321` y el directorio CCE devuelve sin resultados | Alto | Por definir en Gate 1 |
| **ALT-02** | HU-01, HU-02 / RF-01, RF-02 | Destinatario o comercio destino con cuenta bloqueada / inactiva / con tope mensual excedido en su banco | CCE rechaza abono en entidad receptora tras validar saldo en origen | Crítico | Por definir en Gate 1 *(debe garantizar atomicidad / reversa `RF-05`)* |
| **ALT-03** | HU-02 / RF-02 | Usuario deniega permisos de cámara o permisos de galería en el SO móvil | Rechazo del diálogo de permisos de iOS/Android al abrir lector QR | Alto | Por definir en Gate 1 *(flujo de recuperación / enlace a configuración)* |
| **ALT-04** | HU-01, HU-02 / RF-04 | Expiración de OTP (60s) o cancelación del modal biométrico a mitad de autorización | Usuario tarda `61s` en ingresar OTP o pulsa "Cancelar" en FaceID/Huella | Alto | Por definir en Gate 1 *(¿regeneración de OTP con mismo `idempotency_key` o nuevo?)* |
| **ALT-05** | HU-01, HU-02, HU-03 / RF-05 | Abandono o cierre forzado de la app tras pulsar *"Enviar plata"* / *"Confirmar"* antes de recibir respuesta | Usuario cierra la app, bloquea pantalla o recibe llamada telefónica durante el POST a CCE | Crítico | Por definir en Gate 1 *(consulta de estado al reabrir app / reconciliación)* |
| **ALT-06** | HU-01, HU-02 / RF-06 | Transacción liquidada exitosamente en CCE pero falla el servicio de Push/Email o falla compartir por WhatsApp | Caída del proveedor de notificaciones (`5xx`) o WhatsApp no instalado en el dispositivo | Medio | Por definir en Gate 1 *(¿constancia disponible en historial con reintento asíncrono de notificaciones?)* |
| **ALT-07** | HU-01, HU-02 / RF-01, RF-03 | Sesión del usuario expira o cuenta emisora es bloqueada entre la pantalla de confirmación y el envío | Token JWT expira justo antes de confirmar el pago | Alto | Por definir en Gate 1 |

---

## 2. Matriz Sistemática de Edge Cases (6 Dimensiones)

*(Acotada a 2–3 casos de alto impacto por dimensión, con datos/condiciones concretas aterrizadas a KunturPay).*

| ID | HU / RF | Dimensión | Caso Límite Concreto | Datos / Condición de Prueba | Riesgo Potencial | Impacto Esperado si Falla |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **EC-01** | HU-01, HU-02 / RF-03 | **1. Valores Límite (BVA 3 pts)** | Fronteras de monto mínimo y máximo por operación | `S/ 0.99`, `S/ 1.00`, `S/ 1.01`, `S/ 499.99`, `S/ 500.00`, `S/ 500.01`, `S/ 0.00`, `S/ -10.00` | Crítico | Transferencias inválidas o rechazo indebido en límites regulatorios |
| **EC-02** | HU-01, HU-02 / RF-04 | **1. Valores Límite (BVA 3 pts)** | Frontera del umbral de autenticación reforzada (2FA) | `S/ 299.99`, `S/ 300.00`, `S/ 300.01` *(sujeto a resolución de `REQ-01` en Gate 1)* | Crítico | Bypass de 2FA en pagos de alto riesgo o fricción indebida |
| **EC-03** | HU-03 / RF-03 | **1. Valores Límite (BVA 3 pts)** | Frontera de acumulado diario y saldo exacto | Acumulado previo `S/ 1,500.00` + nuevo pago `S/ 499.99` / `S/ 500.00` / `S/ 500.01`; saldo igual al monto (`S/ 120.50` con saldo `S/ 120.50`) | Crítico | Evasión del tope diario `S/ 2,000.00` o saldo negativo |
| **EC-04** | HU-01, HU-02 / RF-05 | **2. Concurrencia e Idempotencia** | Triple toque (*triple-tap*) rápido en botón *"Enviar plata"* / *"Confirmar"* | 3 peticiones paralelas en `< 300 ms` enviando mismo `idempotency_key` (UUID v4) y saldo `S/ 600.00` con monto `S/ 250.00` | Crítico | **Cobro duplicado/triplicado** (incidente histórico de 3.2% / \$45,000 USD) |
| **EC-05** | HU-01, HU-03 / RF-03, RF-05 | **2. Concurrencia e Idempotencia** | Dos sesiones simultáneas del mismo usuario agotando saldo o tope diario | 2 dispositivos/peticiones concurrentes con distintos `idempotency_key` por `S/ 400.00` cada una teniendo saldo `S/ 500.00` (o cupo diario restante `S/ 500.00`) | Crítico | Sobregiro de cuenta o superación concurrente del límite diario `S/ 2,000.00` |
| **EC-06** | HU-03 / RF-03 | **3. Tiempo, Fechas y UTC** | Reinicio del límite diario en cambio de día `America/Lima (UTC-5)` | Operación a las `23:59:59 UTC-5` (alcanza `S/ 2,000.00`) seguida de operación a las `00:00:01 UTC-5` del día siguiente con dispositivo configurado en otra zona horaria (ej. `UTC+0`) | Alto | Bloqueo indebido tras medianoche Lima o evasión manipulando reloj del teléfono |
| **EC-07** | HU-01, HU-02 / RF-04 | **3. Tiempo, Fechas y UTC** | Validación de OTP en frontera de expiración y reloj desfasado | Envío de OTP de 6 dígitos en el segundo `59`, `60` y `61` desde emisión | Alto | Aceptación de OTP vencido o rechazo prematuro en segundo 59 |
| **EC-08** | HU-01 / RF-01, RF-03 | **4. Datos, Formato y Codificación** | Formato de celular de agenda y decimales anómalos | Celular `"+51 987-654-321"`, `"0987654321"`, `"812345678"` (no empieza en 9); montos `"100.125"` (3 decimales), `"100,50"` (coma decimal), `""`, `"NaN"` | Alto | Fallo de parsing silencioso, truncamiento/redondeo erróneo de centavos |
| **EC-09** | HU-02 / RF-02 | **4. Datos, Formato y Codificación** | QR EMVCo corrupto, caracteres Unicode en nombre de comercio o imagen sobredimensionada | QR con checksum CRC alterado en 1 byte; comercio `"Café Ñandú O'Connor 🇵🇪"`; imagen galería de `25 MB` o archivo `.exe` renombrado a `.jpg` | Alto | Crash del decodificador, corrupción de constancia o DoS en carga de galería |
| **EC-10** | HU-01, HU-02, HU-03 / RF-05 | **5. Red, Dispositivo y Entorno** | Cambio de WiFi a 4G o corte total en ventana de *timeout* (`> 5s`) | Pérdida de conectividad en `t = 2.5s` (request ya llegó a CCE pero cliente no recibe respuesta) y reintento automático o manual al recuperar señal | Crítico | Descuento fantasma sin constancia o doble pago al reintentar sin preservar `idempotency_key` |
| **EC-11** | HU-02 / RF-02, RF-05 | **5. Red, Dispositivo y Entorno** | App enviada a segundo plano durante escaneo QR o espera de respuesta CCE | Usuario minimiza KunturPay mientras espera OTP por SMS o tras confirmar pago y retorna 20s después | Medio | Pérdida de estado del formulario, reinicio de flujo con nuevo UUID o doble envío |
| **EC-12** | HU-02 / RF-02 | **6. Seguridad Básica (OWASP)** | Inyección en payload QR (URL maliciosa / XSS / SQLi) | QR conteniendo `https://phishing.test`, `<script>alert(1)</script>` o `' OR 1=1 --` en campos de nombre de comercio/referencia | Crítico | Redirección maliciosa, ejecución de script en vista de constancia/historial o error `500` |
| **EC-13** | HU-01, HU-02, HU-03 / RF-01, RF-03, RF-04 | **6. Seguridad Básica (OWASP)** | Manipulación de payload (IDOR / Tampering de monto) y fuerza bruta OTP/directorio | Interceptar petición y cambiar `monto` de `S/ 100.00` a `S/ 450.00` saltando 2FA, alterar `account_origin_id` por otro usuario, o enviar 50 consultas/min al directorio `RF-01` para enumerar clientes | Crítico | Robo de fondos, evasión de 2FA en servidor y enumeración masiva de PII de los 800,000 usuarios |

---

## 3. Auditoría de Requisitos No Funcionales (ISO/IEC 25010)

| ID | Característica ISO 25010 | Requisito / Métrica Actual `[FUENTE-CTX]` | Brecha Detectada | Severidad | Pregunta / Acción Sugerida |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **RNF-01** | **Eficiencia de Desempeño** | E2E `<= 3.0s (P95)` sobre base de `800,000` usuarios activos (`§1.1`, `§1.3`). | `NO ESPECIFICADO EN INSUMOS`: concurrencia esperada (TPS / usuarios simultáneos en hora pico) ni presupuesto de latencia separado entre App, Core y CCE. | **Alta** | Definir TPS pico para validar carga y el umbral P95 `<= 3.0s`. |
| **RNF-02** | **Fiabilidad y Recuperabilidad** | Tasa de éxito `>= 99.5%`, duplicidad `0%`, *timeout* `> 5s` (`§1.3`, `RF-05`). | `NO ESPECIFICADO EN INSUMOS`: política de *circuit breaker* / degradación controlada ante caída total de CCE y TTL del `idempotency_key` en backend. | **Crítica** | Definir TTL de `idempotency_key` y comportamiento ante indisponibilidad de CCE. |
| **RNF-03** | **Seguridad** | Enmascaramiento nombre (`RF-01`), 2FA/OTP 60s (`RF-04`), cumplimiento INDECOPI/SBS (`§1.2`). | `NO ESPECIFICADO EN INSUMOS`: *rate limiting* en consulta de directorio (`RF-01`) y OTP (`RF-04`), política de cifrado/TLS pinning, anonimización de logs y validación server-side obligatoria de límites y 2FA. | **Crítica** | Confirmar controles anti-enumeración en `RF-01` y validación 100% en backend. |
| **RNF-04** | **Compatibilidad** | App móvil con cámara, galería, FaceID/Huella, Push y WhatsApp (`RF-02`, `RF-04`, `RF-06`, `HU-02`). | `NO ESPECIFICADO EN INSUMOS`: versiones mínimas soportadas de iOS y Android, soporte para dispositivos sin sensor biométrico y versión exacta del estándar EMVCo QR. | **Media** | Especificar matriz mínima de SO móvil y versión EMVCo QR soportada. |
| **RNF-05** | **Usabilidad y Accesibilidad** | Mensajes amigables, pantalla de éxito y constancia (`HU-01`, `HU-02`, `RF-06`). | `NO ESPECIFICADO EN INSUMOS`: criterios de accesibilidad (WCAG / contraste / tamaño de fuente), y guía UX para explicar al cliente un estado `PENDIENTE_VERIFICACION` sin incitarlo a reintentar el pago. | **Alta** | Definir diseño/copy claro para `PENDIENTE_VERIFICACION` (mitiga reintentos manuales). |

---

## 4. Preguntas Complementarias para Quality Gate 1

*(Estrictamente acotadas a 5 preguntas NUEVAS, sin repetir `P-PO-01..05` ni `P-TL-01..03` de Etapa 01A).*

1. **[P-EC-01 | TL — RF-05 / RNF-02]** ¿Cuál es el tiempo de vida (**TTL**) del `idempotency_key` (UUID v4) en backend (ej. 24 horas) y cómo se asegura que si el usuario cierra la app en medio de un *timeout*, al reabrirla no genere un nuevo UUID para el mismo intento pendiente?
2. **[P-EC-02 | TL — RF-03 / RF-05]** Ante dos transferencias simultáneas de la misma cuenta desde dos dispositivos distintos (`EC-05`), ¿se aplicará bloqueo pesimista (`SELECT ... FOR UPDATE`) u optimista sobre el saldo y el contador diario para impedir sobregiros y evasión del límite `S/ 2,000.00`?
3. **[P-EC-03 | PO/TL — RF-01 / RNF-03]** ¿Cuál será el límite de consultas (*rate limit*) al directorio interoperable por usuario/minuto para evitar enumeración masiva de números y nombres enmascarados de los 800,000 clientes?
4. **[P-RNF-01 | TL — RNF-01]** Para pruebas de desempeño y resiliencia sobre los 800,000 usuarios activos, ¿cuál es el volumen pico esperado (**TPS** o transferencias simultáneas en hora pico) y qué versiones mínimas de **iOS / Android** están en alcance?
5. **[P-PO-06 | PO — RNF-04 / RNF-05 / RBT]** Para los usuarios cuyo dispositivo no tiene biometría configurada, ¿el flujo `> S/ 300.00` deriva automáticamente a OTP? Y adicionalmente, ¿cuentas con una **restricción de horas de QA** para la planificación RBT de la Etapa 02?

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 01B)
- [x] Cero duplicación con el Scorecard INVEST y las ambigüedades léxicas ya reportadas en `01-auditoria-hu-invest-dor.md`.
- [x] Se cubrieron las 6 dimensiones de *Edge Cases* (2–3 casos concretos y aterrizados a KunturPay por dimensión) y las 5 características clave de ISO/IEC 25010.
- [x] Todo comportamiento ausente en los insumos quedó marcado como `Por definir en Gate 1` o `NO ESPECIFICADO EN INSUMOS` sin inventar reglas ni SLAs.
- [x] Todas las filas tienen trazabilidad exacta a `HU-XX` / `RF-XX` y nivel de riesgo asignado; preguntas nuevas acotadas a exactamente 5 sin repetir las de `01A`.
