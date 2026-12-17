# Evidencia Ronda 1 (FAILED) — TC-005 / DEF-002
- **Build:** v2.0.0-local | **Ronda:** Ronda 1 | **Estado:** FAILED (interaccion de sesion en script)
- **Error real observado en Playwright:** `b1459.status === 'PENDIENTE_VERIFICACION'` (PASS), `b1500.status === 'REVERSADA'` (PASS), pero `GET /v1/account/me` retorno `HTTP 401` (`available_balance_pen === undefined`).
- **Causa Raiz:** Avanzar el reloj `900s` (`15 min`) expiro correctamente el token de sesion por `SUPUESTO-03` (`300s = 5 min` de inactividad); el test debia re-autenticar para inspeccionar el saldo restaurado `S/ 1,000.00`.
- **Accion Correctiva:** Ajuste de re-login post-15 min en `TC-005` y re-ejecucion en Ronda 2.
