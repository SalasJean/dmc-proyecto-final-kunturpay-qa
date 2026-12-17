# Insumos del Proyecto — Ficha de Entrada para el Pipeline QA (ISTQB)

Insumos oficiales registrados para el pipeline definido en [00-guia-maestra-stlc-istqb.md](../../00-skills-qa-istqb/00-guia-maestra-stlc-istqb.md).

## Parámetros de Configuración (Actualizados tras Cierre de Quality Gate 1)
- **Nombre del Proyecto (`{{NOMBRE_PROYECTO}}`):** `KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)`
- **Dominio de Negocio (`{{DOMINIO_NEGOCIO}}`):** `Fintech / Pagos Inmediatos Interoperables (Perú — CCE, INDECOPI/SBS)`
- **Plataforma Objetivo:** `PWA en React (iOS 15+ y Android)`
- **Alcance Congelado (Gate 1):** `7 HUs atómicas (HU-00A, HU-00B, HU-01, HU-02, HU-03A, HU-03B, HU-03C)` y `8 RFs (RF-01 a RF-08)`
- **Idioma Gherkin (`{{IDIOMA_GHERKIN}}`):** `es` (`# language: es`)
- **Restricción de Tiempo QA (`{{RESTRICCION_TIEMPO}}`):** `24.0 horas (confirmado para Etapa 02 RBT)`
- **Entorno de Pruebas (`{{ENTORNO_PRUEBAS}}`):** `PWA React por construir / confirmar antes de Etapa 04`

## Inventario de Insumos y Baseline
- [x] [`01-contexto-negocio-y-rf-kunturpay.md`](./01-contexto-negocio-y-rf-kunturpay.md) — Contexto ejecutivo, dolor operativo, KPIs y `RF-01..RF-06`.
- [x] [`02-hu-iniciales-con-deuda-de-calidad.md`](./02-hu-iniciales-con-deuda-de-calidad.md) — HUs iniciales crudas (`HU-01..HU-03`).
- [x] [`../01-etapa-01-analisis-requisitos/03-baseline-requisitos-dor.md`](../01-etapa-01-analisis-requisitos/03-baseline-requisitos-dor.md) — **Baseline DoR congelado** con decisiones *Three Amigos* y Control de Cambios (`CC-01..CC-05`).
