# Evidencia Ronda 1 (FAILED) — TC-021 / DEF-001
- **Build:** v2.0.0-local | **Ronda:** Ronda 1 | **Estado:** FAILED
- **Error real observado en Playwright:** `Expected: 200, Received: 401 (OTP_EXPIRADO)` en `r60` (segundo 60 exacto).
- **Causa Raiz:** `store.ts` evaluaba `(nowMs() - issued_at_ms) / 1000 > 60` en punto flotante; la latencia de red (~12ms) producia `60.012s > 60`, rechazando un OTP todavia dentro del segundo 60 valido.
- **Accion Correctiva:** Fix en `backend/src/store.ts` (`v2.0.1`) evaluando segundos enteros transcurridos (`Math.floor(...) > CONFIG.OTP_TTL_SECONDS`) y re-ejecucion en Ronda 2.
