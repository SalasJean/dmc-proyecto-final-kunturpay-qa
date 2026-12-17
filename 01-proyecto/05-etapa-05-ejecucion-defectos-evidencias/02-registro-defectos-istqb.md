# Registro Formal de Defectos — ISTQB §5.5 (Etapa 05)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Fecha:** 2026-12-16
- **Total Defectos Detectados (Ronda 1):** `2` | **Cerrados en Ronda 2:** `2` | **Abiertos:** `0`

---

## 1. Resumen Ejecutivo de Defectos

| ID | Módulo | Título | Severidad | Prioridad | Estado Final | Trazabilidad | Build Detección | Build Cierre |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- | :---: | :---: |
| **DEF-001** | Backend Auth / 2FA (`RF-04`) | Falso `HTTP 401 OTP_EXPIRADO` en el segundo 60 exacto por comparación en milisegundos | **Alta** | **Urgente** | **Cerrado** | `TC-021` / `HU-02` / `RF-04` / `R-03 (P1)` | `v2.0.0-local` | `v2.0.1-local` |
| **DEF-002** | Testware / Sesión (`RF-08`) | Fallo en verificación post-reversa 15 min de `TC-005` por expiración de sesión a 5 min (`SUPUESTO-03`) | **Baja** *(Testware)* | **Alta** *(Bloqueaba P1)* | **Cerrado** | `TC-005` / `HU-03B` / `RF-05` / `R-01 (P1)` | `v2.0.0-local` | `v2.0.1-local` |

> **Nota ISTQB §5.5 (Severidad ≠ Prioridad):** En `DEF-002` la severidad del producto es **Baja** (la aplicación expiró correctamente la sesión tras 5 min de inactividad según `SUPUESTO-03`), pero su **Prioridad** de corrección en el script fue **Alta** porque bloqueaba la verificación automática del saldo restaurado en el caso crítico `P1` `TC-005`.

---

## 2. Fichas Detalladas por Defecto

### DEF-001 — [Backend 2FA / OTP] Falso rechazo `OTP_EXPIRADO` en frontera exacta del segundo 60
- **Trazabilidad:** `TC-021` | `HU-02` / `HU-01` | `RF-04` | `R-03 (P1)`
- **Entorno / Build:** Local Node.js v24.22.3 + Express (`v2.0.0-local`)
- **Severidad:** Alta *(afecta pagos `>= S/ 300.00` con fallback OTP en borde exacto BVA)* | **Prioridad:** Urgente *(bloquea criterio GO en P1)*
- **Estado:** `Nuevo` → `Asignado` → `En Corrección` → `Listo para Retest` → **`Cerrado`**
- **Precondiciones:** Usuario `usr_004` (`DEV-AND-004`, sin biometría) autenticado con saldo `S/ 1,500.00`.
- **Pasos para Reproducir:**
  1. Solicitar OTP vía `POST /v1/auth/otp/request` (`t = 0s`).
  2. Avanzar el reloj exactamente `60 segundos` (`POST /qa/clock`).
  3. Enviar `POST /v1/transfers` por `S/ 300.00` con el OTP emitido.
- **Resultado Esperado:** `HTTP 200 OK` (segundo `60` inclusive dentro de vigencia `<= 60s`).
- **Resultado Obtenido (Ronda 1):** `HTTP 401 Unauthorized` (`OTP_EXPIRADO`).
- **Evidencia:** `evidencias/TC-021/ronda1_failed.md` (fallo) y `evidencias/TC-021/resumen_evidencia.md` (cierre Ronda 2).
- **Causa Raíz y Corrección:** `backend/src/store.ts` comparaba `(nowMs() - issued_at_ms) / 1000 > 60` en punto flotante; la latencia de red (~12 ms) producía `60.012 > 60`. Corregido en `v2.0.1-local` usando segundos enteros `Math.floor(...) > CONFIG.OTP_TTL_SECONDS` (aceptando `59s` y `60s`, rechazando exactamente desde `61s`).

### DEF-002 — [Testware / Interacción de Sesión] Token expirado al consultar saldo tras 15 min de reconciliación en `TC-005`
- **Trazabilidad:** `TC-005` | `HU-03B` | `RF-05` / `RF-08` | `R-01 (P1)`
- **Entorno / Build:** Playwright Suite 01 contra `v2.0.0-local`
- **Severidad:** Baja *(comportamiento esperado del servidor por `SUPUESTO-03`)* | **Prioridad:** Alta *(bloquea aserción P1)*
- **Estado:** `Nuevo` → `En Corrección` → `Listo para Retest` → **`Cerrado`**
- **Precondiciones:** Operación `PENDIENTE_VERIFICACION` por `S/ 200.00` creada en `t = 0`.
- **Pasos para Reproducir:**
  1. Avanzar reloj `899s` (`14:59`) → validar `PENDIENTE_VERIFICACION`.
  2. Avanzar `1s` (`15:00`) → validar transición a `REVERSADA`.
  3. Consultar `GET /v1/account/me` reutilizando el token emitido hace `15 min`.
- **Resultado Esperado:** Re-autenticar tras inactividad `> 5 min` y verificar saldo restaurado `S/ 1,000.00`.
- **Resultado Obtenido (Ronda 1):** `GET /v1/account/me` devolvió `HTTP 401` (`available_balance_pen: undefined`).
- **Evidencia:** `evidencias/TC-005/ronda1_failed.md` y `evidencias/TC-005/resumen_evidencia.md` (cierre Ronda 2).
- **Causa Raíz y Corrección:** El avance de reloj de `15 min` activó correctamente la expiración de sesión de `5 min` (`SUPUESTO-03`). Se actualizó `TC-005` para re-autenticar al usuario y confirmar saldo restaurado `S/ 1,000.00` y retenido `S/ 0.00`.
