# Plan de Pruebas Exploratorias — SBTM, SFDPOT y Error Guessing (Etapa 03B)
- **Proyecto:** KunturPay — Módulo "Pago Inmediato Interoperable P2P y QR" + Acceso Seguro (Q3)
- **Plataforma:** PWA React (iOS 15+ y Android) + Core Financiero + CCE
- **Dominio:** Fintech / Pagos Inmediatos Interoperables (Perú — CCE, INDECOPI/SBS)
- **Fecha:** 2026-12-16
- **Skill Aplicada:** `05-exploratory-testing-sbtm.md` (ISTQB CTFL v4.0 §4.4 — Pruebas Basadas en la Experiencia)
- **Fuentes Ancladas:**
  - `02-etapa-02-planificacion-rbt/01-plan-pruebas-y-matriz-rbt.md` (Riesgos `P1`/`P2`: `R-01` a `R-07`)
  - `01-etapa-01-analisis-requisitos/02-edge-cases-flujos-y-rnf.md` (`ALT-01..07`, `EC-01..13`, `RNF-01..05`)
  - `03-etapa-03-diseno-pruebas/01-gherkin-casos-y-rtm.md` (Complementa `TC-001`–`TC-053` sin duplicar casos guionados)

---

## 1. Test Charters Priorizados por RBT (Fórmula Elisabeth Hendrickson)

*(Acotados a 4 Charters enfocados en los riesgos `P1` y `P2`, sumando `3.75 horas` time-boxed integradas dentro de la ventana RBT).*

| ID Charter | Riesgos / HUs / ECs | Duración | Persona / Recurso | Charter (Explorar ... con ... para descubrir ...) |
| :---: | :--- | :---: | :--- | :--- |
| **CH-01** | `R-01 (P1)`, `HU-03B`, `EC-04`, `EC-10`, `ALT-05` | **60 min** | *"Usuario impaciente en transporte con red 4G/WiFi inestable"* + Throttling DevTools / Proxy | **Explorar** el flujo de confirmación atómica, *timeout* CCE (`> 5s`) y reconciliación (`15 min`) **con** cortes intermitentes de red, cambios WiFi↔4G y cierre abrupto de pestaña PWA **para descubrir** fugas de `idempotency_key`, cobros duplicados o estados huérfanos en UI. |
| **CH-02** | `R-02 (P1)`, `R-06 (P2)`, `HU-00B`, `HU-00A`, `EC-16`, `EC-17` | **60 min** | *"Atacante con acceso parcial a credenciales / 2 móviles"* + DevTools / Inspector HTTP | **Explorar** el teclado numérico aleatorio (`2 min`), el registro OTP simulado y la sesión única por `device_id` **con** manipulación de LocalStorage/IndexedDB, múltiples pestañas y suplantación de cabeceras **para descubrir** bypass de sesión única, persistencia indebida de tokens o fallos del contador de `15 min`. |
| **CH-03** | `R-03 (P1)`, `R-04 (P1)`, `HU-02`, `HU-01`, `EC-09`, `EC-12`, `EC-13` | **60 min** | *"Comerciante / usuario malicioso y comprador distraído"* + QRs EMVCo alterados + Proxy HTTP | **Explorar** la lectura presencial QR EMVCo (cámara en vivo) y pagos P2P `>= S/ 300.00` **con** QRs dinámicos manipulados, iluminación deficiente, códigos consecutivos rápidos y alteración de payloads **para descubrir** edición oculta del monto dinámico, evasión de 2FA o fugas de PII en directorio interoperable. |
| **CH-04** | `R-05 (P1)`, `R-07 (P2)`, `HU-03A`, `RNF-01`, `RNF-04`, `EC-06` | **45 min** | *"Usuario intensivo en iOS 15+ y Android con zoom 200% y reloj desfasado"* + 2 navegadores móviles | **Explorar** el control de límite diario (`<= S/ 2,000.00 UTC-5`), tope `40 pagos/h` y compatibilidad PWA **con** cambios manuales de hora/zona horaria, ráfagas rápidas, rotación de pantalla y zoom `200%` **para descubrir** desincronización de cupo disponible, solapamiento del teclado aleatorio o bloqueos de cámara en Safari iOS. |

---

## 2. Matriz de Hipótesis Falsables (Heurística SFDPOT — 5 Hipótesis por Charter)

| ID | Charter | Dimensión SFDPOT | Hipótesis de Prueba (Falsable) | Experimento / Ataque Concreto | Oráculo / Señal de Fallo |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **HYP-01** | **CH-01** | **S - Structure** | Si el usuario borra `sessionStorage` o abre la PWA en una segunda pestaña durante `PENDIENTE_VERIFICACION`, podría perder el `idempotency_key` local y enviar un pago duplicado. | Iniciar pago con latencia CCE `6s`, abrir 2da pestaña de la PWA y repetir el mismo pago antes de los `15 min`. | El sistema genera un segundo UUID y permite un doble descuento en saldo. |
| **HYP-02** | **CH-01** | **O - Operations** | Si el usuario presiona el botón *Atrás* del navegador móvil inmediatamente después de tocar `"Enviar plata"`, el botón podría reactivarse y permitir un reenvío accidental. | Pulsar `"Enviar plata"`, tocar *Atrás* en `< 1s` y volver a confirmar en el formulario previo. | Botón `"Enviar plata"` vuelve a estar habilitado y dispara una segunda transacción. |
| **HYP-03** | **CH-01** | **T - Time** | Si la respuesta tardía de CCE llega justo en el segundo `5.01` mientras el cliente ya recibió `HTTP 202`, podría producirse una condición de carrera entre confirmación y reversa. | Inyectar respuesta CCE exitosa a los `5.05s` y otra respuesta tardía a los `14m59.8s`. | El saldo queda descontado pero el estado muestra `REVERSADA` (o viceversa). |
| **HYP-04** | **CH-01** | **P - Platform** | Al cambiar de WiFi a datos móviles 4G (cambio de IP) en medio del POST de transferencia, la PWA podría reintentar silenciosamente sin cabecera de idempotencia. | Forzar desconexión de red en DevTools (`Offline` 3s → `Online`) justo tras el submit del pago. | Se observan 2 peticiones POST sin `idempotency_key` idéntico o pantalla congelada indefinidamente. |
| **HYP-05** | **CH-01** | **F - Function** | Si un usuario tiene 2 operaciones distintas en `PENDIENTE_VERIFICACION` simultáneamente y solo una se reversa, el saldo retenido podría liberarse incorrectamente por el total combinado. | Disparar 2 pagos distintos (`S/ 100` y `S/ 150`) hacia `PENDIENTE_VERIFICACION` y reversar únicamente el de `S/ 100`. | El saldo disponible refleja liberación de `S/ 250` o mantiene retenidos los `S/ 250`. |
| **HYP-06** | **CH-02** | **S - Structure** | Si el `device_id` se almacena solo en `localStorage` sin firma/validación en servidor, un atacante podría copiarlo en otro móvil y clonar la sesión activa. | Copiar el `device_id` y token desde `DEV-IOS-001` hacia un navegador en `DEV-AND-002` y ejecutar `/transferencias`. | El servidor acepta peticiones concurrentes desde ambos equipos sin revocar ni emitir `HTTP 403`. |
| **HYP-07** | **CH-02** | **T - Time** | Si el usuario ingresa 3 dígitos de la clave, queda inactivo `120s` y el teclado se reorganiza, el búfer parcial de dígitos podría quedar corrupto o no limpiarse. | Tocar 3 dígitos de la clave, esperar `121s` hasta la reorganización automática y digitar los 3 restantes. | La app envía clave corrupta consumiendo intentos fallidos o no reorganiza las teclas por tener foco parcial. |
| **HYP-08** | **CH-02** | **F - Function** | Si un usuario falla 2 veces en login (`HU-00B`) y falla 1 vez en OTP/biometría (`RF-04`), o recarga la página entre fallos, el contador de `3` intentos podría reiniciarse en cliente. | Fallar 2 veces clave en login, refrescar la PWA (`F5`/pull-to-refresh) y volver a fallar 2 veces más. | El contador se reinicia permitiendo fuerza bruta infinita sin disparar bloqueo de `15 min`. |
| **HYP-09** | **CH-02** | **O - Operations** | Al minimizar la PWA en iOS durante `2 min 30s` en la pantalla de login, los timers JS suspendidos por Safari podrían no reorganizar el teclado al volver al primer plano. | Abrir login en Safari iOS 15+, enviar app a segundo plano `150s` y regresar a primer plano. | El teclado conserva exactamente la misma disposición anterior violando `RF-08`. |
| **HYP-10** | **CH-02** | **D - Data** | En el registro (`HU-00A`), pegar un DNI con espacios invisibles (`" 71234568\u200B"`) o un nombre de `300` caracteres Unicode podría pasar validación frontend y provocar `HTTP 500` en BD. | Pegar cadenas con caracteres zero-width, emojis y 300 caracteres en DNI y Nombre Completo del registro. | La API responde `HTTP 500` o crea un usuario con nombre truncado/ilegible en el directorio `RF-01`. |
| **HYP-11** | **CH-03** | **S - Structure** | En un QR dinámico, remover el atributo HTML `readonly` vía DevTools podría permitir que el cliente envíe un monto distinto al firmado en el QR EMVCo. | Escanear QR dinámico de `S/ 85.50`, quitar `readonly` en el DOM, cambiar a `S/ 1.00` y pulsar confirmar. | El backend procesa `S/ 1.00` en lugar de rechazar con `HTTP 400/403` (`QR_MONTO_ALTERADO`). |
| **HYP-12** | **CH-03** | **O - Operations** | Escanear dos códigos QR diferentes en menos de `1 segundo` frente a la cámara en vivo podría mezclar el comercio del QR 1 con el monto del QR 2. | Pasar rápidamente QR dinámico A (`S/ 50.00`, Comercio A) y QR estático B (Comercio B) ante la cámara sin cerrar el lector. | Pantalla de confirmación combina destinatario A con datos del QR B o dispara doble callback de lectura. |
| **HYP-13** | **CH-03** | **F - Function** | Enviar múltiples consultas rápidas al directorio `RF-01` con números secuenciales (`900000001..900000050`) podría permitir enumerar nombres enmascarados sin límite de frecuencia. | Ejecutar script secuencial de 50 consultas `/directorio` en `1 minuto` desde un usuario autenticado. | El servidor responde `HTTP 200/404` a todas sin rate limiting ni alerta de enumeración PII. |
| **HYP-14** | **CH-03** | **D - Data** | Un QR EMVCo válido con CRC correcto pero con moneda distinta a PEN (ej. código ISO `840` USD en lugar de `604` PEN) o monto dinámico `S/ 600.00` (`> 500.00`) podría evadir validación de límites. | Presentar QR EMVCo con tag 53=`840` (USD) y otro con tag 54=`600.00` y CRC recalculado válido. | La PWA intenta cobrar en soles una cifra USD o permite confirmar un QR dinámico `> S/ 500.00`. |
| **HYP-15** | **CH-03** | **T - Time** | Si el usuario permanece `65s` en el modal de OTP (`>= S/ 300.00`), solicita reenvío de nuevo OTP y luego ingresa el **primer OTP**, el backend podría aceptar todavía el código anterior. | Generar OTP 1 (`111222`), solicitar reenvío de OTP 2 (`333444`) a los `30s` e ingresar OTP 1 (`111222`). | El servidor acepta OTP 1 pese a haberse emitido OTP 2 (fallo de invalidación de OTP previo). |
| **HYP-16** | **CH-04** | **T - Time** | Cambiar manualmente la fecha del dispositivo móvil al día siguiente a las `23:55 UTC-5` podría confundir el cálculo visual del cupo restante en la PWA React. | Alcanzar `S/ 2,000.00` en el día, adelantar el reloj del teléfono `+1 día` y abrir la pantalla de envío. | La UI habilita el envío mostrando cupo `S/ 2,000.00` (desfase cliente vs. servidor `UTC-5`) o permite pasar el tope. |
| **HYP-17** | **CH-04** | **F - Function** | Si un usuario hace `40` pagos en la hora y `2` de ellos fallaron (`FALLIDA` / `REVERSADA`), el contador de `40 pagos/h` podría quedar desalineado respecto al criterio de negocio. | Completar `38` pagos exitosos + `2` fallidos/reversados y observar el comportamiento en el intento `41`. | El sistema bloquea injustamente o permite ráfagas ilimitadas de intentos fallidos sin control `HTTP 429`. |
| **HYP-18** | **CH-04** | **P - Platform** | En Safari iOS 15+ con tamaño de texto aumentado (`Zoom 200%`) o pantalla pequeña (`375x667`), el teclado numérico aleatorio o el botón `"Enviar plata"` podría quedar cortado fuera del viewport. | Probar login y confirmación de pago en iPhone SE / viewport `375x667` con zoom `200%` y rotación horizontal. | Teclas del `0–9` se superponen o el botón de confirmación resulta inaccesible sin scroll. |
| **HYP-19** | **CH-04** | **D - Data** | Al compartir un comprobante en estado `PENDIENTE_VERIFICACION` o `REVERSADA` por WhatsApp, un texto demasiado largo o mal truncado podría ocultar la etiqueta de estado haciendo parecer un pago `EXITOSA`. | Compartir comprobantes de los 4 estados en WhatsApp y correo, revisando previsualización e imagen/texto generado. | La etiqueta `PENDIENTE_VERIFICACION` o `REVERSADA` se corta, tiene bajo contraste o es ambigua frente a `EXITOSA`. |
| **HYP-20** | **CH-04** | **S - Structure** | Navegar hacia atrás después de cerrar sesión (`Logout`) en la PWA React podría mostrar en caché del Service Worker el último saldo o historial de movimientos de los 30 días. | Cerrar sesión, activar modo avión y pulsar *Atrás* en el navegador móvil inspeccionando la caché PWA. | Se visualizan saldos, nombres o comprobantes cacheados de un usuario que ya cerró sesión (fuga PII). |

---

## 3. Checklist Rápido de Error Guessing (Dominio Fintech / PWA React)
- [ ] **[EG-01]** Doble pulsación rápida en `"Confirmar"` combinada con evento táctil `touchstart` + `click` en dispositivos iOS/Android.
- [ ] **[EG-02]** Pegar montos con separador de miles o coma decimal (`"1,200.00"`, `"300,00"`, `"S/ 50.00"`) en el campo numérico de `HU-01` / `HU-02`.
- [ ] **[EG-03]** Auto-transferencia al propio número celular en la misma cuenta KunturPay vs. otra billetera interoperable (verificar coherencia contable).
- [ ] **[EG-04]** Persistencia de `Service Worker` obsoleto tras desplegar nueva versión de la PWA (pantalla en blanco o contratos API desfasados).
- [ ] **[EG-05]** Logs de consola del navegador (`console.log`) o *Network payload* exponiendo clave de 6 dígitos, OTP simulado en producción o DNI sin enmascarar.
- [ ] **[EG-06]** Pérdida de foco del stream de cámara QR (`MediaStream` no liberado al salir de la pantalla, drenando batería o bloqueando la cámara).
- [ ] **[EG-07]** Comprobantes con montos en punto flotante mal redondeados (`0.1 + 0.2 = 0.30000000000000004` en JavaScript/React).
- [ ] **[EG-08]** Reintento automático de `fetch`/Axios ante `HTTP 502/504` sin reutilizar exactamente el mismo `idempotency_key`.

---

## 4. Hoja de Sesión SBTM (Plantilla en Blanco para Ejecución en Etapa 05)

> **Regla de Narrowing:** Esta hoja se entrega **en blanco**; únicamente se diligencia durante la ejecución real en la **Etapa 05** y se guarda en `05-etapa-05-ejecucion-defectos-evidencias/evidencias/SBTM-XXX/hoja_sesion_completada.md`.

```markdown
- **ID Sesión:** `SBTM-00X` | **Charter:** `CH-0X` | **Tester:** `[Nombre]` | **Fecha:** `[YYYY-MM-DD]` | **Entorno/Build:** `[QA / vX.Y.Z]`
- **Duración Planificada:** `[45 / 60 min]` | **Duración Real:** `[__ min]`
- **Distribución TBS (debe sumar 100%):** Testing: `__%` | Bug Investigation: `__%` | Setup: `__%`

### Notas Cronológicas de Exploración
- `[00:00 - 00:15]` ...
- `[00:15 - 00:30]` ...

### Registro de Hallazgos de Sesión
| ID Hallazgo | Tipo (`Defecto` / `Duda` / `UX`) | Severidad | ID Defecto Escalado (`DEF-XXX`) | Descripción del Hallazgo | Pasos de Reproducción | Evidencia (`evidencias/SBTM-00X/`) |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| FIND-01 | Defecto / Duda / UX | Alta / Media / Baja | `DEF-XXX` *(o N/A)* | ... | 1. ... 2. ... | `...` |

### Próximos Charters Sugeridos (Follow-up)
- [Área sospechosa detectada que amerita una sesión adicional]
```

---

## 5. Cierre de Trazabilidad con la RTM (`01-gherkin-casos-y-rtm.md`)

| ID Charter | Riesgos RBT Cubiertos | HUs / RFs / RNFs | Hipótesis Asociadas | Estado en RTM |
| :---: | :--- | :--- | :--- | :---: |
| **CH-01** | `R-01 (P1)` | `HU-03B`, `RF-05`, `RNF-02` | `HYP-01` a `HYP-05` | Sincronizado en RTM |
| **CH-02** | `R-02 (P1)`, `R-06 (P2)` | `HU-00B`, `HU-00A`, `RF-08`, `RF-07`, `RNF-03` | `HYP-06` a `HYP-10` | Sincronizado en RTM |
| **CH-03** | `R-03 (P1)`, `R-04 (P1)` | `HU-02`, `HU-01`, `RF-02`, `RF-01`, `RF-04` | `HYP-11` a `HYP-15` | Sincronizado en RTM |
| **CH-04** | `R-05 (P1)`, `R-07 (P2)` | `HU-03A`, `RF-03`, `RNF-01`, `RNF-04` | `HYP-16` a `HYP-20` | Sincronizado en RTM |

---

## Auto-Verificación Pre-Entrega (Self-Audit — Etapa 03B)
- [x] Los 4 Charters (`CH-01`–`CH-04`, dentro de la cota 2–5) aplican la fórmula de Hendrickson y trazan directamente al 100% de los riesgos `P1` (`R-01..R-05`) y `P2` (`R-06..R-07`).
- [x] Exactamente 5 hipótesis falsables por Charter (`20` en total, dentro de la cota 4–6 por Charter), todas con experimento concreto y señal de fallo verificable sin duplicar `TC-001..TC-053`.
- [x] Checklist *Error Guessing* acotado a 8 ítems específicos a Fintech/PWA React (dentro de la cota 5–10).
- [x] Hoja de Sesión SBTM entregada en blanco (cero resultados simulados) con escalamiento obligatorio `Defecto → DEF-XXX` para Etapa 05.
