# Llegó · sistema visual del prototipo

Guía corta de las decisiones de diseño de `index.html` y `app.js`. Sirve para que un cambio nuevo se
parezca a lo que ya hay. No hay build: los tokens son variables CSS en `:root`.

## Quién lo usa y dónde

- **Comerciante y vendedor informal**: celular de gama baja, poca señal, poca costumbre digital.
  Lee de pie, en la calle. Texto base de 18 px, botones de 44 px o más, nada de gestos ocultos.
- **Fuente de apoyo** (alcaldía, fundación, donante): en el punto de entrega, con fila. Necesita una
  respuesta que se entienda en un segundo: puede recibir o no.
- **Funcionario**: escritorio o portátil, revisa colas y decide.
- **Ciudadanía y jurado**: leen la portada; quieren saber si está llegando y de dónde sale cada cifra.

Dos modos: la **portada** es para leer (titulares que dicen el hallazgo, cifras con su fuente,
secciones navegables); las **vistas por perfil** son para operar (la tarea arriba, estados claros,
controles estándar).

## Marca

- Nombre «Llegó», símbolo de dos hojas con punto central y palabra en Archivo 900 inclinada −9°.
  En el login, «la tilde llega»: se escribe «Llego» y la tilde (un SVG propio, no el glifo «ó»)
  cae sobre la «o» con un rebote y un destello en `--sun`. Si cambia la fuente, el peso o la
  inclinación de `.word`, hay que reajustar la posición de `.tilde` (en `em`).
- Motivos propios, usados una sola vez cada uno: el **toldo** (borde ondulado bajo el titular de la
  portada), el **cuadro por comercio** (cada cuadro es un negocio inscrito) y la **constancia** con
  muescas de recibo. No repetirlos como adorno en otras partes.

## Color

Verde azulado de la marca, en claro y oscuro con `light-dark()`. Cada color tiene un trabajo:

| Token | Uso |
|---|---|
| `--deep`, `--on`, `--onm` | Bandas de marca: titular de la portada, pie y **cabecera de las vistas de trabajo**. |
| `--sun` (menta) | Solo «confirmado / llegó» en datos, la acción pública principal sobre `--deep` y lo nuevo. |
| `--sun2` | «Recibió, falta confirmar». |
| `--btn`, `--btnh` | Botón primario y la cifra destacada de un tablero (`.kpis .hl`). |
| `--acc` | Enlaces, iconos y foco sobre fondo claro. |
| `--ok`, `--warn`, `--bad` (+ `bg`) | Estados: puede recibir / revisar / no entregar. Los pendientes de las pestañas van en ámbar. |
| `--wait` (ocre) | «Esperando / falta»: la parte de una barra `.stack3`, del mapa y de la leyenda que aún no recibió, y los cuadros en espera del titular (`#ffb38c` al 55 % sobre el verde). Sin texto encima. |
| `--track` | Fondo neutro de las barras de avance que no significan «falta» (`.erow`, `.srow`) y de las etiquetas de paso. |
| `--warm` | «Todavía no puede vender» y «sin donante». |
| `--bg`, `--soft`, `--line`, `--ink`, `--muted` | Superficies y texto. |

Reglas:

- El menta dice «llegó», el ocre dice «falta»: nunca al revés, y el neutro (`--track`) no se usa para «esperando».
- El menta no se usa para resaltar una cifra cualquiera: si no significa «confirmado», va en neutro.
- La cabecera clara es la página pública; la cabecera verde profundo es un perfil de trabajo.
- Texto sobre un color de estado usa `var(--bg)` (no `#fff`): así cumple contraste en ambos temas.
- Contraste mínimo AA (4,5:1 texto, 3:1 texto grande). Revisar siempre los dos temas.

## Tipografía

- **Archivo** (títulos y cifras): solo pesos 700 a 900 y ancho 100 % a 125 %. El enlace de Google
  Fonts pide exactamente ese rango; usar un peso menor obliga a ampliar la petición.
- **Public Sans** (texto): 400, 600 y 700.
- Base 18 px / 1,6. Texto secundario 15 o 16 px; nada por debajo de 13 px.
- Títulos con `text-wrap: balance`; los `h2` de sección dicen el hallazgo, no el tema.
- Cifras con `font-variant-numeric: tabular-nums`.
- Sin etiqueta sobre el título: el contexto va en una línea debajo (`.ctx`, `.prog`).

## Forma y espacio

- Radios en tres pasos: `--rl` 22 px (paneles, diálogos, resultados), `--r` 16 px (tarjetas y cifras),
  `--rs` 12 px (campos, notas, botones de opción). Píldora (`99px`) para botones y pestañas. El
  simulador de chat conserva sus propios radios porque imita a WhatsApp.
- Bandas de sección alternan `--bg` y `--soft`; ancho máximo 1240 px.
- Sombra solo en lo que flota: teléfono, recorrido, aviso.

## Componentes y estados

- **Cabecera**: en la portada, logo + secciones + «Elegir perfil». Bajo 1840 px las secciones van en
  una fila que se desliza; en celular esa fila queda fija y la del logo se va al bajar. En un perfil,
  el botón dice la vista actual en celular («Funcionarios ▾») y «Cambiar de vista» en escritorio.
- **Resultado de la consulta** (`.result`): icono, color y primeras palabras dicen lo mismo
  («Sí, ya tiene…: no entregar», «No tiene…: puede recibir», «Revisa la cédula física»): conserva
  el sí o no y termina con la acción. Nunca muestra de quién ni cuándo.
- **Cifras** (`.kpis`, `.big3`, `.promise`): en celular, dos columnas o filas compactas; no deben
  empujar la tarea fuera de la primera pantalla.
- **Pestañas de funcionarios** (`.subnav`): se deslizan; el borde derecho se desvanece para avisar
  que hay más.
- **Listas largas** (bitácora): caja con desplazamiento propio y foco de teclado.
- **Foco**: contorno de 3 px en `--acc` sobre claro y en `--sun` sobre `--deep`.
- **Movimiento**: mínimo; todo se apaga con `prefers-reduced-motion`. La animación del logo usa solo
  transform y opacidad; el giro del símbolo hacia el cursor no corre en táctil ni en equipos modestos.

## Entrada y recorrido guiado

- La primera visita muestra una barra fija abajo (`.guia`), no una ventana que tape el contenido: una
  frase, «Empezar el recorrido» y «Ahora no». Nunca bloquea la página ni pide datos.
- Cada paso dice, con palabras sencillas, qué hacer y dónde («Toca «Hola» en el chat…»), lleva a la
  pantalla correcta y resalta el lugar con un borde menta (`.foco`).
- «Siguiente» y «Atrás» siempre están: quien solo quiere mirar puede avanzar sin hacer el paso. Si lo
  hace, el paso se marca «Hecho».
- La franja de arriba de la barra muestra los 7 pasos: el actual y los ya hechos.
- Al terminar, la barra resume qué es Llegó en una frase e invita a «Ponlo a prueba».

## Hacer y no hacer

Sección con el formato de los `DESIGN.md` de VoltAgent/awesome-design-md (reglas cortas que un agente
puede seguir). El contenido es de Llegó.

**Hacer**

- Una sola cifra grande por pantalla, con su meta al lado («61 % … Meta: 100 %»).
- Jerarquía con cambio de superficie (`--bg`, `--okbg`, `--badbg`) y no con sombras.
- El acento menta (`--sun`) solo para la acción principal y el avance; verde y rojo solo para estado.
- Todo estado lleva ícono y palabra además del color («Frenado.», «No se frenó.»).
- Junto a cada dato real de SECOP: la fuente y que una cifra no es una acusación.

**No hacer**

- No tapar el contenido con ventanas de bienvenida ni globos flotantes.
- No mostrar huellas ni códigos largos fuera de «Ver detalles».
- No usar mayúsculas con espaciado para rótulos; van en frase normal.
- No añadir un segundo color de marca ni degradados decorativos.
- No depender de la altura: todo debe leerse en 320 px de ancho y en pantallas bajas.

## Antes de dar por bueno un cambio

1. Verlo a 360 px y en escritorio, en tema claro y oscuro.
2. Ningún control por debajo de 44 px; nada se desborda a lo ancho.
3. Contraste AA en ambos temas.
4. No agregar cifras ni afirmaciones: los textos con datos salen de `core.js`, de la API o de
   `datos-reales.json`.
5. `node --check prototipo/front/app.js` y `cd prototipo/back && OTS_DESACTIVADO=1 npm test`.
