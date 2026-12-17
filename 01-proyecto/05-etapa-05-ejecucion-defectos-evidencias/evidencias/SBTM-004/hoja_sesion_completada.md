# Hoja de Sesion SBTM — SBTM-004 (Charter CH-04)
- **Charter:** CH-04 (R-05/R-07 Limites, PWA iOS/Android y Cache Post-Logout) | **Duracion:** 45 min | **Build:** v2.0.0-local
- **Distribucion TBS:** Testing: 75% | Bug Investigation: 15% | Setup: 10%
- **Hipotesis Exploradas:** HYP-16, HYP-17, HYP-18, HYP-19, HYP-20

## Hallazgos Verificados
| ID | Tipo | Severidad | Defecto | Descripcion |
| :--- | :---: | :---: | :---: | :--- |
| FIND-06 | Validado OK | N/A | N/A | HYP-18/HYP-20: En viewport 375x667 todos los controles fueron accesibles y tras Logout se elimino todo rastro de saldo/historial en DOM (evidencias/SBTM-004/captura_post_logout.png). |