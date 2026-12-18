# Evidencia de Ejecucion — TC-032
- **Prioridad RBT:** P1
- **Titulo:** Validar BVA limite diario inclusivo S/ 2,000.00 (1500+500 OK, +1.00 rechazado 422)
- **Estado:** PASSED
- **Timestamp:** 2026-12-18T00:07:41.401Z
- **Resultado Esperado:** 2,000.00=HTTP 200; 2,001.00=HTTP 422 LIMITE_DIARIO_EXCEDIDO
- **Resultado Obtenido:** Exact2000=200; Exceed=422; daily=2000.00
