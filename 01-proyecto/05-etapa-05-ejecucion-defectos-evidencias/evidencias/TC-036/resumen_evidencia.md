# Evidencia de Ejecucion — TC-036
- **Prioridad RBT:** P1
- **Titulo:** Evitar sobregiro ante 2 peticiones concurrentes con distinto UUID sobre saldo S/ 500.00
- **Estado:** PASSED
- **Timestamp:** 2026-12-18T00:07:41.964Z
- **Resultado Esperado:** 1x HTTP 200 + 1x HTTP 422; saldo final exacto S/ 100.00
- **Resultado Obtenido:** Statuses=200,422; saldo final S/ 100.00
