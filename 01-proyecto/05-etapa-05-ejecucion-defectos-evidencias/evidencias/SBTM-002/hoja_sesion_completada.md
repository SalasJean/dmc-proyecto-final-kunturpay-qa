# Hoja de Sesion SBTM — SBTM-002 (Charter CH-02)
- **Charter:** CH-02 (R-02/R-06 Teclado Aleatorio, Sesion Unica device_id) | **Duracion:** 60 min | **Build:** v2.0.0-local
- **Distribucion TBS:** Testing: 70% | Bug Investigation: 20% | Setup: 10%
- **Hipotesis Exploradas:** HYP-06, HYP-07, HYP-08, HYP-09, HYP-10

## Hallazgos Verificados
| ID | Tipo | Severidad | Defecto | Descripcion |
| :--- | :---: | :---: | :---: | :--- |
| FIND-02 | Validado OK | N/A | N/A | HYP-07: Al vencer 120s con 3 digitos ingresados, el teclado reorganizo (1846023759 -> 3807645291) y limpio el bufer parcial (filledDots=0). |
| FIND-03 | Validado OK | N/A | N/A | HYP-06: Token clonado en DEV-AND-002 fue rechazado en tiempo real con HTTP 403. |