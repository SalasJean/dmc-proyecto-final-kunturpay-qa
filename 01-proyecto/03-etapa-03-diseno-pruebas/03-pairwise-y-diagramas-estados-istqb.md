# Diseño Combinatorial Pairwise y Diagramas de Transición de Estados (Etapa 03)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Etapa STLC:** Etapa 03 — Complemento Formal de Caja Negra (ISTQB CTFL v4.0 Cap. 4)
- **Complementa:** [`01-gherkin-casos-y-rtm.md`](./01-gherkin-casos-y-rtm.md) (`TC-001`–`TC-053`)
- **Fecha:** 2026-12-16

---

## 1. Diseño Combinatorial Pairwise (`3 × 3 × 3 × 3 = 81 → 9` combinaciones)

Reduce de `81` combinaciones exhaustivas a **`9` pruebas óptimas (`88.9%` de eficiencia)** garantizando **`100%` de cobertura de todos los pares válidos** entre Canal, Destino, Rango de Monto y Latencia de Red CCE:

- **Parámetros modelados:**
  - **Canal:** `Celular (+51)` | `QR Dinámico (Solo Cámara)` | `QR Estático (Solo Cámara)`
  - **Destino:** `Plin` | `Yape` | `Comercio Verificado` *(nota: Comercio aplica a QR; P2P a Celular / QR Dinámico presencial)*
  - **Rango de Monto:** `Bajo (S/ 25.00, < 300)` | `Umbral 2FA (S/ 300.00, >= 300)` | `Alto (S/ 450.00, >= 300)`
  - **Condición de Red CCE:** `Normal (<= 2.5s)` | `Intermedia (4.5s, sin corte a 3s)` | `Timeout (> 5.0s → 202)`

| ID Pairwise | Canal | Destino | Monto | Condición de Red CCE | Oráculo Esperado (Baseline DoR) | Casos Asociados |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| **PW-01** | Celular (`+51`) | Plin | `S/ 25.00` | Normal (`<= 2.5s`) | Sin 2FA → `HTTP 200 OK` (`EXITOSA`) | `TC-025`, `TC-026` |
| **PW-02** | Celular (`+51`) | Yape | `S/ 300.00` | Intermedia (`4.5s`) | Con 2FA (`CC-01`) → no aborta en `3s` → `HTTP 200 OK` | `TC-030`, `TC-052` |
| **PW-03** | Celular (`+51`) | Plin | `S/ 450.00` | Timeout (`> 5.0s`) | Con 2FA → `HTTP 202` (`PENDIENTE_VERIFICACION`, reconcilia `<= 15m`) | `TC-003`, `TC-004` |
| **PW-04** | QR Dinámico | Yape (Presencial) | `S/ 25.00` | Intermedia (`4.5s`) | Monto `readonly` → no aborta en `3s` → `HTTP 200 OK` | `TC-018`, `TC-052` |
| **PW-05** | QR Dinámico | Comercio Verificado | `S/ 300.00` | Timeout (`> 5.0s`) | Monto `readonly` + 2FA → `HTTP 202` → reconcilia `EXITOSA`/`REVERSADA` | `TC-018`, `TC-005` |
| **PW-06** | QR Dinámico | Plin (Presencial) | `S/ 450.00` | Normal (`<= 2.5s`) | Monto `readonly` + 2FA + QR pasa a `USADO` → `HTTP 200 OK` | `TC-020`, `TC-049` |
| **PW-07** | QR Estático | Comercio Verificado | `S/ 25.00` | Timeout (`> 5.0s`) | Monto editable → `HTTP 202` → reserva cupo `UTC-5` | `TC-017`, `TC-033` |
| **PW-08** | QR Estático | Comercio Verificado | `S/ 300.00` | Normal (`<= 2.5s`) | Monto editable + 2FA (o fallback OTP `60s`) → `HTTP 200 OK` | `TC-020`, `TC-021` |
| **PW-09** | QR Estático | Comercio Verificado | `S/ 450.00` | Intermedia (`4.5s`) | Monto editable + 2FA + no aborta en `3s` → `HTTP 200 OK` | `TC-020`, `TC-052` |

---

## 2. Diagramas de Transición de Estados (`Switch-0` — Válidas y Prohibidas)

### 2.1 Máquina de Estados 1 — Ciclo de Vida de Transacción Interoperable (`HU-03B` / `RF-05`)

```mermaid
stateDiagram-v2
    [*] --> INICIADA : Intencion con idempotency_key UUID v4
    INICIADA --> FALLIDA : Rechazo pre-Core (400/422) o destino bloqueado
    INICIADA --> AUTH_2FA : Monto >= S/ 300.00 (CC-01)
    INICIADA --> PROCESANDO : Monto < S/ 300.00 y sesion valida
    AUTH_2FA --> BLOQUEADA_15M : 3 fallos biometria/OTP (bloqueo 15 min)
    AUTH_2FA --> PROCESANDO : Biometria u OTP <= 60s valido
    PROCESANDO --> EXITOSA : CCE OK <= 5.0s (incl. 4.5s -> HTTP 200)
    PROCESANDO --> PENDIENTE_VERIFICACION : Timeout CCE > 5.0s (HTTP 202 + retencion)
    PENDIENTE_VERIFICACION --> EXITOSA : Reconciliacion CCE OK <= 15 min
    PENDIENTE_VERIFICACION --> REVERSADA : Rechazo CCE o vencimiento 15:00 min
```

*(Transiciones prohibidas cubiertas en `TC-007` y `TC-048`: `EXITOSA → REVERSADA`, `REVERSADA → EXITOSA` y reuso de `idempotency_key` con payload distinto).*

### 2.2 Máquina de Estados 2 — Ciclo de Vida de QR Dinámico Presencial (`HU-02` / `RF-02 [CC-02]`)

```mermaid
stateDiagram-v2
    [*] --> ACTIVO : Emision QR dinamico presencial (solo camara)
    ACTIVO --> VENCIDO : Expira vigencia TTL sin pago
    ACTIVO --> RESERVADO : Lectura camara + CRC valido + monto readonly
    RESERVADO --> ACTIVO : Rechazo pre-Core antes de debito (ej. saldo insuficiente)
    RESERVADO --> USADO : Pago liquidado EXITOSA o cerrado
```

| ID | Estado Origen | Evento | Estado Esperado | ¿Permitida? | Oráculo | Caso |
| :---: | :--- | :--- | :--- | :---: | :--- | :---: |
| **QR-01** | `ACTIVO` | Escaneo en vivo + CRC OK | `RESERVADO` | **Sí** | Monto `readonly`, sin galería | `TC-018`, `TC-019` |
| **QR-02** | `RESERVADO` | Pago confirmado `HTTP 200` | `USADO` | **Sí** | Invalidado permanentemente (`1` uso) | `TC-018`, `TC-049` |
| **QR-INV-01** | `USADO` | Segundo escaneo / intento pago | **Bloqueada** (sigue `USADO`) | **NO** | `HTTP 422` (`QR_YA_PAGADO`) | **`TC-049`** |
| **QR-INV-02** | `VENCIDO` | Intento escaneo / pago expirado | **Bloqueada** (sigue `VENCIDO`) | **NO** | `HTTP 422` (`QR_EXPIRADO`) | **`TC-049`** |

### 2.3 Máquina de Estados 3 — Acceso Seguro, Sesión Única y Bloqueo Temporal (`HU-00B` / `RF-08`)

```mermaid
stateDiagram-v2
    [*] --> NO_AUTENTICADO : Carga teclado aleatorio (reorganiza cada 2 min)
    NO_AUTENTICADO --> SESION_ACTIVA_DEV_A : Clave 6 digitos OK + device_id A valido
    NO_AUTENTICADO --> BLOQUEADA_15M : 3 intentos fallidos consecutivos (HTTP 429)
    BLOQUEADA_15M --> NO_AUTENTICADO : Restablecimiento automatico en t = 15:00 min
    SESION_ACTIVA_DEV_A --> NO_AUTENTICADO : Logout manual o inactividad 5 min (SUPUESTO-03)
```

| ID | Estado Origen | Evento | Estado Esperado | ¿Permitida? | Oráculo | Caso |
| :---: | :--- | :--- | :--- | :---: | :--- | :---: |
| **ACC-01** | `NO_AUTENTICADO` | Inactividad `120s` en pantalla login | `NO_AUTENTICADO` (teclado reorganizado) | **Sí** | Nuevo orden aleatorio `0–9` | `TC-011` |
| **ACC-02** | `BLOQUEADA_15M` | Transcurren `15:00 min` exactos | `NO_AUTENTICADO` (contador `0`) | **Sí** | Login válido retorna `HTTP 200` | `TC-015` |
| **ACC-INV-01** | `SESION_ACTIVA_DEV_A` | Login desde `DEV_B` en tiempo real | **Bloqueada** (`DEV_A` intacta) | **NO** | `HTTP 403` (`SESION_ACTIVA_OTRO_DISPOSITIVO`) | **`TC-012`**, **`TC-013`** |
| **ACC-INV-02** | `BLOQUEADA_15M` | Login o pago en `t = 14:59 min` | **Bloqueada** (sigue bloqueada) | **NO** | `HTTP 429` (`BLOQUEO_TEMPORAL_15M`) | **`TC-015`**, **`TC-022`** |
