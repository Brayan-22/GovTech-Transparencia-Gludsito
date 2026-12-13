# Guion del video de entrega · Llegó

Track Transparencia (MinTIC) · GovTech Hackathon 2026 · máximo 2 minutos (meta: 115 s o menos).

**Estado:** borrador para aprobar. No generar audio hasta que el equipo lo apruebe.

## Idea central

El protagonista es el comerciante informal, no la tecnología. El video responde, en este orden, lo
que mira el jurado:

| Criterio (rúbrica del reto, `docs/reto-transparencia.md`) | Peso | Dónde se responde |
|---|---|---|
| Impacto público: un apoyo se sigue de principio a fin y el comerciante sabe en qué va | 30 % | Escenas 1, 2, 4 y 5 (quién recibió qué, a quién no le ha llegado) |
| Solución técnica: cruce de las tres ciudades, duplicidades, solo agregados, datos abiertos | 25 % | Escenas 5, 6 y 7 (consulta sí o no, duplicado detenido, alertas, tablero sin nombres) y la cifra de SECOP de la escena 1 |
| Innovación: llegar al informal por canales que ya usa y abrir la información | 20 % | Escenas 4 y 7 (inscripción por chat, bitácora que cualquiera verifica) |
| Viabilidad: gama baja, pocas habilidades digitales, sin datos personales reales | 15 % | Escenas 4 y 8 (el celular que ya tiene, datos del Estado, cualquier emergencia) |
| Pitch: la historia de un comerciante | 10 % | Escenas 4 a 7 (se registra, recibe, confirma y se ve en el tablero) |

Pendiente al revisar el video: la escena 4 dice «por WhatsApp», que en `master` es una simulación
en la página; el canal que usa la API es el SMS.

Voz: la de una compañera del equipo (grabada por ella o con su clon de ElevenLabs; ver «Grabación
de la voz»), español de Colombia, trato de «usted», sereno y cercano. Conteo aproximado: 250
palabras, unos 100 s de voz. La duración real de cada escena sale del `.mp3` medido con `ffprobe`.

## Escenas

### 1. El problema · ~16 s

**Voz:**
> Después del sismo, la ayuda empezó a llegar: de las alcaldías, del Gobierno nacional, de empresas
> y donantes. Pero cada ciudad lleva su propia lista, y nadie las cruza. Unos comerciantes reciben
> dos veces. Otros, nada.

**Se ve:** tres listas (Manizales, Pereira, Cali) que caen en paralelo sin tocarse; las flechas de
ayuda llegan a algunos puntos dos veces y otros quedan grises. Al final, rótulo pequeño: «566
contratos de urgencia en las tres ciudades desde el sismo · Fuente: SECOP II, datos.gov.co,
consultado el 12-dic-2026».

**Material:** animación (Remotion). La cifra viene de `docs/hitos.md`.

### 2. La pregunta · ~5 s

**Voz:**
> Hoy nadie puede responder una pregunta sencilla: ¿a quién le llegó?

**Se ve:** la pregunta en grande sobre fondo limpio; la palabra «llegó» se resalta.

**Material:** texto animado.

### 3. La solución · ~11 s

**Voz:**
> Llegó es un registro único para las tres ciudades. Antes de entregar, cualquier entidad verifica.
> Y la ayuda solo cuenta cuando el comerciante confirma que le llegó.

**Se ve:** el logo de Llegó con la animación de la pantalla de login: se escribe «Llego» y la tilde
cae sobre la «o» justo cuando la voz dice «le llegó». Luego los tres pasos en íconos: verificar,
entregar, confirmar.

**Material:** `public/assets/login-logo.mp4`, texto animado.

### 4. El comerciante se inscribe · ~11 s

**Voz:**
> Una vendedora de Pereira se inscribe por WhatsApp, desde el celular que ya tiene, sin instalar
> nada. Un funcionario valida su cédula con la Registraduría.

**Se ve:** mockup de celular con el simulador de WhatsApp: «escribiendo…», mensajes de inscripción;
luego un corte corto a la vista de funcionarios con la cédula «vigente».

**Material:** `public/assets/whatsapp-inscripcion.mp4`, `public/assets/funcionario-verifica.mp4`.

### 5. Entrega con código LLEGÓ · ~15 s

**Voz:**
> Cuando una fundación va a entregarle un apoyo, consulta su cédula. El sistema solo responde sí o
> no: ¿ya tiene este apoyo? Al recibirlo, ella dicta su código LLEGÓ, y la entrega queda confirmada.

**Se ve:** vista «Fuente de apoyo» en el celular: consulta → respuesta «no tiene este apoyo» →
registrar entrega → teclado con el código de 4 dígitos → «Confirmada». Resaltar el «sí o no».

**Material:** `public/assets/fuente-entrega.mp4`.

### 6. Duplicado detenido · ~7 s

**Voz:**
> Si otra entidad intenta entregarle lo mismo, Llegó lo detiene antes de que pase.

**Se ve:** otra fuente consulta la misma cédula → aviso «ya tiene un apoyo de este tipo». Un sello
rojo discreto: «Duplicado evitado».

**Material:** `public/assets/duplicado.mp4`.

### 7. Funcionarios y ciudadanía · ~20 s

**Voz:**
> Los funcionarios ven a quién no le ha llegado nada, comuna por comuna, y las alertas: una cédula de
> una persona fallecida, o una fuente con entregas que nadie confirma. La ciudadanía ve todo en
> cifras, sin un solo nombre. Y nadie puede cambiar ni borrar una entrega a escondidas: cada paso
> queda guardado con un sello que delata cualquier cambio.

**Se ve:** tres planos cortos:
1. Vista de funcionarios: lista «sin apoyo» y pestaña de anomalías (caso de la cédula fallecida y de
   la fundación con 0 % confirmado).
2. Portada pública: tablero agregado por ciudad y fuente.
3. Bitácora: botón «simular que alguien cambia una entrega vieja» → la cadena se rompe en ese acto
   y aparece el aviso. Rótulo pequeño abajo, para el jurado técnico: «Cada paso se encadena y se
   sella en la red de Bitcoin (OpenTimestamps)». La voz no dice «blockchain» ni «Bitcoin».

**Material:** `public/assets/funcionario-sin-apoyo.mp4`, `public/assets/anomalias.mp4`,
`public/assets/tablero-publico.mp4`, `public/assets/bitacora-alterada.mp4`.

### 8. Viabilidad e impacto · ~17 s

**Voz:**
> Llegó no reemplaza los sistemas de las entidades: se conecta con datos que el Estado ya tiene, como
> la Registraduría, el SECOP y el DANE. No publica datos personales y sirve para cualquier
> emergencia, no solo para este sismo.

**Se ve:** diagrama simple: Registraduría, SECOP II y DANE entrando a Llegó; a la salida, «solo
cifras agregadas». Luego la pestaña «Programas» con el sismo y otra emergencia de ejemplo.

**Material:** animación y `public/assets/programas.mp4`.

### 9. Cierre · ~8 s

**Voz:**
> Llegó. Para que la ayuda llegue una sola vez, y a quien le toca.

**Se ve:** logo de Llegó, enlace desplegado grande y legible, nombre del equipo, «GovTech Hackathon
2026 · Track Transparencia · MinTIC». Sostener 2 s sin voz al final.

**Material:** logo (SVG de `prototipo/front/index.html`), enlace y nombre del equipo (ver
pendientes).

## Tiempos

| Escena | Voz estimada |
|---|---|
| 1. El problema | 16 s |
| 2. La pregunta | 5 s |
| 3. La solución | 11 s |
| 4. Inscripción | 11 s |
| 5. Entrega con código | 15 s |
| 6. Duplicado | 7 s |
| 7. Funcionarios y ciudadanía | 20 s |
| 8. Viabilidad e impacto | 17 s |
| 9. Cierre | 8 s |
| **Total** | **~110 s** (más pausas y transiciones; si pasa de 115 s, recortar la escena 7 o la 8) |

## Material que debe grabar el equipo

Grabaciones de pantalla del prototipo desplegado, en ancho de celular (unos 390 px), con datos
ficticios, sin el puntero sobre datos y de 5 a 15 s cada una. Guardarlas en `video/public/assets/`.

| Archivo | Qué grabar |
|---|---|
| `login-logo.mp4` | Pantalla de login: la animación «la tilde llega» completa (clic en el logo la repite) |
| `whatsapp-inscripcion.mp4` | Vista comerciante: escribir «hola» y seguir la inscripción |
| `funcionario-verifica.mp4` | Vista funcionarios: verificación de la cédula (vigente) |
| `fuente-entrega.mp4` | Vista fuente de apoyo: consultar, entregar y confirmar con el código |
| `duplicado.mp4` | Otra fuente consulta la misma cédula y sale el aviso de duplicado |
| `funcionario-sin-apoyo.mp4` | Lista de quienes siguen sin apoyo |
| `anomalias.mp4` | Pestaña Anomalías con el caso dorado |
| `tablero-publico.mp4` | Portada pública: tablero por ciudad y fuente |
| `bitacora-alterada.mp4` | «Simular que alguien cambia una entrega vieja» y la cadena rota |
| `programas.mp4` | Pestaña Programas con el sismo y otra emergencia |

## Reglas que cumple este guion

- Sin nombres, cédulas, teléfonos ni direcciones reales: la vendedora no tiene nombre y todo lo que
  sale en pantalla es del prototipo, con datos ficticios.
- La única cifra (566 contratos de urgencia) viene de `docs/hitos.md`, con su fuente en pantalla.
- No se prometen resultados: no hay cifras de impacto porque el equipo no tiene datos que las
  sostengan.

## Grabación de la voz

La narración es la voz de una compañera del equipo, con su autorización. Hay dos caminos; los dos
terminan en `video/public/audio/scene_01.mp3` a `scene_09.mp3`, y el resto de la producción no cambia.

**A. Ella lee el guion (recomendado si puede grabar esta noche o mañana temprano).** Suena más
natural, no gasta créditos y no depende de que el clon se parezca.

- Un archivo por escena, con el número de la escena en el nombre (`scene_01.mp3`, ...). Solo el
  texto de **Voz** de cada escena, sin leer los títulos.
- Medio segundo de silencio al inicio y al final de cada archivo; si se equivoca, repetir la frase
  completa y seguir (después se recorta).
- Las condiciones de grabación son las de `video/clon-de-voz.md` (cuarto sin eco, misma distancia al
  micrófono, sin filtros, WAV o MP3 de buena calidad).
- Ritmo sereno pero ágil: el total debe quedar cerca de 100 s. Si se pasa, se recorta texto, no se
  acelera la voz más de 1,1x.

**B. Clon de su voz en ElevenLabs (si no va a estar disponible para regrabar).** Permite cambiar el
texto sin volver a llamarla. Seguir `video/clon-de-voz.md`: ella graba la muestra de 1 a 2 minutos,
se crea el clon en la web de ElevenLabs y luego el `video-director` genera las 9 escenas con esa voz
(gasta créditos; se autoriza por tanda).

En los dos casos: las grabaciones de voz son datos personales de quien las presta. La muestra para el
clon no se sube al repo público, y ella puede pedir que se borre el clon al terminar el hackathon.

## Pendientes antes de producir

1. **Nombre del equipo** para el cierre.
2. **Enlace desplegado** definitivo (`llegó.com` o el de CloudFront).
3. **Voz**: camino A (ella lee) o B (clon). Con A, el equipo deja los 9 `.mp3` en
   `video/public/audio/`; con B, falta el nombre del clon en ElevenLabs.
4. **Estilo visual**: `video/CLAUDE.md` pide fondo claro institucional, pero la marca de Llegó es
   verde azulado oscuro. Decidir si el video usa la paleta de Llegó (y grabar el prototipo en el
   mismo tema) o la paleta clara de la prueba.
5. **Audio autorizado** para la fase 2: solo si se elige el clon (9 escenas, modelo económico para
   iterar).
