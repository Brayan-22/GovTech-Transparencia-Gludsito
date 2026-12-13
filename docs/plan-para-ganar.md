# Plan para ganar: competencia, diferenciador y mejoras

Documento de trabajo del equipo para la recta final. Revisión de la competencia hecha el
12-dic-2026 en la noche, a partir de los README públicos en GitHub (no se ejecutó código de nadie).
Cada mejora tiene una casilla de responsable: anótate antes de empezar para no pisarnos.

## 1. Lo primero: confirmar las reglas

Hay datos que no coinciden entre fuentes. **Alguien debe confirmarlos en el canal del evento.**

| Dato | Página oficial del reto | `.claude/CLAUDE.md` en `master` |
|---|---|---|
| Criterios | Impacto 30 %, solución técnica 25 %, innovación 20 %, viabilidad 15 %, pitch 10 % | Pertinencia 30 %, viabilidad 25 %, impacto 25 %, ejecución 20 % |
| Video | De 1 a 1,5 minutos | Máximo 2 minutos |
| Cierre | No aparece en la página del reto | Dom 13-dic, 1:00 p. m. (`docs/reto-transparencia.md` decía 9:50 a. m.) |

Fuente oficial: https://hack.usecroma.com/retos/apoyos-que-se-pueden-seguir (versión en texto:
añadir `/md` al final). Este plan usa los criterios de la página oficial.

Lo que mira el jurado, según la página oficial:

- **Impacto (30 %):** que un apoyo se pueda seguir de principio a fin y que un comerciante informal,
  hoy por fuera de los registros, quede identificado y sepa en qué va su solicitud.
- **Solución técnica (25 %):** cruza fuentes de las tres ciudades, detecta duplicidades, publica solo
  agregados y usa datos.gov.co y el DANE.
- **Innovación (20 %):** llegar al informal por canales que ya usa, como WhatsApp, y abrir la
  información a la ciudadanía.
- **Viabilidad (15 %):** celulares de gama baja, poca conectividad, poca habilidad digital y ningún
  dato personal real.
- **Pitch (10 %):** la historia de un comerciante que se registra, recibe, consulta su estado y lo ve
  en el tablero público.

Jurado del reto: MinTIC y Francisco Camacho (Claude Community), que valora especificación con hitos
verificables, caso dorado oculto con validador y citas a fuentes reales.

## 2. Qué tenemos hoy

| Pieza | Estado |
|---|---|
| Recorrido completo: inscripción por chat, registro único de las tres ciudades, cruce antes de entregar, entrega con código LLEGÓ, consulta, tablero público y reportes | Funciona |
| Cédula verificada en la Registraduría y NIT en el RUES vía **Croma** | Real, probado con la llave del equipo |
| Detección de anomalías: 8 detectores explicables y caso dorado sembrado (4 de 4) | Funciona |
| Cifras reales: SECOP II (566 contratos de urgencia y $17.500 millones para comerciantes desde el sismo) y DANE (informalidad por ciudad) | Reales, con enlaces |
| Analítica en **ClickHouse Cloud**: contratado en SECOP frente a confirmado en Llegó | Real, con tablas cargadas |
| Bitácora del proceso encadenada por hash y **sellada en Bitcoin** con OpenTimestamps; verificación en el navegador | Real: el calendario aceptó el sello y el cliente oficial `ots` lo valida |
| Programas configurables (no solo el sismo) | Funciona |
| Despliegue en AWS (Terraform, CloudFront y ECS) y login temporal | Hecho por el equipo |
| WhatsApp | **Simulado** en la página |
| Persistencia | En memoria: un reinicio vuelve a los datos de demo |

Detalle verificable en [`docs/hitos.md`](hitos.md) y en [`prototipo/README.md`](../prototipo/README.md).

## 3. La competencia

Se encontraron 16 repositorios públicos del evento. Los relevantes para nosotros:

### Verídia, `i-montes/govtech-backend` (mismo reto que nosotros)

API sobre Cloudflare Workers para publicar contratación y ayudas tras la emergencia, con dos
frontends (ciudadano y administración). Tiene un enlace público.

- **Fuertes:** webhook real de WhatsApp (Meta); base de datos persistente (D1); API pública con
  token, registro por correo, límites de uso y documentación interactiva (OpenAPI); identificador
  protegido con HMAC; publicación agregada con k ≥ 5; tabla de posibles duplicados; semáforo por
  beneficiario; contratos con pagos y documentos.
- **Débiles:** el frontend ciudadano todavía es la plantilla de Astro (el comerciante no tiene qué
  tocar); detectan duplicados después, no antes de entregar; no hay confirmación por parte de quien
  recibe, ni caso dorado, ni Registraduría real.

### Tres Llaves, `NeuralKaizen/tres-llaves` (reto de gasto de la emergencia)

El más completo y mejor contado de lo que vimos. Frase: «Ningún peso de la emergencia se gira sin sus
tres llaves» (cupo, datos y recibido).

- Página que cuenta **el viaje de un peso** con un pago real de la demo.
- Varias emergencias a la vez (sismo, La Mojana, Atrato).
- Factura consultada en la DIAN real vía Croma; SECOP en ClickHouse.
- Confirmación de lo recibido con código y **bitácora sellada por hash**, igual que nosotros: ese
  punto ya no nos diferencia por sí solo.

### Control Vivo, `broomva/control-vivo` (reto de gasto de la emergencia)

Muy riguroso: separa quién pide, quién aprueba y quién recibe; cadena de eventos con huella.

- Desplegado en Vercel.
- **Guía del jurado**: cada criterio del reto enlazado con una pantalla y una prueba.
- Omite los nombres de contratistas personas naturales (Ley 1581), como nosotros.

### Otros del evento

- Empleabilidad («Cuidadores de la Confianza», Alcaldía de Bogotá): Servigov, ConfIA, Cuidadores
  Play, Entrenador de Cuidadores.
- Justicia: CiudadanIA y Atalaya.
- Plantillas de la organización: `croma-labs/croma-clickhouse`, `croma-motherduck` y `croma-jev`.
- Ejemplo del Build Day de Francisco Camacho (`pachocamacho1990/build-day-govtech-renta`): spec,
  conector a Croma, ciclo que se corrige solo y **«un caso dorado que nunca vio»**.

## 4. Qué tienen ellos que nosotros no

| Quién | Qué tiene | Criterio |
|---|---|---|
| Verídia | WhatsApp real | Innovación (20 %) |
| Verídia | API abierta y documentada para veedurías y periodistas | Innovación: «abrir la información» |
| Verídia | Base de datos persistente | Solución técnica |
| Tres Llaves | Frase memorable y el viaje de un peso contado en una página | Impacto y pitch (40 %) |
| Control Vivo | Guía del jurado | Facilita calificarnos |
| Francisco (el jurado) | Pide un caso dorado oculto | Solución técnica |

Lo que **solo nosotros** tenemos:

- La cédula verificada en la Registraduría real antes de entregar (una cédula de persona fallecida no
  recibe).
- El código LLEGÓ: el apoyo solo cuenta cuando quien lo recibe confirma.
- El sello en Bitcoin que cualquiera verifica en su propio navegador, sin confiar en nosotros.
- Publicación con mínimo de 10 personas (Verídia usa 5).
- El recorrido completo del comerciante en pantalla.

## 5. El diferenciador: «Sigue tu apoyo»

El criterio que más pesa pide mostrar que **un apoyo se puede seguir de principio a fin** y que el
comerciante **sabe en qué va**. Ningún competidor muestra la vida completa de un apoyo con prueba
criptográfica. Nosotros tenemos todas las piezas, pero repartidas en pantallas distintas.

**Propuesta:** una página pública que se abre con el código de la constancia y muestra la línea de
tiempo de ese apoyo:

> Inscrito por WhatsApp → cédula verificada en la Registraduría → cruzado sin duplicados →
> entregado (qué, cuánto, dónde) → confirmado por el comerciante con su código → sellado en Bitcoin ✓

Cada paso con su huella de la bitácora y un botón «verifica que nadie lo cambió». Sirve al
comerciante, a una veeduría y es la escena central del video.

**Frase del pitch:** «Un apoyo solo cuenta como entregado cuando quien lo recibe dice que llegó, y
nadie puede borrarlo después».

## 6. Mejoras priorizadas

Anótate en la columna *Responsable* antes de empezar. Trabajen en ramas cortas desde `master`.

| # | Mejora | Criterio | Tiempo | Responsable |
|---|---|---|---|---|
| 1 | **Sigue tu apoyo** (sección 5) | Impacto y pitch (40 %) | ~1 h | |
| 2 | **WhatsApp real con Kapso** | Innovación (20 %) | ~2 h | |
| 3 | **Caso dorado oculto** y `npm run eval` | Solución técnica (25 %) | ~45 min | |
| 4 | **Prueba de gama baja** | Viabilidad (15 %) | ~30 min | |
| 5 | **Datos abiertos** descargables | Innovación | ~30 min | |
| 6 | **Guía del jurado** | Todos | ~20 min | |
| 7 | **Video y publicación** | Pitch (10 %) | ~1,5 h | |

### 1. Sigue tu apoyo

- Ruta pública, por ejemplo `#apoyo/LG-XXXX-00`, que se abre desde la constancia, desde el chat del
  comerciante y desde el tablero.
- Línea de tiempo con los pasos de la sección 5. Los datos salen de la bitácora
  (`GET /api/bitacora/eventos`) y de `GET /api/constancias/:codigo`, que ya dice en qué acto quedó la
  entrega y qué sello la cubre.
- Botón que recalcula en el navegador la huella de los actos de esa entrega y la compara con el sello.
- Sin cédulas ni nombres; solo el código de la constancia.
- **Terminado cuando:** desde la vista del comerciante se abre su apoyo y se ven los seis pasos con
  sus huellas, y la verificación sale en verde (en rojo si se usa «simular alteración»).

### 2. WhatsApp real con Kapso

- Kapso es intermediario de la API oficial de WhatsApp (Meta): llave de proyecto en `X-API-Key`,
  mensajes entrantes por webhook. Documentación: https://docs.kapso.ai/api/introduction
- Ruta nueva `POST /api/whatsapp/webhook` en el backend que reutilice la conversación que ya existe:
  inscripción, `estado`, código LLEGÓ y «no me llegó».
- Variable `KAPSO_API_KEY` en `prototipo/.env` (y su secreto en Terraform). Nunca en el repositorio.
- **Necesita:** una cuenta en Kapso y un número de prueba conectado.
- **Terminado cuando:** desde un celular real del equipo alguien se inscribe, recibe el código LLEGÓ
  de una entrega y consulta su estado.

### 3. Caso dorado oculto

- Hoy el caso dorado lo sembramos y lo conocemos. Francisco valora el caso que el sistema **nunca
  vio**.
- Generar un conjunto de evaluación aparte, con otra semilla y anomalías nuevas que el detector no
  conoce (cédulas fallecidas, nombres distintos, ráfagas, fuentes con baja confirmación).
- Comando `npm run eval` en `prototipo/back` que reporte cuántas encontró, cuántas se le escaparon y
  cuántas falsas alarmas dio.
- **Terminado cuando:** `npm run eval` imprime la tabla y queda documentada en `docs/hitos.md`.

### 4. Prueba de gama baja

- Medir con Lighthouse (modo celular, red lenta simulada) la página desplegada: peso total, tiempo
  hasta que se puede usar y accesibilidad.
- Publicar los números en el README y en la guía del jurado. El frontend ya recortó fuentes (commit
  `e62d0cb`); falta demostrarlo con cifras.
- **Terminado cuando:** hay una tabla con los números y la fecha de la medición.

### 5. Datos abiertos

- Descarga en CSV y JSON del tablero agregado (`GET /api/publico`) y de la bitácora completa, con un
  párrafo que explique cada campo y la regla de mínimo 10.
- Enlace visible en el tablero: «Descarga los datos».
- **Terminado cuando:** desde el tablero se descargan los dos archivos y abren bien en una hoja de
  cálculo.

### 6. Guía del jurado

- Convertir `docs/hitos.md` en una tabla por criterio de calificación: qué pide el jurado, qué
  pantalla lo muestra y qué prueba lo demuestra (como hizo Control Vivo).
- Enlazarla desde el README raíz y desde la descripción de la entrega.
- **Terminado cuando:** cada uno de los cinco criterios tiene al menos una pantalla y una prueba.

### 7. Video y publicación

- 1 a 1,5 minutos, el problema primero. Historia de una comerciante ficticia: se inscribe por
  WhatsApp, recibe el apoyo, confirma con su código, consulta su estado y aparece en el tablero.
  Cerrar con «Sigue tu apoyo» y la verificación en Bitcoin.
- Usar las cifras reales: 566 contratos de urgencia desde el sismo, frente a 9 en el mismo periodo
  de 2025; $17.500 millones contratados para comerciantes que hoy nadie puede comprobar si llegaron.
- Publicación en LinkedIn o X etiquetando a Croma y Colombia Tech.
- Nada de datos personales reales en capturas ni en el guion.

## 7. Lo que no haríamos ahora

- **Persistencia en base de datos:** el jurado no la ve en el video y cuesta tiempo.
- **Más funciones en la página:** ya hay muchas. En el video se muestra el recorrido, no el
  inventario.

## 8. Pendientes del repositorio

- Arreglo de una línea en `prototipo/back/src/clickhouse.js`: no forzar la base `llego` en cada
  petición (sin él, el script de carga falla al crear la base). Está sin commit; hay que integrarlo
  en `master`.
- Confirmar las reglas de la sección 1.
