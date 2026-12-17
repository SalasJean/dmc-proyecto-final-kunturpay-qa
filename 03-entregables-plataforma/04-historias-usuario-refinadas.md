# Entregable 04 — Lista de Historias de Usuario Refinadas (Baseline DoR + Gherkin)

- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Release Q3)
- **Alumno:** Jean Salas Yupanqui | **Institución:** DMC — Especialización en QA & Testing Engineering
- **Repositorio GitHub:** https://github.com/SalasJean/dmc-proyecto-final-kunturpay-qa
- **Estado:** **APROBADO — Definition of Ready (DoR) Congelado (Quality Gate 1)** | `40/40` hallazgos estáticos cerrados
- **Criterios de Aceptación:** `14` escenarios BDD/Gherkin (`AC-01`–`AC-14`, `# language: es`) con oráculos deterministas y cero PII (`900000001`–`900000099`)

---

## Resumen de Evolución (De 3 HUs con Deuda → 7 HUs Atómicas INVEST >= 4.5/5)

| HU Refinada | Origen | RFs / RNFs Asociados | INVEST | Criterios Gherkin | Casos de Prueba (`TC`) |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **`HU-00A`** | Nuevo (`CC-05`) | `RF-07`, `RNF-03`, `RNF-04`, `RNF-05` | `4.8 / 5` | `AC-01`, `AC-02` | `TC-037`–`TC-040` |
| **`HU-00B`** | Nuevo (`CC-05`) | `RF-08`, `RNF-03`, `RNF-04`, `RNF-05` | `4.8 / 5` | `AC-03`, `AC-04`, `AC-05` | `TC-009`–`TC-016` |
| **`HU-01`** | `HU-01` Base | `RF-01`, `RF-03`, `RF-04`, `RF-05`, `RNF-01/03/05` | `4.5 / 5` | `AC-06`, `AC-07` | `TC-025`–`TC-031`, `TC-045`, `TC-050`, `TC-051` |
| **`HU-02`** | `HU-02` Base (`CC-01/02`) | `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RNF-03/04/05` | `4.5 / 5` | `AC-08`, `AC-09` | `TC-017`–`TC-024`, `TC-046`, `TC-049` |
| **`HU-03A`** | Split `HU-03` (`CC-04`) | `RF-03`, `RNF-03`, `RNF-05` | `4.8 / 5` | `AC-10`, `AC-11` | `TC-032`–`TC-036` |
| **`HU-03B`** | Split `HU-03` (`CC-04`) | `RF-05`, `RNF-01`, `RNF-02`, `RNF-05` | `4.8 / 5` | `AC-12`, `AC-13` | `TC-001`–`TC-008`, `TC-048`, `TC-052`, `TC-053` |
| **`HU-03C`** | Split `HU-03` (`CC-03/04`) | `RF-06`, `RNF-03`, `RNF-05` | `4.8 / 5` | `AC-14` | `TC-043`, `TC-044`, `TC-047` |

---

## 1. `HU-00A`: Registro Oficial de Usuario y Vinculación de Dispositivo
- **Narrativa:** *Como* nuevo usuario de KunturPay, *quiero* registrarme ingresando mi DNI, número de celular validado por código de confirmación, nombre completo y clave de 6 dígitos, *para* crear una cuenta segura vinculada a mi dispositivo móvil.
- **Trazabilidad:** `RF-07`, `RNF-03`, `RNF-04`, `RNF-05` | **INVEST:** `4.8 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. Campos obligatorios: `DNI` (8 dígitos numéricos), `celular` (`+51` o `9XXXXXXXX`, normalizado a `9XXXXXXXX`), `nombre_completo` (ingreso manual sin RENIEC, soporte Unicode `ñ`, tildes, apóstrofes) y `clave` (6 dígitos numéricos).
  2. Validación de celular mediante código OTP de 6 dígitos con vigencia exacta de `<= 60s` simulado en la PWA React.
  3. Unicidad: 1 cuenta activa por `DNI` y 1 por `celular` (`[SUPUESTO-02]` → duplicado retorna `HTTP 409 Conflict`).
  4. Al confirmar OTP, se vincula el `device_id` del equipo como único dispositivo autorizado de la cuenta.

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
      | dni       | celular   | nombre                   | clave   | http_status | codigo_error             |
      | 7123456   | 900000002 | Ana Torres               | 123456  | HTTP 400    | DNI_FORMATO_INVALIDO     |
      | 712345689 | 900000002 | Ana Torres               | 123456  | HTTP 400    | DNI_FORMATO_INVALIDO     |
      | 71234568  | 900000002 | <script>alert(1)</script>| 123456  | HTTP 400    | NOMBRE_CARACTER_INVALIDO |
      | 71234568  | 900000002 | Ana Torres               | 12345   | HTTP 400    | CLAVE_LONGITUD_INVALIDA  |
      | 70000001  | 900000002 | Ana Torres               | 123456  | HTTP 409    | CUENTA_YA_REGISTRADA     |
      | 71234568  | 900000003 | Ana Torres               | 123456  | HTTP 409    | CUENTA_YA_REGISTRADA     |
```

---

## 2. `HU-00B`: Inicio de Sesión, Teclado Aleatorio y Control de Sesión Única por Dispositivo
- **Narrativa:** *Como* usuario registrado de KunturPay, *quiero* iniciar sesión con mi clave de 6 dígitos en un teclado numérico aleatorio validado contra mi dispositivo registrado, *para* proteger mi cuenta contra robos de clave y accesos simultáneos desde otros equipos.
- **Trazabilidad:** `RF-08`, `RNF-03`, `RNF-04`, `RNF-05` | **INVEST:** `4.8 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. El teclado numérico (`0–9`) se permuta aleatoriamente en cada carga y se reorganiza automáticamente tras **`2 minutos` (`120s`) de inactividad** en pantalla.
  2. La autenticación valida en tiempo real en el servidor la clave de 6 dígitos junto con el `device_id`.
  3. **Sesión única estricta:** si existe sesión activa en Dispositivo A, el servidor rechaza cualquier login desde Dispositivo B (`HTTP 403 Forbidden` — `SESION_ACTIVA_OTRO_DISPOSITIVO`).
  4. Tras **3 intentos fallidos consecutivos**, la cuenta se bloquea por **`15 minutos`** (`HTTP 429 Too Many Requests` — `BLOQUEO_TEMPORAL_15M`) con restablecimiento automático al cumplirse el plazo.
  5. Cierre automático de sesión tras `5 minutos` de inactividad autenticada (`[SUPUESTO-03]`).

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

---

## 3. `HU-01`: Transferencia P2P Interoperable por Número de Celular
- **Narrativa:** *Como* usuario autenticado de KunturPay, *quiero* transferir dinero a otro usuario ingresando o seleccionando su número de celular y confirmando la billetera destino y monto, *para* realizar pagos a distancia inmediatos, seguros y sin cobros duplicados.
- **Trazabilidad:** `RF-01`, `RF-03`, `RF-04`, `RF-05`, `RNF-01`, `RNF-03`, `RNF-05` | **INVEST:** `4.5 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. Acepta celular con prefijo `+51`, espacios/guiones o 9 dígitos directos, normalizando a `9XXXXXXXX`; rechaza formatos inválidos (`HTTP 400`).
  2. Consulta directorio interoperable mostrando **nombre enmascarado** (`César M.`) y billeteras destino disponibles; si no está afiliado retorna `HTTP 404`.
  3. Monto en soles (`PEN`) con máx. 2 decimales: **`S/ 1.00 <= monto <= S/ 500.00`** (`HTTP 400` fuera de rango) y saldo suficiente (`HTTP 422`).
  4. Autenticación reforzada (`CC-01`): `< S/ 300.00` sesión activa; **`>= S/ 300.00`** exige biometría o fallback directo a OTP (`6 dígitos / 60s`); 3 fallos → bloqueo temporal de operaciones `15 min`.
  5. Al confirmar: botón `"Enviar plata"` pasa a `disabled`, se genera `idempotency_key` UUID v4 ligado a `device_id` y se procesa atómicamente (`<= 3.0s P95`).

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

---

## 4. `HU-02`: Pago Presencial Mediante Escaneo de Código QR EMVCo
- **Narrativa:** *Como* usuario autenticado de KunturPay, *quiero* escanear en vivo con la cámara de mi móvil el código QR EMVCo de un comercio o persona presente en el mismo espacio, *para* pagar de forma directa, segura y sin digitar el número de celular.
- **Trazabilidad:** `RF-02 [CC-02]`, `RF-03`, `RF-04`, `RF-05`, `RNF-03`, `RNF-04`, `RNF-05` | **INVEST:** `4.5 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. Lectura **exclusivamente por cámara en vivo** (presencial); sin botón de galería ni `<input type="file">`, prohibido abrir/enviar QR por WhatsApp. Si se deniega permiso de cámara, muestra guía clara para habilitarlo y opción alternativa de pago por celular.
  2. Decodifica estándar **EMVCo** validando checksum **CRC-16**; rechaza QRs dañados, moneda no PEN (`USD 840`), XSS o URLs phishing (`HTTP 400` sin redirección).
  3. **QR Estático:** monto editable (`S/ 1.00–S/ 500.00`). **QR Dinámico:** monto embebido en **solo lectura (`readonly`)** con verificación server-side anti-tampering (`HTTP 400 QR_MONTO_ALTERADO`).
  4. Aplica íntegramente `RF-03`, `RF-04` (`>= S/ 300.00`, 3 fallos → bloqueo `15 min`) y `RF-05` (`idempotency_key` + botón `disabled`).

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

---

## 5. `HU-03A`: Control de Límite Diario Acumulado y Tope de Frecuencia
- **Narrativa:** *Como* usuario frecuente de KunturPay, *quiero* que el sistema controle en tiempo real mi acumulado diario de transferencias y la frecuencia horaria de pagos, *para* cumplir los límites regulatorios de fraude y proteger mi saldo.
- **Trazabilidad:** `RF-03`, `RNF-03`, `RNF-05` | **INVEST:** `4.8 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. Tope acumulado diario inclusivo: **`<= S/ 2,000.00`** por usuario (P2P + QR) calculado en servidor bajo **`America/Lima (UTC-5)`** (reinicio `00:00:00 UTC-5`, ignorando reloj del dispositivo). Excederlo retorna `HTTP 422`.
  2. Tope operativo de frecuencia: máximo **`40 pagos/hora`** por usuario (intento `#41` retorna `HTTP 429`).
  3. Reserva de cupo: `PENDIENTE_VERIFICACION` reserva cupo diario; `REVERSADA` o `FALLIDA` lo libera inmediatamente.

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

---

## 6. `HU-03B`: Máquina de Estados, Idempotencia, Timeout CCE y Compensación
- **Narrativa:** *Como* usuario de KunturPay, *quiero* que cada intención de pago tenga un control estricto de idempotencia y reconciliación ante fallos de red o demoras interbancarias, *para* garantizar 0% de cobros duplicados y saber el estado exacto de mi dinero incluso si la app se cierra inesperadamente.
- **Trazabilidad:** `RF-05`, `RNF-01`, `RNF-02`, `RNF-05` | **INVEST:** `4.8 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. Máquina de estados oficial: `INICIADA` → `EXITOSA` | `FALLIDA` | `PENDIENTE_VERIFICACION` → (`EXITOSA` | `REVERSADA`); transiciones desde estados terminales prohibidas (`HTTP 409`).
  2. `idempotency_key` (UUID v4) ligado a `user_id + device_id + payload_hash` (`[SUPUESTO-04: TTL 24h]`), persistido localmente en el dispositivo para recuperar el estado tras cierre forzado sin generar nuevo UUID.
  3. Timeout CCE **`> 5s`** → `PENDIENTE_VERIFICACION` (`HTTP 202`, saldo retenido). Plazo máximo de reconciliación **`15 minutos`** → `EXITOSA` o **reversa automática** (`REVERSADA`) liberando saldo y cupo.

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

---

## 7. `HU-03C`: Emisión de Constancia, Notificaciones, Compartir Comprobante e Historial (30 Días)
- **Narrativa:** *Como* usuario de KunturPay, *quiero* recibir constancias verificables y notificaciones de mis transferencias, consultar mi historial de los últimos 30 días y compartir el comprobante por WhatsApp o correo, *para* llevar control de mis movimientos y respaldar cualquier operación.
- **Trazabilidad:** `RF-06 [CC-03]`, `RNF-03`, `RNF-05` | **INVEST:** `4.8 / 5 (READY)`
- **Reglas de Negocio Congeladas:**
  1. Constancia única con **código de operación de 8 dígitos**, fecha/hora (`America/Lima UTC-5`), destinatario, billetera, monto y **estado explícito**.
  2. Notificaciones **Push y correo electrónico** asíncronas a emisor y receptor (una caída del proveedor `HTTP 503` nunca revierte un pago ya `EXITOSA`).
  3. **Historial de movimientos:** últimos **`30 días`** en los **4 estados** (`EXITOSA`, `PENDIENTE_VERIFICACION`, `REVERSADA`, `FALLIDA`).
  4. **Compartir comprobante:** habilitado por **WhatsApp y correo** en cualquier estado, mostrando siempre de forma inalterable el estado real (`CC-03`).

```gherkin
# language: es
Característica: HU-03C Constancia de 8 dígitos, notificaciones, historial 30 días y compartir comprobante (RF-06 [CC-03])

  Escenario: [AC-14] Emisión de constancia, notificaciones resilientes, historial 30 días y compartir comprobante en cualquier estado
    Dado que el usuario posee operaciones de los últimos 35 días en estados "EXITOSA", "PENDIENTE_VERIFICACION", "REVERSADA" y "FALLIDA"
    Cuando consulta su historial y selecciona compartir un comprobante por WhatsApp o correo
    Entonces el historial muestra únicamente los últimos 30 días con código de operación de 8 dígitos, y el comprobante compartido exhibe de forma visible e inalterable el estado real de la operación
```

---

## 8. Registro Explícito de Supuestos Operativos (Narrowing)

| ID | Parámetro | Valor Adoptado y Verificado | Trazabilidad |
| :---: | :--- | :--- | :--- |
| **`SUPUESTO-01`** | Versión mínima Android (PWA) | `Android 10+` (Chrome móvil) junto con `iOS 15+` (Safari) | `RNF-04` |
| **`SUPUESTO-02`** | Unicidad de cuenta en registro | 1 cuenta activa por `DNI` y 1 por `celular` (`HTTP 409`) | `HU-00A / RF-07` |
| **`SUPUESTO-03`** | Expiración de sesión inactiva | `5 minutos` de inactividad autenticada (`HTTP 401`) | `HU-00B / RF-08` |
| **`SUPUESTO-04`** | TTL backend de `idempotency_key` | `24 horas` en servidor cubriendo reconciliación `15m` y cierres PWA | `HU-03B / RF-05` |
