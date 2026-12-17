# Etapa 01 del STLC Moderno: Análisis de Requisitos con IA (AI-Assisted)

* **Programa:** Especialización en QA & Testing Engineering con IA — DMC Institute
* **Módulo 1:** Diseño Inteligente de Pruebas con IA (AI-Assisted)
* **Propósito del Artefacto:** Servir como insumo base (Contexto + Requerimientos + Historias con deuda técnica de especificación) para entrenar y ejecutar una Skill en Claude / Claude Code orientada a la detección de ambigüedades y mejora de Historias de Usuario (Shift-Left Testing).

---

## 1. Caso de Negocio: Billetera Digital "KunturPay"

### 1.1 Contexto Ejecutivo
KunturPay es una Fintech peruana en rápido crecimiento que busca competir en el ecosistema de pagos inmediatos (interoperabilidad con Yape, Plin y cajas municipales). Actualmente cuenta con 800,000 usuarios activos y procesa transferencias entre cuentas del mismo banco subyacente.

Para el Q3, el objetivo estratégico del negocio es lanzar el módulo **"Pago Inmediato Interoperable P2P y QR"**, permitiendo que cualquier usuario envíe dinero usando solo el número de celular o escaneando un código QR EMVCo, liquidando la transacción en tiempo real a través de la Cámara de Compensación Electrónica (CCE).

### 1.2 Problema de Negocio y Punto de Dolor Operativo
En el lanzamiento anterior (recargas móviles), la falta de definiciones claras sobre concurrencia, timeouts de red e idempotencia provocó que un **3.2%** de las transacciones en horas pico se duplicaran al hacer "doble toque" en el botón de pago, generando pérdidas financieras por **$45,000 USD** y reclamos ante **INDECOPI/SBS**.

### 1.3 Objetivos de Negocio (KPIs) y Restricciones
* **Tiempo de respuesta total (End-to-End):** <= 3.0 segundos en el percentil 95 (P95).
* **Tasa de éxito transaccional:** >= 99.5% en condiciones normales de red.
* **Riesgo de duplicidad (Idempotencia):** 0% de cobros dobles ante reintentos o intermitencia de red.
* **Límites regulatorios y de fraude:**
  * Monto mínimo por operación: `S/ 1.00`.
  * Monto máximo por operación: `S/ 500.00`.
  * Límite acumulado diario por usuario: `S/ 2,000.00`.
  * Si una operación supera los `S/ 300.00`, requiere validación biométrica o PIN dinámico (OTP).

---

## 2. Lista de Requerimientos Funcionales (RF)

Estos requerimientos representan el marco del sistema que alimentará el Context Engineering de nuestro agente/skill en Claude:

| ID | Nombre del Requerimiento | Descripción Funcional y Reglas de Negocio | Prioridad |
| :--- | :--- | :--- | :--- |
| **RF-01** | Búsqueda y Resolución de Destinatario por Celular | El sistema debe permitir ingresar un número de celular de 9 dígitos (formato `9XXXXXXXX`) o seleccionarlo de la agenda. Debe consultar el directorio interoperable para mostrar el nombre enmascarado del titular (ej. `César M.`) y las billeteras destino disponibles antes de confirmar el monto. | Alta |
| **RF-02** | Lectura y Decodificación de Código QR | El sistema debe leer códigos QR estáticos y dinámicos bajo el estándar EMVCo mediante la cámara o subiendo una imagen de la galería. Debe validar la integridad del checksum (CRC) del QR y extraer los datos del comercio o persona destino. | Alta |
| **RF-03** | Validación de Saldos y Límites Transaccionales | Antes de enviar la orden al Core Financiero, el sistema debe validar que el emisor tenga saldo disponible suficiente y que el monto esté entre `S/ 1.00` y `S/ 500.00`, sin superar el tope acumulado diario de `S/ 2,000.00` (considerando el huso horario `America/Lima UTC-5`). | Crítica |
| **RF-04** | Autenticación Reforzada por Umbral de Monto | Toda transferencia con monto igual o menor a `S/ 300.00` se autoriza con la sesión activa. Si el monto es `S/ 300.00`, el sistema debe exigir autenticación biométrica (FaceID/Huella) o un código OTP de 6 dígitos con vigencia de 60 segundos. | Alta |
| **RF-05** | Ejecución Atómica, Idempotencia y Compensación | El cargo en la cuenta origen y el abono en el destino deben ejecutarse de forma atómica. Cada intención de pago debe generar un `idempotency_key` (UUID v4). Si la red o el servicio interbancario responde con timeout (`> 5 segundos`), la operación debe pasar a estado `PENDIENTE_VERIFICACION` o ejecutar reversa automática, nunca descontar sin confirmar. | Crítica |
| **RF-06** | Emisión de Constancia y Notificación Push | Finalizada la transacción, se debe generar un comprobante único con código de operación de 8 dígitos, fecha/hora exacta, destino y monto. Se debe enviar notificación Push y correo electrónico tanto al emisor como al receptor. | Media |
