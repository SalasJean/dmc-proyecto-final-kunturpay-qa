# Arquitectura de Cobertura: Pirámide de Pruebas, ISO/IEC 25010, RACI, APFD y TIA (Etapa 02)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Plataforma:** PWA React (iOS 15+ y Android `SUPUESTO-01: Android 10+`) + Core Financiero + CCE
- **Ventana QA:** **`24.0 horas`**
- **Complementa:** [`01-plan-pruebas-y-matriz-rbt.md`](./01-plan-pruebas-y-matriz-rbt.md) (ISTQB CTFL v4.0 / ISO/IEC/IEEE 29119)
- **Fecha:** 2026-12-16

---

## 1. Pirámide de Pruebas Moderna (`40 / 30 / 20 / 10`)

Para evitar el antipatrón del *"Cono de Helado"* (sobrecargar pruebas E2E lentas sobre la PWA), cada riesgo **RBT (`R-01` a `R-10`)** se asigna al nivel más rápido, determinista y económico de la pirámide:

| Nivel de la Pirámide | % Meta | Qué se valida en KunturPay | Riesgos RBT Cubiertos |
| :--- | :---: | :--- | :--- |
| **1. Pruebas Unitarias** | **40%** | Lógica pura de dominio: fronteras BVA (`1.00`, `299.99/300.00`, `500.00`, `2,000.00`, `40 pagos/h`), precisión decimal `2` dígitos sin error flotante (`3 × 33.33`), regex normalización `+51` → `^9\d{8}$`, validación `CRC-16` / moneda `604` EMVCo, algoritmo de permutación aleatoria del teclado (`0–9`) y cálculo de ventana `America/Lima (UTC-5)`. | `R-02`, `R-03`, `R-04`, `R-05`, `R-06` |
| **2. API / Integración / Contrato** | **30%** | Endpoints de Registro (`RF-07`), Login + validación `device_id` en tiempo real (`RF-08`), Directorio (`RF-01`), Resolución QR (`RF-02`), Transferencias (`RF-03..RF-05`) e Historial `30 días` (`RF-06`); idempotencia `UUID v4` + detección de payload alterado; concurrencia de saldo y cupo diario; reserva/liberación en `PENDIENTE_VERIFICACION`; stubs CCE (`1.2s`, `4.5s`, `> 5s` → `HTTP 202` → reconciliación `15 min`); catálogo HTTP (`RNF-05`). | `R-01`, `R-02`, `R-03`, `R-04`, `R-05`, `R-06`, `R-08` |
| **3. Pruebas de Sistema (Carga / Seguridad / Resiliencia)** | **20%** | Rendimiento controlado validando `P95 <= 3.0s`, éxito `>= 99.5%` y `0%` duplicidad (proyección `250k`); seguridad OWASP (SQLi, XSS, URL phishing QR, tampering de monto dinámico/2FA, spoofing `device_id`, IDOR en historial/transferencias); cortes de red `WiFi ↔ 4G` y modo *offline* sin cola local. | `R-01`, `R-02`, `R-03`, `R-04`, `R-07` |
| **4. Pruebas E2E UI (PWA) + Exploratorio SBTM** | **10%** | Flujos críticos punta a punta en PWA React (iOS 15+ / Android): teclado aleatorio con reorganización a los `2 min`, cámara QR en vivo sin galería (`CC-02`), monto `readonly` en QR dinámico, botón `"Enviar plata"` `disabled`, OTP simulado/fallback, compartir comprobante en todos los estados (`CC-03`) y `4` Charters SBTM + SFDPOT (`CH-01..CH-04`). | `R-01`, `R-02`, `R-03`, `R-07`, `R-09`, `R-10` |

---

## 2. Matriz de Cobertura Integral — ISO/IEC 25010

| Característica ISO/IEC 25010 | Subcaracterísticas Críticas en KunturPay | Métrica / Oráculo de Verificación | Riesgos RBT |
| :--- | :--- | :--- | :--- |
| **Adecuación Funcional** | Exactitud monetaria (`PEN`, 2 dec.), normalización `+51`, corte `UTC-5`, historial `30 días` (4 estados), compartir comprobante (`CC-03`) | `100%` adherencia a `RF-01..RF-08` y contratos `RNF-05` | `R-04`, `R-05`, `R-06`, `R-08`, `R-10` |
| **Fiabilidad** | Tolerancia a fallos, recuperabilidad, atomicidad | `0%` cobros duplicados, éxito `>= 99.5%`, reconciliación `15 min` tras *timeout* `> 5s`, sin pérdida al cerrar PWA | `R-01`, `R-07` |
| **Eficiencia de Desempeño** | Comportamiento temporal y capacidad | Latencia E2E `<= 3.0s (P95)` sin falso corte entre `3.0s` y `5.0s`; proyección `250k` concurrentes | `R-07` |
| **Seguridad** | Confidencialidad, integridad, autenticidad, no repudio | Sesión única estricta `device_id`, teclado aleatorio (`2 min`), 2FA `>= S/ 300.00` (`CC-01`), bloqueo `15 min` tras `3` fallos, solo cámara (`CC-02`), `40 pagos/h`, `0` PII real | `R-02`, `R-03`, `R-04`, `R-05`, `R-06` |
| **Compatibilidad y Usabilidad** | Interoperabilidad CCE, operación en PWA móvil | Interoperabilidad Yape/Plin/Cajas, Safari iOS 15+ y Chrome Android (`SUPUESTO-01`), recuperación si cámara denegada, zoom `200%` | `R-07`, `R-09`, `R-10` |

---

## 3. Priorización Continua (`APFD`) y Análisis de Impacto (`TIA`)

### 3.1 Orden de Ejecución por APFD (*Average Percentage of Faults Detected*)
En toda corrida de pruebas y regresión se maximiza la detección temprana ejecutando en orden estricto de exposición al riesgo:
1. **`Suite 0 (Smoke)`** → Estabilidad mínima de PWA, Login y Stub CCE (`<= 15 min`).
2. **Ola `P1` (`R-01` → `R-02` → `R-03` → `R-04` → `R-05`)** → `15.0 h` (`62.5%` del presupuesto; detecta fallos `NO-GO` primero).
3. **Ola `P2` (`R-06` → `R-07`)** → `4.0 h` (`16.7%`).
4. **Ola `P3` + `P4` (`R-08` → `R-09` → `R-10`)** → `5.0 h` (`20.8%`).

### 3.2 Mapa de Test Impact Analysis (`TIA`) para Regresión Inteligente
| Componente Modificado por Desarrollo | Suites / Riesgos a Disparar Automáticamente | Casos Prioritarios (`TC-XXX`) |
| :--- | :--- | :--- |
| Motor de Idempotencia / Reconciliación CCE (`RF-05`) | `R-01` + `R-05` + `R-07` (latencia) | `TC-001..008`, `TC-033`, `TC-048`, `TC-052`, `TC-053` |
| Servicio de Autenticación / `device_id` / Teclado React (`RF-07`, `RF-08`) | `R-02` + `R-06` | `TC-009..016`, `TC-037..040`, `TC-042` |
| Parser QR EMVCo / Lector Cámara PWA (`RF-02`, `RF-04`) | `R-03` + `R-09` | `TC-017..024`, `TC-046`, `TC-049` |
| Motor de Límites / Saldos / Frecuencia (`RF-01`, `RF-03`) | `R-04` + `R-05` | `TC-025..036`, `TC-050`, `TC-051` |
| Constancias / Notificaciones / Historial (`RF-06`) | `R-08` + `R-10` | `TC-043`, `TC-044`, `TC-047`, `TC-050` |

---

## 4. Gobernanza: Matriz RACI, Cronograma `24.0 h` y SLAs de Defectos (ISTQB §5.5)

### 4.1 Matriz RACI
| Actividad del Ciclo QA | Principal QE / QA | Tech Lead / Dev | Product Owner |
| :--- | :---: | :---: | :---: |
| Auditoría Shift-Left, Condiciones (`COND`), Casos (`TC`) y SBTM | **R / A** | C | C |
| Construcción de PWA React, Backend, Stub CCE y Fixes | C | **R / A** | I |
| Preparación de Datos Sintéticos (`TD-XX`), Ejecución y Retest/Regresión | **R / A** | C | I |
| Triaje de Defectos Bloqueantes y Decisión Final `Go / No-Go` | **R** | C | **A** |

*(R: Responsable | A: Aprobador | C: Consultado | I: Informado)*

### 4.2 Cronograma Operativo Acotado (`24.0 horas`)
- **Bloque 1 — `P1` Crítico (`15.0 h` | `62.5%`):** Ejecución API/UI de `R-01` (`4.5 h`), `R-02` (`3.0 h`), `R-03` (`3.0 h`), `R-04` (`2.5 h`), `R-05` (`2.0 h`) + Charters `CH-01`–`CH-03`.
- **Bloque 2 — `P2` Alto y NFR (`4.0 h` | `16.7%`):** Registro `HU-00A` (`2.0 h`) + Carga controlada P95 / Compatibilidad PWA iOS 15+ & Android (`2.0 h`) + `CH-04`.
- **Bloque 3 — `P3`/`P4`, Retest y Cierre (`5.0 h` | `20.8%`):** Constancias/Historial `30 días` (`2.0 h`), UX alternativo (`1.5 h`), *Smoke* compartir comprobante (`1.5 h`), *re-testing* de defectos y cierre Etapa 06.

### 4.3 Ciclo de Vida y SLAs de Corrección de Defectos (ISTQB §5.5)
- **Estados oficiales:** `Nuevo` → `Asignado` → `En Corrección` → `Listo para Retest` → `Cerrado` *(o `Reabierto` si falla confirmación; `Diferido` solo para `S3/S4` con aprobación del PO)*.
- **Severidad y SLA objetivo:**
  - **`S1` — Bloqueante / Crítica *(freno `NO-GO`)*:** Cobro duplicado, saldo negativo, bypass de 2FA `>= S/ 300.00`, sesión simultánea en 2 dispositivos, QR con CRC inválido/galería habilitada, evasión del tope `S/ 2,000.00`, transición ilegal o fuga PII. **SLA corrección:** `< 4 h`.
  - **`S2` — Alta:** Contrato HTTP incorrecto, fallo en normalización `+51`, error de punto flotante, incumplimiento `P95 <= 3.0s` o fallo de reorganización del teclado (`2 min`). **SLA corrección:** `< 12 h`.
  - **`S3` — Media:** Inconsistencia en filtro `30 días`, fallo de recuperación de cámara denegada o retraso en Push/Email sin pérdida financiera. **SLA corrección:** `< 24 h`.
  - **`S4` — Baja:** Ajuste cosmético en comprobante compartido (`R-10`) o copy secundario. **SLA corrección:** Próxima iteración (diferible con riesgo residual).
