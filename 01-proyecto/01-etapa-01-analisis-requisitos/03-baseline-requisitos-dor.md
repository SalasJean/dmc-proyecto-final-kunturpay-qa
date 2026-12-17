# Baseline Congelado de Requisitos — Definition of Ready (Cierre Etapa 01 / Quality Gate 1)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" (Q3)
- **Plataforma / Arquitectura:** PWA en React (iOS 15+ y Android) + Backend Core Financiero + CCE
- **Dominio:** Fintech / Pagos Inmediatos Interoperables (Perú — CCE, INDECOPI/SBS)
- **Fecha de Cierre Gate 1:** 2026-12-15
- **Estado Quality Gate 1:** **APROBADO (Baseline DoR Congelado)**
- **Fuentes Ancladas:**
  - `[FUENTE-CTX]`: `00-insumos/01-contexto-negocio-y-rf-kunturpay.md`
  - `[FUENTE-HU]`: `00-insumos/02-hu-iniciales-con-deuda-de-calidad.md`
  - `[DECISION-3A]`: Respuestas oficiales del Product Owner / Tech Lead en Sesión *Three Amigos* (Gate 1)

---

## 1. Registro Oficial de Control de Cambios (Change Control — Gate 1)

| ID Cambio | Artefacto Afectado | Especificación Original (`00-insumos/`) | Decisión Oficial Aprobada `[DECISION-3A]` | Justificación |
| :---: | :--- | :--- | :--- | :--- |
| **CC-01** | **RF-04** vs. **§1.3** (`REQ-01`) | Contradicción entre `> S/ 300.00` (§1.3) y `= S/ 300.00` (`RF-04`). | **Monto `< S/ 300.00` (`S/ 1.00–S/ 299.99`):** sesión activa. **Monto `>= S/ 300.00` (`S/ 300.00–S/ 500.00`):** exige biometría o fallback automático a OTP (6 dígitos, 60s). | Elimina ambigüedad crítica en frontera `S/ 300.00` reforzando seguridad. |
| **CC-02** | **RF-02** (`REQ-04`) | Permitía leer QR mediante cámara *"o subiendo una imagen de la galería"*. | **QR estrictamente presencial por cámara en vivo.** Prohibida carga de QR desde galería y envío de QR por WhatsApp/otros medios. Pagos a distancia solo por celular (`HU-01`). | Previene fraude con QRs manipulados a distancia y vectores de carga de archivos maliciosos. |
| **CC-03** | **RF-06** (`REQ-07`) | No incluía compartir comprobante por WhatsApp ni estados en historial. | El **comprobante** (código de 8 dígitos, fecha/hora, destino, monto y estado real) **sí puede compartirse por WhatsApp o correo**, en cualquier estado del historial (no solo `EXITOSA`). | Transparencia ante el cliente y soporte para reclamos. |
| **CC-04** | **HU-03** (`REQ-05`, `REQ-10`) | Una sola HU monolítica mezclando límite diario, timeout CCE e historial. | Dividida en **`HU-03A`** (Límite diario y frecuencia), **`HU-03B`** (Estados, idempotencia y compensación CCE) y **`HU-03C`** (Constancia, notificaciones e historial 30 días). | Cumplimiento INVEST (*Small* e *Independent*) y trazabilidad RTM 1:1. |
| **CC-05** | **Alcance Acceso** *(Nuevo)* | No existían `RF` ni `HU` de Registro oficial ni Login. | Se incorporan **`RF-07` / `HU-00A`** (Registro oficial DNI + celular + nombre + OTP simulado en PWA React) y **`RF-08` / `HU-00B`** (Login con teclado aleatorio 6 dígitos + sesión única estricta por `device_id`). | Requisito core de seguridad y onboarding tipo Yape. |

---

## 2. Catálogo Actualizado de Requerimientos Funcionales (`RF-01` a `RF-08`)

| ID | Nombre | Regla Congelada para Diseño y Pruebas | Prioridad |
| :--- | :--- | :--- | :---: |
| **RF-01** | Búsqueda y Resolución de Destinatario por Celular | Acepta formato `+51 9XXXXXXXX` (con/sin espacios o guiones) y `9XXXXXXXX`, normalizando a 9 dígitos (`9XXXXXXXX`) o seleccionando de agenda. Consulta directorio interoperable mostrando **nombre enmascarado** (ej. `César M.`) y billeteras destino disponibles. | Alta |
| **RF-02** | Lectura y Decodificación de Código QR *(Actualizado `CC-02`)* | Lee códigos QR **estáticos y dinámicos** estándar EMVCo **únicamente mediante cámara en vivo** (presencial; sin carga de galería). Valida integridad del checksum **CRC EMVCo**, rechaza URLs externas/maliciosas y bloquea edición de monto en **QR dinámico** (solo lectura). | Alta |
| **RF-03** | Validación de Saldos, Límites y Frecuencia | Valida en servidor saldo disponible suficiente, rango por operación **`S/ 1.00 <= monto <= S/ 500.00`** (máximo 2 decimales), tope acumulado diario **`<= S/ 2,000.00`** (`America/Lima UTC-5`) y tope de frecuencia **`<= 40 pagos/hora`** por usuario. Operaciones en `PENDIENTE_VERIFICACION` reservan cupo diario; operaciones `REVERSADA` lo liberan de inmediato. | Crítica |
| **RF-04** | Autenticación Reforzada por Umbral *(Actualizado `CC-01`)* | Transferencias **`< S/ 300.00`** se autorizan con sesión activa. Transferencias **`>= S/ 300.00`** exigen **biometría** (FaceID/Huella) o **fallback directo a OTP** (6 dígitos, vigencia `60s`) si no hay biometría disponible. Máximo **3 intentos fallidos** → bloqueo temporal de operaciones durante **15 minutos**, con restablecimiento automático al cumplirse el plazo. | Crítica |
| **RF-05** | Ejecución Atómica, Idempotencia y Compensación CCE | Cargo origen y abono destino atómicos. Cada intención de pago genera un `idempotency_key` (UUID v4) asociado a `user_id + device_id + hash_operación`, persistido localmente en el dispositivo para recuperación tras cierre inesperado (evitando generar nuevo UUID). Botón de pago en estado `disabled` mientras procesa. Si CCE responde con *timeout* **`> 5s`**, la operación pasa a **`PENDIENTE_VERIFICACION`** (saldo retenido); plazo máximo de reconciliación **`15 minutos`**, tras el cual (o ante rechazo CCE) ejecuta **reversa automática** (0% cobros duplicados). | Crítica |
| **RF-06** | Emisión de Constancia, Notificaciones e Historial *(Actualizado `CC-03`)* | Genera constancia única con código de operación de **8 dígitos**, fecha/hora exacta (`UTC-5`), destino, monto y estado actual. Envía **Push y correo electrónico** a emisor y receptor. Permite **compartir comprobante por WhatsApp o correo** independientemente del estado (mostrando el estado real: `EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA` o `FALLIDA`). Historial visible de los últimos **30 días**. | Media |
| **RF-07** | Registro Oficial de Usuario y Vinculación de Dispositivo *(Nuevo `CC-05`)* | Registro con **DNI** (8 dígitos), **número celular** (`+51` / `9XXXXXXXX`) validado por mensaje/código OTP (simulado en la PWA React), **nombre completo** ingresado manualmente por el usuario (sin integración RENIEC) y **clave de 6 dígitos**. Asocia la cuenta al `device_id` del dispositivo registrado. | Crítica |
| **RF-08** | Inicio de Sesión, Teclado Aleatorio y Sesión Única *(Nuevo `CC-05`)* | Login con clave de **6 dígitos** mediante **teclado numérico aleatorio** en cada ingreso; tras **2 minutos de inactividad** en pantalla se reorganizan automáticamente los dígitos. Validación en tiempo real contra servidor verificando credenciales + `device_id`. **Sesión única estricta:** el servidor **rechaza** cualquier inicio de sesión desde un Dispositivo B mientras el Dispositivo A tenga sesión activa. Tras **3 intentos fallidos**, bloqueo temporal de **15 minutos** con restablecimiento automático. | Crítica |

---

## 3. Requisitos No Funcionales Congelados (ISO/IEC 25010)

| ID | Característica ISO 25010 | Especificación Congelada `[FUENTE-CTX + DECISION-3A]` |
| :--- | :--- | :--- |
| **RNF-01** | **Eficiencia de Desempeño** | Tiempo de respuesta E2E `<= 3.0s (P95)`; capacidad diseñada para pico de **250,000 usuarios concurrentes** (sobre base de 800,000 usuarios activos). |
| **RNF-02** | **Fiabilidad y Recuperabilidad** | Tasa de éxito transaccional `>= 99.5%`; riesgo de duplicidad `0%`; *timeout* CCE `> 5s` → `PENDIENTE_VERIFICACION`; reconciliación máxima `15 min` → reversa automática; `idempotency_key` ligado a `device_id` con TTL backend `[SUPUESTO-04: 24 horas]`. |
| **RNF-03** | **Seguridad** | Sesión única estricta por `device_id` validada en tiempo real en servidor; teclado numérico aleatorio (reorganización cada `2 min` de inactividad); bloqueo temporal `15 min` tras `3` intentos fallidos; tope `<= 40 pagos/hora`; enmascaramiento PII (`César M.`); validación 100% server-side de límites, saldo y 2FA; QR solo cámara en vivo. |
| **RNF-04** | **Compatibilidad** | **PWA en React** compatible con **iOS 15+** y **Android** (`[SUPUESTO-01: Android 10+ / Chrome móvil actual]`), con acceso a cámara en vivo y soporte de biometría (con fallback directo a OTP si no existe sensor/configuración). |
| **RNF-05** | **Contratos Estándar HTTP / UX** | Oráculos deterministas en backend: `HTTP 200/201` (éxito), `HTTP 202` (`PENDIENTE_VERIFICACION`), `HTTP 400` (formato/rango/CRC/QR inválido), `HTTP 401/403` (credenciales inválidas, sesión en otro `device_id`, bloqueo temporal 15 min, 2FA requerido), `HTTP 404` (número no afiliado), `HTTP 409` (duplicado idempotente / cuenta ya registrada), `HTTP 422` (saldo insuficiente / límite diario `> S/ 2,000.00`), `HTTP 429` (`> 40 pagos/hora` o exceso de intentos). |

---

## 4. Historias de Usuario Refinadas — Baseline DoR (7 HUs Atómicas)

> **Nota de Narrowing:** Por separación de responsabilidades del STLC (`00-guia-maestra-stlc-istqb.md`), este Baseline congela las **narrativas, reglas de negocio y contratos deterministas**; los **Criterios de Aceptación en BDD/Gherkin** se generarán como fuente única en la **Etapa 03A (`04-diseno-casos-rtm.md`)** una vez priorizados en la **Etapa 02 (RBT)**.

### `HU-00A`: Registro Oficial de Usuario y Vinculación de Dispositivo
- **Narrativa:** *Como* nuevo usuario de KunturPay, *quiero* registrarme ingresando mi DNI, número de celular validado por código de confirmación, nombre completo y clave de 6 dígitos, *para* crear una cuenta segura vinculada a mi dispositivo móvil.
- **Trazabilidad:** `RF-07`, `RNF-03`, `RNF-04`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. Campos obligatorios: `DNI` (8 dígitos numéricos), `celular` (`+51` o `9XXXXXXXX` normalizado a `9XXXXXXXX`), `nombre_completo` (ingreso manual sin RENIEC, trim de espacios y soporte Unicode ej. `ñ`, tildes, apóstrofes), y `clave` (6 dígitos numéricos).
  2. Validación de celular mediante mensaje/código OTP de 6 dígitos con vigencia de `60s` simulado en la PWA React.
  3. Unicidad: 1 cuenta activa por `DNI` y 1 por `celular` (`[SUPUESTO-02]` → duplicado retorna `HTTP 409 Conflict`).
  4. Al confirmar OTP, se registra el `device_id` del dispositivo como único dispositivo autorizado de la cuenta.
- **Evaluación INVEST Post-Refinamiento:** `I:5 | N:4 | V:5 | E:5 | S:5 | T:5` (**Promedio: 4.8 / 5 — READY**).
- **Edge Cases Clave Asociados:** `EC-14` (DNI con letras/7 o 9 dígitos, nombre con XSS/SQLi/Unicode), `EC-15` (re-registro con mismo DNI o celular en otro dispositivo; OTP expirado a los `61s`).

### `HU-00B`: Inicio de Sesión, Teclado Aleatorio y Control de Sesión Única por Dispositivo
- **Narrativa:** *Como* usuario registrado de KunturPay, *quiero* iniciar sesión con mi clave de 6 dígitos en un teclado numérico aleatorio validado contra mi dispositivo registrado, *para* proteger mi cuenta contra robos de clave y accesos simultáneos desde otros equipos.
- **Trazabilidad:** `RF-08`, `RNF-03`, `RNF-04`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. El teclado numérico (`0–9`) se aleatoriza en cada carga de pantalla de login y se **reorganiza automáticamente tras `2 minutos` de inactividad** en pantalla.
  2. La autenticación valida en **tiempo real en servidor** la clave de 6 dígitos junto con el `device_id`.
  3. **Sesión única estricta:** si existe sesión activa en el Dispositivo A, el servidor **rechaza** cualquier intento de login desde un Dispositivo B (`HTTP 403 Forbidden` — estado `SESION_ACTIVA_OTRO_DISPOSITIVO`).
  4. Tras **3 intentos fallidos consecutivos** de clave, la cuenta se bloquea temporalmente por **`15 minutos`** (`HTTP 429 Too Many Requests` / `HTTP 403` con tiempo restante) y se **restablece automáticamente** al cumplir los `15 minutos`.
  5. Cierre automático de sesión tras inactividad autenticada (`[SUPUESTO-03: 5 minutos]`).
- **Evaluación INVEST Post-Refinamiento:** `I:5 | N:4 | V:5 | E:5 | S:5 | T:5` (**Promedio: 4.8 / 5 — READY**).
- **Edge Cases Clave Asociados:** `EC-16` (petición concurrente de login desde Dispositivo A y B en `< 100ms`), `EC-17` (manipulación/spoofing de `device_id` en request; inactividad exacta en `119s` vs `120s`; desbloqueo exacto en min `14:59` vs `15:00`).

### `HU-01`: Transferencia P2P Interoperable por Número de Celular
- **Narrativa:** *Como* usuario autenticado de KunturPay, *quiero* transferir dinero a otro usuario ingresando o seleccionando su número de celular y confirmando la billetera destino y monto, *para* realizar pagos a distancia inmediatos, seguros y sin cobros duplicados.
- **Trazabilidad:** `RF-01`, `RF-03`, `RF-04`, `RF-05`, `RNF-01`, `RNF-03`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. Acepta celular con prefijo `+51`, espacios/guiones o 9 dígitos directos, normalizando a `9XXXXXXXX`; rechaza formatos inválidos (`HTTP 400`).
  2. Consulta directorio interoperable mostrando **nombre enmascarado** (`César M.`) y billeteras disponibles (Yape, Plin, Cajas, KunturPay); si no está afiliado retorna `HTTP 404`.
  3. Monto en soles (`PEN`) con **máximo 2 decimales**: **`S/ 1.00 <= monto <= S/ 500.00`** (`HTTP 400` fuera de rango) y saldo suficiente (`HTTP 422`).
  4. Autenticación reforzada (`RF-04`): `< S/ 300.00` sesión activa; **`>= S/ 300.00`** exige biometría o fallback directo a OTP (`6 dígitos / 60s`); `3` fallos → bloqueo temporal de operaciones `15 minutos`.
  5. Al confirmar: botón `"Enviar plata"` pasa a `disabled`, se genera `idempotency_key` (UUID v4) ligado a `device_id` y se procesa atómicamente (`<= 3.0s P95`).
- **Evaluación INVEST Post-Refinamiento:** `I:4 | N:4 | V:5 | E:5 | S:4 | T:5` (**Promedio: 4.5 / 5 — READY**).

### `HU-02`: Pago Presencial Mediante Escaneo de Código QR EMVCo
- **Narrativa:** *Como* usuario autenticado de KunturPay, *quiero* escanear en vivo con la cámara de mi móvil el código QR EMVCo de un comercio o persona presente en el mismo espacio, *para* pagar de forma directa, segura y sin digitar el número de celular.
- **Trazabilidad:** `RF-02 [CC-02]`, `RF-03`, `RF-04`, `RF-05`, `RNF-03`, `RNF-04`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. Lectura **exclusivamente por cámara en vivo** (presencial); no existe opción de cargar QR desde galería ni recibir/abrir QR desde WhatsApp. Si se deniega permiso de cámara, muestra guía clara para habilitar permiso en iOS/Android.
  2. Decodifica estándar **EMVCo** validando checksum **CRC**; rechaza QRs dañados, alterados o URLs externas maliciosas (`HTTP 400` / rechazo local determinista sin redirección).
  3. **QR Estático:** permite ingresar monto (`S/ 1.00–S/ 500.00`, 2 decimales). **QR Dinámico:** precarga el monto en **solo lectura** (no editable) y valida que cumpla límites y saldo.
  4. Aplica exactamente las mismas reglas de `RF-03` (saldos/límites), `RF-04` (2FA `>= S/ 300.00`, 3 fallos → bloqueo `15 min`) y `RF-05` (`idempotency_key` + botón `disabled`).
- **Evaluación INVEST Post-Refinamiento:** `I:4 | N:4 | V:5 | E:5 | S:4 | T:5` (**Promedio: 4.5 / 5 — READY**).

### `HU-03A`: Control de Límite Diario Acumulado y Tope de Frecuencia
- **Narrativa:** *Como* usuario frecuente de KunturPay, *quiero* que el sistema controle en tiempo real mi acumulado diario de transferencias y la frecuencia horaria de pagos, *para* cumplir los límites regulatorios de fraude y proteger mi saldo.
- **Trazabilidad:** `RF-03`, `RNF-03`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. Tope acumulado diario inclusivo: **`<= S/ 2,000.00`** por usuario (sumando pagos P2P y QR) calculado en el servidor bajo zona horaria **`America/Lima (UTC-5)`** (reinicio exacto a las `00:00:00 UTC-5`, ignorando reloj local del dispositivo). Superarlo retorna `HTTP 422`.
  2. Tope operativo de frecuencia: máximo **`40 pagos por hora`** por usuario (el intento `41` dentro de la ventana retorna `HTTP 429`).
  3. Reserva de cupo: las operaciones en **`PENDIENTE_VERIFICACION`** consumen temporalmente el acumulado diario; si pasan a **`REVERSADA`** o **`FALLIDA`**, liberan el cupo inmediatamente.
- **Evaluación INVEST Post-Refinamiento:** `I:5 | N:4 | V:5 | E:5 | S:5 | T:5` (**Promedio: 4.8 / 5 — READY**).

### `HU-03B`: Máquina de Estados, Idempotencia, Timeout CCE y Compensación
- **Narrativa:** *Como* usuario de KunturPay, *quiero* que cada intención de pago tenga un control estricto de idempotencia y reconciliación ante fallos de red o demoras interbancarias, *para* garantizar 0% de cobros duplicados y saber el estado exacto de mi dinero incluso si la app se cierra inesperadamente.
- **Trazabilidad:** `RF-05`, `RNF-01`, `RNF-02`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. Máquina de estados oficial: `INICIADA` → `EXITOSA` | `FALLIDA` | `PENDIENTE_VERIFICACION` → (`EXITOSA` | `REVERSADA`).
  2. `idempotency_key` (UUID v4) asociado a `user_id + device_id + hash_operación`, guardado de forma persistente en el dispositivo hasta resolución. Al reabrir la app tras cierre inesperado, consulta el estado del key existente sin generar nuevo UUID; reintentos paralelos con el mismo key devuelven el resultado/estado de la intención original (`HTTP 409` en curso o respuesta cacheada, 0% doble cargo).
  3. Si CCE excede **`> 5 segundos`** (*timeout*), la operación transiciona a **`PENDIENTE_VERIFICACION`** (`HTTP 202`) manteniendo el saldo retenido (nunca descontado sin confirmar).
  4. **Reconciliación automática:** plazo máximo de **`15 minutos`**; si CCE confirma éxito pasa a `EXITOSA` y dispara `RF-06`; si CCE confirma rechazo o vence el plazo de `15 min` sin confirmación, ejecuta **reversa automática** (`REVERSADA`), liberando saldo y cupo diario.
- **Evaluación INVEST Post-Refinamiento:** `I:5 | N:4 | V:5 | E:5 | S:5 | T:5` (**Promedio: 4.8 / 5 — READY**).

### `HU-03C`: Emisión de Constancia, Notificaciones, Compartir Comprobante e Historial (30 Días)
- **Narrativa:** *Como* usuario de KunturPay, *quiero* recibir constancias verificables y notificaciones de mis transferencias, consultar mi historial de los últimos 30 días y compartir el comprobante por WhatsApp o correo, *para* llevar control de mis movimientos y respaldar cualquier operación.
- **Trazabilidad:** `RF-06 [CC-03]`, `RNF-03`, `RNF-05`.
- **Reglas de Negocio Congeladas:**
  1. Constancia única con: **código de operación de 8 dígitos**, fecha y hora exacta (`America/Lima UTC-5`), destinatario/comercio, billetera destino, monto en `S/` y **estado explícito de la operación**.
  2. Envío de **notificación Push y correo electrónico** al emisor y receptor al finalizar la transacción (fallo del proveedor de notificación no revierte una transferencia ya `EXITOSA` en CCE; reintento asíncrono).
  3. **Historial de movimientos:** muestra los últimos **30 días** ordenados cronológicamente (más reciente primero) incluyendo los 4 estados (`EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA`).
  4. **Compartir comprobante:** permitido mediante **WhatsApp y correo electrónico** para **cualquier estado** mostrado en el comprobante/historial, reflejando siempre de forma visible e inalterable el estado real de la operación.
- **Evaluación INVEST Post-Refinamiento:** `I:5 | N:4 | V:5 | E:5 | S:5 | T:5` (**Promedio: 4.8 / 5 — READY**).

---

## 5. Registro Explícito de Supuestos Operativos (Narrowing)

Los siguientes 4 micro-detalles no fueron especificados textualmente y quedan documentados de forma transparente para trazabilidad (modificables en cualquier momento antes de Etapa 03):

| ID Supuesto | Parámetro | Valor Adoptado | Impacto |
| :---: | :--- | :--- | :--- |
| **`SUPUESTO-01`** | Versión mínima Android (PWA) | `Android 10+` con Chrome móvil actual (junto con `iOS 15+` confirmado) | Matriz de compatibilidad `RNF-04`. |
| **`SUPUESTO-02`** | Unicidad en registro (`HU-00A`) | 1 cuenta activa por `DNI` y 1 por `celular` (`HTTP 409` en duplicado) | Prevención de suplantación en `RF-07`. |
| **`SUPUESTO-03`** | Expiración de sesión autenticada | `5 minutos` de inactividad en sesión activa (distinto de los `2 min` de reorganización del teclado en pantalla de login) | Seguridad de sesión `RF-08`. |
| **`SUPUESTO-04`** | TTL backend del `idempotency_key` | `24 horas` en backend (cubriendo con holgura los `15 min` de reconciliación y posibles cierres prolongados de la PWA) | Protección anti-duplicidad `RF-05`. |

---

## 6. Checklist Definition of Ready (DoR) — Estado Final Gate 1

- [x] Narrativa clara (`Como / Quiero / Para`) en las **7 HUs atómicas**.
- [x] Reglas de negocio explícitas, cuantificables y **sin contradicciones** (`CC-01` a `CC-05` resueltos).
- [x] Dependencias técnicas y plataforma objetivo definidas (**PWA React — iOS 15+ y Android**).
- [x] Oráculos deterministas acordados (`RNF-05`: códigos HTTP, estados exactos, tiempos y límites).
- [x] Todas las HUs cumplen **INVEST $\ge 4.5 / 5$** (sin historias monolíticas).

> **Estado Oficial Quality Gate 1:** **CERRADO Y APROBADO** — Listo para pasar a **Etapa 02 (`03-plan-pruebas-rbt.md`)** previa confirmación del usuario.
