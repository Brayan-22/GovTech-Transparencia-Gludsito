# Guion del video de entrega · Llegó

Track Transparencia (MinTIC) · GovTech Hackathon 2026 · la página del reto pide idealmente 1 a 1,5 min
(máximo 2). Meta de este guion: **~92 s de voz, ~225 palabras**; máximo absoluto 120 s.

**Estado:** borrador para aprobar (fase 1). No se ha generado audio.

## Idea central

El protagonista es **Rosa**, una vendedora de arepas de Pereira (nombre y datos ficticios), no la
tecnología. Su recorrido es el hilo del Pitch: se inscribe, la entrega queda confirmada, consulta su
estado (ESTADO), usa la guía de la plata (PLATA) y se ve reflejada en el tablero público.

| Criterio (rúbrica oficial, `docs/reto-transparencia.md`) | Peso | Qué mira el jurado (texto de la rúbrica) | Dónde se responde |
|---|---|---|---|
| Impacto público | 30 % | «Un apoyo se puede seguir de principio a fin y un comerciante informal, hoy por fuera de los registros, queda identificado y sabe en qué va su solicitud» | Esc. 1 (problema), 3 (queda identificada), 4 (entrega confirmada), 5 (ESTADO: sabe en qué va) |
| Solución técnica | 25 % | «Cruza fuentes de las tres ciudades, detecta duplicidades y publica solo información agregada o anonimizada. Usa datos abiertos de datos.gov.co y cifras del DANE» | Esc. 2 (registro único), 4 (duplicado detenido), 6 (alertas, tablero agregado, sello), 7 (datos.gov.co y DANE); rótulo SECOP en esc. 1 |
| Innovación | 20 % | «Llegar al informal por canales que ya usa, como WhatsApp, y abrir la información a la ciudadanía» | Esc. 3 (WhatsApp y SMS reales), 5 (guía PLATA con IA por chat), 6 (tablero y bitácora verificable por cualquiera) |
| Viabilidad | 15 % | «Funciona en celulares de gama baja y con conectividad limitada, es fácil para personas con pocas habilidades digitales y no usa ningún dato personal real» | Esc. 3 (SMS sin internet), 7 (celular que ya tienen, sin instalar), rótulos «datos ficticios» |
| Pitch | 10 % | «Cuenta la historia de un comerciante: se registra, recibe el apoyo, consulta su estado, y la ciudadanía lo ve reflejado en el tablero público» | Esc. 3 a 6, con Rosa como hilo |

## Voz

Locución con ElevenLabs, `voice_id` **`aaHazWoK3mKbTTLZFgIE`** (indicado por el usuario). Español de
Colombia, sereno y cercano, trato de «usted» con quien mira. Un `.mp3` por escena
(`scene_01.mp3` a `scene_08.mp3`).

Propuesta (no aplicada): modelo `eleven_flash_v2_5` para iterar y, si el usuario lo pide, un modelo de
mayor calidad solo para la versión final; estabilidad media-alta (~0,5-0,6) para un tono parejo. Se
confirma al aprobar la tanda; el costo es de unos 1.200 caracteres por pasada completa.
Pronunciación: la URL se escribe en el texto de voz como «doble ve, doble ve, doble ve, punto, llegó,
punto, com» (o se omite de la voz y queda solo en pantalla; decidir al probar).

## Escenas

Conteo de palabras con `wc -w` sobre el texto de voz; segundos a ~2,45 palabras/s. La duración real
sale del `.mp3` medido con `ffprobe`.

### 1. El problema y la pregunta · 33 palabras · ~13,5 s

**Voz:**
> Después del sismo, la ayuda empezó a llegar a Manizales, Pereira y Cali. Pero cada ciudad lleva su
> lista y nadie las cruza: unos reciben dos veces, otros nada. ¿A quién le llegó?

**Se ve:** tres listas (Manizales, Pereira, Cali) que caen en paralelo sin tocarse; flechas de ayuda
que llegan dos veces a algunos puntos y dejan otros en gris. Rótulo pequeño sin voz: «566 contratos de
urgencia manifiesta en Cali, Pereira y Manizales desde el 10-ago-2026 · $260,7 mil millones · Fuente:
SECOP II, datos.gov.co, consultado el 12-dic-2026» (`docs/hitos.md`). En la última frase, pantalla
limpia con «Llego» sin tilde: **la tilde llega con «llegó»** (ver «Animación del logo», momento A).

**Material:** animación Remotion.

### 2. La solución · 13,5 s (versión final)

**Voz:**
> Llegó es un registro único de las tres ciudades. Se verifica antes de entregar, y la ayuda cuenta
> cuando el comerciante confirma que le llegó. No reemplaza a nadie: une lo que ya hacen las
> alcaldías, la nación y los donantes.

**Se ve:** logo pequeño, tarjeta «Registro único» con las tres ciudades, tres pasos (verificar, entregar,
confirmar, con «Le llegó») y una barra «No reemplaza a nadie: une lo que ya hacen» con las fuentes
Alcaldías, Nación y Donantes.

### 3. Rosa se inscribe · 34 palabras · ~14 s

**Voz:**
> Rosa vende arepas en Pereira. Escribe HOLA por WhatsApp y el chat le pregunta una cosa a la vez.
> Y donde hay poca señal o no hay internet, también puede inscribirse por mensaje de texto.

**Se ve:** mockup de celular con el chat real de WhatsApp (+57 311 5950596): HOLA → aviso de prototipo
y autorización (Ley 1581, «1. Sí, autorizo») → cédula → nombre → ciudad (1 Manizales, 2 Pereira,
3 Cali) → qué vende → qué le pasó → «✅ Listo, Rosa… seguimiento LG-XXXX» y el menú numerado. Corte a
un celular básico con SMS (+57 304 673 7700) y el mismo registro en 3 mensajes, con el rótulo
«SMS: para zonas con poca señal o sin internet». Datos ficticios en pantalla.

**Material:** captura nueva del chat real de WhatsApp; captura del SMS; `public/assets/whatsapp-inscripcion.mp4`
solo como respaldo (era un simulador).

### 4. Duplicado detenido y entrega confirmada · 14,9 s (versión final)

**Voz:**
> Antes de entregarle un apoyo, la entidad consulta: sí o no, ¿ya lo tiene? Si otra intenta
> repetirlo, Llegó lo detiene. Rosa dicta su código de cuatro dígitos y la entrega queda confirmada.
> La entidad nunca ve la lista completa: solo la respuesta que necesita.

**Se ve:** vista «Fuente de apoyo» (consulta sí/no y duplicado detenido), chat con el código y la
constancia; última frase en pantalla: «Solo ve la respuesta que necesita, nunca la lista completa».

**Material:** `public/assets/fuente-entrega.mp4`, `public/assets/duplicado.mp4`; chat dibujado en Remotion.

### 5. ESTADO y PLATA · 33 palabras · ~13,5 s

**Voz:**
> Con ESTADO, Rosa ve en qué va su apoyo. Con PLATA, recibe una guía: las cifras salen de reglas fijas
> y la inteligencia artificial solo las explica. Es una guía, no una asesoría.

**Se ve:** chat de WhatsApp: «ESTADO» → «Apoyos: 1. Confirmados: 1…»; luego «PLATA» → reparto de
ejemplo (mercancía, colchón, deudas, casa) con el aviso «es una guía, no una asesoría». Rótulo breve:
«Reglas fijas calculan; la IA explica; si la IA falla, responden las reglas».

**Material:** capturas nuevas del chat real (ESTADO y PLATA) y de la guía en la web.

### 6. Funcionarios, tablero y sello · 29 palabras · ~12 s

**Voz:**
> Los funcionarios ven dónde falta que llegue, y las alertas. La ciudadanía ve el tablero, solo
> cifras, y ahí queda contada Rosa. Cada acto queda sellado: cualquiera lo verifica.

**Se ve:** cuatro planos cortos: (1) geovisor por sectores, círculos agregados, nunca personas
(«ubicación aproximada»); (2) pestaña Anomalías con alertas; (3) tablero público por ciudad y fuente,
con el conteo de Rosa sumándose; (4) bitácora: «Verificar en mi navegador» y, de ser claro, la cadena
rota al simular un cambio. Rótulo: «Cada acto se encadena por hash y se sella con OpenTimestamps
(Bitcoin)». La voz no dice «blockchain».

**Material:** `public/assets/funcionario-sin-apoyo.mp4`, `anomalias.mp4`, `tablero-publico.mp4`,
`bitacora-alterada.mp4`; captura nueva del geovisor.

### 6b. Sigue un apoyo · 12,3 s (agregada en la fase 2)

**Voz** (`public/audio/v2/scene_06b.mp3`, misma voz y modelo `eleven_flash_v2_5`):
> Y cualquier persona puede seguir un apoyo con su código, paso a paso: inscrito, verificado, cruzado,
> entregado, confirmado y sellado. Cada paso deja una huella que se comprueba en el navegador.

**Se ve:** celular con la constancia de ejemplo («Sigue un apoyo»); a la derecha, los seis pasos que
aparecen cuando la voz los nombra; al final, «Cada paso deja una huella que se comprueba en el navegador».

**Material:** `public/assets/sigue-apoyo.mp4` (grabado del sitio desplegado).

### 6c. Descarga los datos · 6,7 s (agregada en la fase 2)

**Voz** (`public/audio/v2/scene_06c.mp3`): el texto de pronunciación va escrito para el TTS; en pantalla dice «CSV y JSON».
> Y los datos son abiertos: el tablero y la bitácora se descargan en ce, ese, uve y yéison, sin nombres
> ni cédulas.

**Se ve:** celular con la sección «Descarga los datos»; frases: «Los datos son abiertos», «Tablero y
bitácora», «Descarga en CSV y JSON», «Sin nombres ni cédulas».

**Material:** `public/assets/descargas.mp4`.

### 7. Viabilidad · 15,2 s (versión final)

**Voz:** (en el TTS: «datos punto gov punto co»)
> Funciona en el celular que ya tienen, por chat, sin instalar nada. Usa datos abiertos de datos.gov.co
> y cifras del DANE. Una pregunta a la vez, opciones con números y lectura en voz alta para quien la
> necesite.

**Se ve:** chat de una pregunta a la vez con opciones numeradas; rótulos de fuente (SECOP II / datos.gov.co
y DANE con sus tres cifras de informalidad); al final, el panel de accesibilidad con lectura en voz alta.

**Material:** chat dibujado en Remotion, `public/assets/accesibilidad.mp4`.

### 8. Cierre · 7,9 s de voz + ~3 s de sostén (versión final)

**Voz:**
> Llegó: para que la ayuda llegue una vez, y a quien le toca. Llegó funciona hoy, con datos de prueba, y
> sirve para cualquier emergencia. Pruébelo usted mismo.

**Se ve:** logo con la tilde (aterriza en el primer «Llegó:»), la frase, **www.llegó.com**, WhatsApp
+57 311 5950596, SMS +57 304 673 7700, «Equipo Gludcito Rebirth» destacado, el repositorio
github.com/Brayan-22/GovTech-Transparencia-Gludsito y el pie «GovTech Hackathon 2026 · Track
Transparencia · MinTIC · Prototipo con datos ficticios».

## Tiempos (versión final, medidos con ffprobe)

Voz: 10,87 + 13,51 + 10,53 + 14,94 + 11,70 + 10,76 + 12,30 + 6,69 + 15,18 + 7,89 s = 114,4 s; con pausas de ~0,4 s y
el sostén del cierre, el video final dura ~123,6 s. (La tabla de abajo es la del borrador original.)


| Escena | Palabras | Voz estimada |
|---|---|---|
| 1. Problema y pregunta | 33 | 13,5 s |
| 2. Solución | 25 | 10 s |
| 3. Rosa se inscribe | 34 | 14 s |
| 4. Duplicado y entrega | 33 | 13,5 s |
| 5. ESTADO y PLATA | 33 | 13,5 s |
| 6. Funcionarios, tablero, sello | 29 | 12 s |
| 7. Viabilidad | 22 | 9 s |
| 8. Cierre | 16 | 7 s |
| **Total** | **225** | **~92,5 s de voz** (+ ~2 s de cierre y pausas: ~95 s en pantalla; si pasa de 100 s, recortar la escena 6 o 7) |

## Animación del logo: «la tilde que llega»

Metáfora del producto: la ayuda llegó. Se construye vectorial en Remotion a partir de
`video/src/entrega/Marca.tsx`; el `login-logo.mp4` solo sirve de referencia de ritmo. Referencia real
en la página (`prototipo/front/index.html`, línea ~69): la tilde cae 0,9 em con giro de -8° en 0,62 s
con curva `cubic-bezier(.34,1.56,.64,1)` (rebote), tras 0,95 s de espera; la «o» se aplasta un poco al
recibirla (`lm-hit`) y la tilde destella.

**Momentos**
- **A. Escena 1, final** (pregunta «¿A quién le llegó?»): pantalla limpia con la palabra «Llego» sin
  tilde. La tilde aterriza en la sílaba «gó» de «llegó» de la voz (ver sincronía).
- **B. Escena 8, cierre**: el logo aparece con «Llego», la tilde llega sobre «Llegó:» (primera palabra
  de la voz), y luego sube el link. Es el mismo gesto, ahora como respuesta («¿a quién le llegó? A
  quien le toca»).
- En la escena 2 el logo ya aparece completo (sin repetir la animación).

**Construcción (`LogoTilde.tsx`, nuevo componente a partir de `Marca.tsx`)**
- Palabra: «Lleg**o**» con la «o» sin tilde (usar «Llego» con `fontFamily: DISP`, peso 900,
  `letterSpacing: -0.035em`, `skewX(-9deg)`), isotipo a la izquierda como en `Marca`.
- Tilde: elemento aparte (SVG con un trazo corto inclinado, o el carácter «´» tomado de la misma
  fuente), posicionado con `position: absolute` sobre la «o» dentro de un `span` `inline-block`
  de esa letra, heredando el `skewX(-9deg)`. **El offset (left/top) hay que ajustarlo contra el render
  real con `remotion still`**, porque la tilde debe quedar donde va la de «ó» en Archivo 900 con ese
  sesgo (en la página: `left: .1em; top: -.02em; width/height: .42em`; punto de partida).
- Color: la tilde en `C.resalte` (`#52e0b4`) mientras viaja y destella; al asentarse pasa a
  `C.profundo` (`#064b4b`) en ~8 frames, igual que la palabra, para que el logo final quede en la
  marca. Si `C.resalte` contrasta poco sobre `C.fondo`, dejarla en `C.acento` (`#006e66`) con el
  destello en `C.resalte`.
- Isotipo: aparece primero con escala 0,7 → 1 en 8 frames (como `lm-sym`) y la palabra letra por letra
  (retraso de 2 frames por letra, subida de 0,28 em).

**Trayectoria y tiempos (30 fps)**
- Entrada: arriba y ligeramente a la derecha de la «o» (≈ +0,9 em en Y, +0,25 em en X), rotación -8°,
  opacidad 0.
- Vuelo: 18 frames (0,6 s) con `spring({ damping: 9, stiffness: 140, mass: 0.8 })` (rebota una vez y se
  asienta), o `Easing.bezier(.34, 1.56, .64, 1)` si se prefiere interpolar.
- Golpe: en el frame de contacto, la «o» se aplasta `scale(1.06, 0.94)` y vuelve en 8 frames; la
  tilde da un rebote de ~0,05 em.
- Destello: halo `drop-shadow(0 0 0.12em C.resalte)` que baja a 0 en 15 frames; opcional, 6 destellos
  de 2 px alrededor de la «o» (partículas muy discretas, tono sobrio).
- Duración total del gesto: ~45 frames (1,5 s) desde la primera letra hasta el reposo.

**Sincronía con la voz**
- A: la tilde aterriza (frame de contacto) en el inicio de «gó» de «llegó» en «¿A quién le llegó?».
  Medir el instante con el `.mp3` real (`ffprobe` y revisión del tramo, o transcribir con tiempos) y
  poner `inicioVuelo = contacto - 12 frames` (el spring llega al primer contacto hacia el frame 12
  del vuelo). Ajustar a ±3 frames con la voz final.
- B: contacto en la primera sílaba acentuada de «Llegó:» (primera palabra de la escena 8).

**Sonido (opcional, no generar ahora):** un efecto corto (~0,3 s) de contacto suave, tipo «tic» de
sello o madera, en el frame de contacto, a 35 % de volumen; una sola vez en A y otra en B (máx. 2
efectos, regla del `video-director`). Se encarga solo con autorización de créditos.

## Material nuevo que debe grabar el equipo

Grabaciones de pantalla del despliegue (https://www.llegó.com) en ancho de celular (~390 px), con
datos ficticios, de 5 a 15 s cada una, guardadas en `video/public/assets/`.

| Archivo sugerido | Qué grabar |
|---|---|
| `wa-inscripcion-real.mp4` | Chat real de WhatsApp (+57 311 5950596): HOLA, datos de ejemplo, qué vende, «Listo. Seguimiento LG-XXXX» |
| `sms-inscripcion.png` | Captura del SMS (+57 304 673 7700) con el primer mensaje y el seguimiento |
| `wa-codigo-estado.mp4` | Llega el código de 4 dígitos, se confirma y se escribe ESTADO |
| `wa-plata.mp4` | Chat real con PLATA: monto de ejemplo, reparto y aviso «guía, no asesoría» |
| `guia-plata-web.png` | La guía de la plata en la página |
| `geovisor.mp4` | Geovisor con la capa «Siguen esperando», solo círculos por sector |
| `bitacora-verificar.mp4` | Bitácora: «Verificar en mi navegador» y el sello |
| `accesibilidad.mp4` | Panel de accesibilidad: letra grande, contraste, lectura en voz alta |

Se reutilizan: `fuente-entrega.mp4`, `duplicado.mp4`, `funcionario-sin-apoyo.mp4`, `anomalias.mp4`,
`tablero-publico.mp4`, `bitacora-alterada.mp4`, `programas.mp4`. Se descarta `login-logo.mp4` como
material final (la animación se rehace en Remotion).

## Reglas que cumple este guion

- Sin datos personales reales: Rosa es un personaje ficticio; cédula, nombre y teléfonos de ejemplo,
  claramente ficticios, en las capturas. Solo se muestran los números de la línea de Llegó.
- Cifras solo de `docs/hitos.md`, con fuente en pantalla (SECOP II y DANE). No hay cifras de impacto.
- La IA no decide montos ni es asesoría: las reglas fijas (`finanzas.js`) calculan, la IA (`asesor.js`)
  explica, y siempre sale el aviso.
- El geovisor se muestra como agregado por sector, con ubicación aproximada.

## Pendientes y dudas

1. **Nombre del equipo** para el cierre (sin confirmar).
2. **Pronunciación y uso de la URL** en la voz (ver «Voz»).
3. **Verificación pendiente en producción** antes de grabar: que el WhatsApp real responda ESTADO,
   PLATA y el código (según `CLAUDE.md` raíz, falta la prueba de punta a punta y los secretos del
   despliegue); si no, grabar con lo que sí funcione y ajustar la escena 5.
4. **Sello de Bitcoin**: `docs/hitos.md` dice que el primer sello quedó «pendiente en Bitcoin»; el
   rótulo dice «se sella con OpenTimestamps» sin afirmar confirmación en bloque.
5. **Estilo visual**: paleta clara de Llegó (`tema.ts`) con el mockup de celular; confirmar.
6. **Autorización de créditos** para la fase 2: 8 escenas, modelo propuesto arriba.

## Actualización v3 (13-dic, 12:10)

**Escena nueva 6d «Reportar irregularidades»** (después de 6c «Descarga los datos», antes de Viabilidad), 19,4 s,
voz `aaHazWoK3mKbTTLZFgIE`, `eleven_flash_v2_5`, archivo `public/audio/v2/scene_06d.mp3`:

> ¿Algo no cuadra? Cualquier persona puede reportar una irregularidad, sin registrarse y sin dar su nombre: me cobraron por un apoyo, dicen que me entregaron y no me llegó, o una colecta que parece falsa. El reporte recibe un código para seguirlo, y la alcaldía lo ve en su tablero, agrupado por sector, junto a las alertas de entregas dobles.

Se ve: celular con la portada real (sección «¿Te mostraron un comprobante o viste algo raro?», formulario «Reportar algo raro» con la categoría «Me cobraron por un apoyo» elegida, sin enviar) y, desde «El reporte recibe un código», la vista Funcionarios (alertas de duplicidad e irregularidades). Frases de apoyo sincronizadas con la voz. Capturas: `reportes-portada.mp4`, `funcionarios-reportes.mp4`. Grabado también, sin usar en el corte: `prueba-trampas.mp4` («Ponlo a prueba»).

**Cierre (escena 8)**: se añade el código QR de `https://wa.me/573115950596?text=HOLA` (verde oscuro sobre blanco, corrección Q, margen de 4 módulos, 290 px) junto a la tarjeta de WhatsApp, con el rótulo «Escanea y escribe HOLA». Sostén final de unos 10 s. El QR suelto, en 1024 px y fondo blanco: `out/qr-whatsapp.png`.

Duración total del corte v3: unos 147 s (`out/entrega-v3.mp4`).
