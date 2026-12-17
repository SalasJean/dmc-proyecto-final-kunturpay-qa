# Hoja de Sesion SBTM — SBTM-001 (Charter CH-01)
- **Charter:** CH-01 (R-01 Idempotencia, Timeout CCE y Reconciliacion 15 min) | **Duracion:** 60 min | **Build:** v2.0.0-local
- **Distribucion TBS:** Testing: 75% | Bug Investigation: 15% | Setup: 10%
- **Hipotesis Exploradas:** HYP-01, HYP-02, HYP-03, HYP-04, HYP-05

## Hallazgos Verificados
| ID | Tipo | Severidad | Defecto | Descripcion |
| :--- | :---: | :---: | :---: | :--- |
| FIND-01 | Validado OK | N/A | N/A | HYP-05: Dos operaciones PENDIENTE_VERIFICACION (S/ 100 y S/ 150) reversando solo S/ 100 dejo disponible exacto S/ 850.00 y retenido S/ 150.00. Sin corrupcion contable. |