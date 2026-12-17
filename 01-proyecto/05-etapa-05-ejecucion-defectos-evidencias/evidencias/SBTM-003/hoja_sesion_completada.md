# Hoja de Sesion SBTM — SBTM-003 (Charter CH-03)
- **Charter:** CH-03 (R-03/R-04 QR Presencial y Seguridad OWASP) | **Duracion:** 60 min | **Build:** v2.0.0-local
- **Distribucion TBS:** Testing: 75% | Bug Investigation: 15% | Setup: 10%
- **Hipotesis Exploradas:** HYP-11, HYP-12, HYP-13, HYP-14, HYP-15

## Hallazgos Verificados
| ID | Tipo | Severidad | Defecto | Descripcion |
| :--- | :---: | :---: | :---: | :--- |
| FIND-04 | Validado OK | N/A | N/A | HYP-14: QR EMVCo en moneda USD (840) rechazado deterministamente antes del flujo de pago. |
| FIND-05 | Validado OK | N/A | N/A | HYP-11: Remover atributo readonly via DevTools no permitio pagar S/ 1.00; saldo final S/ 914.50 (evidencias/SBTM-003/captura_hyp11.png). |