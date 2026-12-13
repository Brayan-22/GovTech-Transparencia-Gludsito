## Video del entregable

Esta carpeta produce el video de entrega del hackathon: **máximo 2 minutos**, cierre dom 13-dic 13:00.
Se hace con Remotion, voz de ElevenLabs MCP y componentes de Remocn MCP. Lo ejecuta el subagente
`video-director` (`.claude/agents/video-director.md`) en dos fases: guion y, tras la aprobación del
usuario, producción. Las reglas del `CLAUDE.md` del proyecto siguen aplicando aquí.

## Puesta en marcha (la hace el usuario, una sola vez)

Requisitos: Node.js 18 o superior y FFmpeg (`ffprobe` incluido).

```bash
# Desde la raíz del repo. Si el generador se niega porque la carpeta ya existe, crear el proyecto
# en una carpeta temporal y mover su contenido aquí, conservando este CLAUDE.md.
npx create-video@latest video --blank
cd video && npm install

# Servidores MCP (el login de ElevenLabs es OAuth: abrir `claude` y usar /mcp)
claude mcp add --transport http elevenlabs https://api.elevenlabs.io/v1/mcp-creative
claude mcp add --transport http remocn https://remocn.dev/mcp
claude mcp list   # ambos deben aparecer conectados
```

<PENDIENTE: confirmar que las dos URLs de MCP responden; vienen de una guía externa y no se han
probado. Sin `--scope project` quedan registrados solo para quien corre el comando.>

## Estructura

```text
video/
├── guion.md           guion por escenas (fase 1)
├── public/assets/     capturas, grabaciones y logo de la app (los pone el equipo)
├── public/audio/      voz por escena (scene_01.mp3, ...) y sfx/
├── src/               composiciones de Remotion
└── out/               renders (ignorado en git)
```

## Convenciones

- **Formato**: 1920x1080, 30 fps, h264. Duración total máxima 120 s; apuntar a 115 s o menos.
- **Estilo**: sobrio e institucional, fondo claro, alto contraste, tipografía sans-serif legible. La
  demo se muestra dentro de un mockup de celular, porque el usuario objetivo usa gama baja.
- **Idioma y tono**: español de Colombia, cercano y sereno. Nada de tono de lanzamiento comercial.
- **Contenido**: sin datos personales reales en capturas, guion ni texto enviado a ElevenLabs; sin
  cifras que no vengan del equipo.
- **Audio**: una pista de voz por escena; la duración de cada escena sale de la duración real del
  `.mp3` medida con `ffprobe`, no de una estimación.
- **Créditos de ElevenLabs**: generar audio solo con autorización del usuario para esa tanda; modelo
  económico para iterar y el de máxima calidad solo para la versión final si el usuario lo pide.

## Comandos

Verificados el 12-dic. Composiciones: `EntregaVideo` (video real, en `src/entrega/`; audios, duraciones
y estado de cada grabación en `src/entrega/config.ts`) y `Prueba` (prueba técnica, en `src/prueba/`).
La narración vive en `public/audio/narracion/` y no se versiona: es la voz de una persona del equipo.

```bash
npx tsc --noEmit        # type-check antes de renderizar (npm run lint corre eslint + tsc)
npx remotion browser ensure   # una vez: descarga el navegador headless

# En esta máquina el render se cuelga tras "Got Headless Shell" si no se le pasa el navegador:
CHROME=$(ls node_modules/.remotion/chrome-headless-shell/*/linux64/chrome-headless-shell-linux64/chrome-headless-shell)
npx remotion render src/index.ts EntregaVideo out/entrega.mp4 --browser-executable="$CHROME"
npx remotion still src/index.ts EntregaVideo out/frames/f.png --frame=120 --browser-executable="$CHROME"
ffprobe -v error -show_entries format=duration -of csv=p=0 out/entrega.mp4   # debe dar 120 o menos
```

- Un render a la vez: lanzar varios en paralelo deja procesos colgados.
- **Remocn**: instalar con `npx shadcn@latest add @remocn/<nombre>` (usa `components.json`). Los
  componentes llegan importando `@/lib/...`; no hay alias configurado, así que hay que reescribir esos
  imports a rutas relativas después de cada instalación.
- **Fuente**: aún no se carga ninguna; el render usa la sans-serif del sistema. <PENDIENTE: elegir y
  cargar una fuente para el video real.>

## Encargo tipo para `video-director`

Fase 1 (guion):

```text
Fase 1: guion. Escribe video/guion.md.
- Nombre de la solución: [...]
- Problema, en palabras del equipo: [...]
- Funciones clave, en orden, con su material en public/assets/: [1 ...] [2 ...] [3 ...]
- Por qué es viable (operación, costo, quién lo mantiene): [...]
- Impacto esperado, solo con datos que el equipo pueda sostener: [...]
- Enlace desplegado y nombre del equipo: [...]
```

Fase 2 (producción), solo después de que el usuario apruebe el guion:

```text
Fase 2: producción con el guion aprobado de video/guion.md.
- Audio autorizado: [N escenas, modelo ..., con o sin efectos].
- Terminado cuando: type-check pasa, out/entrega.mp4 existe y dura 120 s o menos.
```
