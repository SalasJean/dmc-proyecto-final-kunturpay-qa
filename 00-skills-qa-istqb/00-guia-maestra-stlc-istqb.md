# Guía Maestra de Skills QA — STLC Moderno Alineado a ISTQB CTFL v4.0

Biblioteca **reutilizable, modular y 100% parametrizada** de Skills de Ingeniería de Calidad (*Quality Engineering*) alineada al **Proceso de Pruebas ISTQB CTFL v4.0**, **ISO/IEC/IEEE 29119** e **ISO/IEC 25010**.

> **Principio rector:** Esta biblioteca (`00-skills-qa-istqb/`) es completamente **agnóstica al proyecto y al dominio** (fintech, e-commerce, salud, SaaS, logística, banca, gobierno, etc.). Ningún artefacto específico de un proyecto debe guardarse aquí; todo trabajo de proyecto vive aislado en `01-proyecto/` (o la ruta parametrizada `{{RUTA_PROYECTO}}`).

---

## Parámetros Globales de Configuración del Proyecto

Al iniciar cualquier proyecto con este roadmap, define estos parámetros en `{{RUTA_PROYECTO}}/00-insumos/`:

| Parámetro | Descripción | Ejemplo |
| :--- | :--- | :--- |
| `{{NOMBRE_PROYECTO}}` | Nombre del producto, sistema o release bajo prueba | `Sistema de Reservas v2.1` |
| `{{DOMINIO_NEGOCIO}}` | Sector e industria (para adaptar regulaciones y riesgos) | `E-commerce / Salud / Fintech / SaaS` |
| `{{RUTA_PROYECTO}}` | Carpeta raíz donde se guardan los entregables del proyecto | `01-proyecto` |
| `{{IDIOMA_GHERKIN}}` | Idioma estándar para BDD/Gherkin (`es` por defecto o `en`) | `es` (`# language: es`) |
| `{{RESTRICCION_TIEMPO}}` | Ventana disponible de QA (horas/días) para cálculo RBT | `24 horas` *(o Sin restricción)* |
| `{{ENTORNO_PRUEBAS}}` | URL, repositorio, ambiente (`QA`, `Staging`, `Local`) | `https://qa.ejemplo.com` |

---

## Mapa Maestro del STLC (6 Etapas ISTQB + 3 Quality Gates)

| Orden | Archivo de Skill | Nombre de Skill | Etapa STLC | Actividad ISTQB CTFL v4.0 | Entregable Principal en `{{RUTA_PROYECTO}}` |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **01** | [`01-auditor-historias-usuario.md`](./01-auditor-historias-usuario.md) | `auditor-historias-usuario` | **Etapa 01A** | Pruebas Estáticas y Análisis de Requisitos | `01-etapa-01-analisis-requisitos/01-auditoria-hu-invest-dor.md` |
| **02** | [`02-auditor-edge-cases-rnf.md`](./02-auditor-edge-cases-rnf.md) | `auditor-edge-cases-rnf` | **Etapa 01B** | Análisis de Condiciones, Edge Cases y RNF (ISO 25010) | `01-etapa-01-analisis-requisitos/02-edge-cases-flujos-y-rnf.md` |
| **🛑** | **QUALITY GATE 1 (HITL)** | *Cierre de DoR* | **Fin Etapa 01** | Revisión y Baseline de Requisitos | `01-etapa-01-analisis-requisitos/03-baseline-requisitos-dor.md` |
| **03** | [`03-plan-pruebas-rbt.md`](./03-plan-pruebas-rbt.md) | `plan-pruebas-rbt` | **Etapa 02** | Planificación de Pruebas y RBT (Producto vs. Proyecto) | `02-etapa-02-planificacion-rbt/01-plan-pruebas-y-matriz-rbt.md` |
| **04** | [`04-diseno-casos-rtm.md`](./04-diseno-casos-rtm.md) | `diseno-casos-rtm` | **Etapa 03A** | Diseño de Pruebas (Caja Negra) y Trazabilidad (RTM) | `03-etapa-03-diseno-pruebas/01-gherkin-casos-y-rtm.md` + `.csv` |
| **05** | [`05-exploratory-testing-sbtm.md`](./05-exploratory-testing-sbtm.md) | `exploratory-testing-sbtm` | **Etapa 03B** | Pruebas Basadas en la Experiencia (SBTM / SFDPOT) | `03-etapa-03-diseno-pruebas/02-plan-exploratorio-sbtm.md` |
| **🛑** | **QUALITY GATE 2 (HITL)** | *Aprobación de Plan y Diseño* | **Fin Etapa 03** | Validación de Cobertura y Riesgo | Aprobación de RBT + Casos + RTM + Charters |
| **06** | [`06-implementacion-ambiente-datos.md`](./06-implementacion-ambiente-datos.md) | `implementacion-ambiente-datos` | **Etapa 04** | Implementación de Pruebas, Ambiente, Datos y Testware | `04-etapa-04-implementacion-ambiente-datos/01-implementacion-datos-y-smoke.md` |
| **🛑** | **QUALITY GATE 3 (HITL)** | *Criterios de Entrada (Go Ejecución)* | **Fin Etapa 04** | Verificación de Entry Criteria y Autorización | Confirmación explícita de inicio de ejecución |
| **07** | [`07-ejecucion-defectos-regresion.md`](./07-ejecucion-defectos-regresion.md) | `ejecucion-defectos-regresion` | **Etapa 05** | Ejecución, Gestión de Defectos (§5.5), Retest/Regresión y Control (§5.3) | `05-etapa-05-ejecucion-defectos-evidencias/` (`reporte_ejecucion.md`, `registro_defectos.md`, `evidencias/TC-XXX/`) |
| **08** | [`08-cierre-pruebas-reporte-ejecutivo.md`](./08-cierre-pruebas-reporte-ejecutivo.md) | `cierre-pruebas-reporte-ejecutivo` | **Etapa 06** | Cierre de Pruebas (*Test Completion*) y Reporte Ejecutivo | `06-etapa-06-cierre-y-presentacion/` (`informe_cierre_qa.md`, `presentacion_ejecutiva_qa.pptx`) |
| **09** | [`09-agente-orquestador-qa-e2e.md`](./09-agente-orquestador-qa-e2e.md) | `agente-orquestador-qa-e2e` | **Orquestador Global** | Control de Proceso End-to-End (Etapas 01–06) | Orquesta secuencialmente las 8 skills respetando los 3 Gates |

---

## Flujo Visual y Reglas de Encadenamiento (Cero Duplicación)

```text
[00-insumos: Contexto, HUs, RF/RNF, Arquitectura]
                     │
                     ▼
  ETAPA 01 (Pruebas Estáticas / Análisis)
  ├── Skill 01: Auditoría INVEST, Defectos en RF/HU, Three Amigos, DoR
  └── Skill 02: Flujos Huérfanos, Edge Cases (6 dim.) y RNF (ISO 25010)
                     │
         🛑 QUALITY GATE 1 (Respuestas PO/TL + Baseline DoR)
                     │
                     ▼
  ETAPA 02 (Planificación y Riesgos)
  └── Skill 03: Test Plan ISTQB + Matriz RBT (Producto vs. Proyecto)
                     │
                     ▼
  ETAPA 03 (Diseño de Pruebas)
  ├── Skill 04: Gherkin (fuente única) + Casos (EP, BVA, Decisión, Estados) + RTM + CSV
  └── Skill 05: Test Charters SBTM + SFDPOT + Error Guessing (trazado a RBT P1/P2)
                     │
         🛑 QUALITY GATE 2 (Aprobación de Plan RBT, Casos, RTM y Charters)
                     │
                     ▼
  ETAPA 04 (Implementación, Ambiente y Datos)
  └── Skill 06: Entry Criteria + Smoke/Sanity + Test Data + Suites + Testware
                     │
         🛑 QUALITY GATE 3 (Verificación de Ambiente + Autorización de Ejecución)
                     │
                     ▼
  ETAPA 05 (Ejecución, Defectos, Regresión y Monitoreo Continuo)
  └── Skill 07: Ejecución P1→P4 + Evidencias TC-XXX + Defectos ISTQB + Retest/Regresión
                     │
                     ▼
  ETAPA 06 (Cierre Formal y Comunicación Ejecutiva)
  └── Skill 08: Exit Criteria (Go/No-Go) + Cierre RTM + Riesgo Residual + Lecciones + PPT
```

### Reglas Inquebrantables de Separación de Responsabilidades
1. **Un solo dueño por artefacto:**
   - **INVEST y DoR** los evalúa únicamente `01` (nunca se repite en `02`).
   - **Edge Cases y RNF** los cataloga únicamente `02`.
   - **Criterios Gherkin** los redacta únicamente `04` (una vez congelado el Baseline en Gate 1, evitando reescrituras prematuras o mezcla de idiomas).
   - **Priorización RBT** siempre ocurre **antes** del diseño detallado (`03` → `04` y `05`) para concentrar la profundidad técnica en `P1` y `P2`.
   - **Reporte de Ejecución y Defectos** vive en `07`; **Dictamen final Go/No-Go, Riesgo Residual, Lecciones Aprendidas y PPT Ejecutiva** viven en `08`.
2. **Trazabilidad bidireccional obligatoria:** Todo requisito (`HU-XX` / `RF-XX` / `RNF-XX`) se traza a Riesgos (`R-XX`), Edge Cases (`EC-XX`), Criterios (`AC-XX`), Casos (`TC-XXX`), Evidencias (`evidencias/TC-XXX/`) y Defectos (`DEF-XXX`).
3. **Cero alucinaciones y cero asunciones ocultas:** Antes del Gate 1 nunca se inventan reglas de negocio; si el equipo decide avanzar con vacíos pendientes, cada uno debe etiquetarse explícitamente como `[SUPUESTO-XX]`. En ejecución nunca se inventa un `PASSED` sin evidencia real.

---

## Protocolo Global de Narrowing y Cero Alucinaciones (Obligatorio en Todas las Skills)

Toda skill de esta biblioteca aplica **5 candados de ingeniería de prompts (*Prompt Narrowing*)** para evitar deriva, relleno o invención:

1. **Grounding Estricto (Anclaje a Fuente):** Cada regla de negocio, límite, rol, endpoint, código HTTP o requisito citado debe provenir de un archivo/insumo real (`[FUENTE: archivo/HU-XX]`). Si el dato no existe en los insumos, está **PROHIBIDO** inferirlo en silencio: debe escribirse literalmente `NO ESPECIFICADO EN INSUMOS` o, únicamente tras aprobación humana en Gate, `[SUPUESTO-XX]`.
2. **Política *Fail-Closed* (Detenerse ante Falta de Insumos):** Si una skill es invocada sin sus entradas obligatorias (por ejemplo, `04` sin la Matriz RBT de `03`, o `07` sin entorno ni evidencias reales), debe **detener la ejecución y solicitar el insumo faltante** en lugar de fabricar un contexto ficticio.
3. **Oráculos Deterministas SIN Invención Silenciosa:** Prohibido redactar resultados vagos (*"muestra error"*, *"funciona rápido"*, *"se guarda bien"*). Todo oráculo debe ser exacto y verificable (código HTTP, estado de entidad, mensaje literal, cambio de UI/BD); si el contrato no lo define, se reporta como defecto de especificación en Etapa 01 y se marca `[ORÁCULO POR DEFINIR]` hasta aprobación en Gate 1.
4. **Cotas de Volumen (*Output Bounding*):** Cada skill declara límites explícitos de extensión (preguntas, casos, charters, hipótesis, slides) y prohíbe contenido de relleno genérico no ligado al dominio real del proyecto.
5. **Auto-Verificación Pre-Entrega (*Self-Audit*):** Ninguna skill da por cerrada su salida sin verificar su checklist final (trazabilidad de IDs, aritmética, cero PII, cero datos inventados y cumplimiento de plantilla).
