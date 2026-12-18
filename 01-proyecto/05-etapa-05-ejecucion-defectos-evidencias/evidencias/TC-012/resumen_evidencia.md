# Evidencia de Ejecucion — TC-012
- **Prioridad RBT:** P1
- **Titulo:** Rechazar en tiempo real inicio de sesion desde Dispositivo B con A activo
- **Estado:** PASSED
- **Timestamp:** 2026-12-18T00:07:40.361Z
- **Resultado Esperado:** DEV-AND-002 -> HTTP 403 SESION_ACTIVA_OTRO_DISPOSITIVO; DEV-IOS-001 sigue activo
- **Resultado Obtenido:** DEV-A=200; DEV-B=403 (SESION_ACTIVA_OTRO_DISPOSITIVO); checkA=200
