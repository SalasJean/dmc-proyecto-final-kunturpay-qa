# Entregable 02 — Lista de Requerimientos del Sistema a Testear (KunturPay)

- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Release Q3)
- **Alumno:** Jean Salas Yupanqui | **Institución:** DMC — Especialización en QA & Testing Engineering
- **Repositorio GitHub:** https://github.com/SalasJean/dmc-proyecto-final-kunturpay-qa
- **Plataforma:** PWA en React (iOS 15+ y Android) + Backend Node.js v24 / Express 5 (TypeScript) + Stub CCE
- **Normas Aplicadas:** ISTQB CTFL v4.0 · ISO/IEC/IEEE 29119 · ISO/IEC 25010
- **Fecha Baseline:** 2026-12-17

---

## 1. Caso de Negocio y Resumen del Sistema

### 1.1 Contexto Ejecutivo
**KunturPay** es una Fintech peruana con **800,000+ usuarios activos** que compite en el ecosistema de pagos inmediatos interoperables del Perú (Yape, Plin y cajas municipales) liquidados en tiempo real mediante la **Cámara de Compensación Electrónica (CCE)**.

Para el **Release Q3**, el objetivo es lanzar el módulo **"Pago Inmediato Interoperable P2P y QR" + Acceso Seguro**, permitiendo enviar dinero mediante número de celular o escaneo presencial de código QR EMVCo con protección estricta contra fraudes y cobros duplicados.

### 1.2 Problema de Negocio (Punto de Dolor Operativo)
En el lanzamiento previo, la ausencia de reglas claras de concurrencia, *timeouts* e idempotencia provocó que el **3.2%** de las transacciones en hora pico se duplicaran por *doble/triple toque*, causando pérdidas por **$45,000 USD** y reclamos ante **INDECOPI / SBS**.

### 1.3 Objetivos de Negocio (KPIs) y Límites Operativos
- **Latencia End-to-End (SLA):** `<= 3.0 segundos` en percentil 95 (`P95`).
- **Tasa de éxito transaccional:** `>= 99.5%` en condiciones normales de red.
- **Riesgo de duplicidad:** **`0%`** de cobros dobles ante reintentos o cierres inesperados.
- **Escala objetivo:** `250,000` usuarios concurrentes en pico.
- **Límites regulatorios y antifraude:**
  - Monto mínimo por operación: **`S/ 1.00`** | Monto máximo por operación: **`S/ 500.00`** (máx. 2 decimales).
  - Tope acumulado diario inclusivo: **`<= S/ 2,000.00`** (`America/Lima UTC-5`).
  - Tope operativo de frecuencia: **`<= 40 pagos/hora`** por usuario.
  - Autenticación reforzada (2FA): obligatoria para operaciones **`>= S/ 300.00`** (biometría o fallback directo a OTP de 6 dígitos con TTL `60s`).

---

## 2. Lista de Requerimientos Funcionales (`RF-01` a `RF-08` — Baseline Congelado)

> **Trazabilidad Shift-Left:** A los 6 requerimientos iniciales (`RF-01`–`RF-06`) se les aplicó auditoría estática ISTQB en Etapa 01 y sesión *Three Amigos* (Gate 1), resolviendo contradicciones (`CC-01`–`CC-04`) e incorporando formalmente los requerimientos de acceso seguro (`RF-07` y `RF-08`, cambio `CC-05`).

| ID | Nombre del Requerimiento | Descripción Funcional y Reglas Congeladas | Prioridad | Control de Cambio |
| :---: | :--- | :--- | :---: | :---: |
| **RF-01** | **Búsqueda y Resolución de Destinatario por Celular** | Acepta celular en formato `+51 9XXXXXXXX` (con/sin espacios o guiones) y `9XXXXXXXX`, normalizando a 9 dígitos (`9XXXXXXXX`) o seleccionando desde agenda. Consulta el directorio interoperable CCE mostrando **nombre enmascarado** (ej. `César M.`) y billeteras destino disponibles antes de confirmar. | Alta | Base refinada |
| **RF-02** | **Lectura y Decodificación de Código QR EMVCo** | Lee códigos QR **estáticos y dinámicos** bajo estándar EMVCo **exclusivamente mediante cámara en vivo** (pago presencial; **prohibida carga desde galería** o envío de QR por WhatsApp). Valida checksum **CRC-16 EMVCo**, rechaza URLs externas/XSS y bloquea edición de monto en **QR dinámico (`readonly`)**. | Alta | **`CC-02`** |
| **RF-03** | **Validación de Saldos, Límites y Frecuencia** | Valida en servidor saldo disponible suficiente, rango **`S/ 1.00 <= monto <= S/ 500.00`** (máx. 2 decimales), tope acumulado diario inclusivo **`<= S/ 2,000.00`** (`America/Lima UTC-5`, ignorando reloj del móvil) y tope de **`<= 40 pagos/hora`**. Operaciones en `PENDIENTE_VERIFICACION` reservan cupo; `REVERSADA` lo libera inmediatamente. | Crítica | Refinado Gate 1 |
| **RF-04** | **Autenticación Reforzada por Umbral de Monto (2FA)** | Transferencias **`< S/ 300.00`** (`S/ 1.00–S/ 299.99`) se autorizan con la sesión activa. Transferencias **`>= S/ 300.00`** (`S/ 300.00–S/ 500.00`) exigen **biometría** o **fallback directo a OTP** (6 dígitos, vigencia exacta `<= 60s`). Al **3er fallo consecutivo**, bloqueo temporal de operaciones por **`15 minutos`** con restablecimiento automático. | Crítica | **`CC-01`** |
| **RF-05** | **Ejecución Atómica, Idempotencia y Compensación CCE** | Cargo origen y abono destino atómicos. Cada intención genera un **`idempotency_key` (UUID v4)** ligado a `user_id + device_id + payload_hash`, persistido localmente para recuperación tras cierre inesperado sin generar nuevo UUID. Botón de pago en `disabled` mientras procesa. Timeout CCE **`> 5s`** → **`PENDIENTE_VERIFICACION`** (`HTTP 202`, saldo retenido); reconciliación máxima **`15 min`** → `EXITOSA` o **reversa automática** (`REVERSADA`). | Crítica | Refinado Gate 1 |
| **RF-06** | **Emisión de Constancia, Notificaciones e Historial** | Genera comprobante único con **código de operación de 8 dígitos**, fecha/hora exacta (`UTC-5`), destino, monto y **estado real explícito**. Envía Push y correo electrónico asíncronos a emisor y receptor. Historial visible de los últimos **`30 días`** en los 4 estados (`EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA`), permitiendo **compartir comprobante por WhatsApp o correo** en cualquier estado. | Media | **`CC-03`** |
| **RF-07** | **Registro Oficial de Usuario y Vinculación de Dispositivo** | Registro oficial con **DNI** (8 dígitos), **celular** (`+51`/`9XXXXXXXX`) validado por OTP simulado en la PWA React (`TTL 60s`), **nombre completo** manual (sin RENIEC, soporte Unicode) y **clave de 6 dígitos**. Unicidad estricta por DNI y celular (`HTTP 409`) y vinculación directa al `device_id`. | Crítica | **`CC-05`** *(Nuevo)* |
| **RF-08** | **Inicio de Sesión, Teclado Aleatorio y Sesión Única** | Login con clave de **6 dígitos** sobre **teclado numérico aleatorio** en cada carga y reorganización automática tras **`2 minutos` (`120s`) de inactividad**. Validación en tiempo real en servidor de credenciales + `device_id`. **Sesión única estricta:** rechaza Dispositivo B (`HTTP 403`) mientras Dispositivo A esté activo. Bloqueo temporal **`15 min`** al 3er fallo con desbloqueo automático. | Crítica | **`CC-05`** *(Nuevo)* |

---

## 3. Lista de Requerimientos No Funcionales (`RNF-01` a `RNF-05` — ISO/IEC 25010)

| ID | Característica ISO 25010 | Especificación Verificable |
| :---: | :--- | :--- |
| **RNF-01** | **Eficiencia de Desempeño** | Latencia E2E `<= 3.0s (P95)`; arquitectura dimensionada para pico de `250,000` usuarios concurrentes. |
| **RNF-02** | **Fiabilidad y Recuperabilidad** | Tasa de éxito `>= 99.5%`; `0%` cobros duplicados; timeout CCE `> 5s` → `PENDIENTE_VERIFICACION`; reversa automática a `15 min`; TTL backend de `idempotency_key` de `24 horas` (`SUPUESTO-04`). |
| **RNF-03** | **Seguridad** | Sesión única estricta por `device_id`, teclado aleatorio `2 min`, bloqueo `15 min` tras `3` fallos, expiración de sesión inactiva `5 min` (`SUPUESTO-03`), `<= 40 pagos/h`, protección server-side contra Bypass 2FA / IDOR / SQLi / XSS / Tampering, enmascaramiento PII y Zero-PII en logs/caché. |
| **RNF-04** | **Compatibilidad** | PWA en React compatible con **iOS 15+** (Safari) y **Android 10+** (`SUPUESTO-01`, Chrome móvil), soporte de cámara en vivo y fallback automático a OTP si no existe biometría. |
| **RNF-05** | **Contratos Estándar HTTP / API** | OpenAPI 3.0.3 (`9` endpoints) con oráculos deterministas: `200/201` (éxito), `202` (`PENDIENTE_VERIFICACION`), `400` (formato/rango/CRC/tampering), `401` (credenciales/OTP/sesión expirada), `403` (sesión en otro equipo/2FA requerido/IDOR/galería QR), `404` (no afiliado), `409` (duplicado idempotente/cuenta ya registrada/transición prohibida), `422` (saldo insuficiente/tope diario/QR usado o vencido), `429` (`> 40 pagos/h` o bloqueo `15 min`). |

---

## 4. Registro de Control de Cambios (Gate 1 — Three Amigos)

| ID | Cambio Aprobado | Impacto |
| :---: | :--- | :--- |
| **CC-01** | Unificación del umbral 2FA (`RF-04`) a **`>= S/ 300.00`** (`S/ 1.00–299.99` sin 2FA; `S/ 300.00–500.00` exige 2FA). | Resuelve contradicción bloqueante de especificación inicial. |
| **CC-02** | Eliminación de subida de QR por galería y prohibición de envío de QR por WhatsApp (`RF-02`). | Canal QR 100% presencial por cámara en vivo. |
| **CC-03** | Habilitación para compartir comprobante por WhatsApp/correo en los 4 estados e historial de `30 días` (`RF-06`). | Transparencia de estado real ante el usuario. |
| **CC-04** | División de la `HU-03` monolítica en 3 historias atómicas: `HU-03A`, `HU-03B` y `HU-03C`. | Cumplimiento INVEST y trazabilidad RTM 1:1. |
| **CC-05** | Incorporación formal de `RF-07 / HU-00A` (Registro) y `RF-08 / HU-00B` (Login seguro y sesión única). | Cobertura completa de seguridad desde el onboarding. |
