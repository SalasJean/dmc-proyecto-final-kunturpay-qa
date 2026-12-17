# Entregable 03 — Lista de Historias de Usuario Base (Con Deuda de Calidad)

- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" (Release Q3)
- **Alumno:** Jean Salas Yupanqui | **Institución:** DMC — Especialización en QA & Testing Engineering
- **Repositorio GitHub:** https://github.com/SalasJean/dmc-proyecto-final-kunturpay-qa
- **Fuente Original Inalterada:** `01-proyecto/00-insumos/02-hu-iniciales-con-deuda-de-calidad.md`

> **Propósito del Artefacto:** Este documento presenta las **3 Historias de Usuario base originales** tal como fueron entregadas al inicio del STLC (con ambigüedades, omisiones de seguridad, contradicciones de umbrales y estructura monolítica) **antes** de aplicar la auditoría estática ISTQB con Skills IA (Etapa 01). El resultado refinado se encuentra en el **Entregable 04 (`04-historias-usuario-refinadas.md`)**.

---

## HU-01 (Base): Transferencia de dinero por número de celular

* **Historia:**
  * *Como* usuario de la billetera KunturPay,
  * *Quiero* enviar dinero a un contacto ingresando su número de celular y un monto,
  * *Para* pagarle rápidamente sin usar efectivo.

* **Criterios de Aceptación iniciales (Incompletos / Ambiguos):**
  1. El usuario puede escribir el número de celular o buscarlo en sus contactos.
  2. El sistema muestra el nombre del destinatario y permite poner el monto en soles.
  3. El monto no puede pasar el límite permitido por el banco.
  4. Al presionar el botón "Enviar plata", se descuenta el saldo de mi cuenta y le llega al contacto inmediatamente.
  5. Si no tengo saldo suficiente, sale un mensaje de error amigable.

* **Principales defectos estáticos detectados por IA en Etapa 01:**
  - Falta de regla para normalización de prefijo `+51` / espacios y manejo de destinatarios no afiliados.
  - Exposición potencial de PII (no especificaba enmascaramiento de nombre ni selección de billetera destino).
  - Oráculos vagos ("mensaje de error amigable", "límite permitido" sin valores exactos `S/ 1.00–S/ 500.00` ni decimales).
  - Ausencia de control de idempotencia y protección ante *doble/triple toque* en el botón "Enviar plata".

---

## HU-02 (Base): Pago mediante escaneo de código QR

* **Historia:**
  * *Como* usuario de KunturPay,
  * *Quiero* escanear el código QR de una tienda o persona,
  * *Para* transferirle dinero de forma directa sin digitar su número.

* **Criterios de Aceptación iniciales (Incompletos / Ambiguos):**
  1. Al abrir el lector QR, la cámara escanea el código y carga los datos del destinatario rápido.
  2. El usuario ingresa cuánto quiere pagar y confirma la operación.
  3. Si el pago es alto, el sistema pide seguridad adicional antes de procesar.
  4. Al terminar, se muestra la pantalla de éxito con los datos del pago para poder compartirla por WhatsApp.

* **Principales defectos estáticos detectados por IA en Etapa 01:**
  - Contradicción bloqueante en el umbral "pago alto" (`> S/ 300.00` vs. `= S/ 300.00` en `RF-04`) y ausencia de política de 3 fallos biométricos y fallback OTP.
  - No distinguía entre **QR Estático** (monto editable) y **QR Dinámico** (monto `readonly`), ni validación de CRC-16 EMVCo / URLs phishing / XSS.
  - Brecha de seguridad por permitir carga de QR desde galería en el `RF-02` base (cerrada posteriormente en `CC-02`).
  - Sin manejo de denegación de permisos de cámara en dispositivos móviles.

---

## HU-03 (Base): Verificación de límite diario y estado de la transferencia

* **Historia:**
  * *Como* usuario frecuente de la billetera,
  * *Quiero* que el sistema controle mis pagos del día y me avise el estado de mi envío,
  * *Para* llevar el control de mi dinero y saber que mi pago llegó bien.

* **Criterios de Aceptación iniciales (Incompletos / Ambiguos):**
  1. El usuario puede hacer varias transferencias en el día mientras no pase de `S/ 2,000`.
  2. Si intenta pasar el límite diario, el sistema bloquea el pago.
  3. Si hay problemas de internet cuando está pagando, el sistema debe manejar el error para no perjudicar al usuario.
  4. Todas las transferencias quedan guardadas en el historial de movimientos.

* **Principales defectos estáticos detectados por IA en Etapa 01:**
  - **Historia monolítica (viola INVEST *Small* e *Independent*):** mezclaba límite diario, resiliencia CCE/idempotencia e historial/constancias (dividida en `HU-03A`, `HU-03B` y `HU-03C` mediante `CC-04`).
  - Ambigüedad en frontera `< 2,000` vs. `<= 2,000`, huso horario (`America/Lima UTC-5`), reserva de cupo en `PENDIENTE_VERIFICACION` y tope horario (`40 pagos/h`).
  - Sin máquina de estados formal (`INICIADA`, `PENDIENTE_VERIFICACION`, `EXITOSA`, `REVERSADA`, `FALLIDA`) ni plazo máximo de reconciliación (`15 min`).
  - Sin ventana temporal de historial (`30 días`) ni definición de Registro (`HU-00A`) / Login seguro (`HU-00B`).
