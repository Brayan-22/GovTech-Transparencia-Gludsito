# Llegó · prototipo navegable

Prototipo del reto «Apoyos que se pueden seguir» (track Transparencia, GovTech Hackathon 2026).
Integra el diseño de la red social Llegó del equipo con el registro único y el flujo de cuatro
perfiles de `Flujo de llegó.com`: comerciante, fuente de apoyo, funcionarios y ciudadanía.

Todos los datos son ficticios y se generan en el navegador. No hay servidor ni base de datos: el
estado de la demo se guarda en `localStorage`.

## Cómo abrirlo

Con Docker (frontend y API juntos):

```sh
cd prototipo
docker compose up --build
```

Abre http://localhost:8080. El pie de la página dice «API conectada» cuando el backend responde.
Variables opcionales: `LLEGO_PORT` (puerto local, 8080 por defecto) y `FUNCIONARIOS_TOKEN` (si se
define, las rutas `/api/funcionarios/*` exigen `Authorization: Bearer <token>`).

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
    ├── src/server.js rutas HTTP
    ├── test/         pruebas con node:test
    └── Dockerfile
```

`core.js` existe una sola vez, en el backend; el frontend lo usa a través del enlace o de la copia
que hace su Dockerfile.

## API

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/api/salud` | Estado del servicio |
| GET | `/api/catalogo` | Ciudades, comunas, tipos de apoyo, fuentes y categorías de reporte |
| GET | `/api/publico` | Datos abiertos agregados, con la verificación de privacidad |
| GET | `/api/constancias/:codigo` | Verificar una constancia LG sin datos personales |
| POST | `/api/reportes` | Reporte anónimo (máximo 3 por dispositivo al día) |
| POST | `/api/consultas` | Fuente de apoyo: ¿ya tiene un apoyo de este tipo? Responde solo sí o no |
| POST | `/api/entregas` | Registrar una entrega; genera el código LLEGÓ (en modo demo viene en la respuesta) |
| POST | `/api/entregas/:id/confirmar` | Confirmar con el código que dicta el comerciante |
| POST | `/api/entregas/:id/sin-confirmar` | Cerrar la entrega sin código |
| POST | `/api/entregas/:id/disputa` | El comerciante dice que no le llegó |
| GET | `/api/funcionarios/auditoria` | Consultas recientes y fuentes que consultan sin entregar |
| GET | `/api/funcionarios/disputas` | Entregas en disputa |
| POST | `/api/funcionarios/disputas/:id` | Resolver: `{"decision": "entregada" \| "anular"}` |
| GET | `/api/funcionarios/reportes` | Reportes agrupados por comuna |

El estado vive en memoria y se reinicia con el contenedor. La interfaz todavía funciona en modo
demo con su propio estado en el navegador; conectar cada vista a estas rutas es el siguiente paso.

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
    evidencia se revisó y quién lo dio), verificación de constancias (LG) y aportes (AP), reportes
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
- Falta integrar cifras reales de datos.gov.co y del DANE.
