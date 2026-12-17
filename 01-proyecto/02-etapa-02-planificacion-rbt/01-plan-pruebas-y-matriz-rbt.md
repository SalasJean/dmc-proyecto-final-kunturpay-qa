# Plan de Pruebas ISTQB y Estrategia Risk-Based Testing — RBT (Etapa 02)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Plataforma:** PWA en React (iOS 15+ y Android `SUPUESTO-01: Android 10+`) + Core Financiero + CCE
- **Dominio:** Fintech / Pagos Inmediatos Interoperables (Perú — CCE, INDECOPI/SBS)
- **Fecha:** 2026-12-16
- **Skill Aplicada:** `03-plan-pruebas-rbt.md` (ISTQB CTFL v4.0 §5.1–§5.2 / ISO/IEC/IEEE 29119)
- **Restricción de Tiempo QA Confirmada:** **`24.0 horas`**
- **Fuentes Ancladas:**
  - `01-etapa-01-analisis-requisitos/03-baseline-requisitos-dor.md` (Gate 1 Aprobado — 7 HUs / 8 RFs / 5 RNFs)
  - `01-etapa-01-analisis-requisitos/02-edge-cases-flujos-y-rnf.md` (`ALT-01..07`, `EC-01..13`, `RNF-01..05`)

---

## 1. Alcance, Niveles y Tipos de Prueba

### 1.1 Alcance de Pruebas
- **Dentro de Alcance (*In-Scope*):**
  - **Acceso y Seguridad (`HU-00A`, `HU-00B`):** Registro oficial (DNI, celular con OTP simulado en PWA React, nombre manual sin RENIEC, clave 6 dígitos, vinculación `device_id`), login con teclado aleatorio (reorganización cada `2 min`), sesión única estricta por `device_id` y bloqueo de `15 min` tras `3` intentos fallidos.
  - **Pagos P2P y QR (`HU-01`, `HU-02`):** Transferencia por celular (`+51`/`9XXXXXXXX`), directorio interoperable (nombre enmascarado + billetera destino), pago presencial por QR EMVCo **solo cámara en vivo** (validación CRC, QR estático vs. QR dinámico solo lectura), validación de saldos/montos (`S/ 1.00–S/ 500.00`, 2 decimales) y 2FA (`>= S/ 300.00`, biometría o fallback directo a OTP `60s`).
  - **Control, Resiliencia y Constancias (`HU-03A`, `HU-03B`, `HU-03C`):** Tope diario `<= S/ 2,000.00` (`America/Lima UTC-5`), tope `<= 40 pagos/hora`, reserva/liberación de cupo, `idempotency_key` (UUID v4 ligado a `device_id`), *timeout* CCE `> 5s` → `PENDIENTE_VERIFICACION` → reconciliación `15 min` → reversa automática, constancia 8 dígitos, Push/Email, historial `30 días` y compartir comprobante (WhatsApp/correo) en cualquier estado.
  - **Calidad No Funcional (`RNF-01..RNF-05`):** Contratos HTTP, latencia objetivo `<= 3.0s P95` (pruebas acotadas de carga), seguridad básica OWASP y compatibilidad PWA en iOS 15+ / Android.
- **Fuera de Alcance (*Out-of-Scope*):**
  - Integración real con RENIEC (confirmado por PO: nombre ingresado manualmente en `HU-00A`).
  - Carga de QR desde galería de imágenes o envío de QR por WhatsApp (eliminado en `CC-02`).
  - Pruebas de penetración (*pentesting* red team) completas de infraestructura CCE y pruebas de carga a escala física total de `250,000` dispositivos reales simultáneos (se valida mediante pruebas de rendimiento controladas/proyectadas; el remanente se declara como riesgo residual).
  - Módulos legados fuera del release Q3 (ej. recargas móviles).

### 1.2 Matriz de Niveles y Tipos de Prueba (ISTQB Cap. 2)
| Nivel de Prueba | Tipos de Prueba Aplicables | Enfoque / Herramientas Sugeridas | Responsable Principal |
| :--- | :--- | :--- | :--- |
| **Integración / API** | Funcional, Seguridad (IDOR/Tampering/Rate Limit), Concurrencia/Idempotencia, Contratos HTTP (`RNF-05`) | Postman/Newman, Pytest o `curl`, mocks de latencia CCE (`> 5s`) | QA Engineer + Backend |
| **Sistema / UI (PWA React)** | Funcional E2E, Compatibilidad móvil (iOS 15+ / Android), Cámara QR, Teclado aleatorio, Usabilidad | Playwright / DevTools móvil + validación en dispositivos/emuladores | QA Engineer |
| **No Funcional (Rendimiento)** | Eficiencia de desempeño (`<= 3.0s P95`, estrés controlado sobre endpoints críticos `RF-05`/`RF-08`) | k6 / JMeter (escenario acotado en ventana de 24h) | QA Engineer + Tech Lead |
| **Confirmación y Regresión** | *Re-testing* de defectos corregidos (`DEF-XXX`) + Regresión sobre Suite `P1` | Suite automatizable `P1` + validación manual dirigida | QA Engineer |
| **Aceptación (UAT / Exploratorio)** | Basadas en experiencia (SBTM / SFDPOT) y validación de criterios de negocio con PO | Sesiones *time-boxed* (`45–60 min`) + revisión PO | QA Engineer + PO |

---

## 2. Matriz de Riesgos de Producto — Modelo Cuantitativo RBT ($R = I \times P$)

| ID Riesgo | Orden | Módulo / HU / RF / RNF | $I$ | $P$ | $R = I \times P$ | Prioridad | Esfuerzo (`h` / `%`) | Estrategia de Diseño QA (Etapa 03) | Justificación Técnica y de Negocio |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **R-01** | 1 | **`HU-03B`** (`RF-05`, `RNF-02`, `EC-04`, `EC-10`): Idempotencia `UUID v4`, Máquina de Estados, Timeout CCE `> 5s` y Reconciliación `15 min` | 5 | 5 | **25** | **P1** *(Crítico)* | **4.5 h** (`18.8%`) | Exhaustiva: Transición de Estados, Concurrencia (*triple-tap*), cierre/reapertura PWA, *timeout* `> 5s`, reversa `15m`, SBTM y automatización obligatoria | Historial real de 3.2% cobros duplicados (\$45,000 USD) y reclamos INDECOPI/SBS; alta complejidad de sincronización con CCE. |
| **R-02** | 2 | **`HU-00B`** (`RF-08`, `RNF-03`, `EC-16`, `EC-17`): Login Teclado Aleatorio (`2 min`), Validación Tiempo Real y Sesión Única `device_id` | 5 | 4 | **20** | **P1** *(Crítico)* | **3.0 h** (`12.5%`) | Exhaustiva: EP + BVA 3 pts (`119s/120s`, `3` intentos, `14:59/15:00`), Tabla de Decisión sesión A/B, concurrencia login, anti-spoofing `device_id` y SBTM | Acceso no autorizado o sesión simultánea en 2 equipos compromete directamente fondos de 800k clientes; módulo nuevo en PWA React. |
| **R-03** | 3 | **`HU-02`** (`RF-02 [CC-02]`, `RF-04`, `EC-02`, `EC-09`, `EC-12`, `EC-13`): Pago Presencial QR EMVCo (Solo Cámara, CRC, Dinámico) y 2FA `>= S/ 300.00` | 5 | 4 | **20** | **P1** *(Crítico)* | **3.0 h** (`12.5%`) | Exhaustiva: EP + BVA 3 pts (`299.99/300.00/300.01`, `1.00–500.00`), Tabla Decisión Estático vs. Dinámico, OWASP (XSS/URL maliciosa/CRC), ausencia galería y SBTM | Riesgo de fraude por alteración de monto en QR dinámico, phishing por URL maliciosa o bypass de 2FA; integración nueva con cámara PWA. |
| **R-04** | 4 | **`HU-01`** (`RF-01`, `RF-03`, `RF-04`, `EC-01`, `EC-08`, `EC-13`): Transferencia P2P Celular (`+51`/`9XXXXXXXX`), Directorio Interoperable y 2FA `>= S/ 300.00` | 5 | 4 | **20** | **P1** *(Crítico)* | **2.5 h** (`10.4%`) | Exhaustiva: EP + BVA 3 pts (montos, decimales, umbral `300.00`), normalización `+51`, enmascaramiento PII, selección billetera destino, fallback OTP y automatización | Flujo core de negocio a distancia; riesgo de enviar fondos a billetera equivocada, fuga de PII o bypass server-side de 2FA. |
| **R-05** | 5 | **`HU-03A`** (`RF-03`, `RNF-03`, `EC-03`, `EC-05`, `EC-06`): Límite Diario `<= S/ 2,000.00` (`UTC-5`), Reserva en Pendiente y `<= 40 pagos/h` | 4 | 4 | **16** | **P1** *(Crítico)* | **2.0 h** (`8.3%`) | Exhaustiva: BVA 3 pts (`1,999.99/2,000.00/2,000.01`; pago `40` vs `41`), cambio de día `23:59:59 → 00:00:01 UTC-5`, reserva/liberación tras reversa | Evasión del tope regulatorio de fraude (SBS) o bloqueo injusto del cliente si no libera cupo al revertirse una operación. |
| **R-06** | 6 | **`HU-00A`** (`RF-07`, `RNF-03`, `EC-14`, `EC-15`): Registro Oficial (DNI, Celular OTP Simulado React, Nombre Manual, Unicidad y `device_id`) | 4 | 3 | **12** | **P2** *(Alto)* | **2.0 h** (`8.3%`) | Completa: EP + BVA 2 pts (DNI 8 dígitos, clave 6 dígitos, OTP `60s`), unicidad `HTTP 409`, caracteres Unicode/XSS en nombre manual y vinculación `device_id` | Fallos en onboarding bloquean crecimiento de usuarios o permiten suplantación con DNIs/celulares duplicados; complejidad técnica moderada. |
| **R-07** | 7 | **`RNF-01`, `RNF-04`** (`HU-01`, `HU-02`, `HU-03B`): Rendimiento E2E (`<= 3.0s P95` / Proyección `250k`) y Compatibilidad PWA (iOS 15+ / Android) | 4 | 3 | **12** | **P2** *(Alto)* | **2.0 h** (`8.3%`) | Completa: Pruebas de latencia P95 bajo carga controlada en APIs core (`RF-05`/`RF-08`) + matriz de verificación móvil (Safari iOS 15+ / Chrome Android) | Incumplimiento de SLA `<= 3.0s` degrada tasa de éxito (`>= 99.5%`); diferencias de permisos/biometría entre Safari iOS y Chrome Android. |
| **R-08** | 8 | **`HU-03C`** (`RF-06`, `ALT-06`): Constancia 8 Dígitos, Notificaciones Push/Email y Consulta de Historial (Últimos `30 Días`) | 3 | 3 | **9** | **P3** *(Medio)* | **2.0 h** (`8.3%`) | Acotada: *Happy Path* + frontera temporal `30 vs 31 días` + fallo controlado del proveedor Push/Email sin revertir pago exitoso + exploración breve | Impacto operativo/reclamos si falta comprobante o correo, pero sin pérdida directa de saldo ni duplicidad financiera. |
| **R-09** | 9 | **`HU-01`, `HU-02`** (`ALT-01`, `ALT-03`, `RNF-05`): Flujos Alternativos UX (Permiso Cámara Denegado, Destinatario No Afiliado, Agenda Contactos) | 3 | 2 | **6** | **P3** *(Medio)* | **1.5 h** (`6.3%`) | Acotada: Flujos alternativos principales + validación de mensajes claros y recuperación guiada (sin automatización obligatoria) | Fricción de experiencia de usuario con *workaround* operativo (reintento manual o habilitar permisos); bajo riesgo financiero. |
| **R-10** | 10 | **`HU-03C`** (`CC-03`): Compartir Comprobante por WhatsApp/Correo en Todos los Estados y Validaciones Cosméticas de Constancia | 2 | 2 | **4** | **P4** *(Bajo)* | **1.5 h** (`6.3%`) | Mínima: *Smoke Test* funcional verificando visibilidad explícita del estado real (`EXITOSA`/`PENDIENTE`/`REVERSADA`/`FALLIDA`) al compartir | Riesgo técnico bajo; foco únicamente en evitar confusión al compartir comprobantes no exitosos (diferible cosmética menor). |
| — | — | **TOTAL PLANIFICADO** | — | — | — | **P1–P4** | **24.0 h (`100.0%`)** | **Cobertura estructurada por riesgo** | **Suma exacta verificada: `24.0 h / 24.0 h`** |

---

## 3. Matriz de Riesgos de Proyecto (ISTQB §5.2)

| ID | Riesgo de Proyecto | Prob. | Impacto | Acción Preventiva (Mitigación) | Plan de Contingencia (Reactivo) | Responsable |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **RP-01** | Indisponibilidad o inestabilidad del sandbox CCE para provocar *timeouts* `> 5s` y reconciliaciones `15 min` | Alta | Crítico | Configurar entorno de simulación/stub CCE con inyección determinista de latencia (`6s`), rechazo y confirmación asíncrona desde Etapa 04. | Ejecutar suite `R-01` contra mock contractual certificado y diferir prueba de conectividad CCE real a ventana de integración final. | Tech Lead / QA |
| **RP-02** | Retraso en la entrega de la PWA React consumiendo parte de la ventana de `24.0 h` de QA | Media | Alto | Adelantar diseño, scripts API y datasets (`Etapas 03 y 04`) en paralelo al desarrollo (*Shift-Left*). | Aplicar corte estricto por RBT: garantizar 100% de `P1` (`15.0 h`) y `P2` (`4.0 h`), difiriendo `P4` (`R-10`) y reduciendo `P3` con aprobación del PO. | PO / QA Lead |
| **RP-03** | Restricción de dispositivos físicos reales (2 móviles simultáneos iOS 15+ y Android con cámara y biometría) | Media | Alto | Reservar al menos 1 iPhone (iOS 15+) + 1 Android o dispositivo en nube (BrowserStack) antes del Gate 3; probar fallback OTP en emulador. | Validar sesión única `device_id` mediante 2 perfiles/clientes API con distintos `device_id` y documentar brecha de hardware biométrico como riesgo residual. | QA Engineer |
| **RP-04** | Imposibilidad técnica/presupuestaria de simular `250,000` usuarios concurrentes reales dentro de `24.0 h` | Alta | Alto | Definir prueba de estrés controlada (ej. rampa escalada en k6 sobre endpoints `RF-05`/`RF-08`) midiendo degradación P95 y cuellos de botella en BD. | Reportar capacidad máxima certificada en entorno QA y exigir prueba de carga en pre-producción antes del despliegue masivo al 100% (rollout progresivo / canary). | Tech Lead / DevOps |
| **RP-05** | Simulación del SMS/OTP en la PWA React difiere del proveedor de mensajería productivo | Media | Medio | Validar estrictamente la lógica server-side del OTP (6 dígitos, TTL exacto `60s`, 3 intentos → bloqueo `15 min`) desacoplada del transporte simulado. | Incluir prueba de humo (*smoke*) con proveedor SMS real en la etapa de pre-producción antes del pase a usuarios finales. | Backend / QA |

---

## 4. Distribución de Esfuerzo y Riesgo Residual

- **Distribución Exacta por Prioridad (sobre `24.0 horas`):**
  - **`P1` (Crítico — `R-01` a `R-05`):** **`15.0 h`** (`62.5%`)
  - **`P2` (Alto — `R-06` a `R-07`):** **`4.0 h`** (`16.7%`)
  - **Cobertura Acumulada `P1 + P2`:** **`19.0 h` = `79.2%`** *(cumple estrictamente el estándar objetivo `65%–80%`)*
  - **`P3` (Medio — `R-08` a `R-09`):** **`3.5 h`** (`14.6%`)
  - **`P4` (Bajo — `R-10`):** **`1.5 h`** (`6.3%`)
- **Riesgo Residual Explícitamente Asumido:**
  1. **Escala real de `250,000` usuarios simultáneos (`R-07` / `RP-04`):** En `2.0 h` se certifica el cumplimiento de `<= 3.0s P95` bajo carga controlada y ausencia de bloqueos de concurrencia, pero la validación a escala masiva completa queda condicionada a un despliegue progresivo (*canary rollout*) con monitoreo en producción.
  2. **Cobertura cosmética y dispositivos minoritarios (`R-09`, `R-10`):** Solo se valida compatibilidad en versiones principales de Safari (iOS 15+) y Chrome (Android 10+) y *Smoke Test* en compartir comprobante por WhatsApp/correo; detalles estéticos menores en resoluciones no estándar quedan cubiertos parcialmente.
  3. **Transporte SMS productivo (`RP-05`):** La entrega del código de confirmación en `HU-00A` se valida mediante la simulación definida en la PWA React; la latencia real de operadores telefónicos queda fuera de esta ventana.

---

## 5. Criterios Formales de Control (ISTQB)

### 5.1 Criterios de Entrada (*Entry Criteria* — Verificados en Etapa 04 / Gate 3)
1. **Baseline DoR (Gate 1)** y **Diseño de Casos + RTM + Plan SBTM (Gate 2)** formalmente aprobados.
2. **Build de PWA React + Backend** desplegada y accesible en entorno de pruebas (`{{ENTORNO_PRUEBAS}}`) con stub/sandbox CCE operativo para simular respuestas exitosas, rechazos y *timeout* `> 5s`.
3. **Smoke Test (`Suite 0`) aprobado al `100%`:** carga PWA, registro/login básico, generación de `device_id` y conectividad con backend sin errores `5xx`.
4. **Datos de prueba sintéticos y anonimizados (`TD-XX`)** preparados (cuentas con saldos de frontera, usuarios bloqueados, QRs EMVCo estáticos/dinámicos válidos e inválidos) con cero PII real.

### 5.2 Criterios de Suspensión y Reanudación
- **Suspender ejecución inmediatamente si:**
  - El entorno de pruebas o el servicio CCE/stub permanece caído o devuelve `HTTP 500` generalizado durante **`> 60 minutos`**.
  - Falla un caso de **Smoke Test (`Suite 0`)** o aparece un defecto bloqueante en `HU-00B` (Login) que impide acceder a las pantallas de pago (`HU-01` / `HU-02`).
  - La tasa de casos en estado `BLOCKED` supera el **`25%`** de la suite planificada.
- **Reanudar ejecución únicamente cuando:**
  - El equipo de desarrollo despliegue el fix en una nueva build versionada y el **Smoke Test (`Suite 0`)** pase nuevamente al **`100%`**.

### 5.3 Criterios de Salida (*Exit Criteria* — Verificados en Etapa 06)
- **GO (Aprobado para Liberación):**
  - `0` defectos **Bloqueantes o Críticos** abiertos en cualquier módulo.
  - **`100%`** de casos **`P1`** ejecutados y **`100%` `PASSED`** (incluyendo `0%` duplicidad en pruebas de concurrencia/idempotencia `R-01`).
  - **`>= 95%`** de casos **`P2`** ejecutados y aprobados, con `0` defectos de seguridad (`R-02`, `R-03`, `R-04`) abiertos.
  - **`100%`** de pruebas de confirmación (*re-testing*) de defectos `P1/P2` cerradas y Suite de Regresión `P1` en verde.
- **GO CONDICIONAL (Aprobado con Plan de Remediación):**
  - `0` defectos **Bloqueantes o Críticos** en `P1` y **`100%`** de `P1` aprobados.
  - Defectos abiertos únicamente de severidad **Media o Baja** en `P3`/`P4` (máximo `<= 5%` de fallos en `P2` con *workaround* probado) y aceptación formal por escrito del **Riesgo Residual** por parte del Product Owner con fecha de remediación.
- **NO-GO (Rechazado para Liberación):**
  - Existe **`>= 1`** defecto Bloqueante o Crítico abierto en `P1` (ej. cobro duplicado, bypass de 2FA `>= S/ 300.00`, sesión simultánea en 2 dispositivos, aceptación de QR con CRC inválido o evasión del límite `S/ 2,000.00`).
  - Tasa de fallo **`> 10%`** en casos `P2` o incumplimiento del KPI `<= 3.0s P95` sin plan de mitigación aprobado.

---

## 6. Mensaje Ejecutivo para Aprobación de Stakeholders

> **Asunto:** Aprobación de Estrategia QA Basada en Riesgos (RBT — 24h) | Release KunturPay P2P & QR (Q3)
>
> Equipo, para la ventana confirmada de **24.0 horas de QA** priorizamos el **79.2% del esfuerzo (19.0 h)** en los riesgos críticos y altos (`P1 + P2`): **0% de cobros duplicados / idempotencia CCE**, **sesión única estricta por dispositivo y teclado aleatorio**, **seguridad en pagos QR presenciales y P2P con 2FA desde S/ 300.00**, **control del tope diario S/ 2,000.00 (UTC-5) / 40 pagos/h**, registro oficial y rendimiento P95 `<= 3.0s`. Las **5.0 horas restantes (20.8%)** cubrirán notificaciones/historial 30 días (`P3`) y *Smoke Test* de compartir comprobantes (`P4`). Asumimos como **riesgo residual documentado** la validación a escala masiva real de 250k concurrentes (mitigable vía *canary rollout*) y el transporte SMS productivo (simulado en PWA). Solicitamos su conformidad sobre esta distribución y los criterios **Go / No-Go** para iniciar el diseño de pruebas (Etapa 03).

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 02)
- [x] **Aritmética 100% verificada:** Todas las multiplicaciones $I \times P = R$ son exactas (`25, 20, 20, 20, 16, 12, 12, 9, 6, 4`); la suma de horas es exactamente `4.5 + 3.0 + 3.0 + 2.5 + 2.0 + 2.0 + 2.0 + 2.0 + 1.5 + 1.5 = 24.0 h` (`100.0%`); y `P1 + P2 = 19.0 h` (`79.2%`, dentro de `65%–80%`).
- [x] **Separación ISTQB §5.2 cumplida:** Riesgos de Producto (`R-01..R-10`) separados explícitamente de Riesgos de Proyecto (`RP-01..RP-05`).
- [x] **Criterios de control completos y medibles:** Entrada, Suspensión/Reanudación y Salida (`GO` / `GO CONDICIONAL` / `NO-GO`) con umbrales cuantificables y cero ambigüedad.
- [x] **Trazabilidad y Narrowing cumplidos:** Todos los riesgos apuntan a IDs reales de Etapa 01 (`HU-00A..HU-03C`, `RF-01..RF-08`, `RNF-01..RNF-05`, `EC-01..EC-17`), sin inventar módulos ni adelantar casos de prueba ni Gherkin de la Etapa 03.
