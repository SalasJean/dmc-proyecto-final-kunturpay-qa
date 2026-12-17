## 3. Historias de Usuario Iniciales ("Con Deuda de Calidad" para Laboratorio)

> **Nota Pedagógica:** Las siguientes Historias de Usuario (HUs) han sido redactadas simulando el **punto de dolor real de la industria**: historias escritas rápidamente por un Product Owner con criterios de aceptación ambiguos, sin manejo de errores, sin definiciones de límites exactos, ni control de concurrencia. **Su objetivo es ser mejoradas mediante la Skill de Claude.**

### HU-01: Transferencia de dinero por número de celular

* **Historia:**

  *Como* usuario de la billetera KunturPay,

  *Quiero* enviar dinero a un contacto ingresando su número de celular y un monto,

  *Para* pagarle rápidamente sin usar efectivo.

* **Criterios de Aceptación actuales (Incompletos/Ambiguos):**

  1. El usuario puede escribir el número de celular o buscarlo en sus contactos.

  2. El sistema muestra el nombre del destinatario y permite poner el monto en soles.

  3. El monto no puede pasar el límite permitido por el banco.

  4. Al presionar el botón "Enviar plata", se descuenta el saldo de mi cuenta y le llega al contacto inmediatamente.

  5. Si no tengo saldo suficiente, sale un mensaje de error amigable.

*(Defectos ocultos intencionales para que Claude los detecte: ¿Qué pasa si el número tiene prefijo `+51` o espacios? ¿Qué ocurre si el número no está afiliado a ninguna billetera? ¿Qué pasa si presiono 3 veces seguidas "Enviar plata"? ¿Cuál es el límite exacto:* $< 500$ *o* $\le 500$*? ¿Acepta decimales o montos negativos/cero?)*

### HU-02: Pago mediante escaneo de código QR

* **Historia:**

  *Como* usuario de KunturPay,

  *Quiero* escanear el código QR de una tienda o persona,

  *Para* transferirle dinero de forma directa sin digitar su número.

* **Criterios de Aceptación actuales (Incompletos/Ambiguos):**

  1. Al abrir el lector QR, la cámara escanea el código y carga los datos del destinatario rápido.

  2. El usuario ingresa cuánto quiere pagar y confirma la operación.

  3. Si el pago es alto, el sistema pide seguridad adicional antes de procesar.

  4. Al terminar, se muestra la pantalla de éxito con los datos del pago para poder compartirla por WhatsApp.

*(Defectos ocultos intencionales para que Claude los detecte: ¿Qué pasa si el QR ya viene con un monto fijo —QR dinámico— vs. QR estático? ¿Qué pasa si el QR está dañado, es una URL maliciosa o pertenece a un comercio bloqueado? ¿Qué pasa si el usuario deniega permisos de cámara? ¿Qué significa exactamente "pago alto" y qué pasa si falla la huella 3 veces?)*

### HU-03: Verificación de límite diario y estado de la transferencia

* **Historia:**

  *Como* usuario frecuente de la billetera,

  *Quiero* que el sistema controle mis pagos del día y me avise el estado de mi envío,

  *Para* llevar el control de mi dinero y saber que mi pago llegó bien.

* **Criterios de Aceptación actuales (Incompletos/Ambiguos):**

  1. El usuario puede hacer varias transferencias en el día mientras no pase de $\text{S/ } 2,000$.

  2. Si intenta pasar el límite diario, el sistema bloquea el pago.

  3. Si hay problemas de internet cuando está pagando, el sistema debe manejar el error para no perjudicar al usuario.

  4. Todas las transferencias quedan guardadas en el historial de movimientos.
