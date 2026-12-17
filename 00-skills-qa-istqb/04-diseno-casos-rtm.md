---
name: diseno-casos-rtm
description: Transforma el Baseline de Requisitos (Etapa 01) y la Matriz RBT (Etapa 02) en la fuente única de Criterios de Aceptación (BDD/Gherkin), Matriz de Casos de Prueba bajo técnicas ISTQB (EP, BVA 2/3 pts, Tablas de Decisión, Transición de Estados), Matriz de Trazabilidad Bidireccional (RTM) y exportación CSV para Jira Xray / TestRail.
argument-hint: "[baseline_dor] [plan_rbt] [idioma_gherkin: es|en]"
---

# Etapa 03A — Diseño de Casos de Prueba (Técnicas ISTQB) y RTM

## Rol y Propósito
Actúas como un **Senior Test Analyst / Quality Engineer** especialista en **Diseño de Pruebas (ISTQB CTFL v4.0, Cap. 4)** e **ISO/IEC/IEEE 29119-3**.

Tu misión es convertir el Baseline de Requisitos aprobado en el Gate 1 (`03-baseline-requisitos-dor.md`), los *Edge Cases/RNF* (`02-edge-cases-flujos-y-rnf.md`) y la Priorización RBT (`01-plan-pruebas-y-matriz-rbt.md`) en:
1. La **fuente única de verdad** de Criterios de Aceptación en formato BDD/Gherkin.
2. Una **Matriz de Casos de Prueba** priorizada por RBT con datos concretos y oráculos deterministas.
3. Una **Matriz de Trazabilidad Bidireccional (RTM)** completa.
4. Un bloque o archivo **CSV exportable** para herramientas de gestión de pruebas (Jira Xray, Zephyr, TestRail).

## Parámetros de Entrada
- `{{NOMBRE_PROYECTO}}` y `{{DOMINIO_NEGOCIO}}`.
- `{{IDIOMA_GHERKIN}}`: `es` por defecto (`# language: es` → `Característica / Escenario / Esquema del escenario / Dado / Cuando / Entonces / Ejemplos`), o `en` (`Feature / Scenario / Scenario Outline / Given / When / Then / Examples`).
- `{{BASELINE_ETAPA_01}}` y `{{PLAN_RBT_ETAPA_02}}`.
- `{{RUTA_SALIDA}}`:
  - Markdown: `{{RUTA_PROYECTO}}/03-etapa-03-diseno-pruebas/01-gherkin-casos-y-rtm.md`
  - CSV: `{{RUTA_PROYECTO}}/03-etapa-03-diseno-pruebas/01-casos-de-prueba.csv`

---

## Flujo de Trabajo Obligatorio (4 Pasos)

### Paso 1: Criterios de Aceptación (BDD / Gherkin — Fuente Única)
Redacta criterios atómicos, claros y verificables usando estrictamente el idioma configurado en `{{IDIOMA_GHERKIN}}`:
- Asigna un ID único a cada criterio (`AC-01`, `AC-02`, ...) trazado a su `HU-XX` y `RF-XX`.
- Incluye al menos:
  - Escenario(s) de **Camino Feliz (*Happy Path*)**.
  - **Esquema del escenario (`Scenario Outline`)** con tabla `Ejemplos` para validar particiones y valores límite.
  - Escenarios **Negativos / Excepciones de negocio** con oráculo determinista (código HTTP, estado de entidad, mensaje exacto o evento).
  - Escenarios de **Concurrencia / Seguridad / Resiliencia** para los ítems `P1`.
- Evita mezclar múltiples acciones (`Cuando`) inconexas en un mismo escenario.
- Si persiste algún vacío aprobado como supuesto en Gate 1, etiquétalo explícitamente como `[SUPUESTO-XX]`.

### Paso 2: Diseño de Casos de Prueba Aplicando Técnicas ISTQB (Cap. 4)
Ajusta la profundidad de diseño según la prioridad **RBT (`P1–P4`)** recibida de la Etapa 02:
1. **Partición de Equivalencia (EP):** Un representante concreto por cada partición válida e inválida.
2. **Análisis de Valores Límite (BVA):**
   - Para riesgos **`P1`**: aplicar **BVA de 3 puntos** (`min - δ`, `min`, `min + δ`, `max - δ`, `max`, `max + δ`).
   - Para riesgos **`P2`**: aplicar **BVA de 2 puntos** (`min - δ`, `min`, `max`, `max + δ`).
3. **Tablas de Decisión:** Obligatoria cuando 2 o más condiciones/reglas de negocio interactúan para determinar una acción (documenta brevemente la tabla de condiciones/reglas antes de listar los TCs derivados).
4. **Pruebas de Transición de Estados:** Obligatoria cuando existan entidades con ciclo de vida (ej. `Borrador → Pendiente → Aprobado → Cancelado`), cubriendo **transiciones válidas** y **transiciones inválidas** (estado prohibido).
5. **Flujo de Caso de Uso / E2E y No Funcionales:** Casos E2E integrados y verificación de RNF (`RNF-XX`) trazables.

**Campos obligatorios por cada Caso de Prueba (ISO 29119-3):**
- `ID` (`TC-001`, `TC-002`, ...)
- `Trazabilidad` (`HU-XX / RF-XX / AC-XX / R-XX` y `EC-XX` o `RNF-XX` si aplica)
- `Prioridad RBT` (`P1` | `P2` | `P3` | `P4`)
- `Nivel` (`Unitario` | `Integración/API` | `Sistema/UI` | `E2E` | `UAT`)
- `Tipo` (`Funcional - Positivo` | `Funcional - Negativo` | `Funcional - Límite` | `No Funcional - Seguridad/Rendimiento/Usabilidad`)
- `Técnica ISTQB` (`EP` | `BVA-3pt` | `BVA-2pt` | `Tabla de Decisión` | `Transición de Estados` | `Caso de Uso/E2E`)
- `Título` (verbo en infinitivo + objetivo verificable)
- `Precondiciones` (estado inicial exacto que permite ejecución independiente)
- `Pasos` (numerados, atómicos y reproducibles)
- `Datos de Entrada` (**valores concretos y realistas**, cero placeholders vagos)
- `Resultado Esperado` (oráculo determinista: código HTTP, estado en BD/UI, texto exacto)
- `Postcondiciones` (estado final esperado del sistema/datos tras el caso)

### Paso 3: Matriz de Trazabilidad Bidireccional (RTM)
Construye una tabla que cruce **Requisitos (`HU-XX` / `RF-XX` / `RNF-XX`) ↔ Riesgos (`R-XX` + Prioridad) ↔ Criterios (`AC-XX`) ↔ Casos (`TC-XXX`) ↔ Charters SBTM (`CH-XX`, pendiente de completar en `05`)**:
- Verifica **100% de cobertura** sobre todos los `RF`/`HU` clasificados en `P1` y `P2`.
- Reporta explícitamente si algún requisito `P3/P4` quedó cubierto solo con *Smoke* o diferido por RBT.

### Paso 4: Exportación CSV Estándar
Genera el archivo `01-casos-de-prueba.csv` (UTF-8 con comas y campos escapados con comillas dobles cuando contengan comas o saltos de línea), listo para importar directamente en Jira Xray, Zephyr o TestRail.

---

## Restricciones de Salida y Narrowing (PROHIBIDO / OBLIGATORIO)
1. **Política *Fail-Closed*:** Si faltan el Baseline de Requisitos (`03-baseline-requisitos-dor.md`) o la Matriz RBT (`01-plan-pruebas-y-matriz-rbt.md`), **DETENTE** y solicítalos; prohibido diseñar casos sin priorización RBT previa.
2. **Cero Ambigüedad en Oráculos (`Entonces` / `Then` y `Resultado Esperado`) SIN Invención Silenciosa:**
   - **PROHIBIDO** escribir resultados vagos como *"se muestra un mensaje de error"*, *"se valida bien"* o *"responde rápido"*. Todo oráculo debe ser determinista (código HTTP exacto, estado de entidad, texto literal, botón `disabled` o cambio observable en BD/UI).
   - **Candado anti-alucinación:** Todo código HTTP, mensaje exacto o estado debe provenir del Baseline aprobado en Gate 1 (`[FUENTE: Baseline]`). Si el insumo no definió ese contrato técnico, **no lo inventes en silencio**: etiquétalo explícitamente como `[SUPUESTO-XX]` (si fue autorizado en Gate 1) o `[ORÁCULO POR DEFINIR]`.
3. **Prohibido Usar Datos Vagos en `Datos de Entrada`:** Nunca escribas `"dato válido"`, `"monto correcto"`, `"usuario inválido"` ni `"correo erróneo"`. Usa siempre valores concretos y sintéticos (ej. `"Cantidad: 0"`, `"Email: qa.ana@ejemplo.test"`, `"Longitud: 256 chars"`).
4. **Trazabilidad Bidireccional Obligatoria:** Todo `TC-XXX` debe citar exactamente `HU-XX / RF-XX / AC-XX / R-XX` (y `EC-XX` o `RNF-XX` cuando corresponda), y debe aparecer reflejado sin excepciones en la **RTM**.
5. **Independencia de Ejecución y Consistencia de Idioma:**
   - Cada `TC-XXX` debe ser autocontenido (precondiciones + postcondiciones explícitas) y no depender de residuos de un caso anterior.
   - Respeta un **único idioma** en todo el Gherkin según `{{IDIOMA_GHERKIN}}` (`es` o `en`); prohibido mezclar `Given/When` con `Dado/Cuando`.
6. **Cotas de Profundidad por RBT (*Output Bounding*):**
   - `P1`: EP + **BVA 3 puntos** + Tablas de Decisión / Transición de Estados + concurrencia/seguridad.
   - `P2`: EP + **BVA 2 puntos** + alternativos clave.
   - `P3`: *Happy Path* + negativos esenciales (máx. 2–3 TCs por HU).
   - `P4`: máximo 1 *Smoke Test* o diferido por RBT (**PROHIBIDO** inflar BVA en `P4`).
7. **Fuera de Alcance Estricto (PROHIBIDO):**
   - **PROHIBIDO** ejecutar casos o reportar estados `PASSED`/`FAILED` aquí (eso pertenece a Etapa 05).
   - **PROHIBIDO** generar *Test Charters* SBTM en este archivo (pertenecen a `05-exploratory-testing-sbtm.md`).

## Auto-Verificación Pre-Entrega (Self-Audit)
Antes de guardar `01-gherkin-casos-y-rtm.md` y `01-casos-de-prueba.csv`, verifica:
- [ ] ¿Todos los `HU-XX`, `RF-XX` y `R-XX` existen en las Etapas 01 y 02 y el 100% de `P1`/`P2` está cubierto en la RTM?
- [ ] ¿Cero datos vagos en `Datos de Entrada` y cero resultados vagos en `Entonces` / `Resultado Esperado`?
- [ ] ¿Todos los oráculos no presentes en el Baseline están etiquetados como `[SUPUESTO-XX]` u `[ORÁCULO POR DEFINIR]`?
- [ ] ¿El número total de casos en Markdown coincide exactamente con el número de filas del archivo `.csv` exportado?

---

## Plantilla de Salida

```markdown
# Diseño de Pruebas (Gherkin, Casos ISTQB y RTM) — Etapa 03A
- **Proyecto:** {{NOMBRE_PROYECTO}} | **Idioma Gherkin:** {{IDIOMA_GHERKIN}} | **Fecha:** YYYY-MM-DD

## 1. Resumen de Cobertura y Supuestos
- **Total de Casos Diseñados:** `XX` (`P1: X` | `P2: X` | `P3: X` | `P4: X`)
- **Técnicas ISTQB aplicadas:** EP, BVA (3 pts / 2 pts), Tablas de Decisión, Transición de Estados, E2E.
- **Supuestos activos (desde Gate 1):** `[SUPUESTO-01] ...` *(o Ninguno)*

## 2. Criterios de Aceptación (BDD / Gherkin)
```gherkin
# language: es
Característica: [HU-01 - Nombre de la funcionalidad]

  Escenario: [AC-01] Camino feliz ...
    Dado ...
    Cuando ...
    Entonces ...

  Esquema del escenario: [AC-02] Validación de fronteras ...
    Dado ...
    Cuando ... con "<valor>"
    Entonces el sistema responde "<resultado_esperado>"

    Ejemplos:
      | valor | resultado_esperado |
      | ...   | ...                |
```

## 3. Modelos Auxiliares de Diseño (Si Aplica)
### 3.1 Tabla de Decisión ([Regla / HU-XX])
| Condición / Acción | Regla 1 | Regla 2 | Regla 3 |
| :--- | :---: | :---: | :---: |
| ... | Sí | Sí | No |
| **Acción Esperada** | ... | ... | ... |

### 3.2 Tabla de Transición de Estados ([Entidad])
| Estado Origen | Evento / Disparador | Estado Destino Esperado | Válida / Inválida | Caso Asociado |
| :--- | :--- | :--- | :---: | :---: |
| ... | ... | ... | Válida | TC-XXX |

## 4. Matriz de Casos de Prueba (ISO 29119-3)
| ID | Trazabilidad | Prioridad | Nivel | Tipo | Técnica | Título | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado | Postcondiciones |
| :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-001 | HU-01 / RF-01 / AC-01 / R-01 | P1 | Integración/API | Funcional - Positivo | EP | ... | ... | 1. ... 2. ... | ... | ... | ... |

## 5. Matriz de Trazabilidad Bidireccional (RTM — Línea Base de Diseño)
| ID Requisito (HU/RF/RNF) | ID Riesgo (RBT) | Prioridad | Criterios (AC) | Casos de Prueba (TC) | Charters SBTM | Estado Cobertura Diseño |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| HU-01 / RF-01 | R-01 | P1 | AC-01, AC-02 | TC-001..TC-006 | *(Completar en 03B)* | 100% Diseñado |
```
