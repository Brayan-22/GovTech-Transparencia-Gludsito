## Proyecto

GovTech Hackathon 2026 (24 h, 12-13 dic 2026), **track Transparencia (MinTIC)**: verificar quién
recibió qué ayuda tras el sismo (Manizales, Pereira, Cali; la página del reto no da fecha, pero
coincide con el sismo M7.4 del 10-ago-2026 — confirmarlo con la mentoría), evitar duplicados y
llegar a quien no ha recibido nada. Población objetivo: **comerciantes y vendedores informales**
(unidad productiva, no hogar); cada ciudad lleva su propio registro y las ayudas de alcaldías, nación
y privados no se cruzan. Restricciones del reto: sin datos personales (publicar solo agregado o anonimizado);
usuarios con celulares de gama baja, poca conectividad y poca habilidad digital. No hay datasets ni
APIs oficiales. Criterios de la página del reto (hack.usecroma.com/retos/apoyos-que-se-pueden-seguir,
versión texto con `/md`; cada uno de 1 a 5): impacto público 30 % (un apoyo se sigue de principio a
fin y el comerciante sabe en qué va), solución técnica 25 % (cruce de las tres ciudades,
duplicidades antes de entregar, solo agregados, datos.gov.co y DANE), innovación 20 % (WhatsApp,
abrir la información), viabilidad 15 % (gama baja, sin datos reales), pitch 10 % (historia de un
comerciante: se registra, recibe, consulta y se ve en el tablero). Entregables: link desplegado que
el jurado pueda probar y video con pitch y demo, idealmente de 1 a 1,5 min (máximo 2); cierre de entregas
dom 13-dic 13:00. Detalle del evento en `docs/hackathon-brief.md` (local, no versionado).

**Repo público** (`origin` en GitHub): nada de secretos, datos personales reales ni `engram.duckdb`
en commits. Regla del evento: no se puede traer código hecho antes del inicio (sáb 12-dic 13:00).

**Stack:** API en Node 22 o superior sin dependencias externas (`prototipo/back/`, estado en
memoria); interfaz estática en HTML y JavaScript sin build, servida con nginx (`prototipo/front/`);
Docker Compose en local y Terraform para AWS (`infra/`). Documentación: `README.md`,
`prototipo/README.md`, `docs/hitos.md`, `docs/reto-transparencia.md` y `docs/auditoria/`.

**Convenciones no obvias:** `core.js`, `anomalias.js`, `bitacora.js` y `datos-reales.json` existen
una sola vez, en `prototipo/back/`; en `prototipo/front/` son enlaces simbólicos (el Dockerfile los
copia). Nombres de código en español. Lo público sale solo agregado y con grupos de menos de 10
suprimidos. Las reglas visuales están en `prototipo/front/DISEÑO.md`.

## Pendientes (al dom 13-dic, antes del cierre de las 13:00)

WhatsApp por Kapso ya está en `master`. Rama abierta: `feat/educacion-financiera`, que ya trae `master`
unido (104 pruebas) e incluye los commits de `feat/bitacora-visual-accesibilidad`: basta con unir esta.

**Para que el bot de WhatsApp responda con la guía de la plata**

- Unir `feat/educacion-financiera` a `master` y desplegar el backend. En WhatsApp se entra con `PLATA`
  después de inscribirse.
- Poner `CLAUDE_API_KEY` en `prototipo/.env` (hoy está solo en el `.env` de la raíz, que
  `docker compose` no lee). En AWS: cargarla en SSM y añadirla a `ssm_secrets`.
- Confirmar que el despliegue tiene `KAPSO_API_KEY`, `KAPSO_PHONE_NUMBER_ID` y `KAPSO_WEBHOOK_SECRET`, y
  saldo en Kapso (sin saldo responde `service_credits_exhausted`).
- Probar de punta a punta con un número real: HOLA, inscripción, `PLATA`.

**Despliegue y entregables**

- El despliegue público no tiene las variables de Croma ni de ClickHouse (`/api/salud` las muestra
  como `simulado` y `apagado`). Hay que desplegar también el backend: el acceso sin clave
  (`POST /api/sesion`) y la guía con IA viven ahí.
- `video/guion.md` usa criterios y duración equivocados; los oficiales están arriba (video de 1 a
  1,5 min). Corregir antes de grabar.
- `docs/guia-jurado.md` se quitó del repo; decidir si vuelve y enlazarla desde el README.
- Falta medir el desempeño en gama baja (peso de la página y Lighthouse en celular).

**Sin probar o por revisar**

- La guía con IA contra un número real de Kapso, y el respaldo en el navegador con la API caída
  (lo cubren solo las pruebas del motor).
- Las respuestas de la IA y los textos de `finanzas.js` no los ha revisado una entidad financiera.
- Geovisor: las coordenadas de los sectores son aproximadas (puestas de memoria) y faltan por
  probar las capas «Ya recibieron» e «Inscritos» y las ventanas emergentes.
- La lectura en voz alta del panel de accesibilidad nadie la ha escuchado.
- Una prueba («apoyo de ejemplo») falla si hay internet; correr con `OTS_DESACTIVADO=1 npm test`.

## Comandos principales

Verificados el 13-dic-2026:

```sh
cd prototipo/back && OTS_DESACTIVADO=1 npm test   # 70 pruebas con node:test
cd prototipo/back && npm run eval                 # caso dorado oculto; reescribe eval/resultado.json
node --check prototipo/front/app.js               # sintaxis de la interfaz (no hay build ni lint)
cd prototipo && docker compose up --build         # interfaz y API en http://localhost:8080
```

## Restricciones de seguridad (obligatorias)

**Archivos `.env`**: nunca leer, abrir, imprimir ni buscar dentro de archivos `.env` ni sus variantes
(`.env.local`, `.env.production`, `backend/.env`, etc.) — ni con Read, Grep, `cat` ni ningún otro
medio. Tampoco volcar variables de entorno (`env`, `printenv`). Los `*.env.example` sí se pueden
leer: son la referencia de qué variables existen. Si hace falta saber el valor de una variable,
pedírselo al usuario. Nunca copiar secretos a código, logs, memorias de Engram ni mensajes.

**Bases de datos: prohibida toda escritura**, en cualquier ambiente (local, dev, qa, prod): nada de
`INSERT`, `UPDATE`, `DELETE`, `DROP`, `TRUNCATE`, `ALTER`, `CREATE`, `REPLACE`, `GRANT`, ni
migraciones, ni importar dumps. Solo se permiten consultas de lectura (`SELECT`, `SHOW`,
`DESCRIBE`, `EXPLAIN`). Si una tarea requiere escribir, describir qué cambio hace falta y dejárselo
al usuario para que lo ejecute él. Esta regla aplica aunque el usuario pida "arreglar los datos" en
general.

## Agent Loop

Para cualquier tarea no trivial (no para preguntas simples o de una sola línea), seguir este ciclo:

1. **UNDERSTAND** — confirmar qué se pide exactamente antes de tocar código.
2. **EXPLORE** — antes de modificar: revisar el código existente; consultar Context7 solo si hay
   dudas reales sobre la API de una librería/framework; revisar si Engram ya tiene una decisión o
   convención relevante (`mcp__engram__search`) antes de reinventar una solución.
3. **PLAN** — si la tarea tiene complejidad suficiente (toca varias capas o módulos), esbozar un plan
   breve antes de implementar.
4. **IMPLEMENT** — cambios mínimos, respetando la arquitectura y las convenciones existentes (no
   refactors ni abstracciones no solicitadas).
5. **VERIFY** — ejecutar compilación/build y los tests pertinentes. No dar la tarea por terminada
   solo porque el código "se ve bien": correr los comandos.
6. **ITERATE** — si algo falla, analizar la causa raíz, corregir y volver a verificar.
7. **REPORTAR** — al terminar, listar **siempre** los archivos tocados, agrupados en *modificados* y
   *creados*, con la ruta completa y una línea de qué cambió en cada uno. Aplica a cualquier cambio,
   por pequeño que sea. Sin este listado la tarea no está entregada.
8. **HARVEST** — al cerrar una tarea significativa, preguntarse si se descubrió algo reutilizable
   (decisión arquitectónica, convención, causa de un bug difícil, restricción del sistema,
   procedimiento repetible). Si sí, persistirlo en Engram (ver abajo). Si es trivial o de un solo
   uso, no guardar nada.

## Orquestación de agentes

La sesión principal (Opus) **orquesta**: entiende, planea, pregunta, decide con el usuario, reparte el
trabajo y revisa lo que vuelve. El trabajo de ejecución se delega a tres subagentes
(`.claude/agents/`):

- **`explorador`** (Haiku, solo lectura): leer archivos, buscar estructuras, símbolos y usos, mapear
  carpetas, preguntas puntuales sobre el código.
- **`implementador`** (Sonnet): escribir y modificar código, tareas pequeñas acotadas, correr build y
  tests, llamar herramientas (Context7, Postman, draw.io, md2pdf, Chrome).
- **`video-director`** (Sonnet): solo el video del entregable, dentro de `video/` (ver "Video del
  entregable").

Reparto del Agent Loop: UNDERSTAND y PLAN → Opus con el usuario; EXPLORE → `explorador`;
IMPLEMENT, VERIFY e ITERATE → `implementador` (Opus revisa el resultado y decide si se itera);
REPORTAR y HARVEST → Opus.

### Decidir con el usuario

- Las decisiones de alcance, diseño, dependencias, contratos de datos y prioridades se toman **con el
  usuario**: presentar opciones con una recomendación y esperar su respuesta antes de delegar la
  implementación.
- Los detalles con una respuesta convencional no se preguntan: se elige lo razonable y se menciona.
- Antes de una tarea de varias partes, mostrar el plan (qué va a cada agente y en qué orden) y
  confirmarlo.

### Cuándo delegar y cuándo no

- **Delegar al `explorador`** cualquier búsqueda que implique recorrer varios archivos o carpetas.
- **Delegar al `implementador`** toda edición de código y toda corrida de build/tests.
- **Hacerlo directamente (Opus)** solo cuando delegar cuesta más que hacerlo: leer un archivo puntual
  ya conocido, una respuesta que ya está en la conversación, ajustar este `CLAUDE.md` o la
  configuración de agentes.
- Tareas independientes entre sí se lanzan en paralelo (varios agentes en un mismo mensaje). Tareas
  que dependen de un resultado anterior, en secuencia.
- Los subagentes no hablan con el usuario ni lanzan otros agentes: cuando devuelven una pregunta, la
  resuelve Opus o se la lleva al usuario.

### Cómo escribir el encargo

El subagente solo sabe lo que dice el encargo. Incluir siempre:

1. **Objetivo** en una o dos frases y por qué.
2. **Contexto ya conocido**: archivos y líneas relevantes, decisiones tomadas con el usuario, lo que ya
   se descartó.
3. **Alcance**: qué archivos tocar y qué queda fuera.
4. **Criterio de terminado**: qué comandos deben pasar o qué respuesta se espera.

### Revisar lo que vuelve

- No dar por bueno un reporte solo porque dice "terminado": revisar el diff de los archivos listados y
  el resultado real de los comandos.
- Si el resultado no cumple, devolverlo al mismo agente con la corrección concreta (continuarlo con
  `SendMessage` en vez de lanzar uno nuevo, para que conserve el contexto).
- El REPORTAR final al usuario y el HARVEST en Engram los hace siempre Opus.

## Video del entregable

El video (máximo 2 min) se produce en `video/` con Remotion, ElevenLabs MCP y Remocn MCP; las
convenciones, la puesta en marcha y el encargo tipo están en `video/CLAUDE.md`.

- **Dos fases**: primero el guion (`video/guion.md`), que Opus le lleva al usuario; solo con su
  aprobación se continúa el mismo agente (`SendMessage`) con audio y render.
- **Créditos**: ElevenLabs gasta créditos del usuario. Confirmar con él cada tanda de audio antes de
  encargarla e indicar en el encargo cuántas escenas y qué modelo quedan autorizados.
- **Datos**: nada de datos personales reales en capturas, guion ni texto enviado a ElevenLabs.
- **Revisión**: antes de darlo por bueno, medir el MP4 con `ffprobe` (120 s o menos) y que el usuario
  lo vea; Opus no puede juzgar el resultado audiovisual.

## Diseño de interfaz con la skill `impeccable`

Para criticar, pulir o rediseñar la interfaz (`prototipo/front/`), usar la skill `impeccable`
(`.claude/skills/impeccable/`). Está instalada **solo con las guías** (`SKILL.md` y `reference/`):
no tiene `scripts/` ni hooks. Cuando la skill pida correr `scripts/impeccable`, seguir su ruta
«Launcher unavailable» (leer el contexto directamente) y no instalar el lanzador ni ejecutar
`npx impeccable ...` sin preguntarle al usuario. La interfaz es modo *Operate* (y la portada pública,
*Read*): precisión y contención antes que efectos; cuidar celulares de gama baja.

## Cuándo usar Context7

Solo cuando exista riesgo real de estar usando una API desactualizada de una librería/framework
externo (hoy la API no tiene dependencias; aplica a Remotion en `video/`, a Terraform y al SDK
`@anthropic-ai/sdk` si se agrega) o se necesite
sintaxis/configuración específica de una versión. No consultarlo para lógica de negocio del dominio
ni para conceptos ya resueltos en este código.

## Uso de Engram (memoria de largo plazo del proyecto)

El almacén de Engram de este proyecto (`engram.duckdb` en la raíz, ignorado en git) arrancó vacío.
El MCP `engram stdio` es un proxy: necesita `engram serve` corriendo desde la raíz del repo (puerto
3490). Si `claude mcp list` muestra `engram` con `Failed to connect`, pedir al usuario que lo inicie.

- **Antes de una tarea no trivial**: `mcp__engram__search` (modo `hybrid`) para ver si ya existe una
  decisión, convención o solución documentada sobre el área que se va a tocar.
- **Al hacer HARVEST**, guardar con `mcp__engram__add_memory` (`source: "claude-code"`) solo cuando
  sea: una decisión arquitectónica o de diseño no obvia, una convención del proyecto, la causa raíz de
  un bug difícil, una restricción real del sistema, o un procedimiento repetible. Etiquetar con tags
  del tema **más** el tag común `memoria-tecnica`.
- **No guardar**: detalles triviales, estado temporal de una tarea, información redundante con el
  código o la documentación, secretos o credenciales.
- Si el hallazgo es derivable leyendo el repo, no es memoria — vive en el código o en `CLAUDE.md`.

## Diagramas con draw.io

Usar `open_drawio_mermaid` para flujos y arquitectura; reservar `open_drawio_xml` para posiciones
exactas o formas propias de draw.io. Antes del primer diagrama Mermaid de la sesión, llamar a
`get_drawio_reference` con formato `mermaid`.

- **Diagramas complejos**: pasar `postLayout: "elk"` y agrupar las conexiones por bloque.
- **Enlaces**: nunca copiar a mano la URL que devuelve la herramienta (el contenido comprimido se daña
  y draw.io responde `invalid literal/lengths set`).
- **Verificación**: revisar el resultado visualmente si hay acceso al navegador; si no, decirlo.
- **Persistencia**: el diagrama abierto no queda guardado; guardar el Mermaid en un archivo si debe
  conservarse.

## PDF con md2pdf

Usar `validate_markdown` y después `create_pdf_from_markdown` con `inputPath`. Revisar el PDF antes de
darlo por bueno; si no se puede abrir, decirlo al usuario.

- **Parámetro `markdown`**: es obligatorio aunque se use `inputPath`; pasarlo vacío.
- **Mermaid**: la validación no reconoce el encabezado `--- config: layout: elk ---`. Generar el PDF
  desde una copia temporal sin ese encabezado, sin modificar el `.md` original.
- **Archivo existente**: si el PDF destino ya existe, se crea otro con sufijo (`nombre-1.pdf`).
  Revisar la ruta devuelta y reemplazar el anterior solo si corresponde.
- **Actualizaciones**: el PDF no se actualiza solo; regenerarlo cuando cambie el `.md`.

## APIs con Postman

El plugin está instalado pero requiere autenticación (`plugin:postman:postman` → "Needs
authentication"); el usuario debe autenticarlo antes de usar el MCP.

Para diseñar, probar, simular, documentar o monitorear una API, cargar primero la skill
`postman:api-engineer`, o directamente la específica si la tarea ya es clara (`postman:api-testing`,
`postman:api-mocking`, `postman:api-documentation`). Las instrucciones de este archivo tienen
prioridad sobre las del plugin. Las preguntas simples y los cambios triviales no la necesitan.

- **Cambios compartidos**: confirmar con el usuario antes de crear o modificar recursos en un workspace
  de Postman, o de publicar documentación o mocks.
- **Secretos**: no escribir credenciales ni valores de `.env` en colecciones, entornos o ejemplos.
- **Ambientes reales**: probar endpoints que escriben datos solo con autorización explícita; aplican las
  restricciones de base de datos de este archivo.

## Navegador con Claude in Chrome

Usarlo para revisar visualmente una página o reproducir un flujo. Cargar primero la skill
`anthropic-skills:chrome-browser`, llamar a `tabs_context_mcp` y trabajar en una pestaña nueva, salvo
que el usuario pida usar una existente.

- **Sesión real**: actúa en el Chrome del usuario, con sus sesiones iniciadas. Confirmar antes de enviar
  formularios, publicar o hacer cambios irreversibles.
- **Permisos**: si un sitio no está autorizado, pedírselo al usuario; no buscar otra forma de entrar.
- **Archivos locales**: no abre rutas `file://`, así que un PDF local no se puede revisar por esta vía.
- **Pestañas con cambios sin guardar**: cerrarlas puede dejar la herramienta sin respuesta. Si ocurre,
  avisar al usuario para que las cierre.
- **Diálogos**: evitar acciones que abran `alert` o `confirm`, porque bloquean la extensión.
- **Límite de intentos**: tras 2 o 3 fallos seguidos, detenerse y explicar qué pasó.
