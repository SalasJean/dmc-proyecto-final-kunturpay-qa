# Diseño de Pruebas (Gherkin, Modelos ISTQB, Casos y RTM) — Etapa 03A
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Plataforma:** PWA React (iOS 15+ y Android) + Core Financiero + CCE
- **Idioma Gherkin:** `es` (`# language: es`)
- **Fecha:** 2026-12-16
- **Skill Aplicada:** `04-diseno-casos-rtm.md` (ISTQB CTFL v4.0 Cap. 4 / ISO/IEC/IEEE 29119-3)
- **Fuentes Ancladas:**
  - `01-etapa-01-analisis-requisitos/03-baseline-requisitos-dor.md` (Gate 1 Aprobado)
  - `02-etapa-02-planificacion-rbt/01-plan-pruebas-y-matriz-rbt.md` (Etapa 02 Aprobada — 24.0 h)

---

## 1. Resumen de Cobertura y Supuestos Activos
- **Total de Casos Diseñados:** **`53`** (`TC-001` a `TC-053`) — trazados a **`22` Condiciones de Prueba (`COND-01..22`)** y **`9` Combinaciones Pairwise (`PW-01..09`)**
  - **`P1` (Crítico — `R-01..R-05`):** `39` casos (`73.6%`) — EP + BVA 3 puntos + Tablas de Decisión + Transición de Estados + Concurrencia + OWASP.
  - **`P2` (Alto — `R-06..R-07`):** `9` casos (`17.0%`) — EP + BVA 2 puntos + Precisión Decimal + Latencia Intermedia/Offline + Rendimiento + Compatibilidad PWA.
  - **`P3` (Medio — `R-08..R-09`):** `4` casos (`7.5%`) — *Happy Path*, frontera 30 días y flujos alternativos UX.
  - **`P4` (Bajo — `R-10`):** `1` caso (`1.9%`) — *Smoke Test* compartir comprobante.
- **Política Cero PII:** Todos los teléfonos utilizan exclusivamente el rango sintético `900000001`–`900000099`.
- **Archivo Exportable CSV:** [`01-casos-de-prueba.csv`](./01-casos-de-prueba.csv) (`53` filas exactas para Jira Xray / TestRail).
- **Supuestos Activos (aprobados en Gate 1):**
  - `[SUPUESTO-01]` Android 10+ con Chrome móvil actual (junto a iOS 15+ confirmado).
  - `[SUPUESTO-02]` Unicidad de 1 cuenta por DNI y 1 por celular (`HTTP 409 Conflict`).
  - `[SUPUESTO-03]` Expiración de sesión autenticada tras `5 minutos` de inactividad.
  - `[SUPUESTO-04]` TTL de `idempotency_key` en backend de `24 horas`.

---

## 2. Criterios de Aceptación (BDD / Gherkin — Fuente Única)

```gherkin
# language: es
Característica: HU-00A Registro oficial de usuario y vinculación de dispositivo (RF-07)

  Escenario: [AC-01] Registro exitoso con DNI, celular validado por OTP simulado, nombre manual y vinculación de device_id
    Dado que un visitante accede al formulario de registro en la PWA React desde el dispositivo "DEV-IOS-001"
    Cuando ingresa DNI "71234568", celular "900000002", nombre completo "José Ñaupari O'Connor", clave "482910" y confirma el OTP simulado "654321" dentro de 60 segundos
    Entonces el sistema responde "HTTP 201 Created", crea la cuenta activa y vincula exclusivamente el dispositivo "DEV-IOS-001"

  Esquema del escenario: [AC-02] Validación de formato y unicidad en registro oficial
    Dado que existe una cuenta registrada con DNI "70000001" y celular "900000003"
    Cuando un visitante envía DNI "<dni>", celular "<celular>", nombre "<nombre>" y clave "<clave>"
    Entonces el sistema rechaza el registro con estado "<http_status>" y código "<codigo_error>"

    Ejemplos:
      | dni       | celular   | nombre                  | clave   | http_status | codigo_error             |
      | 7123456   | 900000002 | Ana Torres              | 123456  | HTTP 400    | DNI_FORMATO_INVALIDO     |
      | 712345689 | 900000002 | Ana Torres              | 123456  | HTTP 400    | DNI_FORMATO_INVALIDO     |
      | 71234568  | 900000002 | <script>alert(1)</script>| 123456 | HTTP 400    | NOMBRE_CARACTER_INVALIDO |
      | 71234568  | 900000002 | Ana Torres              | 12345   | HTTP 400    | CLAVE_LONGITUD_INVALIDA  |
      | 70000001  | 900000002 | Ana Torres              | 123456  | HTTP 409    | CUENTA_YA_REGISTRADA     |
      | 71234568  | 900000003 | Ana Torres              | 123456  | HTTP 409    | CUENTA_YA_REGISTRADA     |
```

```gherkin
# language: es
Característica: HU-00B Inicio de sesión, teclado aleatorio y sesión única por dispositivo (RF-08)

  Escenario: [AC-03] Login exitoso con teclado numérico aleatorio y reorganización a los 2 minutos de inactividad
    Dado que el usuario "71234568" abre la pantalla de login en su dispositivo registrado "DEV-IOS-001"
    Cuando el teclado numérico muestra los dígitos del 0 al 9 en orden aleatorio y transcurren 120 segundos de inactividad
    Entonces los dígitos del teclado se reorganizan automáticamente y al ingresar la clave válida "482910" el servidor responde "HTTP 200 OK" iniciando sesión única

  Escenario: [AC-04] Rechazo en tiempo real de sesión simultánea desde un segundo dispositivo
    Dado que el usuario "71234568" mantiene una sesión activa en el dispositivo "DEV-IOS-001"
    Cuando intenta iniciar sesión en tiempo real desde el dispositivo "DEV-AND-002" con su clave válida "482910"
    Entonces el servidor rechaza la petición con "HTTP 403 Forbidden" y estado "SESION_ACTIVA_OTRO_DISPOSITIVO" manteniendo intacta la sesión en "DEV-IOS-001"

  Esquema del escenario: [AC-05] Bloqueo temporal de 15 minutos tras 3 intentos fallidos y restablecimiento automático
    Dado que el usuario "71234568" se encuentra en el dispositivo "DEV-IOS-001"
    Cuando registra "<intentos_fallidos>" intentos fallidos consecutivos y vuelve a intentar tras "<minutos_espera>" minutos
    Entonces el sistema responde "<http_status>" con estado "<estado_cuenta>"

    Ejemplos:
      | intentos_fallidos | minutos_espera | http_status | estado_cuenta        |
      | 2                 | 0              | HTTP 401    | CREDENCIAL_INVALIDA  |
      | 3                 | 0              | HTTP 429    | BLOQUEO_TEMPORAL_15M |
      | 3                 | 14.98          | HTTP 429    | BLOQUEO_TEMPORAL_15M |
      | 3                 | 15.00          | HTTP 200    | SESION_ACTIVA        |
```

```gherkin
# language: es
Característica: HU-01 Transferencia P2P interoperable por número de celular (RF-01, RF-03, RF-04, RF-05)

  Escenario: [AC-06] Resolución interoperable normalizando +51, enmascaramiento PII y transferencia exitosa menor a S/ 300.00
    Dado que el usuario autenticado posee saldo "S/ 1,000.00" y cupo diario disponible "S/ 2,000.00"
    Cuando ingresa el celular "+51 900 000 002", selecciona la billetera destino "Yape" sobre el titular enmascarado "César M." y confirma "S/ 120.00"
    Entonces el botón "Enviar plata" pasa a "disabled", el servidor responde "HTTP 200 OK" en "<= 3.0s", el saldo queda en "S/ 880.00" y se genera "idempotency_key" UUID v4

  Esquema del escenario: [AC-07] Fronteras de monto (BVA 3 puntos) y umbral de autenticación reforzada >= S/ 300.00
    Dado que el usuario autenticado posee saldo "S/ 1,000.00" y cupo diario "S/ 2,000.00"
    Cuando intenta transferir "<monto>" soles al destinatario afiliado "900000002"
    Entonces el sistema exige 2FA "<exige_2fa>" y tras validación responde "<http_status>" con resultado "<resultado>"

    Ejemplos:
      | monto   | exige_2fa | http_status | resultado                      |
      | 0.99    | No        | HTTP 400    | MONTO_MENOR_MINIMO             |
      | 1.00    | No        | HTTP 200    | EXITOSA                        |
      | 1.01    | No        | HTTP 200    | EXITOSA                        |
      | 299.99  | No        | HTTP 200    | EXITOSA                        |
      | 300.00  | Sí        | HTTP 200    | EXITOSA_CON_2FA                |
      | 300.01  | Sí        | HTTP 200    | EXITOSA_CON_2FA                |
      | 499.99  | Sí        | HTTP 200    | EXITOSA_CON_2FA                |
      | 500.00  | Sí        | HTTP 200    | EXITOSA_CON_2FA                |
      | 500.01  | No        | HTTP 400    | MONTO_EXCEDE_MAXIMO_OPERACION  |
      | 100.125 | No        | HTTP 400    | DECIMALES_INVALIDOS            |
```

```gherkin
# language: es
Característica: HU-02 Pago presencial mediante escaneo de código QR EMVCo (RF-02 [CC-02], RF-03, RF-04)

  Escenario: [AC-08] Pago presencial por cámara en vivo con QR dinámico (monto en solo lectura) y sin opción de galería
    Dado que el usuario autenticado abre el lector QR en vivo en la PWA React sin opción de subida de archivos ni galería
    Cuando escanea un QR EMVCo dinámico válido del comercio "Café Ñandú" con monto embebido "S/ 85.50"
    Entonces el campo monto se muestra en estado "readonly" con "S/ 85.50" y al confirmar el servidor responde "HTTP 200 OK"

  Esquema del escenario: [AC-09] Seguridad de decodificación QR EMVCo y fallback biométrico a OTP en >= S/ 300.00
    Dado que el usuario autenticado escanea en vivo un código QR con payload "<tipo_qr>" y monto "<monto>" en un dispositivo "<biometria>"
    Cuando el lector valida CRC EMVCo y procesa la operación
    Entonces el sistema responde "<http_status>" y ejecuta el flujo "<comportamiento>"

    Ejemplos:
      | tipo_qr                   | monto  | biometria     | http_status | comportamiento                         |
      | EMVCo_ESTATICO_CRC_OK     | 300.00 | Sin biometría | HTTP 200    | FALLBACK_OTP_60S_Y_EXITOSA             |
      | EMVCo_CRC_CORRUPTO        | 50.00  | Con biometría | HTTP 400    | QR_CRC_INVALIDO                        |
      | URL_PHISHING_EXTERNA      | 0.00   | Con biometría | HTTP 400    | QR_NO_EMVCO_SIN_REDIRECCION            |
      | XSS_NOMBRE_COMERCIO       | 20.00  | Con biometría | HTTP 400    | PAYLOAD_SANITIZADO_O_RECHAZADO         |
```

```gherkin
# language: es
Característica: HU-03A Control de límite diario acumulado (UTC-5) y tope de 40 pagos por hora (RF-03, RNF-03)

  Esquema del escenario: [AC-10] Validación BVA del límite diario inclusivo S/ 2,000.00 en America/Lima UTC-5
    Dado que el usuario acumula "S/ 1,500.00" en transferencias del día actual (UTC-5) incluyendo montos en "PENDIENTE_VERIFICACION"
    Cuando intenta enviar un nuevo pago de "<nuevo_monto>" soles a las "<hora_lima>"
    Entonces el sistema responde "<http_status>" con estado "<estado>"

    Ejemplos:
      | nuevo_monto | hora_lima         | http_status | estado                    |
      | 499.99      | 23:58:00 UTC-5    | HTTP 200    | EXITOSA                   |
      | 500.00      | 23:59:00 UTC-5    | HTTP 200    | EXITOSA_TOPE_EXACTO       |
      | 500.01      | 23:59:59 UTC-5    | HTTP 422    | LIMITE_DIARIO_EXCEDIDO    |
      | 500.00      | 00:00:01 UTC-5    | HTTP 200    | EXITOSA_NUEVO_DIA_UTC5    |

  Escenario: [AC-11] Bloqueo del pago número 41 dentro de una ventana de 60 minutos
    Dado que el usuario realizó exactamente 40 pagos válidos en los últimos 50 minutos sin superar S/ 2,000.00
    Cuando intenta ejecutar el pago número 41 por "S/ 10.00"
    Entonces el servidor rechaza la operación con "HTTP 429 Too Many Requests" y código "LIMITE_FRECUENCIA_HORARIA"
```

```gherkin
# language: es
Característica: HU-03B Idempotencia, máquina de estados, timeout CCE (> 5s) y compensación 15 min (RF-05, RNF-02)

  Escenario: [AC-12] Cero cobros duplicados ante triple-tap o reapertura de PWA tras cierre forzado
    Dado que el usuario pulsa "Enviar plata" por "S/ 250.00" generando "idempotency_key" ligado a "DEV-IOS-001"
    Cuando se envían 3 peticiones paralelas en "< 300ms" o el usuario cierra y reabre la PWA durante el procesamiento
    Entonces el servidor procesa exactamente un único cargo de "S/ 250.00" y retorna "HTTP 409 Conflict" o la respuesta cacheada para los reintentos

  Escenario: [AC-13] Transición a PENDIENTE_VERIFICACION tras timeout > 5s y reversa automática a los 15 minutos
    Dado que CCE demora "6.2 segundos" en responder una transferencia de "S/ 400.00"
    Cuando se supera el umbral de 5 segundos
    Entonces la operación pasa a estado "PENDIENTE_VERIFICACION" ("HTTP 202 Accepted") reteniendo saldo y cupo diario, y si tras 15 minutos CCE no confirma, pasa automáticamente a "REVERSADA" liberando saldo y cupo
```

```gherkin
# language: es
Característica: HU-03C Constancia de 8 dígitos, notificaciones, historial 30 días y compartir comprobante (RF-06 [CC-03])

  Escenario: [AC-14] Emisión de constancia, notificaciones resilientes, historial 30 días y compartir comprobante en cualquier estado
    Dado que el usuario posee operaciones de los últimos 35 días en estados "EXITOSA", "PENDIENTE_VERIFICACION", "REVERSADA" y "FALLIDA"
    Cuando consulta su historial y selecciona compartir un comprobante por WhatsApp o correo
    Entonces el historial muestra únicamente los últimos 30 días con código de operación de 8 dígitos, y el comprobante compartido exhibe de forma visible e inalterable el estado real de la operación
```

---

## 3. Modelos Auxiliares de Diseño (Técnicas ISTQB Cap. 4)

### 3.1 Tabla de Decisión 1 — Control de Acceso y Sesión Única (`HU-00B` / `RF-08`)
| Condición / Acción | Regla 1 | Regla 2 | Regla 3 | Regla 4 | Regla 5 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Clave 6 dígitos válida | Sí | Sí | No (intento 1–2) | No (intento 3) | Sí |
| `device_id` coincide con registrado | Sí | No | Sí | Sí | Sí |
| Sesión activa en Dispositivo A | No | Sí | No | No | No |
| Cuenta bajo bloqueo temporal `15 min` | No | No | No | No | Sí (`< 15:00`) |
| **Resultado HTTP / Estado Esperado** | **`HTTP 200` (Sesión Activa)** | **`HTTP 403` (`SESION_ACTIVA_OTRO_DISPOSITIVO`)** | **`HTTP 401` (Incrementa contador)** | **`HTTP 429` (`BLOQUEO_TEMPORAL_15M`)** | **`HTTP 429` (Bloqueo vigente)** |
| **Casos Asociados** | `TC-009` | `TC-012`, `TC-013` | `TC-014` | `TC-014` | `TC-015` |

### 3.2 Tabla de Decisión 2 — Autorización de Pago P2P / QR (`HU-01`, `HU-02` / `RF-02`, `RF-03`, `RF-04`)
| Condición / Acción | Regla 1 | Regla 2 | Regla 3 | Regla 4 | Regla 5 | Regla 6 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Canal | P2P / QR Estático | QR Dinámico | P2P / QR | P2P / QR | P2P / QR | P2P / QR |
| Monto en rango `S/ 1.00–500.00` y saldo OK | Sí | Sí | Sí | Sí | No | Sí |
| Monto `>= S/ 300.00` | No (`< 300`) | No (`< 300`) | Sí | Sí | — | Sí |
| Dispositivo tiene biometría configurada | — | — | Sí | No | — | Sí / No |
| 2FA (Biometría / OTP) exitosa | — | — | Sí | Sí (vía OTP) | — | No (`3` fallos) |
| **Acción / Estado Esperado** | `HTTP 200` (Sesión activa) | Monto `readonly` + `HTTP 200` | Exige biometría → `HTTP 200` | **Fallback directo OTP** → `HTTP 200` | `HTTP 400` o `422` | **Bloqueo operaciones `15 min`** |
| **Casos Asociados** | `TC-017`, `TC-025` | `TC-018` | `TC-020`, `TC-030` | `TC-021`, `TC-030` | `TC-027`–`TC-029` | `TC-022` |

### 3.3 Tabla de Transición de Estados — Transacción Interoperable (`HU-03B` / `RF-05`)
| Estado Origen | Evento / Disparador | Estado Destino Esperado | Válida / Inválida | Impacto en Saldo y Cupo Diario | Caso Asociado |
| :--- | :--- | :--- | :---: | :--- | :---: |
| `INICIADA` | Respuesta CCE `OK` en `<= 5.0s` | `EXITOSA` | **Válida** | Descuenta saldo definitivo + suma cupo diario | `TC-001` |
| `INICIADA` | Rechazo inmediato CCE (`ALT-02` / saldo) | `FALLIDA` | **Válida** | Saldo intacto + no consume cupo | `TC-008` |
| `INICIADA` | Timeout red/CCE `> 5.0s` | `PENDIENTE_VERIFICACION` | **Válida** | Retiene saldo + **reserva cupo diario** | `TC-003`, `TC-033` |
| `PENDIENTE_VERIFICACION` | Reconciliación CCE confirma abono (`<= 15m`) | `EXITOSA` | **Válida** | Confirma débito + mantiene cupo + dispara `RF-06` | `TC-004` |
| `PENDIENTE_VERIFICACION` | Rechazo CCE o vencimiento `15:00 min` | `REVERSADA` | **Válida** | Libera saldo + **libera cupo diario** | `TC-005`, `TC-033` |
| `PENDIENTE_VERIFICACION` | Reintento cliente con mismo `idempotency_key` | `PENDIENTE_VERIFICACION` *(sin nuevo débito)* | **Válida (Idempotente)** | Cero débito adicional (`HTTP 409`) | `TC-002`, `TC-006` |
| `EXITOSA` | Petición tardía de reversa o reintento | *(Rechazo `HTTP 409` — permanece `EXITOSA`)* | **Inválida (Prohibida)** | Inmutable; prohibida doble operación | `TC-007` |
| `REVERSADA` | Confirmación tardía o re-ejecución mismo UUID | *(Rechazo `HTTP 409` — permanece `REVERSADA`)* | **Inválida (Prohibida)** | Inmutable; saldo sigue liberado | `TC-007` |

---

## 4. Matriz de Casos de Prueba (ISO/IEC/IEEE 29119-3 — `TC-001` a `TC-053`)

| ID | Trazabilidad | Prioridad | Nivel | Tipo | Técnica | Título | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado | Postcondiciones |
| :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-001** | HU-03B / RF-05 / AC-12 / R-01 | **P1** | Integración/API | Funcional - Positivo | Transición de Estados | Ejecutar pago atómico exitoso con idempotency_key UUID v4 en <= 3.0s | Usuario autenticado en `DEV-IOS-001`; saldo `S/ 500.00`; CCE responde en `1.2s` | 1. Generar intención de pago P2P. 2. Enviar POST con `idempotency_key` UUID v4. 3. Verificar estado y latencia | `monto: 100.00`, `destino: 900000002`, `idempotency_key: 550e8400-e29b-41d4-a716-446655440001` | `HTTP 200 OK`; estado `INICIADA -> EXITOSA`; latencia `<= 3.0s`; cargo único `S/ 100.00` | Saldo origen `S/ 400.00`; registro persistido con UUID |
| **TC-002** | HU-03B / RF-05 / AC-12 / R-01 / EC-04 | **P1** | Integración/API | Funcional - Negativo | Caso de Uso/E2E | Prevenir cobro doble ante triple-tap concurrente en < 300ms | Usuario autenticado; saldo `S/ 600.00`; botón `"Enviar plata"` habilitado | 1. Pulsar `"Enviar plata"` 3 veces en `< 300ms` (o disparar 3 POST paralelos con igual `idempotency_key`). 2. Consultar saldo y movimientos | `monto: 250.00`, `3 requests paralelos`, mismo `idempotency_key: ...440002` | Botón UI pasa a `disabled` al 1er toque; 1er request `HTTP 200`, 2do y 3ro `HTTP 409` o respuesta cacheada; exactamente 1 débito | Saldo final `S/ 350.00`; `0%` duplicidad |
| **TC-003** | HU-03B / RF-05 / AC-13 / R-01 / EC-10 | **P1** | Integración/API | Funcional - Límite | Transición de Estados | Transicionar a PENDIENTE_VERIFICACION cuando CCE excede timeout de 5 segundos | Usuario autenticado; saldo `S/ 500.00`; stub CCE configurado con latencia `6.2s` | 1. Enviar transferencia por `S/ 200.00`. 2. Esperar vencimiento de umbral `5.0s`. 3. Verificar respuesta y saldo | `monto: 200.00`, `latencia_cce: 6200ms`, `idempotency_key: ...440003` | `HTTP 202 Accepted`; estado `PENDIENTE_VERIFICACION`; saldo retenido (no descontado definitivo) | Disponible `S/ 300.00`; retenido `S/ 200.00`; job reconciliación activo |
| **TC-004** | HU-03B / RF-05 / AC-13 / R-01 | **P1** | Integración/API | Funcional - Positivo | Transición de Estados | Completar reconciliación exitosa desde PENDIENTE_VERIFICACION dentro de 15 minutos | Operación `OP-004` en estado `PENDIENTE_VERIFICACION` por `S/ 200.00` creada hace `4 min` | 1. Simular confirmación CCE `ACK` en el minuto `4:00`. 2. Consultar estado final y notificaciones | `id_operacion: OP-004`, `respuesta_cce: CONFIRMED`, `t_elapsed: 4 min` | Transición `PENDIENTE_VERIFICACION -> EXITOSA`; débito definitivo confirmado y disparo de constancia `RF-06` | Saldo origen consolidado en `-200.00`; estado `EXITOSA` en historial |
| **TC-005** | HU-03B / RF-05 / AC-13 / R-01 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Ejecutar reversa automática al vencer plazo máximo de reconciliación de 15 minutos | Operación `OP-005` en `PENDIENTE_VERIFICACION` por `S/ 200.00` sin respuesta CCE | 1. Validar estado a `14:59 min` (aún pendiente). 2. Avanzar reloj de reconciliación a `15:00 min`. 3. Verificar estado y saldo | `id_operacion: OP-005`, `t_1: 14m59s`, `t_2: 15m00s`, `respuesta_cce: NONE` | A `14m59s` sigue `PENDIENTE_VERIFICACION`; a `15m00s` pasa a `REVERSADA` y libera saldo retenido | Saldo restaurado `+200.00`; estado `REVERSADA` en historial |
| **TC-006** | HU-03B / RF-05 / AC-12 / R-01 / ALT-05 | **P1** | Sistema/UI | Funcional - Negativo | Caso de Uso/E2E | Recuperar estado de pago tras cierre forzado de PWA sin generar nuevo UUID | Usuario en PWA React `DEV-IOS-001` inicia pago `S/ 180.00`; CCE en latencia `6s` | 1. Pulsar `"Enviar plata"`. 2. Cerrar forzadamente la PWA en `t = 2.5s`. 3. Reabrir PWA a los `10s`. 4. Inspeccionar peticiones de red | `monto: 180.00`, `device_id: DEV-IOS-001`, `idempotency_key` persistido localmente | Al reabrir, PWA consulta estado con el mismo `idempotency_key` (TTL backend `[SUPUESTO-04: 24h]`), no genera nuevo UUID ni cobra doble | Estado sincronizado mostrado al usuario; `0` cargos duplicados |
| **TC-007** | HU-03B / RF-05 / AC-13 / R-01 | **P1** | Integración/API | Funcional - Negativo | Transición de Estados | Rechazar transiciones de estado prohibidas sobre operaciones ya finalizadas | Operación `OP-007A` en `EXITOSA` y `OP-007B` en `REVERSADA` | 1. Enviar evento de reversa sobre `OP-007A`. 2. Enviar evento de confirmación sobre `OP-007B` | `OP-007A (EXITOSA) -> REVERSADA`, `OP-007B (REVERSADA) -> EXITOSA` | Ambas peticiones rechazadas con `HTTP 409 Conflict` (`TRANSICION_ESTADO_INVALIDA`); estados permanecen inmutables | Saldos y registros contables intactos sin corrupción |
| **TC-008** | HU-03B / RF-05 / AC-13 / R-01 / ALT-02 | **P1** | Integración/API | Funcional - Negativo | Transición de Estados | Garantizar atomicidad cuando banco receptor rechaza el abono por cuenta bloqueada | Usuario con saldo `S/ 500.00`; destinatario `900000098` con cuenta bloqueada en CCE | 1. Ejecutar transferencia `S/ 150.00` hacia `900000098`. 2. Simular rechazo CCE `DESTINO_BLOQUEADO` | `monto: 150.00`, `destino: 900000098`, `cce_error: ACCOUNT_BLOCKED` | `HTTP 422 Unprocessable Entity`; estado `INICIADA -> FALLIDA`; cero descuento en cuenta origen | Saldo origen permanece `S/ 500.00`; intento registrado como `FALLIDA` |
| **TC-009** | HU-00B / RF-08 / AC-03 / R-02 | **P1** | Sistema/UI | Funcional - Positivo | Tabla de Decisión | Iniciar sesión exitosamente con clave de 6 dígitos en teclado aleatorio y device_id registrado | Cuenta `71234568` registrada y vinculada a `DEV-IOS-001`; sin sesión activa en otro equipo | 1. Abrir login en `DEV-IOS-001`. 2. Ingresar clave `482910` tocando teclas aleatorias. 3. Verificar validación en servidor | `dni: 71234568`, `clave: 482910`, `device_id: DEV-IOS-001` | Validación en tiempo real retorna `HTTP 200 OK`; sesión activa creada para `DEV-IOS-001` | Token de sesión activo ligado exclusivamente a `DEV-IOS-001` |
| **TC-010** | HU-00B / RF-08 / AC-03 / R-02 | **P1** | Sistema/UI | No Funcional - Seguridad | EP | Verificar aleatorización de dígitos 0-9 en cada carga de pantalla de login | PWA React abierta en pantalla de login | 1. Capturar orden del teclado numérico en carga 1. 2. Recargar o salir y reingresar a login 3 veces. 3. Comparar permutaciones | `5 cargas consecutivas de pantalla login` | Cada carga contiene exactamente los dígitos `0..9` sin repetir ni omitir, con orden aleatorizado distinto entre cargas | Pantalla lista para ingreso seguro anti-shoulder-surfing |
| **TC-011** | HU-00B / RF-08 / AC-03 / R-02 / EC-17 | **P1** | Sistema/UI | Funcional - Límite | BVA-3pt | Validar reorganización automática del teclado exactamente a los 2 minutos de inactividad | Usuario en pantalla de login con orden inicial `O1` registrado | 1. Esperar `119s` sin interacción y verificar orden. 2. Esperar hasta `120s` (`2 min`) y verificar orden. 3. Esperar `121s` y validar estabilidad | `t1: 119s`, `t2: 120s`, `t3: 121s` | En `119s` el orden sigue siendo `O1`; a los `120s` exactos el teclado se reorganiza automáticamente a un nuevo orden `O2 != O1` | Temporizador reiniciado tras reorganización |
| **TC-012** | HU-00B / RF-08 / AC-04 / R-02 | **P1** | Integración/API | No Funcional - Seguridad | Tabla de Decisión | Rechazar en tiempo real inicio de sesión desde Dispositivo B mientras Dispositivo A esté activo | Usuario `71234568` con sesión activa en `DEV-IOS-001` | 1. Desde `DEV-AND-002` enviar login en tiempo real con clave válida `482910`. 2. Verificar respuesta en B y estado de sesión en A | `dni: 71234568`, `clave: 482910`, `device_id: DEV-AND-002` | Servidor rechaza `DEV-AND-002` con `HTTP 403 Forbidden` (`SESION_ACTIVA_OTRO_DISPOSITIVO`); sesión en `DEV-IOS-001` sigue activa | Cero sesiones simultáneas; evento de seguridad auditado |
| **TC-013** | HU-00B / RF-08 / AC-04 / R-02 / EC-16 | **P1** | Integración/API | No Funcional - Seguridad | Caso de Uso/E2E | Impedir acceso dual ante login concurrente en < 100ms desde dos dispositivos | Cuenta `71234568` vinculada a `DEV-IOS-001` sin sesión activa | 1. Disparar simultáneamente (`< 100ms`) login válido desde `DEV-IOS-001` y `DEV-AND-002`. 2. Inspeccionar respuestas y tabla de sesiones | `2 POST /login paralelos`, `device_id: DEV-IOS-001` vs `DEV-AND-002` | Solo `DEV-IOS-001` recibe `HTTP 200 OK`; `DEV-AND-002` recibe `HTTP 403 Forbidden` | Únicamente 1 sesión activa persistida en servidor |
| **TC-014** | HU-00B / RF-08 / AC-05 / R-02 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Aplicar bloqueo temporal de 15 minutos exactamente en el 3er intento fallido de clave | Cuenta `71234568` activa en `DEV-IOS-001` con `0` intentos fallidos | 1. Ingresar clave errónea `111111` (intento 1). 2. Ingresar `222222` (intento 2). 3. Ingresar `333333` (intento 3) | `claves_invalidas: 111111, 222222, 333333`, `device_id: DEV-IOS-001` | Intentos 1 y 2 retornan `HTTP 401`; intento 3 retorna `HTTP 429` (`BLOQUEO_TEMPORAL_15M`) bloqueando clave válida posterior | Cuenta en estado `BLOQUEADA_TEMPORALMENTE` por `15 min` |
| **TC-015** | HU-00B / RF-08 / AC-05 / R-02 / EC-17 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Verificar restablecimiento automático del bloqueo temporal en frontera de 15 minutos | Cuenta `71234568` bloqueada temporalmente en `t = 00:00` tras 3 fallos | 1. Intentar login con clave válida `482910` en `t = 14:59`. 2. Intentar login con clave válida `482910` en `t = 15:00` | `clave: 482910`, `t1: 14m59s`, `t2: 15m00s` | A `14m59s` retorna `HTTP 429` (sigue bloqueada); a `15m00s` se restablece automáticamente y retorna `HTTP 200 OK` | Contador de intentos fallidos reiniciado a `0` |
| **TC-016** | HU-00B / RF-08 / AC-04 / R-02 / EC-17 | **P1** | Integración/API | No Funcional - Seguridad | EP | Rechazar spoofing de device_id en peticiones autenticadas y expirar sesión inactiva | Sesión activa en `DEV-IOS-001` con JWT válido | 1. Reenviar JWT válido alterando header `X-Device-Id` a `DEV-HACK-999`. 2. Verificar expiración tras `5 min` sin actividad `[SUPUESTO-03]` | `jwt_valido`, `X-Device-Id: DEV-HACK-999`, `inactividad: 301s` | Alteración de `device_id` rechazada con `HTTP 403`; tras `5 min` de inactividad retorna `HTTP 401` exigiendo re-autenticación | Sesión comprometida/expirada invalidada en servidor |
| **TC-017** | HU-02 / RF-02 / AC-08 / R-03 | **P1** | Sistema/UI | Funcional - Positivo | Tabla de Decisión | Completar pago presencial por QR estático escaneado en vivo por monto < S/ 300.00 | Usuario autenticado con saldo `S/ 500.00`; permiso de cámara concedido; QR EMVCo estático válido del comercio `"Bodega Sol"` | 1. Abrir lector QR en vivo. 2. Escanear QR estático. 3. Ingresar monto `S/ 150.00` y confirmar | `qr_tipo: EMVCo_ESTATICO`, `monto: 150.00`, `crc: VALIDO` | Campo monto editable; decodificación correcta; sin 2FA (`< 300.00`); `HTTP 200 OK`; saldo actualizado a `S/ 350.00` | Comprobante emitido con código de 8 dígitos |
| **TC-018** | HU-02 / RF-02 / AC-08 / R-03 | **P1** | Sistema/UI | Funcional - Positivo | Tabla de Decisión | Bloquear edición de monto (solo lectura) al escanear QR dinámico EMVCo | Usuario autenticado con saldo `S/ 500.00`; QR EMVCo dinámico válido con tag 54 = `85.50` | 1. Escanear QR dinámico con cámara en vivo. 2. Intentar editar el campo monto en UI. 3. Confirmar pago | `qr_tipo: EMVCo_DINAMICO`, `monto_embebido: 85.50`, `comercio: Café Ñandú` | Campo monto muestra `S/ 85.50` en estado `readonly/disabled` (imposible editar); pago procesado por exactamente `S/ 85.50` (`HTTP 200`) | Saldo final `S/ 414.50`; monto dinámico respetado |
| **TC-019** | HU-02 / RF-02 / AC-08 / R-03 | **P1** | Sistema/UI | No Funcional - Seguridad | EP | Verificar prohibición de carga de QR desde galería o apertura de QR desde WhatsApp (CC-02) | Usuario autenticado en PWA React en iOS 15+ / Android | 1. Abrir módulo de pago QR. 2. Inspeccionar controles de UI y DOM (`<input type="file">`). 3. Intentar invocar ruta de decodificación por archivo | `vista: /pagar-qr`, `inspeccion_DOM: input[type=file]` | No existe botón de galería ni `<input type="file">` para QR; backend rechaza cargas de imagen QR si se invocan (`HTTP 403/404`) | Canal QR estrictamente limitado a cámara presencial en vivo |
| **TC-020** | HU-02 / RF-04 / AC-09 / R-03 / EC-02 | **P1** | Sistema/UI | Funcional - Límite | BVA-3pt | Validar umbral 2FA exacto (>= S/ 300.00) en pagos con código QR | Usuario autenticado en dispositivo con biometría activa; saldo `S/ 1,500.00`; QR estático válido | 1. Pagar `S/ 299.99` por QR. 2. Pagar `S/ 300.00` por QR. 3. Pagar `S/ 300.01` por QR | `montos: 299.99, 300.00, 300.01` | `299.99` aprueba sin 2FA (`HTTP 200`); `300.00` y `300.01` exigen biometría obligatoria antes de enviar a CCE (`HTTP 200` tras validar) | Regla `CC-01` (`>= S/ 300.00`) verificada en los 3 puntos límite |
| **TC-021** | HU-02 / RF-04 / AC-09 / R-03 / EC-07 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Aplicar fallback directo a OTP cuando no hay biometría y validar expiración en 60s | Dispositivo sin biometría configurada; saldo `S/ 600.00`; pago QR `S/ 350.00` | 1. Confirmar pago `S/ 350.00` (debe disparar OTP). 2. Probar envío de OTP válido en `59s`, en `60s` y en `61s` | `monto: 350.00`, `otp: 839201`, `tiempos: 59s, 60s, 61s` | Fallback directo a OTP sin pantalla de error biométrico; `59s` y `60s` aceptados (`HTTP 200`); `61s` rechazado (`HTTP 401 OTP_EXPIRADO`) | Operación aprobada solo con OTP vigente `<= 60s` |
| **TC-022** | HU-02 / RF-04 / AC-09 / R-03 | **P1** | Integración/API | No Funcional - Seguridad | BVA-3pt | Bloquear temporalmente operaciones por 15 minutos tras 3 fallos de biometría/OTP | Usuario autenticado en pago QR `S/ 320.00`; `0` fallos previos | 1. Fallar 3 veces consecutivas la biometría/OTP (`000001`, `000002`, `000003`). 2. Intentar realizar un nuevo pago menor (`S/ 10.00`) a los `2 min` | `monto_1: 320.00`, `3 fallos 2FA`, `monto_2: 10.00` en `t = 2m` | Al 3er fallo retorna `HTTP 429` (`OPERACIONES_BLOQUEADAS_15M`); el pago de `S/ 10.00` también queda bloqueado hasta cumplir `15:00 min` | Saldo sin cambios; restablecimiento automático al min `15:00` |
| **TC-023** | HU-02 / RF-02 / AC-09 / R-03 / EC-09 | **P1** | Integración/API | Funcional - Negativo | EP | Rechazar código QR EMVCo con checksum CRC alterado o corrupto | Usuario autenticado con cámara activa | 1. Presentar QR EMVCo válido con último byte del campo CRC (`6304`) modificado (`A1B2 -> A1B3`). 2. Verificar respuesta | `qr_payload: 000201...6304A1B3 (CRC inválido)` | Rechazo inmediato con `HTTP 400 Bad Request` (`QR_CRC_INVALIDO`); no permite avanzar a pantalla de monto ni pago | Cero peticiones enviadas al Core Financiero / CCE |
| **TC-024** | HU-02 / RF-02 / AC-09 / R-03 / EC-12 | **P1** | Sistema/UI | No Funcional - Seguridad | EP | Bloquear QR con URL phishing, XSS en nombre de comercio o tampering de monto dinámico | Usuario autenticado en lector QR y cliente API interceptor | 1. Escanear QR `https://phishing.test`. 2. Escanear QR con comercio `<script>alert(1)</script>`. 3. Interceptar pago de QR dinámico (`85.50`) y alterar monto en POST a `1.00` | `url: https://phishing.test`, `xss: <script>alert(1)</script>`, `tamper_monto: 85.50 -> 1.00` | Ninguna redirección externa; cero ejecución de script; tampering de QR dinámico rechazado server-side con `HTTP 400/403` (`QR_MONTO_ALTERADO`) | Cuenta y sesión protegidas contra OWASP XSS/Phishing/Tampering |
| **TC-025** | HU-01 / RF-01 / AC-06 / R-04 | **P1** | Sistema/UI | Funcional - Positivo | EP | Transferir P2P por celular mostrando nombre enmascarado y seleccionando billetera destino | Usuario autenticado con saldo `S/ 500.00`; destinatario `900000002` afiliado a `Yape` y `Plin` | 1. Ingresar `900000002`. 2. Verificar nombre enmascarado `César M.` y lista de billeteras. 3. Seleccionar `Plin`, ingresar `S/ 120.00` y confirmar | `celular: 900000002`, `billetera: Plin`, `monto: 120.00` | Nombre se muestra enmascarado (`César M.`, sin apellido completo PII); transferencia exitosa (`HTTP 200`); saldo `S/ 380.00` | Operación liquidada en billetera seleccionada `Plin` |
| **TC-026** | HU-01 / RF-01 / AC-06 / R-04 / EC-08 | **P1** | Integración/API | Funcional - Límite | EP | Normalizar formatos válidos con +51/espacios/guiones y rechazar celulares inválidos | Usuario autenticado en pantalla de envío por celular | 1. Probar `"+51 900 000 002"` y `"+51900-000-002"`. 2. Probar `"812345678"`, `"98765432"` (8 dígitos) y `"9000000020"` (10 dígitos) | `validos: "+51 900 000 002", "+51900-000-002"`, `invalidos: "812345678", "98765432", "9000000020"` | Formatos válidos se normalizan a `900000002` (`HTTP 200` en directorio); formatos inválidos rechazados con `HTTP 400` (`CELULAR_FORMATO_INVALIDO`) | Búsqueda interoperable consistente sin falsos rechazos |
| **TC-027** | HU-01 / RF-03 / AC-07 / R-04 / EC-01 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Validar fronteras de monto mínimo por operación (0.99, 1.00, 1.01, 0 y negativos) | Usuario autenticado con saldo `S/ 500.00`; destinatario `900000002` válido | 1. Enviar montos `S/ -5.00`, `S/ 0.00`, `S/ 0.99`, `S/ 1.00`, `S/ 1.01` secuencialmente | `montos: -5.00, 0.00, 0.99, 1.00, 1.01` | `-5.00`, `0.00` y `0.99` retornan `HTTP 400` (`MONTO_MENOR_MINIMO`); `1.00` y `1.01` retornan `HTTP 200 OK` | Saldo final `S/ 497.99`; cero transacciones `< S/ 1.00` |
| **TC-028** | HU-01 / RF-03 / AC-07 / R-04 / EC-01 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Validar fronteras de monto máximo (499.99, 500.00, 500.01) y rechazo de > 2 decimales | Usuario autenticado con saldo `S/ 2,000.00`; 2FA aprobada para `>= 300.00` | 1. Enviar `S/ 499.99`. 2. Enviar `S/ 500.00`. 3. Enviar `S/ 500.01`. 4. Enviar `S/ 100.125` y `"100,50"` | `montos: 499.99, 500.00, 500.01, 100.125, "100,50"` | `499.99` y `500.00` retornan `HTTP 200 OK`; `500.01` retorna `HTTP 400` (`MONTO_EXCEDE_MAXIMO_OPERACION`); `100.125` retorna `HTTP 400` (`DECIMALES_INVALIDOS`) | Acumulado exacto `S/ 999.99`; cero errores de redondeo |
| **TC-029** | HU-01 / RF-03 / AC-07 / R-04 / EC-03 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Validar transferencia con saldo exacto igual al monto vs. déficit de 1 centavo | Cuenta origen con saldo exacto `S/ 120.50` | 1. Intentar transferir `S/ 120.51`. 2. Transferir exactamente `S/ 120.50` | `saldo: 120.50`, `intento_1: 120.51`, `intento_2: 120.50` | `120.51` rechazado con `HTTP 422 Unprocessable Entity` (`SALDO_INSUFICIENTE`); `120.50` aprobado (`HTTP 200 OK`) | Saldo final exacto `S/ 0.00`; nunca saldo negativo |
| **TC-030** | HU-01 / RF-04 / AC-07 / R-04 / EC-02 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Verificar umbral 2FA >= S/ 300.00 y fallback OTP en transferencia P2P por celular | Usuario autenticado con saldo `S/ 1,500.00`; prueba con y sin biometría | 1. Transferir `S/ 299.99`. 2. Transferir `S/ 300.00`. 3. Transferir `S/ 300.01` (sin biometría → OTP) | `montos: 299.99, 300.00, 300.01`, `destino: 900000002` | `299.99` aprueba sin 2FA (`HTTP 200`); `300.00` exige 2FA; `300.01` sin biometría dispara OTP 60s y aprueba (`HTTP 200`) | Coherencia 100% de regla `CC-01` en canal P2P |
| **TC-031** | HU-01 / RF-04 / AC-07 / R-04 / EC-13 | **P1** | Integración/API | No Funcional - Seguridad | EP | Bloquear bypass de 2FA por tampering de monto e IDOR de cuenta origen en servidor | Usuario A autenticado (`ACC-001`) con token válido; existe Usuario B (`ACC-002`) | 1. Enviar POST directo al API por `S/ 450.00` omitiendo token 2FA. 2. Enviar POST sustituyendo `account_origin_id` por `ACC-002` | `monto: 450.00 (sin 2fa_token)`, `account_origin_id: ACC-002` | Ambas peticiones rechazadas server-side con `HTTP 403 Forbidden` (`2FA_REQUERIDO` / `ACCESO_NO_AUTORIZADO`) | Cero movimiento en `ACC-001` y `ACC-002`; evento alertado |
| **TC-032** | HU-03A / RF-03 / AC-10 / R-05 / EC-03 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Validar BVA 3-pt del tope acumulado diario inclusivo S/ 2,000.00 combinando P2P y QR | Usuario con saldo `S/ 3,000.00` y acumulado hoy `S/ 1,500.00` (`S/ 1,000` P2P + `S/ 500` QR) | 1. Intentar pago `S/ 500.01`. 2. Realizar pago `S/ 499.99` (acumulado `1,999.99`). 3. Intentar `S/ 1.00` adicional (`2,000.99`). 4. En cuenta paralela con `1,500.00`, pagar `S/ 500.00` exactos | `acumulado: 1500.00`, `montos: 500.01, 499.99, 1.00, 500.00` | `500.01` y `1.00` excedente retornan `HTTP 422` (`LIMITE_DIARIO_EXCEDIDO`); `499.99` y `500.00` exacto (`<= 2,000.00`) retornan `HTTP 200 OK` | Acumulado máximo permitido exactamente `S/ 2,000.00` |
| **TC-033** | HU-03A / RF-03 / AC-10 / R-05 | **P1** | Integración/API | Funcional - Positivo | Transición de Estados | Reservar cupo diario en PENDIENTE_VERIFICACION y liberarlo inmediatamente tras REVERSADA | Usuario con acumulado `S/ 1,600.00` y saldo `S/ 1,000.00` | 1. Enviar `S/ 400.00` provocando timeout (`> 5s` → `PENDIENTE_VERIFICACION`). 2. Intentar nuevo pago de `S/ 10.00`. 3. Completar reversa (`REVERSADA`) y reintentar `S/ 10.00` | `acumulado: 1600.00`, `pendiente: 400.00`, `nuevo_intento: 10.00` | Mientras está `PENDIENTE_VERIFICACION`, el intento de `S/ 10.00` retorna `HTTP 422` (cupo `2,000.00` reservado); tras `REVERSADA`, el intento de `S/ 10.00` retorna `HTTP 200 OK` | Acumulado final `S/ 1,610.00`; reserva y liberación exactas |
| **TC-034** | HU-03A / RF-03 / AC-10 / R-05 / EC-06 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Reiniciar límite diario exactamente a las 00:00:00 America/Lima (UTC-5) ignorando reloj del dispositivo | Usuario con acumulado `S/ 2,000.00` del día `2026-12-16 UTC-5`; dispositivo configurado en zona `UTC+0` (ya marca día siguiente) | 1. Intentar pagar `S/ 50.00` a las `23:59:59 UTC-5`. 2. Repetir pago `S/ 50.00` a las `00:00:01 UTC-5` | `reloj_movil: UTC+0`, `hora_servidor_1: 23:59:59 UTC-5`, `hora_servidor_2: 00:00:01 UTC-5`, `monto: 50.00` | A `23:59:59 UTC-5` retorna `HTTP 422` (ignora reloj del móvil); a `00:00:01 UTC-5` retorna `HTTP 200 OK` con acumulado del nuevo día `S/ 50.00` | Control horario 100% gobernado por servidor en `America/Lima` |
| **TC-035** | HU-03A / RF-03 / AC-11 / R-05 | **P1** | Integración/API | Funcional - Límite | BVA-3pt | Validar tope operativo de 40 pagos por hora bloqueando el intento 41 | Usuario con saldo `S/ 1,000.00` y `38` pagos de `S/ 1.00` realizados en los últimos `40 min` | 1. Ejecutar pago `#39` (`S/ 1.00`). 2. Ejecutar pago `#40` (`S/ 1.00`). 3. Ejecutar pago `#41` (`S/ 1.00`) dentro de la misma hora | `pagos_previos: 38`, `intentos: #39, #40, #41` de `S/ 1.00` | Pagos `#39` y `#40` retornan `HTTP 200 OK`; pago `#41` retorna `HTTP 429 Too Many Requests` (`LIMITE_FRECUENCIA_HORARIA`) | Exactamente `40` pagos liquidados en la ventana de 1 hora |
| **TC-036** | HU-03A / RF-03 / AC-10 / R-05 / EC-05 | **P1** | Integración/API | No Funcional - Seguridad | Caso de Uso/E2E | Evitar sobregiro o evasión de tope diario ante 2 peticiones concurrentes con distinto UUID | Usuario con saldo `S/ 500.00` (o cupo restante `S/ 500.00`) | 1. Disparar 2 peticiones paralelas (`< 50ms`) por `S/ 400.00` cada una con `idempotency_key` distintos (`UUID-A` y `UUID-B`) | `saldo: 500.00`, `req_1: 400.00 (UUID-A)`, `req_2: 400.00 (UUID-B)` | Bloqueo atómico en BD aprueba exactamente 1 petición (`HTTP 200`) y rechaza la segunda (`HTTP 422 SALDO_INSUFICIENTE / LIMITE_DIARIO_EXCEDIDO`) | Saldo final `S/ 100.00`; nunca saldo `-300.00` ni tope `> 2,000.00` |
| **TC-037** | HU-00A / RF-07 / AC-01 / R-06 | **P2** | Sistema/UI | Funcional - Positivo | EP | Completar registro oficial con DNI, celular OTP simulado React, nombre Unicode y vinculación device_id | Visitante nuevo en PWA React en `DEV-IOS-003`; DNI `71234568` y celular `900000002` no registrados | 1. Ingresar DNI, celular, nombre `"José Ñaupari O'Connor"` y clave `482910`. 2. Leer OTP simulado en PWA e ingresarlo en `< 60s` | `dni: 71234568`, `celular: 900000002`, `nombre: "José Ñaupari O'Connor"`, `clave: 482910`, `otp: 654321` | `HTTP 201 Created`; nombre almacenado preservando tildes/ñ/apóstrofe; cuenta vinculada a `DEV-IOS-003` | Usuario listo para iniciar sesión en `HU-00B` |
| **TC-038** | HU-00A / RF-07 / AC-02 / R-06 / EC-14 | **P2** | Integración/API | Funcional - Límite | BVA-2pt | Validar BVA 2-pt de longitud de DNI, clave y rechazo de XSS en nombre manual | Formulario de registro activo en PWA / API | 1. Enviar DNI `7123456` (7 dígitos) y `712345689` (9 dígitos). 2. Enviar clave `12345` (5) y `1234567` (7). 3. Enviar nombre `<script>alert(1)</script>` | `dni: 7123456, 712345689`, `clave: 12345, 1234567`, `nombre: <script>alert(1)</script>` | Todos los envíos inválidos rechazados con `HTTP 400 Bad Request` y código de campo específico; cero ejecución de script | Ninguna cuenta creada en BD |
| **TC-039** | HU-00A / RF-07 / AC-02 / R-06 / EC-15 | **P2** | Integración/API | Funcional - Negativo | EP | Impedir registro duplicado con DNI o celular ya existente (SUPUESTO-02) | Cuenta activa existente con DNI `70000001` y celular `900000003` | 1. Intentar registrar cuenta con DNI `70000001` y celular nuevo `900000004`. 2. Intentar registrar DNI nuevo `72223334` y celular `900000003` | `caso_1: dni=70000001`, `caso_2: cel=900000003` | Ambos intentos rechazados con `HTTP 409 Conflict` (`CUENTA_YA_REGISTRADA`) | Unicidad 1:1 preservada; cuenta original intacta |
| **TC-040** | HU-00A / RF-07 / AC-01 / R-06 / EC-15 | **P2** | Sistema/UI | Funcional - Negativo | BVA-2pt | Rechazar registro cuando el código OTP simulado expira (> 60s) o es incorrecto | Registro iniciado en PWA React; OTP simulado `654321` emitido en `t = 0s` | 1. Ingresar OTP incorrecto `000000`. 2. Esperar `61s` e ingresar el OTP original `654321` | `otp_erroneo: 000000`, `otp_expirado: 654321 en t=61s` | Rechazo con `HTTP 400/401` (`OTP_INVALIDO` / `OTP_EXPIRADO`); no se crea cuenta ni se vincula `device_id` | Usuario puede solicitar reenvío de nuevo OTP simulado |
| **TC-041** | RNF-01 / RF-05 / RF-08 / R-07 | **P2** | Integración/API | No Funcional - Rendimiento | Caso de Uso/E2E | Validar SLA P95 <= 3.0s y >= 99.5% éxito bajo prueba de carga controlada | Entorno QA con stub CCE determinista (`latencia_base: 400ms`) y suite k6/JMeter configurada | 1. Ejecutar rampa controlada de usuarios virtuales sobre `/login` (`RF-08`) y `/transferencias` (`RF-05`) durante `10 min`. 2. Recopilar percentiles y duplicidad | `rampa_controlada: 100-500 VUs (proyección 250k)`, `duracion: 10 min` | Latencia `P95 <= 3.0s`; tasa de éxito `>= 99.5%`; `0` cobros duplicados; sin saturación de conexiones BD | Reporte de métricas P50/P95/P99 adjunto como evidencia |
| **TC-042** | RNF-04 / RF-02 / RF-08 / R-07 | **P2** | Sistema/UI | No Funcional - Compatibilidad | EP | Validar compatibilidad PWA React en Safari iOS 15+ y Chrome Android (SUPUESTO-01) | Dispositivo/entorno Safari iOS 15+ y Chrome Android 10+ | 1. Ejecutar flujo Login (teclado aleatorio) + cámara QR en vivo + fallback OTP en ambos navegadores. 2. Revisar consola y layout | `Safari iOS 15+`, `Chrome Android 10+`, `viewport: 375x812 y 390x844` | Renderizado íntegro sin solapamientos, cámara QR operativa, cero errores JS fatales en consola | Matriz de compatibilidad móvil validada |
| **TC-043** | HU-03C / RF-06 / AC-14 / R-08 | **P3** | Sistema/UI | Funcional - Límite | BVA-2pt | Emitir constancia de 8 dígitos, notificaciones Push/Email y filtrar historial exacto de 30 días | Usuario con operaciones de hace `1 día`, `30 días` y `31 días` en los 4 estados | 1. Realizar pago `S/ 50.00` y validar constancia (código 8 dígitos, fecha `UTC-5`) + Push/Email a emisor y receptor. 2. Abrir historial | `operaciones_antiguedad: 1d, 30d, 31d`, `monto_nuevo: 50.00` | Código numérico de exactamente `8 dígitos`; Push/Email encolados a ambos; historial muestra operaciones `<= 30 días` (incluye día 30, excluye día 31) con sus 4 estados | Constancia consultable desde historial |
| **TC-044** | HU-03C / RF-06 / AC-14 / R-08 / ALT-06 | **P3** | Integración/API | Funcional - Negativo | Caso de Uso/E2E | Preservar pago EXITOSO aunque falle el proveedor externo de Push/Email | Transferencia aprobada por CCE; proveedor de notificaciones simulando `HTTP 503` | 1. Ejecutar transferencia `S/ 45.00` con proveedor Push/Email caído. 2. Consultar estado de operación e historial | `monto: 45.00`, `notif_provider: HTTP 503` | Transferencia finaliza en `EXITOSA` (`HTTP 200`); comprobante visible en historial; fallo de notificación encolado para reintento asíncrono | Cero reversas indebidas por caída de mensajería |
| **TC-045** | HU-01 / RF-01 / AC-06 / R-09 / ALT-01 | **P3** | Sistema/UI | Funcional - Negativo | EP | Mostrar aviso claro cuando el número celular no está afiliado a ninguna billetera | Usuario autenticado en pantalla de envío P2P; celular sintético `900000099` no existe en directorio CCE | 1. Ingresar `900000099` y consultar directorio. 2. Verificar respuesta y botones | `celular_no_afiliado: 900000099` | `HTTP 404 Not Found` (`DESTINATARIO_NO_AFILIADO`); mensaje claro en UI; botón continuar permanece `disabled` | Cero intentos de envío a destinatario inexistente |
| **TC-046** | HU-02 / RF-02 / AC-08 / R-09 / ALT-03 | **P3** | Sistema/UI | Funcional - Negativo | EP | Guiar al usuario sin crash cuando deniega permisos de cámara en el lector QR | Usuario autenticado en PWA móvil con permiso de cámara en estado `Denied` | 1. Pulsar opción `"Pagar con QR"`. 2. Denegar permiso de cámara del navegador/SO | `permiso_camara: DENIED` | La PWA no colapsa; muestra pantalla informativa clara indicando cómo habilitar la cámara y botón para volver al inicio / pagar por celular | Navegación recuperable sin reiniciar app |
| **TC-047** | HU-03C / RF-06 / AC-14 / R-10 | **P4** | Sistema/UI | Funcional - Positivo | Caso de Uso/E2E | Smoke Test: compartir comprobante por WhatsApp y correo exhibiendo estado real en todos los estados | Usuario con 1 operación `EXITOSA` y 1 en `PENDIENTE_VERIFICACION` o `REVERSADA` en historial | 1. Abrir comprobante `EXITOSA` y pulsar compartir (WhatsApp / Correo). 2. Repetir con comprobante `PENDIENTE_VERIFICACION` y `REVERSADA` | `estados_compartidos: EXITOSA, PENDIENTE_VERIFICACION, REVERSADA` | En los 3 casos se habilita compartir por WhatsApp/Correo y la constancia generada muestra de forma destacada e inalterable el estado real y código de 8 dígitos | Cumplimiento `CC-03` sin riesgo de suplantación de pago exitoso |
| **TC-048** | HU-03B / RF-05 / AC-12 / R-01 / COND-17 | **P1** | Integración/API | No Funcional - Seguridad | EP | Rechazar reuso de idempotency_key con payload o monto alterado | Operación previa completada por `S/ 150.00` usando `idempotency_key: 550e8400-e29b-41d4-a716-446655440048` | 1. Reenviar `POST /transferencias` con el mismo `idempotency_key` alterando `monto` a `S/ 200.00`. 2. Verificar respuesta y saldo | `idempotency_key: ...440048`, `monto_original: 150.00`, `monto_alterado: 200.00` | Servidor detecta discrepancia de hash de payload y rechaza con `HTTP 409/422` (`IDEMPOTENCY_PAYLOAD_MISMATCH`); `0` débito adicional | Transacción original inmutable; integridad de idempotencia preservada |
| **TC-049** | HU-02 / RF-02 / AC-08 / R-03 / COND-12 | **P1** | Integración/API | Funcional - Negativo | Transición de Estados | Bloquear reuso de QR dinámico ya pagado (USADO) y QR dinámico expirado (VENCIDO) | QR dinámico `QR-DYN-PAID` en estado `USADO` y QR `QR-DYN-EXP` con TTL vencido (`VENCIDO`) | 1. Escanear y enviar `QR-DYN-PAID`. 2. Escanear y enviar `QR-DYN-EXP` | `qr_1: QR-DYN-PAID (USADO)`, `qr_2: QR-DYN-EXP (VENCIDO)` | Rechazo determinista `HTTP 422` (`QR_YA_PAGADO` y `QR_EXPIRADO`); estados terminales inmutables sin invocar CCE | Cero doble cobro sobre QR dinámico presencial |
| **TC-050** | HU-01, HU-03C / RF-01, RF-06 / R-04 / COND-07 | **P1** | Integración/API | No Funcional - Seguridad | EP | Proteger búsqueda de celular contra SQLi y bloquear IDOR en consulta de transferencias e historial ajeno | Usuario A (`900000001`) autenticado; existe transacción `TX-B01` e historial pertenecientes al Usuario B (`900000002`) | 1. Buscar celular `"900000002' OR 1=1 --"`. 2. Consultar `GET /transferencias/TX-B01` y `GET /historial/900000002` con JWT de A | `sqli: "900000002' OR 1=1 --"`, `idor_tx: TX-B01`, `idor_user: 900000002` | Búsqueda retorna `HTTP 400` (`CELULAR_FORMATO_INVALIDO`, nunca `HTTP 500`); consultas ajenas bloqueadas con `HTTP 403 Forbidden` | Cero exposición de PII o movimientos de terceros |
| **TC-051** | HU-01 / RF-03 / AC-07 / R-04 / COND-08 | **P2** | Integración/API | Funcional - Positivo | EP | Verificar exactitud decimal acumulada evitando error de punto flotante (3 x S/ 33.33) | Cuenta sintética `900000001` con saldo inicial exacto `S/ 100.10` | 1. Ejecutar 3 transferencias consecutivas de `S/ 33.33` con 3 UUID v4 distintos hacia `900000002`. 2. Consultar saldo en BD y UI | `saldo_inicial: 100.10`, `3 x monto: 33.33` | `3 x HTTP 200 OK`; saldo final exacto en servidor y PWA React igual a `S/ 0.11` (sin desfase `0.10999999999999`) | Exactitud contable en decimales verificada |
| **TC-052** | HU-03B / RF-05 / AC-13 / R-07 / COND-18 | **P2** | Integración/API | Funcional - Límite | BVA-2pt / Pairwise | Tolerar latencia intermedia CCE (4.5s) sin falso corte al cruzar el SLA P95 de 3.0s | Saldo `S/ 1,000.00`; stub CCE configurado con latencia constante `4500 ms` y respuesta `OK` | 1. Confirmar pago de `S/ 150.00`. 2. Observar comportamiento del cliente al cruzar `3.0s` y respuesta a `4.5s` | `monto: 150.00`, `latencia_cce: 4500ms` | Cliente NO aborta a los `3.0s` ni rehabilita botón; a `4.5s` finaliza con `HTTP 200 OK` (`EXITOSA`) y 1 solo débito | Saldo `S/ 850.00`; sin falsos timeouts bajo red 4G lenta |
| **TC-053** | HU-03B / RF-05 / RNF-02 / R-07 / COND-19 | **P2** | Sistema/UI | Funcional - Negativo | Caso de Uso/E2E | Bloquear confirmación en modo avión (offline) sin encolar transacciones locales en PWA | Usuario autenticado en pantalla de confirmación de pago `S/ 60.00`; dispositivo puesto en modo avión (`Offline`) | 1. Intentar confirmar pago sin conexión. 2. Desactivar modo avión tras `15s` y monitorear tráfico de red | `monto: 60.00`, `red: OFFLINE -> ONLINE` | Botón queda `disabled` mostrando aviso de sin conexión; al reconectar NO se envía ninguna transacción encolada automáticamente | Saldo intacto; `0` cobros inesperados al recuperar señal |

---

## 5. Matriz de Trazabilidad Bidireccional (RTM — Línea Base de Diseño)

| ID Requisito (HU / RF / RNF) | Condiciones (`COND`) | ID Riesgo (RBT) | Prioridad | Criterios (AC) | Casos de Prueba Formales (`TC-001`–`TC-053`) | Pairwise / Charters SBTM | Cobertura Diseño |
| :--- | :--- | :---: | :---: | :--- | :--- | :---: | :---: |
| **HU-03B / RF-05 / RNF-02** | `COND-17`, `COND-18`, `COND-19` | **R-01** | **P1** | AC-12, AC-13 | `TC-001`–`TC-008`, `TC-048` (9 casos) | `PW-03/05/07` · `CH-01` | **100% Diseñado** |
| **HU-00B / RF-08 / RNF-03** | `COND-03`, `COND-04`, `COND-05` | **R-02** | **P1** | AC-03, AC-04, AC-05 | `TC-009`–`TC-016` (8 casos) | `CH-02` | **100% Diseñado** |
| **HU-02 / RF-02 [CC-02] / RF-04** | `COND-10`, `COND-11`, `COND-12`, `COND-13` | **R-03** | **P1** | AC-08, AC-09 | `TC-017`–`TC-024`, `TC-049` (9 casos) | `PW-04..09` · `CH-03` | **100% Diseñado** |
| **HU-01 / RF-01 / RF-03 / RF-04** | `COND-06`, `COND-07`, `COND-08`, `COND-09`, `COND-10` | **R-04** | **P1** | AC-06, AC-07 | `TC-025`–`TC-031`, `TC-050`, `TC-051` (9 casos) | `PW-01..03` · `CH-03` | **100% Diseñado** |
| **HU-03A / RF-03 / RNF-03** | `COND-14`, `COND-15`, `COND-16` | **R-05** | **P1** | AC-10, AC-11 | `TC-032`–`TC-036` (5 casos) | `CH-04` | **100% Diseñado** |
| **HU-00A / RF-07 / RNF-03** | `COND-01`, `COND-02` | **R-06** | **P2** | AC-01, AC-02 | `TC-037`–`TC-040` (4 casos) | `CH-02` | **100% Diseñado** |
| **RNF-01 / RNF-04 / RNF-02** | `COND-18`, `COND-19`, `COND-20` | **R-07** | **P2** | AC-06, AC-08, AC-13 | `TC-041`, `TC-042`, `TC-052`, `TC-053` (4 casos) | `PW-02/04/09` · `CH-04` | **100% Diseñado** |
| **HU-03C / RF-06** | `COND-21` | **R-08** | **P3** | AC-14 | `TC-043`, `TC-044` (2 casos) | *(Acotado RBT)* | **100% Acotado P3** |
| **HU-01, HU-02 (`ALT-01`, `ALT-03`)** | `COND-07`, `COND-11` | **R-09** | **P3** | AC-06, AC-08 | `TC-045`, `TC-046` (2 casos) | *(Acotado RBT)* | **100% Acotado P3** |
| **HU-03C (`CC-03` Compartir)** | `COND-22` | **R-10** | **P4** | AC-14 | `TC-047` (1 caso *Smoke*) | *(Smoke P4)* | **100% Smoke P4** |

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 03A)
- [x] **100% de cobertura `P1` y `P2` en RTM:** Todos los `HU-00A..HU-03C`, `RF-01..RF-08`, `RNF-01..RNF-05`, `COND-01..COND-22` y `R-01..R-10` están trazados bidireccionalmente sin huecos.
- [x] **Cero datos vagos, cero oráculos vagos y cero PII:** Todos los teléfonos pertenecen al rango sintético `900000001`–`900000099` y todos los oráculos usan contratos deterministas anclados al Baseline (`RNF-05`).
- [x] **Idioma único Gherkin:** 100% `# language: es` sin mezclar palabras clave en inglés.
- [x] **Profundidad proporcional a RBT:** `P1` (`39` casos), `P2` (`9` casos) → **`90.6%` en `P1 + P2`**; `P3` acotado (`4` casos); `P4` estrictamente `1` *Smoke Test*.
- [x] **Cuadre Markdown ↔ CSV:** Validado automáticamente que `01-casos-de-prueba.csv` contiene exactamente **`53` filas (`TC-001`..`TC-053`)**.
