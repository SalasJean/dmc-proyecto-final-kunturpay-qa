# Acta Oficial de Sesión Three Amigos y Control de Cambios — Etapa 01
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Plataforma:** PWA en React (iOS 15+ y Android `SUPUESTO-01: Android 10+`) + Backend Core + CCE
- **Fecha de Sesión:** 2026-12-15
- **Roles Participantes:** Product Owner (Negocio/UX), Tech Lead / Arquitecto (Backend/PWA), Principal Quality Engineer (QA)
- **Insumos de Origen:** Preguntas *Three Amigos* de [`01-auditoria-hu-invest-dor.md`](./01-auditoria-hu-invest-dor.md) (`P-PO-01..05`, `P-TL-01..03`) y [`02-edge-cases-flujos-y-rnf.md`](./02-edge-cases-flujos-y-rnf.md) (`P-EC-01..03`, `P-RNF-01`, `P-PO-06`), más Bloque A/B/C de nuevas HUs.

---

## 1. Registro Completo de Decisiones Acordadas (Pregunta por Pregunta)

| ID Pregunta | Origen | Tema / Alcance | Decisión Oficial Acordada (`PO / TL / QA`) | Impacto Directo en Diseño y Pruebas |
| :---: | :---: | :--- | :--- | :--- |
| **P-PO-01** | 01A | Umbral 2FA en frontera `S/ 300.00` (`RF-04` vs. §1.3) | Monto **`< S/ 300.00`** (`S/ 1.00–299.99`): sesión activa. Monto **`>= S/ 300.00`** (`S/ 300.00–500.00`): exige **biometría** o fallback directo a OTP (6 dígitos, `60s`). | Fija BVA 3-pt exactos (`299.99` sin 2FA vs. `300.00` / `300.01` con 2FA). Genera **`CC-01`**. |
| **P-PO-02** | 01A | Normalización de celular `+51` (`HU-01 / RF-01`) | Aceptar tanto formato `+51` (con/sin espacios o guiones) como formato normal de 9 dígitos (`9XXXXXXXX`), normalizando automáticamente a `9XXXXXXXX` antes de consultar el directorio interoperable. | Casos obligatorios de sanitización/normalización y formatos inválidos (`HTTP 400`). |
| **P-TL-01** | 01A | Contratos HTTP y precisión decimal (`RF-03`, `RF-05`) | Confirmado uso de contratos estándar HTTP (`200/201`, `202`, `400`, `401/403`, `404`, `409`, `422`, `429`), botón `"Enviar plata"` en estado `disabled` mientras procesa y montos con **máximo 2 decimales**. | Habilita oráculos 100% deterministas en Gherkin y pruebas de contrato API. |
| **P-PO-03** | 01A | QR Dinámico solo lectura y alcance WhatsApp (`RF-02`, `RF-06`) | En **QR dinámico**, el monto queda en **solo lectura (`readonly`)** por seguridad. El **QR NO se comparte por WhatsApp ni otros medios** (uso estrictamente presencial). El **comprobante** sí se puede compartir por WhatsApp y correo. | Genera **`CC-02`** y **`CC-03`**; elimina carga de archivos y agrega verificación de `readonly` + anti-tampering server-side. |
| **P-PO-04** | 01A | Fallos de biometría/OTP (`RF-04`) | Máximo **3 intentos fallidos**; al agotarlos, se **bloquea temporalmente cualquier operación** del usuario durante **`15 minutos`**, restableciéndose automáticamente al vencer el plazo. | Pruebas BVA de `2` vs `3` fallos y desbloqueo en `14m59s` vs `15m00s`. |
| **P-TL-02** | 01A | Carga de QR desde galería (`RF-02`) | **Vetada por seguridad:** no se permite subir QR desde galería; lectura únicamente por **cámara en vivo** entre personas o comercios en el mismo espacio físico. | Modifica `RF-02` (`CC-02`); caso explícito verificando ausencia de `<input type="file">` y rechazo API. |
| **P-PO-05** | 01A | Límite diario `S/ 2,000.00` y splitting `HU-03` (`RF-03`) | Tope inclusivo **`<= S/ 2,000.00`** (`America/Lima UTC-5`). Operaciones en `PENDIENTE_VERIFICACION` **reservan temporalmente** el cupo diario; al pasar a `REVERSADA` lo liberan. Confirmada división de `HU-03` en **`HU-03A`**, **`HU-03B`** y **`HU-03C`**. | Genera **`CC-04`**; trazabilidad RTM 1:1 y pruebas de reserva/liberación + medianoche `UTC-5`. |
| **P-TL-03** | 01A | Timeout CCE `> 5s` y reconciliación (`RF-05`) | Si CCE supera `5s`, pasa a **`PENDIENTE_VERIFICACION`** (`HTTP 202`) con saldo retenido; plazo máximo de reconciliación **`15 minutos`**, tras el cual (o ante rechazo CCE) ejecuta **reversa automática** (`REVERSADA`). | Define la máquina de estados determinista y frontera BVA `14m59s` vs `15m00s`. |
| **P-EC-01** | 01B | `idempotency_key` ligado al móvil y separación TTL vs. timeout | Separar *timeout* de red (`> 5s`) del TTL del `idempotency_key` en backend (`[SUPUESTO-04: 24h]`), asociándolo a `user_id + device_id + hash_operación` y persistido en el móvil para consultar estado al reabrir sin generar otro UUID. | Elimina riesgo de cobro doble tras cierre forzado de PWA en medio de un timeout. |
| **P-EC-02** | 01B | Sesiones simultáneas en 2 dispositivos (`RF-08`) | **Sesión única estricta por `device_id`:** prohibido acceder desde 2 dispositivos simultáneos; el servidor rechaza en tiempo real cualquier petición desde un Dispositivo B mientras el Dispositivo A esté activo (`HTTP 403`). | Da origen a **`HU-00B`** (`RF-08`) + pruebas de rechazo en tiempo real y concurrencia de login. |
| **P-EC-03** | 01B | Límite de frecuencia operativa (`RNF-03`) | Tope de **`40 pagos por hora`** por usuario (intento `#41` retorna `HTTP 429`). | Pruebas BVA `39`, `40`, `41` pagos dentro de una ventana de 60 min. |
| **P-RNF-01** | 01B | Pico de carga y compatibilidad móvil (`RNF-01`, `RNF-04`) | Capacidad proyectada para pico de **`250,000` usuarios concurrentes** en **PWA React** para **iOS 15+** y **Android** (`[SUPUESTO-01: Android 10+]`). | Define alcance de pruebas de carga controlada (`R-07`) y compatibilidad Safari iOS / Chrome Android. |
| **P-PO-06** | 01B | Fallback sin biometría y restricción de horas QA | Si el dispositivo no tiene biometría, deriva **directamente a OTP** (6 dígitos / `60s`). Restricción de horas QA fijada posteriormente en **`24.0 horas`** para Etapa 02. | Elimina bloqueo a usuarios sin sensor biométrico y calibra el modelo RBT de Etapa 02. |
| **BLOQ-A1** | 3A-Nuevas | Registro Oficial estilo Yape (`HU-00A / RF-07`) | Registro con **DNI** (8 dígitos), **celular** validado por mensaje OTP **simulado en la PWA React**, **nombre completo ingresado manualmente** (sin acceso a RENIEC), **clave de 6 dígitos** y vinculación a `device_id`. | Crea **`HU-00A` / `RF-07`** (`CC-05`); pruebas de formato, Unicode, XSS, OTP 60s y unicidad (`SUPUESTO-02`). |
| **BLOQ-A2** | 3A-Nuevas | Login con teclado aleatorio e inactividad (`HU-00B / RF-08`) | Clave de **6 dígitos** en **teclado numérico aleatorio** en cada ingreso; tras **`2 minutos` de inactividad** en pantalla se reorganizan automáticamente los números. Validación en tiempo real en servidor con `device_id`; bloqueo `15 min` tras `3` intentos fallidos. | Crea **`HU-00B` / `RF-08`** (`CC-05`); pruebas BVA `119s/120s/121s`, aleatoriedad y anti-spoofing `device_id`. |
| **BLOQ-B3** | 3A-Nuevas | Historial 30 días y compartir comprobante (`HU-03C / RF-06`) | El historial muestra los últimos **`30 días`** con los 4 estados (`EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA`), permitiendo **compartir el comprobante por WhatsApp o correo en cualquier estado** (mostrando visiblemente el estado real). | Refina `HU-03C` (`CC-03`); BVA `30 vs 31 días` y verificación de estado visible al compartir. |

---

## 2. Resumen de Control de Cambios Aprobados (`CC-01` a `CC-05`)

- **`CC-01` (Modifica `RF-04` y §1.3):** Umbral 2FA unificado en **`>= S/ 300.00`** (`S/ 1.00–299.99` sesión activa; `S/ 300.00–500.00` biometría o fallback directo OTP `60s`).
- **`CC-02` (Modifica `RF-02`):** Eliminada carga de QR desde galería y envío de QR por mensajería; QR estrictamente presencial por cámara en vivo.
- **`CC-03` (Amplía `RF-06`):** Incorpora historial de `30 días` (4 estados) y opción de compartir comprobante por WhatsApp/correo en cualquier estado reflejando el estado real.
- **`CC-04` (Divide `HU-03`):** Descompone `HU-03` en `HU-03A`, `HU-03B` y `HU-03C` para cumplimiento INVEST (*Small* e *Independent*).
- **`CC-05` (Amplía Alcance):** Incorpora módulo de Acceso Seguro en PWA React (`HU-00A / RF-07` Registro Oficial y `HU-00B / RF-08` Login Teclado Aleatorio + Sesión Única `device_id`).

---

## 3. Aprobación Formal del Acta
- **Estado:** **APROBADA** por el equipo *Three Amigos* (PO / Tech Lead / QA).
- **Artefacto derivado congelado:** [`03-baseline-requisitos-dor.md`](./03-baseline-requisitos-dor.md).
