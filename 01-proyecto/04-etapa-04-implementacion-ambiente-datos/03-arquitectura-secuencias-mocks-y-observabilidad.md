# Arquitectura Fullstack, Secuencias, Dobles de Prueba y Observabilidad — Etapa 04
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Stack Oficial:** Frontend **PWA React (TypeScript)** + Backend **Node.js / TypeScript** + Automatización **Playwright (TypeScript)** *(cero Python)*
- **Complementa:** [`02-contrato-openapi-kunturpay.yaml`](./02-contrato-openapi-kunturpay.yaml) y [`01-implementacion-datos-y-smoke.md`](./01-implementacion-datos-y-smoke.md)
- **Fecha:** 2026-12-16

---

## 1. Diagramas de Secuencia End-to-End (Validación Arquitectónica Pre-Código)

### 1.1 Secuencia 1 — Registro Oficial (`HU-00A`) y Login Teclado Aleatorio + Sesión Única `device_id` (`HU-00B`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Usuario KunturPay
    participant PWA as PWA React (iOS 15+ / Android)
    participant API as API Backend (Node/TS)
    participant DB as BD Transaccional (Sesiones + Usuarios)

    Note over Usuario,PWA: HU-00A Registro Oficial (Sin RENIEC + OTP Simulado React)
    Usuario->>PWA: Ingresa DNI (8 dig), celular, nombre manual y clave 6 dig
    PWA-->>Usuario: Muestra codigo OTP simulado (6 dig, TTL 60s)
    Usuario->>PWA: Confirma OTP simulado
    PWA->>API: POST /v1/auth/register (X-Device-Id: DEV-IOS-001)
    API->>DB: Verifica unicidad DNI/celular (SUPUESTO-02) y vincula DEV-IOS-001
    API-->>PWA: HTTP 201 Created (Cuenta activa ligada a DEV-IOS-001)

    Note over Usuario,PWA: HU-00B Login con Teclado Aleatorio (Reorganizacion cada 2 min)
    PWA->>PWA: Genera permutacion aleatoria 0-9 (reinicia cada 120s de inactividad)
    Usuario->>PWA: Ingresa clave 6 digitos en DEV-IOS-001
    PWA->>API: POST /v1/auth/login (X-Device-Id: DEV-IOS-001)
    API->>DB: Valida clave + device_id en tiempo real
    API-->>PWA: HTTP 200 OK (JWT activo en DEV-IOS-001)

    Note over API,DB: Intento simultaneo desde Dispositivo B (DEV-AND-002)
    PWA->>API: POST /v1/auth/login (X-Device-Id: DEV-AND-002)
    API->>DB: Detecta sesion activa en DEV-IOS-001
    API-->>PWA: HTTP 403 Forbidden (SESION_ACTIVA_OTRO_DISPOSITIVO)
```

### 1.2 Secuencia 2 — Timeout CCE (`> 5s`) → `HTTP 202` → Reconciliación Máx. `15 min` y Recuperación tras Cierre PWA (`HU-03B`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Usuario KunturPay
    participant PWA as PWA React (Persistencia Local Key)
    participant API as API Backend (Node/TS)
    participant DB as BD ACID (Ledger + Outbox)
    participant Worker as Worker Reconciliador (15 min)
    participant CCE as CCE / CCE-Stub

    Usuario->>PWA: Pulsa "Enviar plata" (UUID v4 ligado a DEV-IOS-001)
    PWA->>PWA: Boton -> disabled + guarda idempotency_key localmente
    PWA->>API: POST /v1/transfers (Idempotency-Key, X-Device-Id)
    API->>DB: Bloqueo atomico por user_id + retiene saldo y cupo diario
    API->>CCE: Envia orden CCE (no aborta a 3s; timeout a 5000 ms)
    Note over API,CCE: CCE excede 5000 ms
    API->>DB: Estado -> PENDIENTE_VERIFICACION + evento Outbox
    API-->>PWA: HTTP 202 Accepted (PENDIENTE_VERIFICACION)

    opt Si usuario cierra forzadamente la PWA y reabre a los 10s
        PWA->>API: GET /v1/transfers/{idempotency_key} (sin generar nuevo UUID)
        API-->>PWA: Estado real sincronizado (0% cobro doble)
    end

    Note over Worker,CCE: Reconciliacion asincrona (ventana maxima 15 min = 900s)
    Worker->>CCE: Consulta estado autoritativo por idempotency_key
    alt CCE confirma liquidacion <= 15 min
        CCE-->>Worker: CONFIRMED
        Worker->>DB: PENDIENTE_VERIFICACION -> EXITOSA + emite codigo 8 digitos (RF-06)
    else CCE rechaza o vence 15:00 min sin confirmacion
        CCE-->>Worker: REJECTED / TIMEOUT_15M
        Worker->>DB: PENDIENTE_VERIFICACION -> REVERSADA + libera saldo y cupo diario
    end
```

### 1.3 Secuencia 3 — QR Presencial Solo Cámara (`CC-02`) + 2FA `>= S/ 300.00` (`CC-01`) + Bloqueo `15 min`

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Usuario KunturPay
    participant PWA as PWA React (Solo Camara Live)
    participant API as API Backend
    participant Auth as Biometria SO / Fallback OTP 60s

    Usuario->>PWA: Abre lector QR (sin boton galeria ni input file)
    PWA->>API: POST /v1/qr/resolve (capture_source=CAMERA_LIVE)
    API-->>PWA: HTTP 200 (CRC-16 OK; QR dinamico -> amount_readonly=true)

    alt Monto >= S/ 300.00 (CC-01)
        alt Dispositivo con Biometria
            PWA->>Auth: Solicita FaceID / Huella (max 3 intentos)
        else Dispositivo sin Biometria
            PWA->>Auth: Fallback directo a OTP 6 digitos (TTL 60s, max 3 intentos)
        end
        alt 3 intentos fallidos consecutivos
            API-->>PWA: HTTP 429 OPERACIONES_BLOQUEADAS_15M (restablece automatico a 15:00)
        else 2FA aprobada
            PWA->>API: POST /v1/transfers (con auth_2fa_token)
            API-->>PWA: HTTP 200 OK (EXITOSA + comprobante compartible WhatsApp/Correo)
        end
    else Monto < S/ 300.00
        PWA->>API: POST /v1/transfers (sesion activa)
        API-->>PWA: HTTP 200 OK (EXITOSA)
    end
```

### 1.4 Secuencia 4 — Concurrencia en Saldo, Límite Diario (`UTC-5`) y Tope `40 pagos/h` (`HU-03A`)

```mermaid
sequenceDiagram
    autonumber
    participant Req1 as Peticion 1 (S/ 400.00, UUID-A)
    participant Req2 as Peticion 2 (S/ 400.00, UUID-B)
    participant API as API Backend
    participant DB as BD Transaccional (America/Lima UTC-5)

    Note over DB: Saldo disponible = S/ 500.00 | Acumulado hoy (EXITOSA + PENDIENTE) = S/ 1,500.00
    par Peticiones paralelas < 50ms del mismo usuario
        Req1->>API: POST /v1/transfers (UUID-A)
        Req2->>API: POST /v1/transfers (UUID-B)
    end
    API->>DB: Req1 adquiere bloqueo atomico por user_id
    API->>DB: Req2 espera liberacion de bloqueo
    DB-->>API: Req1 valida saldo (500>=400), cupo (1900<=2000) y frecuencia (<=40/h) -> OK
    API-->>Req1: HTTP 200 OK (Saldo restante S/ 100.00)
    DB-->>API: Req2 lee saldo real S/ 100.00 < S/ 400.00 -> RECHAZA
    API-->>Req2: HTTP 422 SALDO_INSUFICIENTE
```

---

## 2. Estrategia de Dobles de Prueba (Virtualización en TypeScript / Node.js)

| Dependencia Externa | Tipo de Doble | Implementación (100% TypeScript) | Perfiles Deterministas (`X-Mock-CCE-Profile` / Flags) |
| :--- | :--- | :--- | :--- |
| **CCE / Core Interbancario** | **Stub con Estado (`CCE-Stub`)** | Servidor HTTP Express/Fastify (TS) controlado por header `X-Mock-CCE-Profile` | `NOMINAL_OK` (`350–1200ms`), `SLOW_NO_CUT` (`4500ms`), `TIMEOUT_THEN_CONFIRMED` (`6200ms` → `EXITOSA`), `TIMEOUT_15M_REVERSAL` (`6200ms` → `REVERSADA`), `DEST_ACCOUNT_BLOCKED` (`HTTP 422`) |
| **Directorio Interoperable** | **Fake In-Memory DB** | Cargado desde `05-datasets-sinteticos-kunturpay.json` (`900000001..900000099`) | `ACTIVE` (`Plin`/`Yape`/`CajaMunicipal`), `NOT_FOUND` (`900000099`), `BLOCKED` (`900000098`) |
| **OTP SMS / PWA React** | **Sandbox Simulado** | Banner/modal simulado en la PWA React + validación TTL server-side (`60s`) | Código determinista QA `"654321"` (`TTL 60s`), códigos inválidos `"000001"`–`"000003"` disparando bloqueo `15 min` |
| **Biometría SO** | **Stub Cliente / Fixture Playwright** | Hook inyectable en PWA para pruebas E2E (`window.__QA_BIOMETRIC_MODE__`) | `AVAILABLE_APPROVE`, `AVAILABLE_FAIL`, `UNAVAILABLE` (dispara fallback directo OTP) |
| **Notificaciones Push / Email** | **Spy Grabador en Memoria** | Endpoint `/qa/spy/notifications` consultable desde Playwright | Verifica envío a emisor + receptor, modo `PROVIDER_503` (`TC-044`) y cero fuga PII |

---

## 3. Seguridad Operativa: Log Masking (`Zero PII`) y Presupuesto de Latencia

### 3.1 Política de Enmascaramiento en Logs y Evidencias
| Dato Sensible | Regla de Enmascaramiento | Ejemplo Permitido | Prohibido |
| :--- | :--- | :--- | :--- |
| **Celular** | `3` iniciales + `***` + `3` finales | `"900***002"` | `"900000002"` crudo |
| **DNI** | Solo últimos `3` dígitos | `"*****568"` | `"71234568"` completo |
| **Clave 6 dígitos / OTP / JWT** | Reemplazo total | `"[REDACTED]"` | Valor en claro |
| **Nombre Titular** | Enmascarado `Nombre I.` | `"César M."` | Nombre + apellido completo |

### 3.2 Presupuesto de Latencia (`SLA <= 3.0s P95` — Margen `200 ms`)
1. **Gateway + Auth JWT + Validación `device_id` + Rate Limit (`40/h`):** `<= 80 ms`
2. **Validaciones Pre-Core + Bloqueo Atómico Saldo/Cupo `UTC-5` + Idempotencia:** `<= 120 ms`
3. **Llamada Síncrona CCE (nominal):** `<= 2,500 ms` *(no abortar hasta superar `5,000 ms`)*
4. **Serialización + Respuesta PWA:** `<= 100 ms` → **Total nominal P95: `<= 2,800 ms`**
5. **Despacho a `PENDIENTE_VERIFICACION` tras `5,000 ms`:** `<= 500 ms` adicionales (`HTTP 202`)

### 3.3 Métricas y Alertas de Observabilidad (OpenTelemetry / Prometheus)
- Propagación obligatoria de `X-Correlation-ID` + `Idempotency-Key` + `X-Device-Id` (enmascarado) entre PWA → API → BD/Outbox → Worker → CCE-Stub.
- **Invariantes con alerta crítica:**
  - `kunturpay_duplicate_debit_total` debe ser siempre **`0`**.
  - `kunturpay_pending_age_seconds > 900` (`15 min`) dispara alerta crítica de reconciliación vencida.
  - `kunturpay_concurrent_device_rejections_total` monitorea intentos de acceso desde Dispositivo B.
