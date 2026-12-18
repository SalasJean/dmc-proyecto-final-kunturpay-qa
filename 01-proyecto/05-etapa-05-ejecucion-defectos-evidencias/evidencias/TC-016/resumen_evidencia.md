# Evidencia de Ejecucion — TC-016
- **Prioridad RBT:** P1
- **Titulo:** Rechazar spoofing de device_id (HTTP 403) y expirar sesion inactiva > 5 min (HTTP 401)
- **Estado:** PASSED
- **Timestamp:** 2026-12-18T00:07:40.602Z
- **Resultado Esperado:** Spoofing=HTTP 403; inactividad 301s=HTTP 401
- **Resultado Obtenido:** Spoofing=HTTP 403 (ACCESO_NO_AUTORIZADO); inactividad=HTTP 401
