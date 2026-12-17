# Evidencia de Ejecucion — TC-048
- **Prioridad RBT:** P1
- **Titulo:** Rechazar reuso de idempotency_key con monto alterado (150.00 -> 200.00)
- **Estado:** PASSED
- **Timestamp:** 2026-12-16T23:59:53.072Z
- **Resultado Esperado:** HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH; saldo S/ 850.00
- **Resultado Obtenido:** HTTP 409 IDEMPOTENCY_PAYLOAD_MISMATCH; saldo S/ 850.00
