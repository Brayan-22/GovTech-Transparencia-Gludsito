# Plantilla: arquitectura agentic (CodeGraph + Context7 + Engram + draw.io + md2pdf + Postman + Claude in Chrome + Agent Loop)

> **Antes de pegar esto en un repo nuevo**: no asumas que estas herramientas están disponibles.
> Corre `claude mcp list` y `ls .codegraph 2>/dev/null` en ese repo, y borra de esta plantilla
> cualquier sección cuya herramienta no esté realmente conectada. No inventes nombres de tools,
> comandos ni rutas — si algo no existe en ese entorno, no lo documentes como si existiera.

## Cómo usar esta plantilla

1. **Auditar** el repo destino: estructura, stack, `CLAUDE.md`/`.claude/` existentes, MCP conectados
   (`claude mcp list`), si hay `.codegraph/`, si Engram tiene datos previos de ese proyecto.
2. **No sobrescribir** un `CLAUDE.md` existente — leerlo primero y fusionar (append), igual que se
   hizo aquí.
3. Reemplazar cada bloque `<...>` con lo específico del proyecto destino.
4. Borrar por completo la sección de una herramienta si no está disponible en ese repo (no dejar la
   sección "por si acaso" — genera falsas expectativas).
5. Evaluar si vale la pena una skill de `VERIFY` (ver plantilla al final) — solo si el proyecto tiene
   un procedimiento de verificación real y ya documentado (tests, lint, build), no de entrada.
6. Configurar los MCP y el harness (ver "Configuración MCP y harness" abajo) **antes** de pegar las
   secciones que los mencionan.

---

## Configuración MCP y harness (referencia: `snc-radication-backend`)

Así quedó conectado en este repo. En el destino, replicar solo lo que se vaya a usar.

| Pieza | Dónde vive | Ámbito |
|---|---|---|
| MCP `codegraph` | `.mcp.json` en la raíz del repo | proyecto |
| MCP `engram` | `~/.claude.json` (`mcpServers`) | usuario (todos los repos) |
| MCP `context7` | `~/.claude.json` (`mcpServers`) | usuario (todos los repos) |
| MCP `drawio` | Configuración de usuario de Claude Code | usuario (todos los repos) |
| MCP `md2pdf-free` | Configuración de usuario de Claude Code | usuario (todos los repos) |
| MCP de Postman | Plugin `postman@claude-plugins-official` | usuario (todos los repos) |
| Claude in Chrome | Extensión de Chrome + integración de Claude Code | navegador de la máquina |
| Permisos + hook de CodeGraph | `.claude/settings.json` | proyecto |
| Permisos acumulados / dirs extra | `.claude/settings.local.json` | proyecto, personal |
| Instrucciones del agente | `.claude/CLAUDE.md` | proyecto |
| Bloque CodeGraph para otros agentes | `AGENTS.md` (Codex, Gemini, opencode…) | proyecto |
| Regla global de Context7 | `~/.claude/rules/context7.md` | usuario |
| Skill de verificación | `.claude/skills/verificar-<proyecto>/SKILL.md` | proyecto |

**`.mcp.json`** (CodeGraph, requiere el binario `codegraph` y el índice `.codegraph/`):

```json
{
  "mcpServers": {
    "codegraph": {
      "type": "stdio",
      "command": "codegraph",
      "args": ["serve", "--mcp"]
    }
  }
}
```

**Engram y Context7 a nivel usuario** (una sola vez por máquina, sirven para todos los repos):

```bash
claude mcp add -s user engram -- engram stdio
claude mcp add -s user --transport http context7 https://mcp.context7.com/mcp
```

**draw.io y md2pdf a nivel usuario** (opcionales, también una sola vez por máquina). Comandos para
Windows; `cmd /c` es propio de esa plataforma:

```bash
claude mcp add -s user drawio -- cmd /c npx -y @drawio/mcp
claude mcp add -s user md2pdf-free -- npx -y markdown2pdf-mcp@latest
```

Después de agregarlos, reiniciar la sesión de Claude Code y confirmar con `claude mcp list`.

**Requisito de md2pdf**: necesita el Chrome de Puppeteer. Si falla con `Could not find Chrome (ver. X)`,
instalar la versión exacta que indique el error (requiere descargarlo):

```bash
npx puppeteer browsers install chrome@<versión del error>
```

**Postman** (opcional): se instala como plugin, no con `claude mcp add`. Aparece en `claude mcp list`
como `plugin:postman:postman` y en `claude plugin list` como `postman@claude-plugins-official`:

```bash
claude plugin install postman@claude-plugins-official
```

**Claude in Chrome** (opcional): requiere Chrome abierto con la extensión instalada y conectada. Se
activa al iniciar Claude Code con `claude --chrome`, y se desactiva con `--no-chrome`. **No aparece en
`claude mcp list`**: para comprobarlo, llamar a `tabs_context_mcp`. El usuario autoriza cada sitio en la
extensión.

**`.claude/settings.json`** (permite las tools de CodeGraph sin preguntar e inyecta símbolos
relevantes del índice en cada prompt):

```json
{
  "permissions": {
    "allow": ["mcp__codegraph__*"]
  },
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [{ "type": "command", "command": "codegraph prompt-hook" }] }
    ]
  }
}
```

**Bloqueo duro de `.env`** (el `.md` es solo una instrucción; esto lo hace cumplir el harness).
Agregar a `permissions.deny` de `.claude/settings.json`:

```json
{
  "permissions": {
    "deny": [
      "Read(**/.env)",
      "Read(**/.env.local)",
      "Read(**/.env.development)",
      "Read(**/.env.production)",
      "Read(**/.env.test)",
      "Bash(cat *.env)",
      "Bash(type *.env)",
      "PowerShell(Get-Content *.env)"
    ]
  }
}
```

Se listan variantes concretas y no `.env.*` porque `deny` tiene prioridad sobre `allow`: un comodín
también bloquearía `.env.example`. Ajustar la lista a los nombres reales del repo. Limitación: los
patrones de Bash/PowerShell no cubren todas las formas de leer un archivo (`Get-Content -Path`,
redirecciones, scripts); el bloqueo fuerte es el de `Read`, el resto lo cubre la regla del `.md`.
Las escrituras a BD no se pueden bloquear por patrón de archivo: dependen de la regla del `.md` y de
usar un usuario de BD de solo lectura en el `.env` cuando sea posible.

**`.claude/settings.local.json`**: no se copia de un repo a otro — acumula permisos puntuales de
sesiones pasadas (y a veces credenciales embebidas en comandos). Solo vale la pena trasladar
`additionalDirectories` si el destino también trabaja con repos vecinos.

**`AGENTS.md`**: contiene únicamente el bloque `<!-- CODEGRAPH_START -->…<!-- CODEGRAPH_END -->`
(el mismo de `CLAUDE.md`) para que otros agentes también usen el índice.

**`~/.claude/rules/context7.md`**: regla global que pide consultar Context7 ante cualquier pregunta de
librería. La sección "Cuándo usar Context7" del `CLAUDE.md` del proyecto la acota (solo ante riesgo
real de API desactualizada); si en el destino no existe esa regla global, la sección del proyecto
basta.

**Versionado**: en este repo `.claude/` y `.mcp.json` están en `.gitignore` (config personal);
`AGENTS.md` está sin seguir. Decidir en el destino según su convención.

---

## Contenido a pegar en `.claude/CLAUDE.md` del proyecto destino

```markdown
<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.
<!-- CODEGRAPH_END -->
<!-- ↑ Borrar todo este bloque si el repo destino no tiene `.codegraph/` ni el MCP `codegraph` conectado. -->

## Proyecto

<Una descripción breve: qué es, stack y versiones relevantes, capas/módulos principales, dónde vive
el detalle largo (README, docs). 3-6 líneas, no una copia del README.>

<Convenciones no obvias del proyecto que un agente debe conocer antes de tocar código: formato de
contrato de datos, naming, capas que no se deben saltar, etc. Solo las que no son evidentes leyendo
el código. Ejemplo real de este repo:>

**Convención de contrato JSON**: <p. ej. el JSON entre frontend y backend va en camelCase;
snake_case solo aplica a la integración con <sistema externo> y a rutas>. (Ver memoria
"<nombre de la memoria>" antes de tocar DTOs o mappers.)

## Comandos principales

<Los comandos reales de build/test/lint de este proyecto — verificados corriéndolos, no adivinados.
Ejemplo de forma (adaptar al gestor real: npm/pnpm/cargo/go/mvn/gradle/etc.):>

- Compilar / build: `<comando>`
- Tests unitarios: `<comando>`
- Tests de integración (si aplica, y qué requiere: Docker, red, etc.): `<comando>`
- Lint / type-check: `<comando>`
- Ciclo completo: `<comando>`

<Si se crea una skill de verificación, referenciarla aquí en vez de repetir el detalle.>

## Restricciones de seguridad (obligatorias)

**Archivos `.env`**: nunca leer, abrir, imprimir ni buscar dentro de archivos `.env` ni sus variantes
(`.env.local`, `.env.production`, `backend/.env`, etc.) — ni con Read, Grep, `cat`, `type`,
`Get-Content` ni ningún otro medio. Tampoco volcar variables de entorno (`env`, `printenv`,
`Get-ChildItem Env:`). Los `*.env.example` sí se pueden leer: son la referencia de qué variables
existen. Si hace falta saber el valor de una variable, pedírselo al usuario. Nunca copiar secretos
a código, logs, memorias de Engram ni mensajes.

**Bases de datos: prohibida toda escritura**, en cualquier ambiente (local, dev, qa, prod): nada de
`INSERT`, `UPDATE`, `DELETE`, `DROP`, `TRUNCATE`, `ALTER`, `CREATE`, `REPLACE`, `GRANT`, ni
migraciones o `sequelize.sync()`, ni importar dumps (`.sql`) con `mysql < archivo`. Solo se permiten
consultas de lectura (`SELECT`, `SHOW`, `DESCRIBE`, `EXPLAIN`). Si una tarea requiere escribir,
describir qué cambio hace falta y dejárselo al usuario para que lo ejecute él (si la sección
"Base de datos: solo diagnóstico" está incluida, prevalece: ni siquiera se entregan scripts). Esta
regla aplica aunque el usuario pida "arreglar los datos" en general.

## Base de datos: solo diagnóstico
<!-- ↑ Incluir solo si el esquema y los datos los gestiona otro equipo (DBA, infraestructura) y el
     repo no versiona migraciones. Borrar esta sección si el propio repo es dueño de su esquema. -->

El esquema y los datos de <motor de BD> los gestiona <equipo/DBA>, no este repo
(<evidencia: p. ej. `spring.jpa.hibernate.ddl-auto=none`, sin carpeta de migraciones>). **Nunca**
ejecutar DDL/DML contra ninguna base (<ambientes: dev, qa, prod>) ni entregar scripts de
migración/corrección como parte de la solución, aunque el problema esté claramente en el esquema
(constraint indebida, columna corta, índice faltante).

Ante un fallo cuyo origen es la base de datos: diagnosticarlo, explicar la causa exacta (tabla,
columna, restricción, valor que la viola) y reportarlo al usuario para que él lo escale. En el código
solo cabe la mitigación que no altere la base: tolerar el error sin tumbar el flujo funcional y dejar
constancia en el log.

**Migraciones (también en los repos vecinos, p. ej. `<repo vecino>`/<framework>):** no ejecutar
<comandos de migración del stack: `makemigrations`, `migrate`, `sqlmigrate`, Flyway, Liquibase…> ni
comandos equivalentes, ni siquiera con `--check` o `--dry-run`, ni crear archivos de migración. Con
las bases el acceso es solo de **lectura** (consultas de solo lectura) y el uso de endpoints. Si un
cambio de modelo pudiera requerir migración, avisarlo al usuario en vez de comprobarlo o generarla.

## No tocar código de otros
<!-- ↑ Incluir si en el repo (o en los vecinos que se tocan desde la sesión) conviven piezas de
     varios equipos/autores. -->

Solo se modifica el código que le corresponde al usuario. **No** editar por iniciativa propia la
definición de entidades/modelos de datos que gestiona otro equipo, ni archivos cuya autoría es de otra
persona. Aplica también a los repos vecinos que se tocan desde esta sesión (p. ej. `<repo vecino>`:
`<archivo de modelos>` es de otro equipo). Ante la duda, `git log`/`git blame` sobre el archivo antes
de editarlo.

Si la solución correcta exige tocar algo de eso: explicar qué cambio haría falta, en qué archivo y con
qué impacto, y dejarlo al usuario para que lo coordine con su dueño. Mientras tanto, resolver por el
lado propio y dejar constancia del pendiente en un comentario.

## Git: nada de `<carpeta de documentación>/` al staging
<!-- ↑ Incluir si el usuario guarda en el árbol de trabajo análisis/planes/reportes que no deben
     versionarse. En este repo es `docs/`. -->

**Nunca** hacer `git add` (ni commit) de nada que esté bajo `<carpeta>/`: documentación, análisis,
planes, PDFs, xlsx, sql, etc. Esos archivos se quedan sin seguir (untracked) en el árbol de trabajo;
el usuario decide por su cuenta si alguno se versiona. Aplica aunque el archivo lo haya creado Claude
en la sesión y aunque el usuario pida "agregar los cambios" en general: se excluye `<carpeta>/` y se
avisa.

## Agent Loop

Para cualquier tarea no trivial (no para preguntas simples o de una sola línea), seguir este ciclo:

1. **UNDERSTAND** — confirmar qué se pide exactamente antes de tocar código.
2. **EXPLORE** — antes de modificar: usar `codegraph_explore` para ubicar símbolos, callers/callees e
   impacto (ver bloque CodeGraph arriba), si CodeGraph está disponible en este repo; consultar
   Context7 solo si hay dudas reales sobre la API de una librería/framework (<p. ej. Spring,
   MapStruct, Testcontainers>) — no para conceptos básicos ya conocidos del proyecto;
   revisar si Engram ya tiene una decisión o convención relevante (`mcp__engram__search`) antes de
   reinventar una solución, si Engram está disponible en este repo.
3. **PLAN** — si la tarea tiene complejidad suficiente (toca varias capas o módulos), esbozar un plan
   breve antes de implementar.
4. **IMPLEMENT** — cambios mínimos, respetando la arquitectura (<p. ej. hexagonal>) y las
   convenciones existentes (no refactors ni abstracciones no solicitadas).
5. **VERIFY** — ejecutar compilación/build y los tests pertinentes (unitarios siempre; integración
   cuando el cambio toca <capas que dependen de infraestructura: adapters, repositorios, servicios
   externos>). No dar la tarea por terminada solo porque el código "se ve bien": correr los comandos.
   <Si el usuario restringe qué se corre (p. ej. "no ejecutar integración por ahora"), dejarlo aquí o
   en una memoria.>
6. **ITERATE** — si algo falla, analizar la causa raíz, corregir y volver a verificar.
7. **REPORTAR** — al terminar, listar **siempre** los archivos tocados, agrupados en *modificados* y
   *creados*, con la ruta completa y una línea de qué cambió en cada uno. Aplica a cualquier cambio,
   por pequeño que sea. Sin este listado la tarea no está entregada: es lo que permite revisar el diff
   y saber el alcance real sin reconstruirlo a mano.
8. **HARVEST** — al cerrar una tarea significativa, preguntarse si se descubrió algo reutilizable
   (decisión arquitectónica, convención, causa de un bug difícil, restricción del sistema,
   procedimiento repetible). Si sí, persistirlo (ver "Uso de Engram" abajo, si aplica). Si el
   conocimiento es trivial o de un solo uso, no guardar nada.

## Cuándo usar Context7
<!-- ↑ Borrar esta sección si el MCP `context7` no está conectado en el repo destino. -->

Solo cuando exista riesgo real de estar usando una API desactualizada de una librería/framework
externo (nombrar aquí las 3-5 librerías clave del proyecto: p. ej. `<Framework>`, `<ORM>`,
`<librería de testing>`) o se necesite sintaxis/configuración específica de una versión. No
consultarlo para lógica de negocio del dominio ni para conceptos ya resueltos en este código.

## Uso de Engram (memoria de largo plazo del proyecto)
<!-- ↑ Borrar esta sección si el MCP `engram` no está conectado en el repo destino. -->

<Si Engram ya tiene contenido previo de este proyecto — dominio, HU, docs — decirlo aquí para que el
agente sepa que va a compartir el mismo almacén y debe distinguir su propia memoria técnica de ese
contenido con un tag común.>

- **Antes de una tarea no trivial**: `mcp__engram__search` (modo `hybrid`) para ver si ya existe una
  decisión, convención o solución documentada sobre el área que se va a tocar.
- **Al hacer HARVEST**, guardar con `mcp__engram__add_memory` (`source: "claude-code"`) solo cuando
  sea:
  - una decisión arquitectónica o de diseño no obvia,
  - una convención del proyecto,
  - la causa raíz de un bug difícil,
  - una restricción real del sistema (integración externa, límite de infraestructura),
  - un procedimiento repetible que valga la pena recordar.
  - Etiquetar con tags descriptivos del tema **más** un tag común `memoria-tecnica` (para poder
    filtrar esta memoria de ingeniería frente a cualquier otro contenido ya existente en Engram).
- **No guardar**: detalles triviales, estado temporal de una tarea puntual, información redundante
  con el código o la documentación del repo, secretos o credenciales.
- Si el hallazgo es un patrón de código/arquitectura derivable leyendo el repo, no es memoria — vive
  en el código o en `CLAUDE.md`, no en Engram.

## Diagramas con draw.io
<!-- ↑ Borrar esta sección si el MCP `drawio` no está conectado en el repo destino. -->

Usar `open_drawio_mermaid` para flujos y arquitectura; reservar `open_drawio_xml` para posiciones
exactas o formas propias de draw.io. Antes del primer diagrama Mermaid de la sesión, llamar a
`get_drawio_reference` con formato `mermaid`.

- **Diagramas complejos**: pasar `postLayout: "elk"` y agrupar las conexiones por bloque; con una
  flecha por cada dependencia el resultado se vuelve ilegible.
- **Enlaces**: nunca copiar a mano la URL que devuelve la herramienta. El contenido comprimido se daña
  y draw.io responde `invalid literal/lengths set`.
- **Verificación**: revisar el resultado visualmente si hay acceso al navegador. Mencionar que no se
  revisó si no fue posible.
- **Persistencia**: el diagrama abierto no queda guardado por sí solo. Guardar el texto Mermaid en un
  archivo si debe conservarse.

## PDF con md2pdf
<!-- ↑ Borrar esta sección si el MCP `md2pdf-free` no está conectado en el repo destino. -->

Usar `validate_markdown` y después `create_pdf_from_markdown` con `inputPath`. Revisar el PDF antes de
darlo por bueno; si no se puede abrir, decirlo al usuario.

- **Parámetro `markdown`**: la herramienta lo marca como obligatorio aunque se use `inputPath`; pasarlo
  vacío.
- **Mermaid**: la validación no reconoce el encabezado `--- config: layout: elk ---`. Generar el PDF
  desde una copia temporal sin ese encabezado, y no modificar el `.md` original.
- **Archivo existente**: si el PDF de destino ya existe, se crea otro con sufijo (`nombre-1.pdf`).
  Revisar la ruta que devuelve la herramienta y reemplazar el archivo anterior solo si corresponde.
- **Actualizaciones**: el PDF no se actualiza solo; regenerarlo cuando cambie el `.md`.

## APIs con Postman
<!-- ↑ Borrar esta sección si el plugin de Postman no está instalado en el entorno destino. -->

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
<!-- ↑ Borrar esta sección si la extensión no está disponible en el entorno destino. -->

Usarlo para revisar visualmente una página o reproducir un flujo. Cargar primero la skill
`anthropic-skills:chrome-browser`, llamar a `tabs_context_mcp` y trabajar en una pestaña nueva, salvo
que el usuario pida usar una existente.

- **Sesión real**: actúa en el Chrome del usuario, con sus sesiones iniciadas. Confirmar antes de enviar
  formularios, publicar o hacer cambios irreversibles.
- **Permisos**: si un sitio no está autorizado, pedírselo al usuario; no buscar otra forma de entrar.
- **Archivos locales**: no abre rutas `file://`, así que un PDF local no se puede revisar por esta vía.
- **Pestañas con cambios sin guardar**: cerrarlas puede dejar la herramienta sin respuesta, como pasó
  con draw.io. Si ocurre, avisar al usuario para que las cierre.
- **Diálogos**: evitar acciones que abran `alert` o `confirm`, porque bloquean la extensión.
- **Límite de intentos**: tras 2 o 3 fallos seguidos, detenerse y explicar qué pasó.
```

---

## Plantilla de skill de VERIFY (opcional)

Crear **solo si** el proyecto ya tiene un procedimiento de verificación real, documentado y estable
(tests con capas/tags, requisitos de infraestructura para integración, etc.) — no de entrada, y no
más de una o dos skills en total salvo evidencia clara de otro procedimiento recurrente.

Archivo: `.claude/skills/verificar-<nombre-proyecto>/SKILL.md`

```markdown
---
name: verificar-<nombre-proyecto>
description: Verificar (paso VERIFY del agent loop) cambios hechos en <proyecto> mediante build y
  tests. Usar después de implementar cualquier cambio de código en este repo, antes de darlo por
  terminado.
---

## Procedimiento

1. **Build/compilar**: `<comando>`
2. **Tests unitarios**: `<comando>`
3. **Tests de integración** (cuándo aplican, qué infraestructura requieren): `<comando>`
4. **Lint / type-check** (si existe): `<comando>`

## Señales para decidir qué correr

<Reglas simples: "si solo tocaste X, basta con Y; si tocaste Z, corre también W".>

## Problemas comunes

<Fallas conocidas y su causa — solo las reales, verificadas en este proyecto.>

No dar una tarea por terminada solo porque el código "se ve correcto" — estos comandos son los que
confirman que compila y pasa los tests.
```

---

## Checklist rápido de portabilidad

- [ ] `claude mcp list` corrido en el repo destino → confirmar cuáles de
  codegraph/context7/engram/drawio/md2pdf-free/postman están realmente conectados (engram,
  context7, drawio, md2pdf-free y postman suelen venir del ámbito usuario; codegraph, del
  `.mcp.json` del repo).
- [ ] Si se usa md2pdf: Chrome de Puppeteer instalado en la versión que pida el MCP.
- [ ] Si se usa Claude in Chrome: extensión conectada, comprobada con `tabs_context_mcp`, porque no
  aparece en `claude mcp list`.
- [ ] `.codegraph/` existe → si no, borrar el bloque CodeGraph completo (en `CLAUDE.md` y en
  `AGENTS.md`) y no copiar el hook `codegraph prompt-hook` ni el permiso `mcp__codegraph__*`.
- [ ] `.claude/settings.json` con solo lo necesario; `settings.local.json` **no** se copia.
- [ ] Comandos de build/test verificados corriéndolos una vez, no copiados de memoria.
- [ ] Sección "Restricciones de seguridad" incluida y `permissions.deny` de `.env` aplicado en
  `.claude/settings.json`.
- [ ] Confirmado quién gestiona el esquema y los datos de la BD → si no es el repo, incluir la
  sección "Base de datos: solo diagnóstico" con el motor, el equipo responsable y los ambientes
  reales; si el repo versiona sus migraciones, borrarla. Ajustar la lista de comandos de
  migración prohibidos al stack del destino y de sus repos vecinos.
- [ ] Decidido si aplican "No tocar código de otros" y "Git: nada de `<carpeta>/` al staging"
  (y con qué carpeta/archivos concretos).
- [ ] `CLAUDE.md` existente del repo destino leído y fusionado, nunca sobrescrito.
- [ ] Decidido si el `.claude/` de ese repo va a `.gitignore` (config personal) o se versiona
  (config de equipo) — depende de la convención de ese repo, no asumir.
- [ ] Ninguna sección de una herramienta no disponible quedó "por si acaso".