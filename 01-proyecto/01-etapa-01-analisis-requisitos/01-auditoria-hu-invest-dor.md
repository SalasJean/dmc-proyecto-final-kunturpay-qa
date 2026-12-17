# Auditoría Estática de Historias de Usuario (Etapa 01A)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" (Q3)
- **Dominio:** Fintech / Pagos Inmediatos Interoperables (Perú — CCE, INDECOPI/SBS)
- **Fecha:** 2026-12-15
- **Skill Aplicada:** `01-auditor-historias-usuario.md` (ISTQB CTFL v4.0 Cap. 3 — Pruebas Estáticas)
- **Fuentes Ancladas:**
  - `[FUENTE-CTX]`: `00-insumos/01-contexto-negocio-y-rf-kunturpay.md`
  - `[FUENTE-HU]`: `00-insumos/02-hu-iniciales-con-deuda-de-calidad.md`

---

## 1. Resumen Ejecutivo de Madurez (Definition of Ready — DoR)

| ID HU | Título | RF Relacionados | Promedio INVEST | Defectos Bloqueantes / Altos | Estado DoR |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **HU-01** | Transferencia de dinero por número de celular | RF-01, RF-03, RF-04, RF-05, RF-06 | **2.5 / 5** | 2 Bloqueantes / 4 Altos | **BLOQUEADO** |
| **HU-02** | Pago mediante escaneo de código QR | RF-02, RF-03, RF-04, RF-05, RF-06 | **2.3 / 5** | 2 Bloqueantes / 4 Altos | **BLOQUEADO** |
| **HU-03** | Verificación de límite diario y estado de la transferencia | RF-03, RF-05, RF-06 | **2.2 / 5** | 2 Bloqueantes / 3 Altos | **BLOQUEADO** |

> **Veredicto Global Etapa 01A:** **Ninguna de las 3 Historias de Usuario cumple DoR para entrar a desarrollo ni a diseño de pruebas definitivas.** Adicionalmente, se detectó una **contradicción bloqueante dentro del propio documento de Requerimientos Funcionales (`RF-04` vs. Sección 1.3 en el umbral exacto de `S/ 300.00`)** que debe resolverse en el **Quality Gate 1**.

---

## 2. Scorecard INVEST Detallado (por HU)

### HU-01: Transferencia de dinero por número de celular `[FUENTE-HU]`
| Criterio | Puntaje (1–5) | Justificación Técnica |
| :--- | :---: | :--- |
| **I**ndependent | 3 | Depende de la resolución del directorio interoperable (`RF-01`), validaciones de límite (`RF-03`), autenticación reforzada (`RF-04`) y motor de idempotencia (`RF-05`) no mencionados en sus criterios. |
| **N**egotiable | 4 | La narrativa expresa valor de negocio sin imponer solución técnica, salvo el texto literal del botón *"Enviar plata"*. |
| **V**aluable | 5 | Cubre directamente el objetivo estratégico Q3 de pagos interoperables P2P (`[FUENTE-CTX §1.1]`). |
| **E**stimable | **1** | **Deuda crítica:** Omite selección de billetera destino (`RF-01`), enmascaramiento de nombre, regla de autenticación `> S/ 300.00` (`RF-04`), control de idempotencia `UUID v4` (`RF-05`) y constancia/notificaciones (`RF-06`). Sin definir el manejo de concurrencia (causa de los \$45,000 USD de pérdida previa), desarrollo y QA no pueden estimar esfuerzo real. |
| **S**mall | **2** | Mezcla resolución de contactos/directorio interoperable, validación de límites/saldo, ejecución atómica CCE y notificaciones sin acotar alcance mínimo. |
| **T**estable | **1** | **Deuda crítica:** Carece de oráculos deterministas (*"límite permitido por el banco"*, *"inmediatamente"*, *"mensaje de error amigable"*). No especifica operadores exactos (`<=` vs. `<`), formato de teléfono (`+51`, espacios), decimales, ni códigos/estados de rechazo. |

### HU-02: Pago mediante escaneo de código QR `[FUENTE-HU]`
| Criterio | Puntaje (1–5) | Justificación Técnica |
| :--- | :---: | :--- |
| **I**ndependent | 3 | Comparte el motor de validación de saldos/límites (`RF-03`), autenticación reforzada (`RF-04`) y liquidación atómica (`RF-05`) con `HU-01`, pero no referencia ese acoplamiento. |
| **N**egotiable | 3 | Impone *"compartirla por WhatsApp"* (Criterio 4), funcionalidad ausente en `RF-06`. |
| **V**aluable | 5 | Habilita el canal QR EMVCo estratégico para comercios y personas (`[FUENTE-CTX §1.1]`). |
| **E**stimable | **1** | **Deuda crítica:** Omite carga de QR desde galería (`RF-02`), validación de checksum CRC EMVCo (`RF-02`), diferenciación entre QR estático y QR dinámico (con monto embebido), permisos de cámara y política de reintentos biométricos/OTP (`RF-04`). |
| **S**mall | **2** | Abarca lectura óptica + carga de galería + decodificación EMVCo + pago con 2FA + generación de constancia + integración con WhatsApp en una sola historia. |
| **T**estable | **1** | **Deuda crítica:** Usa términos completamente subjetivos (*"rápido"*, *"pago alto"*, *"seguridad adicional"*). Contradice el comportamiento de QR dinámico al asumir en Criterio 2 que siempre *"el usuario ingresa cuánto quiere pagar"*. |

### HU-03: Verificación de límite diario y estado de la transferencia `[FUENTE-HU]`
| Criterio | Puntaje (1–5) | Justificación Técnica |
| :--- | :---: | :--- |
| **I**ndependent | **2** | **Deuda relevante:** Mezcla control de tope diario (transversal a `HU-01` y `HU-02`), gestión de resiliencia/estados ante fallos de red (`RF-05`) e historial de movimientos (sin RF propio). |
| **N**egotiable | 3 | Redacción excesivamente genérica (*"manejar el error para no perjudicar al usuario"*). |
| **V**aluable | 4 | Protege cumplimiento regulatorio/fraude (`S/ 2,000.00/día`) y previene el dolor operativo histórico (`3.2%` duplicidad). |
| **E**stimable | **1** | **Deuda crítica:** No define zona horaria ni corte del día (`America/Lima UTC-5` en `RF-03`), no define si el historial incluye filtros/paginación/estados intermedios, ni especifica la máquina de estados completa (`PENDIENTE_VERIFICACION` vs. reversa automática). |
| **S**mall | **1** | **Requiere división (*Splitting*):** Agrupa 3 capacidades independientes: (A) Control de límite diario acumulado (`RF-03`), (B) Máquina de estados y compensación ante *timeout*/red (`RF-05`), y (C) Consulta de historial de movimientos (sin `RF` asignado). **Propuesta:** Dividir en `HU-03A` (Límite diario), `HU-03B` (Estados, idempotencia y compensación CCE) y `HU-03C` (Historial y constancias `RF-06`). |
| **T**estable | **2** | **Deuda crítica:** Ambiguo en frontera exacta (*"no pase de S/ 2,000"* sin precisar si `S/ 2,000.00` exacto se permite o bloquea), omite qué operaciones suman al acumulado diario (¿cuentan las `PENDIENTE_VERIFICACION` o reversadas?) y carece de oráculo verificable para *"manejar el error"*. |

---

## 3. Matriz de Defectos en la Base de Pruebas (*Static Review* — "Abogado del Diablo")

| ID Hallazgo | HU / RF | Categoría ISTQB | Severidad | Cita / Vacío Detectado `[FUENTE]` | Impacto en Producción / QA |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **REQ-01** | **RF-04** vs. **§1.3** *(afecta HU-01 y HU-02)* | **Inconsistencia / Contradicción** | **Bloqueante** | `[FUENTE-CTX §1.3]` dice *"Si una operación **supera los S/ 300.00**"* (`> 300.00`), mientras `[FUENTE-CTX RF-04]` dice *"monto igual o menor a S/ 300.00 se autoriza con sesión activa. **Si el monto es S/ 300.00**, el sistema debe exigir autenticación biométrica o OTP"*. | Contradicción directa en la frontera exacta `S/ 300.00`: imposible definir si `S/ 300.00` pide 2FA o no; defecto garantizado en BVA y auditoría de fraude. |
| **REQ-02** | **RF-05** vs. **§1.3** *(afecta HU-01, HU-02, HU-03)* | **Inconsistencia / Ambigüedad** | **Bloqueante** | `[FUENTE-CTX RF-05]` indica *"si responde con timeout (> 5 segundos), debe pasar a estado `PENDIENTE_VERIFICACION` **o** ejecutar reversa automática"*, sin definir regla de decisión entre ambos estados ni qué ocurre entre el SLA P95 (`<= 3.0s`) y los `5.0s`. | Riesgo directo de repetir el incidente de \$45,000 USD (cobros duplicados o descuentos sin confirmación) y no permite construir tabla de transición de estados. |
| **REQ-03** | **HU-01** (`Criterio 3, 4`) vs. **RF-03, RF-05** | **Ambigüedad Cuantitativa y Omisión** | **Bloqueante** | `[FUENTE-HU HU-01]` dice *"no puede pasar el límite permitido por el banco"* y *"al presionar 'Enviar plata' se descuenta... inmediatamente"*. Omite `S/ 1.00` mínimo, `S/ 500.00` máximo (`<=`), decimales (2 posiciones), bloqueo de botón / `idempotency_key` (`RF-05`) y `RF-04` (2FA). | Permite envíos de `S/ 0.00`, negativos o dobles cargos por *double-tap* en botón *"Enviar plata"*. |
| **REQ-04** | **HU-02** (`Criterio 1, 2, 3`) vs. **RF-02, RF-04** | **Ambigüedad Léxica y Omisión** | **Bloqueante** | `[FUENTE-HU HU-02]` usa *"rápido"*, *"pago alto"*, *"seguridad adicional"* y asume que el usuario siempre ingresa el monto. Omite **QR dinámico** (monto precargado), subida de imagen desde galería (`RF-02`) y validación **CRC EMVCo** (`RF-02`). | Aceptación de QRs corruptos/fraudulentos, bloqueo de pagos con QR dinámico de comercios e imposibilidad de probar umbrales exactos. |
| **REQ-05** | **HU-03** (`Criterio 1, 2, 3`) vs. **RF-03, RF-05** | **Omisión de Reglas y Falta de Oráculo** | **Bloqueante** | `[FUENTE-HU HU-03]` omite zona horaria (`America/Lima UTC-5` en `RF-03`), no define si el acumulado diario incluye montos en `PENDIENTE_VERIFICACION` ni si se liberan tras reversa, y escribe *"manejar el error para no perjudicar al usuario"* sin estado ni código exacto. | Evasión del tope regulatorio de `S/ 2,000.00/día` (reclamo SBS) o bloqueo injustificado de saldo/límite al cliente tras una reversa. |
| **REQ-06** | **HU-01** (`Criterio 1, 2`) vs. **RF-01** | **Omisión de Reglas de Negocio** | **Alta** | `[FUENTE-HU HU-01]` omite el formato `9XXXXXXXX` (`RF-01`), normalización de `+51`/espacios/guiones, el **enmascaramiento PII** del nombre (`César M.`) y la **selección obligatoria de billetera destino** cuando el número existe en varias billeteras interoperables (Yape, Plin, Cajas, KunturPay). | Exposición indebida de datos personales (PII) y transferencias enviadas a la billetera equivocada del destinatario. |
| **REQ-07** | **HU-01, HU-02, HU-03** vs. **RF-06** | **Inconsistencia / Omisión de Alcance** | **Alta** | `[FUENTE-CTX RF-06]` exige comprobante con **código de operación de 8 dígitos**, fecha/hora exacta, **notificación Push y correo electrónico a emisor y receptor**; ninguna HU lo incluye. En cambio, `[FUENTE-HU HU-02 Criterio 4]` pide **compartir por WhatsApp**, requisito inexistente en `RF-01..RF-06`. | Desalineación entre entregables de negocio y arquitectura; riesgo de liberar sin notificaciones obligatorias o con alcance no presupuestado. |
| **REQ-08** | **HU-01** (`Criterio 5`), **HU-02**, **HU-03** (`Criterio 2, 3`) | **Inverificabilidad (Falta de Oráculo)** | **Alta** | `[FUENTE-HU]` usa *"mensaje de error amigable"*, *"el sistema bloquea el pago"*, *"pantalla de éxito"*. **Contratos HTTP, códigos de error y textos exactos:** `NO ESPECIFICADO EN INSUMOS` (`[ORÁCULO POR DEFINIR EN GATE 1]`). | QA no puede validar pruebas negativas ni automatizar aserciones sin conocer códigos HTTP, mensajes exactos o estados de UI. |
| **REQ-09** | **HU-02** (`Criterio 3`) vs. **RF-04** | **Omisión de Reglas de Seguridad** | **Alta** | `[FUENTE-CTX RF-04]` define OTP de 6 dígitos con vigencia de 60 segundos o biometría, pero `NO ESPECIFICADO EN INSUMOS` cuántos intentos fallidos de biometría/OTP se permiten, si hay *fallback* de biometría a OTP, ni si el bloqueo afecta la operación o la cuenta completa. | Vector de fuerza bruta sobre OTP o usuarios bloqueados sin salida operativa cuando falla el sensor biométrico. |
| **REQ-10** | **HU-03** (`Criterio 4`) | **Omisión de Especificación** | **Media** | `[FUENTE-HU HU-03]` indica *"Todas las transferencias quedan guardadas en el historial de movimientos"*, pero no existe ningún `RF` asociado en `[FUENTE-CTX]` que defina campos visibles, estados mostrados (`EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA`), orden o retención. | Historial incompleto o inconsistente frente a reclamos de clientes ante INDECOPI. |
| **REQ-11** | **HU-01** (`Criterio 1, 2`) | **Omisión de Regla de Negocio** | **Media** | `NO ESPECIFICADO EN INSUMOS` si un usuario puede enviarse dinero a su **propio número celular** (auto-transferencia a otra billetera propia vs. misma cuenta KunturPay) ni la política de redondeo/decimales permitidos (¿solo 2 decimales exactos en PEN `S/`?). | Posibles bucles contables en auto-transferencia a misma cuenta o errores de redondeo en montos con > 2 decimales. |

---

## 4. Preguntas Críticas para Sesión "Three Amigos" (Quality Gate 1)

*(Acotadas y priorizadas: 3–4 preguntas concretas por HU divididas entre Product Owner y Tech Lead).*

### Para `HU-01` (Transferencia por Celular)
1. **[P-PO-01 | HU-01 / RF-04 — BLOQUEANTE]** En la frontera exacta de **`S/ 300.00`**, ¿se autoriza solo con sesión activa (como dice §1.3: `> S/ 300.00` requiere 2FA) o a partir de `S/ 300.00` inclusive (`>= S/ 300.00`) se exige biometría/OTP?
2. **[P-PO-02 | HU-01 / RF-01]** Si el número ingresado existe en múltiples billeteras interoperables (ej. Yape y Plin) o proviene de contactos con prefijo `+51`/espacios, ¿el sistema normaliza automáticamente a `9XXXXXXXX` y obliga a elegir billetera destino antes de ingresar el monto? ¿Se permite transferir al propio número celular en otra billetera?
3. **[P-TL-01 | HU-01 / RF-03, RF-05]** ¿Cuáles son los contratos de respuesta exactos (`HTTP status`, código de error interno y comportamiento del botón `"Enviar plata"` en UI) para: saldo insuficiente, monto fuera de rango (`< 1.00` o `> 500.00`), destinatario no afiliado y reintento duplicado con mismo `idempotency_key`?

### Para `HU-02` (Pago con Código QR EMVCo)
4. **[P-PO-03 | HU-02 / RF-02, RF-06]** En un **QR dinámico** (con monto embebido), ¿el campo monto debe quedar bloqueado en solo lectura? Además, ¿confirmas si **compartir por WhatsApp** entra en el alcance de Q3 junto con el comprobante de 8 dígitos + Push + Email (`RF-06`)?
5. **[P-PO-04 | HU-02 / RF-04]** Ante fallos de autenticación reforzada (`> S/ 300.00`), ¿cuántos intentos fallidos de biometría y OTP se permiten (ej. 3), existe *fallback* automático de biometría fallida a OTP, y qué ocurre al agotarlos (cancelar operación vs. bloquear cuenta)?
6. **[P-TL-02 | HU-02 / RF-02]** ¿Qué formatos/tamaños máximos de imagen se aceptan al cargar un QR desde galería, y qué código de error exacto debe retornarse si falla el checksum CRC EMVCo, el QR es una URL externa maliciosa o el comercio está inactivo/bloqueado?

### Para `HU-03` (Límite Diario, Estados y Resiliencia)
7. **[P-PO-05 | HU-03 / RF-03]** El límite diario de `S/ 2,000.00` (`America/Lima UTC-5`): (a) ¿es inclusivo (`<= 2,000.00`)?, (b) ¿una operación en `PENDIENTE_VERIFICACION` consume temporalmente el cupo diario hasta resolverse, y una `REVERSADA` lo libera de inmediato?, y (c) ¿confirmas dividir `HU-03` en `HU-03A` (Límite diario), `HU-03B` (Estados/Compensación) y `HU-03C` (Historial)?
8. **[P-TL-03 | HU-03 / RF-05 — BLOQUEANTE]** Cuando CCE responde con *timeout* (`> 5s`), ¿bajo qué criterio técnico exacto la transacción pasa a `PENDIENTE_VERIFICACION` frente a ejecutar **reversa automática**? ¿Cuál es el SLA máximo de reconciliación para resolver una transacción en `PENDIENTE_VERIFICACION` y cómo se notifica el estado final al usuario?

---

## 5. Checklist Definition of Ready (DoR) — Estado Actual Pre-Gate 1

- [x] Narrativa de valor identificada (`Como / Quiero / Para` presente en `HU-01`, `HU-02`, `HU-03`).
- [ ] **Reglas de negocio explícitas y sin contradicciones:** FALLA (`REQ-01` contradicción `RF-04` en `S/ 300.00`; `REQ-02` ambigüedad en `RF-05`).
- [ ] **Dependencias técnicas y de negocio cerradas:** FALLA (`RF-06` ausente en HUs; WhatsApp ausente en RFs; historial sin RF).
- [ ] **Criterios verificables con oráculo determinista:** FALLA (`[ORÁCULO POR DEFINIR EN GATE 1]` en todas las HUs).
- [ ] **Tamaño adecuado para una iteración:** FALLA (`HU-03` requiere división en 3 historias atómicas).

> **Nota de Narrowing:** Por regla estricta de `01-auditor-historias-usuario.md`, **no se reescriben las HUs ni se redacta Gherkin en este documento** hasta recibir tus respuestas (o aprobación explícita de `[SUPUESTO-XX]`) en el **Quality Gate 1**.

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 01A)
- [x] Todos los `HU-XX` (`HU-01`..`HU-03`) y `RF-XX` (`RF-01`..`RF-06`) provienen exclusivamente de `00-insumos/`.
- [x] Ninguna regla, código HTTP ni SLA fue inventado; los faltantes figuran como `NO ESPECIFICADO EN INSUMOS` / `[ORÁCULO POR DEFINIR EN GATE 1]`.
- [x] Toda calificación INVEST $\le 3$ cuenta con justificación técnica concreta.
- [x] Cero escenarios Gherkin y cero solapamiento con la matriz de *Edge Cases* (Etapa 01B).
