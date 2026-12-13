# Llegó · prototipo navegable

Prototipo del reto «Apoyos que se pueden seguir» (track Transparencia, GovTech Hackathon 2026).
Integra el diseño de la red social Llegó del equipo con el registro único y el flujo de cuatro
perfiles de `Flujo de llegó.com`: comerciante, fuente de apoyo, funcionarios y ciudadanía.

Los datos son ficticios. La página funciona sola (el estado de la demo se guarda en `localStorage`)
y, junto con la API de `back/` (Node, sin dependencias, en memoria y sin base de datos), usa el
registro único, la bitácora sellada en Bitcoin, las cifras reales y la analítica. Al entrar pide un
usuario y una clave (ver «Acceso temporal»).

## Cómo abrirlo

Con Docker (frontend y API juntos):

```sh
cd prototipo
docker compose up --build
```

Abre http://localhost:8080. El pie de la página dice «API conectada» cuando el backend responde.
Variables opcionales: `LLEGO_PORT` (puerto local, 8080 por defecto), `FUNCIONARIOS_TOKEN` (token fijo
para scripts: `Authorization: Bearer <token>`; si existe, también firma las sesiones) y
`LLEGO_USUARIOS` (ver abajo).

## Acceso temporal

Es un acceso de demostración para el jurado, no un sistema de usuarios. Al abrir la página aparece
una pantalla de entrada antes de cualquier vista.

- Usuario por defecto: `jurado`, clave `Llego2026` (quemados en `back/src/login.js`).
- `LLEGO_USUARIOS=usuario:clave,otro:clave2` reemplaza esa lista (la clave puede llevar «:»).
- `POST /api/login` con `{"usuario", "clave"}` responde un token de sesión firmado con HMAC-SHA256
  que dura 12 horas; el frontend lo guarda en `sessionStorage` y lo manda en `Authorization: Bearer`.
  Hay un botón «Cerrar sesión» y un 401 devuelve al login.
- Máximo 10 intentos fallidos cada 15 minutos por cliente; después responde 429. El cliente se
  identifica por `cloudfront-viewer-address`, o por el último valor de `x-forwarded-for`, o por la
  IP del socket.
- Exigen sesión (o el token fijo): todo `/api/funcionarios/*`, `POST /api/consultas`,
  `POST /api/entregas` y sus `/confirmar`, `/sin-confirmar` y `/disputa`, `POST /api/bitacora/sellar`
  y `POST /api/bitacora/demo/*`. Siguen públicas: `GET /api/salud`, `/api/catalogo`, `/api/publico`,
  `/api/datos-reales`, `/api/programas`, `/api/constancias/:codigo`, las lecturas de
  `/api/bitacora*`, `POST /api/reportes` y `POST /api/login`.
- Si la página se sirve sin la API (`python3 -m http.server`), el login se valida en el navegador
  contra el usuario por defecto para que la demo estática siga funcionando.

Sin Docker:

```sh
cd prototipo/back && npm start          # API en http://localhost:3000
cd prototipo/front && python3 -m http.server 8000   # interfaz, sin API
```

Pruebas de la API: `cd prototipo/back && npm test` (Node 22 o superior, sin dependencias).

## Estructura

```
prototipo/
├── docker-compose.yml
├── front/            interfaz estática servida con nginx
│   ├── index.html    estilos y estructura
│   ├── app.js        las cuatro vistas y el chat simulado
│   ├── core.js       enlace a back/src/core.js (en Docker se copia)
│   ├── nginx.conf    sirve la interfaz y reenvía /api al backend
│   └── Dockerfile
└── back/             API en Node, sin dependencias externas
    ├── src/core.js   lógica compartida: cruce, duplicidad, agregados, privacidad
    ├── src/store.js  estado en memoria y reglas (código LLEGÓ, disputas, reportes)
    ├── src/anomalias.js detector de anomalías (compartido con el frontend)
    ├── src/croma.js  cliente de Croma: Registraduría y RUES
    ├── src/server.js rutas HTTP
    ├── test/         pruebas con node:test
    └── Dockerfile
```

`core.js` existe una sola vez, en el backend; el frontend lo usa a través del enlace o de la copia
que hace su Dockerfile.

## Cifras reales

`back/scripts/actualizar-datos.js` consulta SECOP II en datos.gov.co (API pública, sin llave) y
guarda en `back/data/datos-reales.json` los contratos de urgencia de las tres ciudades desde el
sismo, comparados con el mismo periodo de 2025, y los contratos para comerciantes con su enlace a
SECOP. Suma la informalidad del DANE (GEIH jul-sep 2026). La portada los muestra y la API los sirve
en `GET /api/datos-reales`. Para actualizarlos: `cd back && npm run datos`. Hitos y fuentes en
`docs/hitos.md`.

## Bitácora del proceso sellada en Bitcoin

`back/src/bitacora.js` registra cada acto del proceso (entrega, confirmación con código LLEGÓ,
«no me llegó», resolución de disputas, duplicados evitados, cédulas bloqueadas y programas creados)
encadenado con el anterior por su hash SHA-256. No guarda cédulas, nombres ni un código por persona.

Cada `SELLO_MINUTOS` (30 por defecto) la huella de la cadena se envía a los calendarios públicos de
OpenTimestamps, que la sellan en Bitcoin; solo viajan 32 bytes. Si alguien altera o borra un acto, la
cadena se rompe en ese punto y deja de coincidir con el sello.

- Portada, sección «Cada paso del proceso queda sellado en Bitcoin»: estado de la cadena, descarga
  del sello (`.txt`) y de la prueba (`.ots`) y verificación que recalcula todas las huellas en el
  navegador de quien mira.
- Verificación externa: subir el `.txt` y el `.ots` en https://opentimestamps.org, o con el cliente
  oficial `ots verify llego-sello-1.txt.ots`. Bitcoin confirma el sello en unas horas.
- Demo (`LLEGO_DEMO`): «simular que alguien cambia una entrega vieja» y deshacerlo.
- La constancia de cada entrega dice en qué acto quedó y si ya está sellada.

## Analítica en ClickHouse Cloud

`back/src/clickhouse.js` envía cada consulta, entrega, confirmación, disputa, duplicado evitado y
reporte como un evento a ClickHouse Cloud (interfaz HTTPS, en lotes, sin bloquear la API). Los
eventos no llevan cédulas, nombres ni teléfonos: la persona es un HMAC con sal secreta.
`GET /api/funcionarios/analitica` (pestaña Analítica) cruza lo contratado en SECOP II con lo
entregado y lo confirmado. Sin `CLICKHOUSE_URL` calcula lo mismo en memoria.

Para activarlo:
1. En `prototipo/.env`: `CLICKHOUSE_URL` (servicio «llego» → Connect → HTTPS),
   `CLICKHOUSE_PASSWORD` y un `CLICKHOUSE_SALT` aleatorio.
2. Crear las tablas y cargar el historial y los contratos: `cd back && npm run clickhouse:cargar`
   (esquema en `back/sql/clickhouse.sql`; con `-- --reiniciar` vacía y recarga).
3. `docker compose up -d`.

## Detección de anomalías

`back/src/anomalias.js` revisa el registro y las entregas con reglas explicables y estadística
simple, y devuelve una cola ordenada por riesgo (0 a 100) para que un funcionario decida. Cada
caso dice por qué es raro y qué revisar. Solo una cédula cancelada por muerte se bloquea sola.

Detecta:
- cédulas canceladas por muerte o inexistentes en la Registraduría;
- una cédula con dos nombres distintos;
- el mismo apoyo entregado dos veces a la misma persona;
- fuentes con confirmación muy por debajo del resto (puntaje z);
- ráfagas de entregas de una fuente en un lugar el mismo día;
- entregas fuera del territorio del programa;
- fuentes que consultan cédulas sin entregar;
- inscripciones en lote y reportes concentrados en una comuna.

**Caso dorado:** al arrancar se siembran anomalías conocidas (una cédula fallecida que recibió,
una cédula con otro nombre y una fundación con una ráfaga de entregas sin confirmar). Las pruebas
exigen que el detector las encuentre todas; la pestaña Anomalías muestra cuántas encontró.

## Croma (Registraduría y RUES)

`back/src/croma.js` verifica cédulas en la Registraduría (`/co/registraduria/vital-status/v1`) y
NIT en el RUES (`/co/rues/entity-by-nit/v1`) con la API de Croma. Guarda solo el resultado
(vigente, fallecida, no encontrada), con caché de 24 horas, tiempo límite de 8 segundos y estado
«por confirmar» si Croma no responde o se agota la cuota.

Sin `CROMA_API_KEY` funciona en modo simulado con la misma forma de respuesta, porque las cédulas
de la demo son ficticias. Para usar la API real, crea una llave de organización en
https://platform.usecroma.com, cópiala en `prototipo/.env` (ver `.env.example`; ese archivo no se
sube) y reinicia con `docker compose up -d`.

## Programas

Llegó no es solo para el sismo. Cada programa define territorio, población, tipos de apoyo, regla
de duplicidad y fecha de corte. El sismo es el programa activo; hay dos plantillas de ejemplo y
los funcionarios pueden crear otros (pestaña Programas o `POST /api/funcionarios/programas`).

## API

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/api/salud` | Estado del servicio |
| GET | `/api/catalogo` | Ciudades, comunas, tipos de apoyo, fuentes y categorías de reporte |
| GET | `/api/publico` | Datos abiertos agregados, con la verificación de privacidad |
| GET | `/api/apoyo-ejemplo` | Código (`{ constancia }`) de una entrega sembrada, confirmada y en el primer sello, para probar «Sigue tu apoyo» sin hacer una entrega; no gasta el límite de constancias |
| GET | `/api/constancias/:codigo` | «Sigue tu apoyo»: los seis pasos de una constancia `LG-XXXX-XXXX` con sus huellas, sin datos personales (bloquea 10 min tras 15 códigos inexistentes) |
| GET | `/api/abiertos/tablero.csv` y `.json` | Datos abiertos: tablero agregado (mínimo 10 personas por grupo) |
| GET | `/api/abiertos/bitacora.csv` y `.json` | Datos abiertos: bitácora completa para recalcular la cadena |
| POST | `/api/reportes` | Reporte anónimo (máximo 3 por dispositivo al día) |
| POST | `/api/login` | Acceso temporal: `{"usuario", "clave"}` devuelve un token de sesión (429 tras 10 fallos) |
| POST | `/api/consultas` | Fuente de apoyo: ¿ya tiene un apoyo de este tipo? Responde solo sí o no |
| POST | `/api/entregas` | Registrar una entrega; genera el código LLEGÓ (en modo demo viene en la respuesta) |
| POST | `/api/entregas/espejo` | Solo demo: refleja en la API una entrega hecha en la interfaz (sin cédula) para poder seguirla |
| POST | `/api/entregas/:id/confirmar` | Confirmar con el código que dicta el comerciante |
| POST | `/api/entregas/:id/sin-confirmar` | Cerrar la entrega sin código |
| POST | `/api/entregas/:id/disputa` | El comerciante dice que no le llegó |
| GET | `/api/funcionarios/auditoria` | Consultas recientes y fuentes que consultan sin entregar |
| GET | `/api/funcionarios/disputas` | Entregas en disputa |
| POST | `/api/funcionarios/disputas/:id` | Resolver: `{"decision": "entregada" \| "anular"}` |
| GET | `/api/funcionarios/reportes` | Reportes agrupados por comuna |
| GET | `/api/funcionarios/anomalias` | Cola de anomalías por riesgo y resultado del caso dorado |
| POST | `/api/funcionarios/verificar-cedula` | Registraduría vía Croma: vigente, fallecida o no encontrada |
| POST | `/api/funcionarios/verificar-nit` | RUES vía Croma: matrícula activa o no |
| GET | `/api/bitacora` | Estado de la cadena, últimos actos y sellos |
| GET | `/api/bitacora/eventos` | Bitácora completa para verificarla por cuenta propia |
| GET | `/api/bitacora/sellos/:n.txt` y `.ots` | Sello y prueba de OpenTimestamps |
| POST | `/api/bitacora/sellar` | Sellar ahora (funcionarios) |
| GET | `/api/funcionarios/analitica` | Por ciudad, por fuente, por día y contratado frente a confirmado |
| GET | `/api/funcionarios/clickhouse` | Eventos enviados, fallidos y en cola |
| GET | `/api/funcionarios/croma` | Modo (real o simulado), consultas, caché y cuota restante |
| GET | `/api/programas` | Programas configurados |
| POST | `/api/funcionarios/programas` | Crear un programa nuevo |

El estado vive en memoria y se reinicia con el contenedor. La interfaz todavía funciona en modo
demo con su propio estado en el navegador; las entregas, confirmaciones y disputas se reflejan en la
API con `/api/entregas/espejo` para que «Sigue tu apoyo» y los datos abiertos las muestren. Conectar
el resto de vistas a estas rutas es el siguiente paso.

## Qué hay

- `front/index.html`: estilos y estructura (marca de Llegó, tema claro y oscuro, adaptable a celular).
- `back/src/core.js`: lógica pura. Genera listas ficticias con errores reales, cruza las listas por cédula
  con tolerancia a errores de digitación (Damerau-Levenshtein y similitud de nombres), detecta
  duplicados antes de entregar, arma los agregados públicos y revisa que no se publiquen datos
  personales.
- `front/app.js`: la interfaz.
  - **Ciudadanía** (página pública): comercios esperando por ciudad y comuna, mapa, reactivación
    («¿volvieron a vender?»), % entregado frente a lo declarado y % confirmado por fuente, disputas,
    muro de necesidades verificadas con lo mínimo (tipo de negocio, ciudad, qué necesita, qué
    evidencia se revisó y quién lo dio), «Sigue un apoyo» (portada, segunda sección: con el botón «Probar con un apoyo de ejemplo»), reportes
    anónimos (límite de 3 por día y dispositivo) y guía de dónde denunciar. Los grupos de menos de 10
    personas no se publican con su número exacto.
  - **Comerciante**: simulador de WhatsApp y SMS. Se inscribe, pide lo que necesita con una foto
    que solo ve el funcionario, recibe el código LLEGÓ de un solo uso al recibir, puede reclamar
    «Esto no me llegó» (la entrega queda en disputa), responde si volvió a vender y calcula cuánto
    vender al día.
  - **Fuente de apoyo** (alcaldías, Gobierno, privados y donantes): declara aportes, sigue la
    logística y consulta la cédula antes de entregar. La consulta responde solo «sí o no» a si ya
    tiene un apoyo de ese tipo, sin decir de quién. La entrega se confirma con el código que dicta
    el comerciante; sin código queda «sin confirmar».
  - **Funcionarios**: registro único, verificación de evidencias antes de publicar en el muro, lista
    de quienes siguen sin apoyo (por espera y pérdida, con subgrupo «solo sin confirmar»), casos
    dudosos con decisión humana, alertas de duplicidad, disputas por resolver, fuentes que consultan
    muchas cédulas sin entregar, reportes agrupados por comuna, aportes detenidos, cruce de listas en
    CSV, validador y auditoría de consultas.

Estados de una entrega: confirmada (con código LLEGÓ), sin confirmar (cuenta como entregada pero
baja el % confirmado de la fuente) y en disputa (sale del conteo público hasta que un funcionario
la resuelve). Los tres cuentan para bloquear duplicados.

Recorrido de la demo de 7 pasos: inscripción → registro único y evidencia → aporte → consulta de
cédula → entrega → código LLEGÓ → verificación pública.

## Pendiente

- WhatsApp y SMS están simulados en la página.
- El login es temporal (credenciales en el código); antes de un uso real hay que cambiarlo por usuarios institucionales.
