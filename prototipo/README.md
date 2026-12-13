# Llegó · prototipo navegable

Prototipo del reto «Apoyos que se pueden seguir» (track Transparencia, GovTech Hackathon 2026).
Integra el diseño de la red social Llegó del equipo con el registro único y su flujo de cuatro
perfiles (comerciante, fuente de apoyo, funcionarios y ciudadanía), integrado abajo y ajustado
a lo que el prototipo hace hoy.

Los datos son ficticios. La página funciona sola (el estado de la demo se guarda en `localStorage`)
y, junto con la API de `back/` (Node, sin dependencias, en memoria y sin base de datos), usa el
registro único, la bitácora sellada en Bitcoin, las cifras reales y la analítica. Al entrar pide un
usuario y una clave (ver «Acceso temporal»).

Canal SMS del prototipo: [Canal SMS (prueba de concepto)](#canal-sms-prueba-de-concepto).

## Flujo por tipo de usuario

Un solo registro cruza Manizales, Pereira y Cali con todas las fuentes de apoyo. Lo que identifica a una persona queda en la capa privada. Al tablero público solo sale lo agregado o anonimizado, con grupos de menos de 10 sin número exacto. La ciudadanía reporta irregularidades y esos reportes vuelven a los funcionarios.

### 1. Comerciante informal

Entra por el chat de la vista del comerciante. En la página el chat de WhatsApp es un simulador; el botón de la portada abre la línea real de prueba (Kapso), que usa el mismo flujo. Por SMS el simulador web usa el backend y la línea real usa el mismo flujo (ver «Canal SMS»). Se inscribe con cédula, nombre, ciudad, qué vende y qué le pasó. El sistema lo busca en las listas antes de crear otro registro: si ya está, o su cédula es muy parecida, responde su seguimiento sin duplicar. No hay una validación de identidad contra la Registraduría en este paso. La verificación de la cédula ocurre después, en el punto de entrega, y la evidencia la revisa un funcionario antes de publicar una necesidad en el muro. Al recibir, confirma con su código LLEGÓ de un solo uso o dice que no le llegó. Después consulta su estado y responde si volvió a vender.

### 2. Fuente de apoyo

Alcaldías, Gobierno nacional, privados y donantes. Hoy trabaja solo en la web, en el punto de entrega. No se auto-registra ni se valida como lo haría un comerciante: las fuentes son una lista conocida del sistema. Declara lo que aporta, sigue su logística y antes de entregar consulta la cédula. La respuesta es solo sí o no a si esa persona ya tiene un apoyo de ese tipo, sin decir de quién ni de qué fuente. La entrega la registra la propia fuente y queda bloqueada si sería un duplicado. No hay un sistema automático de asignación: quién recibe lo decide la fuente con esa consulta.

### 3. Funcionarios públicos

Entran solo por web, tras el acceso temporal. Ven el registro único por ciudad, revisan evidencias, la lista de quienes siguen sin apoyo y los casos dudosos que necesitan decisión humana. Reciben las alertas de duplicidad y de anomalías, las disputas por resolver y los reportes de la ciudadanía agrupados por comuna. También ven la auditoría de consultas, la analítica y la bitácora sellada. Solo una cédula cancelada por muerte se bloquea sola: el resto lo decide una persona.

### 4. Ciudadanía

Sin registrarse, consulta la página pública con cifras agregadas y anonimizadas: cobertura por ciudad, entregas y confirmaciones por fuente, muro de necesidades sin nombres, verificación de constancias y reactivación. Puede enviar reportes anónimos, con un límite de tres por día y dispositivo, que llegan a los funcionarios. Parte de esta vista aún trabaja con el estado local del navegador: conectarla del todo a `/api/publico` sigue pendiente, como se dice en «Limitaciones» del canal SMS.

### Qué se ajustó de este flujo al verificarlo

| Decía el flujo | Lo que hace hoy el prototipo |
|---|---|
| El comerciante «se registra y se valida» | Se registra y se cruza contra las listas. La identidad no se valida en la inscripción: la cédula se verifica en la entrega y la evidencia la revisa un funcionario. |
| La fuente «entra por los mismos canales, se registra y se valida» | La fuente trabaja solo en la web del punto de entrega y no se auto-registra. Es una lista conocida que declara, consulta y entrega. |
| «El sistema de asignación deja la entrega registrada» | No hay asignación automática. La fuente decide con la consulta sí o no y registra la entrega. |
| «La reactivación queda como fase futura» | Ya existe como seguimiento: tras confirmar, se pregunta si volvió a vender y eso alimenta la página pública. |
| WhatsApp, SMS y web como canales del comerciante | Web y SMS comparten motor. WhatsApp sigue simulado en la página, sin número real. |

El detalle de cada vista y el recorrido guiado de 7 pasos están en «Qué hay», más abajo.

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

## Acceso

La página abre directo, sin pantalla de entrada: cualquiera puede ver la portada y probar los
perfiles. En modo demo (`LLEGO_DEMO` distinto de `0`) el frontend pide sola una sesión de invitado
con `POST /api/sesion` (sin usuario ni clave) y la usa en las rutas restringidas; si vence, pide otra.
Fuera del modo demo esa ruta responde 403 y las rutas restringidas necesitan `POST /api/login`.

El acceso con usuario y clave sigue en la API para scripts y para un despliegue cerrado:

- Usuario por defecto: `jurado`, clave `Llego2026` (quemados en `back/src/login.js`).
- `LLEGO_USUARIOS=usuario:clave,otro:clave2` reemplaza esa lista (la clave puede llevar «:»).
- `POST /api/login` con `{"usuario", "clave"}` responde un token de sesión firmado con HMAC-SHA256
  que dura 12 horas y se manda en `Authorization: Bearer`.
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
    ├── src/store.js  estado en memoria y reglas (inscripción, código LLEGÓ, disputas, reportes)
    ├── src/sms.js    canal SMS: flujo corto, presupuesto de salientes y adaptadores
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

## Canal SMS (prueba de concepto)

### Qué demuestra

Un comerciante sin datos móviles puede inscribirse y seguir su apoyo solo con mensajes de texto. El mismo motor atiende el simulador web y la línea real, así que lo que se ve en pantalla es lo que pasa por SMS. Todo trabaja con datos ficticios. Si esto creciera, un operador oficial podría reemplazar al proveedor de SMS sin tocar la lógica del registro.

```mermaid
flowchart LR
  A["Celular del comerciante<br/>sin datos móviles"] -->|"SMS"| B["Red celular"]
  B --> C["Plataforma SMS<br/>InfiniReach"]
  C -->|"SMS saliente por su línea"| D["Celular y SIM<br/>de la plataforma"]
  D -->|"SMS entrante"| C
  C -->|"Webhook POST /api/sms/entrante"| E["Túnel Cloudflare<br/>llego.alinedlabs.co"]
  E --> F["nginx<br/>front, puerto 8080"]
  F -->|"/api proxificado"| G["Backend Node"]
  G --> H["sms.js<br/>máquina de estados"]
  H --> I["store.js y core.js<br/>registro único"]
  H --> J["Presupuesto SMS<br/>data/sms-budget.json"]
  I --> K["Bitácora<br/>actos sin datos personales"]
  L["Simulador web<br/>vista Comerciante"] -.->|"POST /api/sms/simulado<br/>sin SMS real ni cuota"| F
```

La respuesta recorre el camino inverso. Solo sale un SMS si el presupuesto lo permite, como se explica abajo.

### Una inscripción completa

```mermaid
sequenceDiagram
  participant C as Celular del comerciante
  participant P as Plataforma SMS
  participant W as Webhook en server.js
  participant S as sms.js
  participant R as store.js
  participant B as Presupuesto
  C->>P: SMS HOLA
  P->>W: POST con cuerpo crudo y firma
  W->>W: Verifica la firma HMAC
  W->>S: procesar mensaje
  S->>S: Descarta id repetido
  S-->>C: Aviso de prototipo, Ley 1581 y pide cédula, nombre y ciudad
  Note over S,B: Antes de enviar chequea el presupuesto
  C->>P: SMS con sus datos
  P->>W: POST firmado
  S->>R: Busca la cédula sin duplicar
  S-->>C: Pide qué vende y qué le pasó
  C->>P: SMS con actividad y daño
  P->>W: POST firmado
  S->>R: inscribir y cruzar listas
  R-->>S: Seguimiento LG-xxxx
  S->>B: Chequea presupuesto y tope
  S-->>C: Cierre con su LG-xxxx
  Note over S,B: Presupuesto agotado, no se envía y el webhook responde 200
```

Por SMS la inscripción toma tres respuestas para no gastar cuota: HOLA (el aviso de prueba y la autorización llegan en el mismo SMS que pide los datos), los datos con comas y la actividad con el daño. Por WhatsApp el mismo motor hace una pregunta por mensaje, con ejemplo y opciones numeradas (HOLA, autorización 1/2, cédula, nombre, ciudad 1-3, qué vende, daño 1-3) y termina con el menú. Si en WhatsApp se mandan cédula, nombre y ciudad juntos con comas, se toma como autorización y se salta a «qué vende». Si la cédula ya está o es muy parecida, se responde su seguimiento sin crear otro registro. Una respuesta no válida repite la misma pregunta con su ejemplo.

### Estados de la conversación

En SMS los estados son `datos`, `venta` y `registrado`. En WhatsApp son `consentimiento`, `cedula`, `nombre`, `ciudad`, `wventa`, `dano` y `registrado`. El estado `registrado` es el menú. Confirmar un código no es un estado aparte: se atiende dentro del menú. La opción 3 deja una marca (`esperaReporte`) para tomar el siguiente mensaje como reporte.

```mermaid
stateDiagram-v2
  state "Sin sesión" as SinSesion
  state "Datos (SMS)" as Datos
  state "Pregunta a pregunta (WhatsApp)" as Preg
  state "Actividad" as Actividad
  state "Registrado o menú" as Menu
  state "Baja" as BajaSt
  [*] --> SinSesion
  SinSesion --> Datos: SMS (aviso, Ley 1581 y pedido de datos)
  SinSesion --> Preg: WhatsApp (bienvenida y autorización)
  Datos --> SinSesion: responde 2 o no
  Datos --> Datos: datos incompletos
  Datos --> Menu: cédula ya registrada
  Datos --> Actividad: cédula nueva
  Actividad --> Actividad: falta el daño
  Actividad --> Menu: inscripción creada
  Preg --> SinSesion: responde 2 o no
  Preg --> Preg: respuesta no válida repite la pregunta
  Preg --> Menu: cédula ya registrada o inscripción creada
  Menu --> Menu: 1 a 4, palabras o código de 4 dígitos
  Menu --> BajaSt: 0 o BAJA
  BajaSt --> Datos: HOLA o INICIO (SMS)
  BajaSt --> Preg: HOLA o INICIO (WhatsApp)
```

La sesión dura 30 minutos sin actividad. Su clave es el HMAC del número, no el número en claro.

### Comandos (SMS y WhatsApp)

Mismo menú numerado en los dos canales. Las palabras equivalentes no distinguen tildes ni mayúsculas. Lo que no se reconoce devuelve el menú.

| Número | Palabras | Qué hace | Función del store |
|---|---|---|---|
| Cualquier texto sin sesión | `HOLA` | Avisa que es prueba con datos ficticios y pide la autorización (Ley 1581): por SMS pide los datos en el mismo mensaje; por WhatsApp pregunta 1 (autorizo) o 2 (no) | Ninguna |
| `2` o `NO` (al pedir la autorización o los datos) | `no autorizo` | No autoriza: borra la sesión | Ninguna |
| `cédula, nombre, ciudad` | | SMS: busca duplicados y sigue la inscripción. WhatsApp: atajo que cuenta como autorización. Si la cédula (o una parecida) ya está inscrita desde otro número, no da seguimiento y borra la sesión | `C.lookup` en core.js |
| `actividad, daño` (SMS) | | Crea el registro y devuelve LG-xxxx | `inscribir` |
| `1` | `ESTADO` | Apoyos confirmados, esperando código y en revisión | Lee `st.deliveries` directo |
| `2` | `PLATA`, `MI PLATA`, `FINANZAS`, `GUIA` | WhatsApp: abre la guía de la plata. SMS: remite a WhatsApp, no cabe en 160 caracteres. Dentro de la guía los números son respuestas de la guía; `0` o `MENU` salen | `finanzas.js` |
| `3` | `REPORTAR texto` | Pide el reporte en un mensaje y lo abre como reporte anónimo (también en un paso con `REPORTAR texto`) | `reportar` |
| `4` | `NO`, `NO ME LLEGÓ` | Marca que la entrega no llegó | `disputar` |
| `0` | `BAJA`, `SALIR` | Borra la sesión y deja de responder | Ninguna |
| `MENU` | `AYUDA`, `HOLA` | Muestra el menú | Ninguna |
| Código de 4 dígitos | | Confirma la entrega pendiente reciente | `confirmar` |
| `HOLA` o `INICIO` tras la baja | | Vuelve a mostrar el aviso y pide la autorización | Ninguna |

Todos los SMS miden 160 caracteres o menos después de quitar tildes (lo comprueba `test/menu.test.js`). El simulador web acepta `canal: "whatsapp"` en `POST /api/sms/simulado` para ver los textos de WhatsApp sin enviar nada; la página sigue usando el estilo SMS.

### Diseño para una cuota limitada

El plan de prueba permite 100 mensajes en total. El código defiende esa cuota en cuatro capas:

- **Presupuesto global:** 85 salientes por defecto (`SMS_BUDGET_MAX`). El contador se guarda en `back/data/sms-budget.json` con escritura atómica, así sobrevive a reinicios. Si el archivo no existe, parte de `SMS_BUDGET_USED`, que por defecto es 0.
- **Tope por número:** 12 salientes por defecto (`SMS_MAX_PER_NUMBER`), contados por el hash del número.
- **Flujo corto:** tres respuestas por inscripción y comandos de una palabra. Ningún saliente sale sin ser respuesta, salvo el código LLEGÓ de una entrega registrada con teléfono, que es un solo SMS.
- **Un solo segmento:** cada respuesta se normaliza con `gsm7()` y se recorta a 160 caracteres. Sin tildes, sin ñ y sin emojis, para que no se parta en dos mensajes.

La cuota se reserva antes de llamar al proveedor y no se devuelve si el envío falla: un timeout o un 5xx pueden haber cobrado el SMS. Agotado el presupuesto o el tope, no se envía nada, queda un aviso en el log y el webhook igual responde 200. El simulador web nunca descuenta cuota, aunque sí tiene su propio límite de 30 mensajes por hora y navegador.

### Seguridad y privacidad

- **Firma del webhook:** `X-Webhook-Signature` es HMAC-SHA256 sobre los bytes crudos del cuerpo, con `SMS_SECRET`. Se acepta en hex, base64 o con prefijo `sha256=`, y se compara con `crypto.timingSafeEqual`. Si no coincide, responde 401 y el log no incluye el cuerpo. El cuerpo se lee crudo antes de parsear, solo en esta ruta.
- **Números protegidos:** la sesión y los topes usan HMAC del número. El número solo se guarda cifrado con AES-256-GCM dentro de la sesión, cuando hace falta para enviar el código, y nunca en claro en logs, bitácora ni eventos.
- **Consentimiento:** el primer mensaje avisa que es un prototipo con datos ficticios, que enviar los datos autoriza su uso según la Ley 1581 y que `2` es no autorizar. Quien responde `2` o `NO` no queda inscrito.
- **Frecuencia:** máximo 20 mensajes entrantes por hora y número. Los reportes por SMS heredan el límite del store, tres por día.
- **Idempotencia:** un mensaje real con un id ya procesado se ignora. Sin id, se ignora el mismo texto del mismo número solo dentro de una ventana de 2 minutos. El simulador web no se deduplica.
- **BAJA:** borra la sesión y el sistema deja de responder a ese número hasta que escriba HOLA o INICIO.

### Cómo probarlo

**a) Simulador web, sin gastar cuota.** Abre la vista Comerciante, elige «SMS, sin datos» y escribe HOLA. Si la API está conectada, cada mensaje va a `POST /api/sms/simulado`. Sin API, la página conserva su simulación local.

**b) Línea real, con cuidado.** Escribe HOLA al número configurado en `SMS_REAL` en `front/app.js`. Hoy vale `+57 304 673 7700`, la línea real, y la vista Comerciante la muestra. Cada respuesta real puede descontar cuota: prueba solo el flujo mínimo.

**c) Webhook firmado con curl.** El cuerpo debe llegar byte a byte igual al firmado:

```sh
CUERPO='{"from":"3001234567","message":"HOLA","id":"w-1"}'
FIRMA=$(printf '%s' "$CUERPO" | openssl dgst -sha256 -hmac "$SMS_SECRET" | awk '{print $NF}')
curl -X POST https://llego.alinedlabs.co/api/sms/entrante -H 'Content-Type: application/json' \
  -H "X-Webhook-Signature: $FIRMA" -d "$CUERPO"
```

**d) Presupuesto restante.** Con la sesión del jurado en `$TOKEN`:

```sh
curl localhost:8080/api/sms/presupuesto -H "Authorization: Bearer $TOKEN"
```

Responde `{usados, maximo, restantes}`. Sin sesión responde 401.

### Variables de entorno

| Variable | Para qué sirve | Por defecto |
|---|---|---|
| `SMS_PROVIDER` | Proveedor: `simulado`, `infinireach` o `capcom6` | `simulado` |
| `SMS_SECRET` | Firma del webhook y claves de sesión y cifrado | Vacío |
| `SMS_API_TOKEN` | Credencial de envío del proveedor | Vacío |
| `SMS_SEND_URL` | Dirección de envío del proveedor | Vacío |
| `SMS_SEND_AUTH_HEADER` | Cabecera de autenticación del envío | `Authorization` |
| `SMS_SEND_AUTH_PREFIX` | Prefijo de esa cabecera | `Bearer` |
| `SMS_SEND_BODY` | Plantilla JSON con `{to}` y `{text}` | La del proveedor |
| `SMS_BUDGET_MAX` | Tope global de SMS salientes | `85` |
| `SMS_BUDGET_USED` | Valor inicial si no hay archivo | `0` |
| `SMS_BUDGET_FILE` | Archivo del contador | `data/sms-budget.json` |
| `SMS_MAX_PER_NUMBER` | Tope de salientes por número | `12` |
| `SMS_DEBUG_PAYLOAD` | Registrar los primeros 5 webhooks sin secretos | `0` |
| `CONFIAR_CF_IP` | `1` = usar `CF-Connecting-IP` como IP del visitante (solo tras el túnel de Cloudflare; no definir en AWS) | Vacío (`1` en docker-compose) |
| `TUNNEL_TOKEN` | Token del túnel de Cloudflare | Vacío |

### Limitaciones y camino a producción

Lo que hoy es prueba y no debe venderse como terminado:

- **Adaptadores sin confirmar:** `infinireach` se escribió con valores por defecto parametrizables porque la guía oficial de envío no se pegó en el repo. `capcom6` existe solo como plantilla de cuerpo para la app SMS Gateway for Android y no se probó contra un teléfono real.
- **Formato del webhook sin documentar:** el extractor busca el número y el texto entre claves candidatas, también anidadas. Los campos reales se documentarán tras los primeros mensajes con `SMS_DEBUG_PAYLOAD=1`.
- **Tablero público no conectado:** la vista del comerciante sí usa `/api/sms/simulado`, pero Ciudadanía y Funcionarios siguen con su estado local. Lo hecho por SMS real no se refleja todavía en esos tableros.
- **Estado en memoria:** registros, sesiones y límites por hora viven en el proceso. Un reinicio los borra y solo sobrevive el contador de presupuesto.
- **Un solo equipo con el túnel:** con el mismo token en dos máquinas, Cloudflare repartiría el tráfico entre estados distintos. Antes de usar la máquina de respaldo hay que bajar el túnel en la principal.
- **Dependencia del celular y del túnel:** la línea depende de un teléfono encendido con su SIM y del túnel activo. El tramo público va por HTTPS de Cloudflare y adentro de Docker viaja en claro hasta nginx.

Para producción haría falta un código corto o un proveedor oficial con contrato, una base de datos en vez de memoria, guardar los números cifrados fuera de la sesión, autenticar al operador que registra entregas y una cuota contratada según el volumen real.
## Ponlo a prueba (simulacro de trampas)

En la portada, la sección «Ponlo a prueba» corre cinco intentos de fraude contra las reglas reales:
recibir dos veces, cambiar un dígito de la cédula, usar la cédula de un fallecido, adivinar el código
LLEGÓ y alterar la bitácora. `POST /api/simulacro` (o `/api/simulacro/<intento>`) los ejecuta en un
registro aparte, sin red y con datos ficticios (`back/src/simulacro.js`): no cambia la demo ni escribe
en Croma o ClickHouse. La cifra «que no salieron» usa los valores de referencia ficticios de cada apoyo.

## Guía financiera con IA (opción 7 del chat y PLATA por WhatsApp)

«Qué hacer con la plata del apoyo» tiene tres piezas, y las tres sirven a todos los canales:

- **Reglas fijas** (`back/src/finanzas.js`): calculan el reparto de ejemplo en pesos y guardan las siete lecciones. Las cifras nunca las inventa el modelo.
- **Motor de conversación** (mismo archivo: `inicioGuia`, `turnoGuia`): una sola conversación para la página, el SMS y WhatsApp. El estado es un objeto plano que guarda quien llama. Entiende respuestas libres («800 mil», «recibí un millón y debo un gota a gota»), pregunta solo lo que falta, responde preguntas a mitad de camino y retoma el paso, recalcula con otro monto y sugiere preguntas según lo que la persona contó.
- **IA** (`back/src/asesor.js`): Claude redacta la explicación del reparto y la respuesta a cualquier pregunta libre, con las reglas fijas y los datos de la persona en sus instrucciones.

| Canal | Cómo entra | Quién corre el motor |
|---|---|---|
| Página (chat tipo WhatsApp) | Opción 7 del menú | El navegador; la IA se pide a `POST /api/finanzas/chat` |
| WhatsApp (Kapso) | Escribir `PLATA` ya inscrito | `sms.js` (`guiaPrevia`), canal `whatsapp` de `procesar` |
| SMS | `PLATA` responde que la guía está en WhatsApp | Un SMS se recorta a 160 caracteres y gastaría la cuota |

El enganche de WhatsApp vive en `sms.js` y se activa con el adaptador de Kapso (rama `feat/whatsapp-kapso`): las dos ramas se unen sin conflictos y hay una prueba que se enciende sola cuando el adaptador está presente. Dentro de la guía siguen funcionando el código LLEGÓ de una entrega pendiente, `ESTADO`, `REPORTAR` y `BAJA`.

Salvaguardas: máximo 90 palabras y texto plano; sin marcas ni inversiones concretas (si la respuesta nombra una, se descarta); los números de 8 cifras o más (cédulas, teléfonos) se borran antes de salir hacia la API; tope de consultas por persona y por día; el aviso «es una guía, no una asesoría» va con cada respuesta. Si no hay llave, la API falla, tarda más de 20 s o se pasa el tope, responden las reglas fijas: el chat nunca se queda sin respuesta. `GET /api/finanzas/estado` dice si responde `"claude"` o `"reglas"`.

| Variable | Qué hace | Por defecto |
|---|---|---|
| `CLAUDE_API_KEY` | Llave de la API de Claude. Vacía = solo reglas fijas | vacía |
| `CLAUDE_MODEL` | Modelo | `claude-opus-5-5` |
| `FINANZAS_IA_MAX_HORA` | Consultas a la IA por persona cada hora | `20` |
| `FINANZAS_IA_MAX_DIA` | Consultas a la IA en total por día | `500` |

`docker compose` lee las variables de `prototipo/.env`.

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
| POST | `/api/entregas` | Registrar una entrega; genera el código LLEGÓ (en modo demo viene en la respuesta; con `telefono` además sale por SMS) |
| POST | `/api/sms/entrante` | Webhook SMS firmado (HMAC `X-Webhook-Signature`); responde 200 aunque no haya cuota |
| POST | `/api/sms/simulado` | Simulador web: `{de, texto}` → `{respuesta}`, sin gastar cuota |
| GET | `/api/sms/presupuesto` | Cuota SMS: `{usados, maximo, restantes}` (funcionarios) |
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
  - **Comerciante**: simulador de WhatsApp (local) y SMS (usa `/api/sms/simulado` si la API está conectada, si no local). Se inscribe, pide lo que necesita con una foto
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

- WhatsApp sigue simulado en la página; el SMS sale por el proveedor configurado (simulado por defecto).
- Confirmar el adaptador InfiniReach contra su guía «Send via API» y documentar los campos reales del webhook tras el primer mensaje (ver «Canal SMS»).
- Conectar el tablero público a `/api/publico` para ver la actividad creada por SMS.
- El login es temporal (credenciales en el código); antes de un uso real hay que cambiarlo por usuarios institucionales.
