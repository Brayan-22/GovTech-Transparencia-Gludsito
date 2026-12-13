# Llegó

Registro único de apoyos para comerciantes y vendedores informales afectados por el sismo en
Manizales, Pereira y Cali. Prototipo del reto «Apoyos que se pueden seguir» (track Transparencia,
MinTIC) del GovTech Hackathon 2026.

> **La tesis:** un apoyo no cuenta porque alguien diga que lo entregó. Cuenta cuando quien lo recibe
> confirma que le llegó, y esa confirmación la puede comprobar cualquiera sin saber quién es.

## Qué es y qué problema resuelve

Tras el sismo, cada ciudad lleva su propio registro y las ayudas de alcaldías, Gobierno nacional y
privados no se cruzan: unos comerciantes reciben el mismo apoyo dos veces y otros no reciben nada.
Llegó propone un registro único de las tres ciudades. Antes de entregar, la fuente de apoyo
consulta la cédula y recibe solo un sí o no (¿ya tiene un apoyo de este tipo?). La entrega cuenta
como confirmada cuando el comerciante dicta su código LLEGÓ. El tablero público muestra solo
agregados anonimizados y cada acto del proceso queda en una bitácora encadenada por hash y sellada
en Bitcoin.

Todos los datos del prototipo son ficticios. Las únicas cifras reales son las de contratos de
SECOP II (datos.gov.co) y la informalidad del DANE.

## Cómo funciona, por perfil

| Perfil | Qué hace | Canal hoy |
|---|---|---|
| Comerciante informal | Se inscribe (cédula, ciudad, qué vende, qué le pasó), se cruza con las listas sin duplicarlo, confirma lo recibido con su código LLEGÓ o dice que no le llegó, y consulta su estado. | Web y SMS comparten motor. WhatsApp es solo una simulación en la página. |
| Fuente de apoyo | Declara lo que aporta, consulta la cédula (solo sí o no, sin decir de quién) y registra la entrega, que se bloquea si sería un duplicado. | Web, en el punto de entrega. |
| Funcionarios | Ven el registro único por ciudad, revisan evidencias, atienden duplicidades, anomalías, disputas y reportes, y consultan la auditoría, la analítica y la bitácora. Las decisiones las toma una persona. | Web, con acceso temporal. |
| Ciudadanía | Consulta cifras agregadas, verifica una constancia con «Sigue tu apoyo», descarga datos abiertos y envía reportes anónimos (máximo 3 por día y dispositivo). | Web pública. |

Parte de las vistas públicas aún trabaja con el estado local del navegador. El detalle de cada
vista, los límites actuales y la lista de pendientes están en [`prototipo/README.md`](prototipo/README.md).

## Arquitectura

```mermaid
flowchart LR
  U["Navegador o teléfono"] -->|"HTTP"| NG["nginx<br/>interfaz estática y proxy de /api"]
  M["Celular del comerciante"] -->|"SMS"| PS["Proveedor SMS"]
  PS -->|"Webhook firmado"| TN["Túnel Cloudflare<br/>cloudflared"]
  TN --> NG
  NG -->|"/api/*"| API["API Node<br/>server.js, sin dependencias"]

  subgraph NODO["Proceso de la API"]
    API --> ST["Store en memoria<br/>registro único y reglas"]
    API --> SM["Canal SMS<br/>sesiones y presupuesto"]
    ST --> BI["Bitácora<br/>cadena de hashes"]
    API --> AN["Detector de anomalías"]
  end

  SM --> ST
  SM -->|"SMS saliente"| PS
  BI -->|"Huella de 32 bytes"| OTS["OpenTimestamps<br/>sellado en Bitcoin"]
  API -->|"Eventos sin datos personales"| CH["ClickHouse Cloud<br/>analítica"]
  API -->|"Cédula y NIT"| CR["Croma<br/>Registraduría y RUES"]
  JOB["Script de datos"] -->|"Cifras reales"| SEC["SECOP II y DANE"]
```

Qué es real y qué es simulado:

- El estado (registro, entregas, sesiones) vive en memoria y se pierde al reiniciar el proceso.
- Sin `CROMA_API_KEY`, la verificación de cédulas funciona en modo simulado. Sin `CLICKHOUSE_URL`,
  la analítica se calcula en memoria. Con `OTS_DESACTIVADO=1`, la bitácora queda solo local.
- El proveedor SMS es `simulado` por defecto; los adaptadores reales no están confirmados contra
  un envío real (ver «Limitaciones» en `prototipo/README.md`).
- El túnel es opcional (`docker compose --profile tunnel`) y sirve para exponer el webhook SMS y la
  demo desde una máquina local.

## Un apoyo de punta a punta

```mermaid
sequenceDiagram
  participant C as Comerciante
  participant F as Fuente de apoyo
  participant A as API
  participant B as Bitácora
  participant O as OpenTimestamps
  participant T as Tablero público

  C->>A: Inscripción (web o SMS)
  A->>A: Cruza las listas y evita duplicar
  A-->>C: Seguimiento LG-xxxx
  F->>A: Consulta la cédula antes de entregar
  A-->>F: Solo sí o no
  F->>A: Registra la entrega
  A->>B: Acto de entrega, sin datos personales
  A-->>C: Código LLEGÓ de un solo uso
  C->>F: Dicta el código al recibir
  F->>A: Confirma con el código
  A->>B: Acto de confirmación encadenado
  B->>O: Huella periódica, cada 30 minutos por defecto
  O-->>B: Sello en Bitcoin
  T->>A: Consulta de datos agregados
  A-->>T: Cifras sin cédulas ni grupos pequeños
```

Si la fuente intenta entregar de nuevo el mismo tipo de apoyo a la misma persona, la API responde
409 y registra el duplicado evitado. Si el comerciante dice que no le llegó, la entrega pasa a
disputa y sale del conteo público hasta que un funcionario la resuelve.

## Despliegue: local y AWS

```mermaid
flowchart TB
  subgraph LOCAL["Local con Docker Compose"]
    LU["Visitante"] --> LT["cloudflared<br/>perfil opcional"]
    LT --> LF["front: nginx, puerto 8080"]
    LF --> LB["back: API Node, puerto 3000"]
  end

  subgraph AWSD["AWS con Terraform, carpeta infra"]
    AU["Visitante"] -->|"HTTPS"| CF["CloudFront"]
    CF -->|"Interfaz, origen privado"| S3["S3"]
    CF -->|"/api/* sin caché"| ALB["ALB público<br/>solo admite a CloudFront"]
    ALB --> ECS["ECS Fargate<br/>una sola tarea"]
    ECR["ECR"] -.-> ECS
    SSM["SSM Parameter Store"] -.-> ECS
  end
```

En AWS la API corre en una sola tarea porque el estado vive en memoria, y cada despliegue lo
reinicia. Las decisiones, los costos y el paso a paso están en [`infra/README.md`](infra/README.md).
El despliegue en AWS es de demostración; no es una arquitectura de producción.

## Privacidad y datos

- Lo público (`/api/publico`, datos abiertos) contiene solo agregados. Los grupos de menos de 10
  personas no se publican con su número exacto, y la API incluye el resultado de un escáner que
  revisa que no salgan cédulas ni nombres.
- La bitácora guarda hashes encadenados (SHA-256) de cada acto, sin cédulas, nombres ni un código
  por persona. Si alguien altera un acto, la cadena se rompe y deja de coincidir con el sello.
  Cualquiera puede recalcularla en su navegador o con `ots verify`.
- Los eventos de analítica identifican a la persona con un HMAC con sal secreta, no con su cédula.
  En SMS, el número del teléfono se usa como HMAC en sesiones y límites.
- La consulta de una fuente responde solo sí o no, sin decir qué otra fuente entregó.
- Los datos de la demo son sintéticos (cédulas y nombres inventados). Solo las cifras de SECOP II
  y del DANE son reales y citadas.
- El acceso de funcionarios es temporal y de demostración. Las credenciales de prueba van en la
  entrega del hackathon.

## Stack y estructura

Node 22 o superior, sin dependencias externas en la API; interfaz estática en HTML y JavaScript
servida con nginx; Docker Compose para correrlo en local; Terraform para AWS.

| Carpeta | Contenido |
|---|---|
| `prototipo/back/` | API en Node: `src/` (lógica, store, bitácora, SMS, anomalías, Croma, ClickHouse), `test/`, `eval/`, `scripts/`, `sql/`. |
| `prototipo/front/` | Interfaz estática y `nginx.conf` (sirve la interfaz y reenvía `/api` al backend). |
| `prototipo/docker-compose.yml` | Frontend, API y túnel opcional. |
| `infra/` | Terraform y scripts de despliegue en AWS. |
| `docs/` | Hitos del reto y cómo se comprueba cada uno. |
| `video/` | Material del video de la entrega. |

## Cómo correrlo

Con Docker (interfaz y API juntas):

```sh
cd prototipo
docker compose up --build
```

Abre http://localhost:8080. El pie de la página indica «API conectada» cuando el backend responde.
La página pide usuario y clave; las credenciales de prueba van en la entrega del hackathon. Las
variables opcionales (Croma, ClickHouse, SMS, sellado) están en `prototipo/docker-compose.yml` y se
explican en `prototipo/README.md`.

Sin Docker:

```sh
cd prototipo/back && npm start                       # API en http://localhost:3000
cd prototipo/front && python3 -m http.server 8000    # interfaz, sin API
```

## Pruebas

```sh
cd prototipo/back
node --test test/*.test.js    # o: npm test
npm run eval                  # caso dorado oculto (ver docs/hitos.md)
```

## Más información

- [`prototipo/README.md`](prototipo/README.md): flujo por perfiles, bitácora, analítica, anomalías, canal SMS y API.
- [`docs/hitos.md`](docs/hitos.md): qué se promete, cómo se verifica y qué no está probado.
- [`infra/README.md`](infra/README.md): despliegue en AWS, decisiones y costos.
- [`docs/reto-transparencia.md`](docs/reto-transparencia.md): el enunciado del reto y cómo se califica.
- [`docs/auditoria/README.md`](docs/auditoria/README.md): auditoría de la propuesta (tesis, adopción, uso de IA, alcance y demo).

## Licencia

Ver [`LICENSE`](LICENSE) (GNU GPL v3).
