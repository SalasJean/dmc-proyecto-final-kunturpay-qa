# Matriz de Cierre Integral de Hallazgos — Etapa 01 (100% Trazabilidad)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Fecha:** 2026-12-16
- **Propósito:** Demostrar el cierre verificable de **todos** los hallazgos detectados en las pruebas estáticas de Etapa 01A (`REQ-01..11`) y Etapa 01B (`ALT-01..07`, `EC-01..13` + nuevos `EC-14..17`, `RNF-01..05`) antes de pasar a Planificación (Etapa 02) y Diseño (Etapa 03).

---

## 1. Resumen Ejecutivo de Cierre de Hallazgos

| Categoría de Hallazgo | Total Detectados | Cerrados en Baseline DoR | En Seguimiento / Riesgo Residual | % Cierre |
| :--- | :---: | :---: | :---: | :---: |
| Defectos en Base de Pruebas (`REQ-01..11`) | **11** | **11** | 0 | **100%** |
| Escenarios Alternativos / Flujos Huérfanos (`ALT-01..07`) | **7** | **7** | 0 | **100%** |
| Catálogo de Edge Cases (`EC-01..17`) | **17** | **17** | 0 | **100%** |
| Brechas No Funcionales ISO 25010 (`RNF-01..05`) | **5** | **5** | 0 *(carga masiva 250k declarada en Riesgo Residual RBT)* | **100%** |
| **TOTAL ETAPA 01** | **40** | **40** | **0 bloqueadores abiertos** | **100%** |

---

## 2. Cierre de Defectos de Especificación (`REQ-01` a `REQ-11`)

| ID | HU / RF Original | Severidad | Resolución Oficial (Acta Three Amigos / Baseline DoR) | Regla / Cambio | Trazabilidad Etapa 03 | Estado |
| :---: | :--- | :---: | :--- | :---: | :--- | :---: |
| **REQ-01** | RF-04 vs. §1.3 | Bloqueante | Umbral unificado: `< S/ 300.00` sesión activa; **`>= S/ 300.00`** exige biometría o fallback directo OTP `60s`. | `CC-01` (`P-PO-01`) | `AC-07`, `AC-09`, `TC-020`, `TC-030` | **CERRADO** |
| **REQ-02** | RF-05 vs. §1.3 | Bloqueante | Timeout CCE `> 5s` → `PENDIENTE_VERIFICACION` (`HTTP 202`) con saldo retenido; reconciliación máx. `15 min` → `EXITOSA` o `REVERSADA` automática. | `P-TL-03` | `AC-13`, `TC-003`..`TC-005` | **CERRADO** |
| **REQ-03** | HU-01 vs. RF-03/05 | Bloqueante | Rango `S/ 1.00 <= monto <= S/ 500.00` (2 decimales), botón `"Enviar plata"` `disabled`, `idempotency_key` UUID v4 ligado a `device_id`. | `P-TL-01`, `P-EC-01` | `AC-06`, `AC-07`, `TC-002`, `TC-027`, `TC-028` | **CERRADO** |
| **REQ-04** | HU-02 vs. RF-02/04 | Bloqueante | QR estrictamente presencial por cámara en vivo (sin galería), CRC EMVCo obligatorio, QR dinámico con monto `readonly`, 2FA `>= S/ 300.00`. | `CC-02` (`P-PO-03`, `P-TL-02`) | `AC-08`, `AC-09`, `TC-017`..`TC-024` | **CERRADO** |
| **REQ-05** | HU-03 vs. RF-03/05 | Bloqueante | Límite diario inclusivo `<= S/ 2,000.00` (`America/Lima UTC-5`), reserva de cupo en `PENDIENTE_VERIFICACION` y liberación en `REVERSADA`; splitting en `HU-03A/B/C`. | `CC-04` (`P-PO-05`) | `AC-10`, `TC-032`..`TC-034` | **CERRADO** |
| **REQ-06** | HU-01 vs. RF-01 | Alta | Normalización automática de `+51`/espacios a `9XXXXXXXX`, nombre enmascarado (`César M.`) y selector obligatorio de billetera destino. | `P-PO-02` | `AC-06`, `TC-025`, `TC-026` | **CERRADO** |
| **REQ-07** | HUs vs. RF-06 | Alta | Constancia 8 dígitos + Push/Email + compartir comprobante por WhatsApp/correo en cualquier estado consolidados en `HU-03C`. | `CC-03` (`P-PO-03`) | `AC-14`, `TC-043`, `TC-047` | **CERRADO** |
| **REQ-08** | HU-01..03 (Oráculos) | Alta | Catálogo de contratos HTTP deterministas (`200/201`, `202`, `400`, `401/403`, `404`, `409`, `422`, `429`) definido en `RNF-05`. | `P-TL-01` | `AC-01`..`AC-14`, `TC-001`..`TC-047` | **CERRADO** |
| **REQ-09** | HU-02 vs. RF-04 | Alta | Máx. `3` intentos fallidos de biometría/OTP → bloqueo temporal de operaciones `15 minutos` con restablecimiento automático; fallback directo a OTP sin biometría. | `P-PO-04`, `P-PO-06` | `TC-021`, `TC-022` | **CERRADO** |
| **REQ-10** | HU-03 (Historial) | Media | Historial acotado a los últimos `30 días` mostrando los 4 estados (`EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA`) en `HU-03C`. | `CC-03`, `BLOQ-B3` | `AC-14`, `TC-043` | **CERRADO** |
| **REQ-11** | HU-01 (Decimales/Auto) | Media | Precisión estricta de `2` decimales en `PEN` (`HTTP 400` si `> 2`); auto-transferencia contemplada en Checklist *Error Guessing* (`EG-03`). | `P-TL-01` | `TC-028`, `EG-03` | **CERRADO** |

---

## 3. Cierre de Flujos Huérfanos (`ALT-01..07`), Edge Cases (`EC-01..17`) y RNF (`RNF-01..05`)

| ID | Descripción Resumida | Resolución en Baseline DoR / RBT | Cobertura Directa en Etapa 03 | Estado |
| :---: | :--- | :--- | :--- | :---: |
| **ALT-01** | Celular no afiliado a billeteras | Retorna `HTTP 404` (`DESTINATARIO_NO_AFILIADO`), bloquea avance | `TC-045` | **CERRADO** |
| **ALT-02** | Destinatario/comercio bloqueado en CCE | Rechazo atómico `HTTP 422`, estado `FALLIDA`, saldo intacto | `TC-008` | **CERRADO** |
| **ALT-03** | Permiso de cámara denegado | Pantalla de recuperación guiada sin galería (`CC-02`) ni crash | `TC-046` | **CERRADO** |
| **ALT-04** | Expiración OTP (`60s`) / cancelación biometría | Rechazo `HTTP 401` a los `61s`; 3 fallos bloquean `15 min` | `TC-021`, `TC-022`, `HYP-15` | **CERRADO** |
| **ALT-05** | Cierre forzado de PWA en vuelo | `idempotency_key` persistido ligado a `device_id`; consulta estado al reabrir | `TC-006`, `CH-01`, `HYP-01` | **CERRADO** |
| **ALT-06** | Fallo proveedor Push/Email (`5xx`) | Pago queda `EXITOSA`; constancia en historial y reintento asíncrono | `TC-044` | **CERRADO** |
| **ALT-07** | Expiración de sesión o bloqueo antes de confirmar | Validación server-side (`HTTP 401/403`); inactividad `[SUPUESTO-03: 5 min]` | `TC-016` | **CERRADO** |
| **EC-01** | BVA 3 pts montos (`0.99/1.00/1.01`, `499.99/500.00/500.01`, `0`, negativos) | Regla `RF-03` (`S/ 1.00–500.00`) | `TC-027`, `TC-028` | **CERRADO** |
| **EC-02** | BVA 3 pts umbral 2FA (`299.99 / 300.00 / 300.01`) | Regla `CC-01` (`>= S/ 300.00`) | `TC-020`, `TC-030` | **CERRADO** |
| **EC-03** | BVA 3 pts límite diario (`2,000.00`) y saldo exacto | Regla `RF-03` inclusiva `<= 2,000.00` | `TC-029`, `TC-032` | **CERRADO** |
| **EC-04** | *Triple-tap* en `< 300ms` con mismo `idempotency_key` | Botón `disabled` + UUID v4 + `HTTP 409` (`0%` duplicidad) | `TC-002`, `CH-01` | **CERRADO** |
| **EC-05** | Concurrencia en 2 peticiones agotando saldo/cupo | Sesión única `device_id` + bloqueo atómico en BD | `TC-036` | **CERRADO** |
| **EC-06** | Cambio de día `23:59:59 → 00:00:01 UTC-5` con reloj manipulado | Control horario 100% server-side `America/Lima (UTC-5)` | `TC-034`, `HYP-16` | **CERRADO** |
| **EC-07** | Frontera OTP (`59s / 60s / 61s`) | Validación server-side TTL `60s` | `TC-021`, `TC-040`, `HYP-15` | **CERRADO** |
| **EC-08** | Normalización `+51`/espacios y decimales anómalos | Normalización `9XXXXXXXX` + máx. `2` decimales | `TC-026`, `TC-028`, `EG-02` | **CERRADO** |
| **EC-09** | CRC EMVCo corrupto y Unicode en nombre comercio | Validación CRC obligatoria (`HTTP 400`); sin subida de archivos (`CC-02`) | `TC-023`, `TC-037`, `HYP-14` | **CERRADO** |
| **EC-10** | Corte de red / WiFi↔4G en ventana `> 5s` | `PENDIENTE_VERIFICACION` (`HTTP 202`) + reconciliación `15 min` | `TC-003`..`TC-006`, `HYP-04` | **CERRADO** |
| **EC-11** | App a segundo plano durante QR/OTP/login | Recuperación de estado y verificación de timers en iOS Safari | `HYP-09`, `TC-042` | **CERRADO** |
| **EC-12** | QR phishing URL / XSS en comercio | Rechazo sin redirección ni ejecución de script (`HTTP 400`) | `TC-024`, `HYP-11` | **CERRADO** |
| **EC-13** | Tampering monto 2FA / IDOR `account_origin_id` / enumeración | Validación 100% server-side (`HTTP 403`) + tope `40 pagos/h` | `TC-031`, `TC-035`, `HYP-13` | **CERRADO** |
| **EC-14..15** | DNI inválido, XSS nombre manual, unicidad `409`, OTP registro `61s` | Reglas congeladas en `HU-00A` (`RF-07`, `SUPUESTO-02`) | `TC-037`..`TC-040`, `HYP-10` | **CERRADO** |
| **EC-16..17** | Login concurrente A/B, spoofing `device_id`, `119s/120s`, `14:59/15:00` | Reglas congeladas en `HU-00B` (`RF-08`, `SUPUESTO-03`) | `TC-011`..`TC-016`, `CH-02` | **CERRADO** |
| **RNF-01..05** | Desempeño `<= 3s P95 / 250k`, Fiabilidad, Seguridad, PWA iOS 15+/Android, Contratos HTTP | Congelados en `03-baseline-requisitos-dor.md §3` y priorizados en `R-01..R-07` | `TC-041`, `TC-042`, `CH-04` | **CERRADO** |
