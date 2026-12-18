# Evidencia de Ejecucion — TC-007
- **Prioridad RBT:** P1
- **Titulo:** Rechazar transiciones prohibidas EXITOSA->REVERSADA y REVERSADA->EXITOSA
- **Estado:** PASSED
- **Timestamp:** 2026-12-18T00:07:40.149Z
- **Resultado Esperado:** Ambos rechazados con HTTP 409 TRANSICION_ESTADO_INVALIDA
- **Resultado Obtenido:** EXITOSA->REV: HTTP 409 (TRANSICION_ESTADO_INVALIDA); REV->EXITOSA: HTTP 409 (TRANSICION_ESTADO_INVALIDA)
