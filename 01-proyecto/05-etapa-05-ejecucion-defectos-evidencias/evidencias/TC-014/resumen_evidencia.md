# Evidencia de Ejecucion — TC-014
- **Prioridad RBT:** P1
- **Titulo:** Aplicar bloqueo temporal de 15 minutos en el 3er intento fallido de clave
- **Estado:** PASSED
- **Timestamp:** 2026-12-18T00:07:40.464Z
- **Resultado Esperado:** Intentos 1-2=HTTP 401; Intento 3 y posterior=HTTP 429 BLOQUEO_TEMPORAL_15M
- **Resultado Obtenido:** f1=401, f2=401, f3=429 (BLOQUEO_TEMPORAL_15M), validWhileLocked=429
