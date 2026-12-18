# KunturPay — Proyecto Final de Quality Engineering End-to-End (DMC)

![Veredicto QA](https://img.shields.io/badge/Veredicto%20QA-GO-059669?style=for-the-badge)
![Pruebas Playwright](https://img.shields.io/badge/Playwright%20TS-57%2F57%20PASSED%20(100%25)-0D9488?style=for-the-badge)
![Norma](https://img.shields.io/badge/Est%C3%A1ndar-ISTQB%20CTFL%20v4.0%20%7C%20ISO%2029119-0B1F3A?style=for-the-badge)
![Stack](https://img.shields.io/badge/Stack-100%25%20TypeScript%20%7C%20Node%2024%20%7C%20React%2019%20PWA-6366F1?style=for-the-badge)

> **Proyecto:** KunturPay — Módulo *"Pago Inmediato Interoperable P2P y QR" + Acceso Seguro* (Release Q3)  
> **Autor:** **Jean Salas Yupanqui** — Especialización en QA & Testing Engineering (**DMC**)  
> **Repositorio:** https://github.com/SalasJean/dmc-proyecto-final-kunturpay-qa

---

## 1. Resumen Ejecutivo y KPIs de Calidad

**KunturPay** es una billetera digital Fintech (`800,000+` usuarios activos en Perú) interoperable con la **Cámara de Compensación Electrónica (CCE)**. Tras un historial de **`3.2%` de cobros duplicados (`$45,000 USD`)**, se ejecutó un ciclo **STLC completo de 6 etapas** gobernado por **10 Skills IA ISTQB** con **3 Quality Gates humanos (HITL)**, construyendo la aplicación real Fullstack (Node.js 24 + React 19 PWA) y certificándola con una suite automatizada de **57 pruebas en Playwright + TypeScript**.

| Indicador Clave de Calidad (KPI) | Resultado Certificado (`v2.0.1-local`) |
| :--- | :--- |
| **Dictamen Oficial de Liberación** | **`GO`** *(6/6 Criterios de Salida `CUMPLE`)* |
| **Casos Formales Ejecutados (`TC-001`–`TC-053`)** | **`53 / 53 PASSED (100.0%)`** (`39 P1`, `9 P2`, `4 P3`, `1 P4`) |
| **Sesiones Exploratorias SBTM (`CH-01`–`CH-04`)** | **`4 / 4 PASSED (100.0%)`** (`20` hipótesis SFDPOT + `8` Error Guessing) |
| **Prevención Temprana (*Shift-Left*)** | **`95.2%`** (`40` hallazgos cerrados en Etapa 01 vs. `2` en Etapa 05) |
| **Defectos Detectados / Cerrados / Abiertos** | **`2` detectados (Ronda 1) → `2` cerrados (Ronda 2) → `0` abiertos** |
| **Integridad Financiera y Privacidad** | **`0%` cobros duplicados** · **`P95 = 6 ms`** · **`0` fugas PII/tokens** |
| **Tiempo Total de Regresión Automatizada** | **`41.1 segundos`** (`57/57` pruebas API + E2E móvil) |

### Vista Previa Real — Reporte HTML Oficial de Playwright (`57/57 PASSED`)

![Reporte HTML Playwright 57/57 Passed](./01-proyecto/05-etapa-05-ejecucion-defectos-evidencias/reportes-y-trazabilidad/imagenes-reportes/01-playwright-report-resumen-57-pass.png)

> 📄 **Matriz de Trazabilidad Bidireccional 1:1 (57 filas) + Galería completa de reportes:** [`01-proyecto/05-etapa-05-ejecucion-defectos-evidencias/reportes-y-trazabilidad/matriz-trazabilidad-rtm-e2e.md`](./01-proyecto/05-etapa-05-ejecucion-defectos-evidencias/reportes-y-trazabilidad/matriz-trazabilidad-rtm-e2e.md)

---

## 2. Acceso Directo a los 5 Entregables Oficiales (Plataforma DMC)

Todos los entregables solicitados en la rúbrica se encuentran consolidados y numerados en [`03-entregables-plataforma/`](./03-entregables-plataforma/):

1. **[`01-presentacion-ejecutiva-qa.pptx`](./03-entregables-plataforma/01-presentacion-ejecutiva-qa.pptx)** — Presentación ejecutiva (13 diapositivas, generada en TypeScript con `pptxgenjs`, dividida en **Parte 1 Ejecutiva** y **Parte 2 Técnica** con capturas reales de la PWA).
2. **[`02-lista-requerimientos-sistema.md`](./03-entregables-plataforma/02-lista-requerimientos-sistema.md)** — Caso de negocio, KPIs, catálogo congelado `RF-01`–`RF-08`, `RNF-01`–`RNF-05` (ISO 25010) y Control de Cambios (`CC-01`–`CC-05`).
3. **[`03-historias-usuario-base.md`](./03-entregables-plataforma/03-historias-usuario-base.md)** — Las 3 Historias de Usuario base originales con deuda de calidad.
4. **[`04-historias-usuario-refinadas.md`](./03-entregables-plataforma/04-historias-usuario-refinadas.md)** — Las 7 HUs atómicas refinadas (`HU-00A`–`HU-03C`, INVEST `>= 4.5/5`) + sus 14 criterios Gherkin (`AC-01`–`AC-14`, `# language: es`).
5. **[`05-reporte-completo-ejecucion-qa.md`](./03-entregables-plataforma/05-reporte-completo-ejecucion-qa.md)** — Reporte completo de ejecución (`53` TCs + `4` SBTM), defectos ISTQB §5.5 (`DEF-001`, `DEF-002`), RTM cerrada al `100%`, riesgos residuales y dictamen `GO`.

---

## 3. Arquitectura y Estructura Escalonada del Repositorio

```text
dmc-proyecto-final-kunturpay-qa/
├── .github/workflows/
│   └── qa-pipeline.yml                       # Pipeline CI/CD (Contratos + Build + 57 Tests Playwright + Zero-PII)
├── 00-skills-qa-istqb/                       # Biblioteca reutilizable de 10 Skills IA ISTQB v4.0 + Orquestador E2E
├── 01-proyecto/                              # Trazabilidad completa del STLC (Etapas 00 a 06)
│   ├── 00-insumos/                           # Contexto de negocio y HUs iniciales con deuda de calidad
│   ├── 01-etapa-01-analisis-requisitos/      # Auditoría INVEST, Edge Cases/RNF, Baseline DoR y Gate 1 (40/40)
│   ├── 02-etapa-02-planificacion-rbt/        # Plan Maestro ISTQB, Matriz RBT (24.0 h, R-01..R-10), Pirámide y TIA
│   ├── 03-etapa-03-diseno-pruebas/           # Condiciones, Gherkin, 53 TCs (MD + CSV), Pairwise, Estados y SBTM
│   ├── 04-etapa-04-implementacion-ambiente-datos/ # OpenAPI 3.0.3, Datasets CRC-16, Validador TS y Lote 1,000 tx
│   ├── 05-etapa-05-ejecucion-defectos-evidencias/ # Reportes, Defectos DEF-001/002, Retest y evidencias/TC-001..053/
│   └── 06-etapa-06-cierre-y-presentacion/    # Informe de Cierre ISTQB y Presentación Ejecutiva .pptx
├── 02-app-kunturpay/                         # Sistema real Fullstack + Suite de Automatización (100% TypeScript)
│   ├── backend/                              # API REST Node.js v24 + Express 5 + Stub CCE + CRC-16 + Zero-PII Logger
│   ├── frontend/                             # React 19 + Vite PWA móvil (Teclado aleatorio, Cámara QR, 2FA, Constancia)
│   └── qa-playwright/                        # Playwright + TS (5 POMs, 6 specs, 57 pruebas y generador PPTX TS)
└── 03-entregables-plataforma/                # Los 5 entregables oficiales listos para subir a la plataforma DMC
```

---

## 4. Cómo Ejecutar el Sistema y las 57 Pruebas Localmente

### Prerrequisitos
- **Node.js `>= 24.0.0`** (ejecución nativa de TypeScript, **sin Python**).

### Paso 1 — Instalar dependencias y compilar la PWA
```bash
npm --prefix 02-app-kunturpay/backend install
npm --prefix 02-app-kunturpay/frontend install
npm --prefix 02-app-kunturpay/qa-playwright install

# Validar contratos OpenAPI y datasets sintéticos (CRC-16 + Zero-PII)
node 01-proyecto/04-etapa-04-implementacion-ambiente-datos/06-seed-y-validador-contratos.ts

# Compilar Frontend React PWA
npm --prefix 02-app-kunturpay/frontend run build
```

### Paso 2 — Ejecutar la aplicación o correr las 57 pruebas Playwright
```bash
# Instalar Chromium (solo la primera vez)
npm --prefix 02-app-kunturpay/qa-playwright exec -- playwright install chromium

# Correr las 57 pruebas automatizadas (53 Formales + 4 SBTM) y generar Reporte HTML
npm --prefix 02-app-kunturpay/qa-playwright test

# Abrir el Reporte HTML interactivo de Playwright en el navegador
npm --prefix 02-app-kunturpay/qa-playwright run report

# Regenerar capturas PNG del reporte HTML y la Matriz de Trazabilidad 1:1 (57 filas)
npm --prefix 02-app-kunturpay/qa-playwright run generate:rtm

# Regenerar la presentación ejecutiva .pptx en TypeScript
npm --prefix 02-app-kunturpay/qa-playwright run generate:ppt
```

---

## 5. Pipeline CI/CD Automatizado (GitHub Actions)

El workflow [`.github/workflows/qa-pipeline.yml`](./.github/workflows/qa-pipeline.yml) se ejecuta automáticamente en cada `push` o `pull_request` hacia `main` aplicando **5 Quality Gates automáticos**:
1. **Gate de Arquitectura:** verifica `0` archivos `.py` (100% TypeScript).
2. **Gate de Contratos y Datos:** ejecuta `06-seed-y-validador-contratos.ts` (OpenAPI + CRC-16 + Zero-PII).
3. **Gate de Compilación y Seguridad `CC-02`:** compila Backend/Frontend y garantiza `0` controles `<input type="file">` en el bundle PWA.
4. **Gate Funcional y Exploratorio:** levanta el servidor Node.js 24, corre el Smoke Test (`7/7`) y la regresión completa Playwright (`57/57`).
5. **Gate Zero-PII y Evidencias:** audita que no existan tokens sin enmascarar y publica `evidencias/` como artifact descargable.
