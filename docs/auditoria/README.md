# Auditoría de la propuesta · Llegó

Hecha el 13-dic-2026 sobre `master` (`2ef1e78`), antes del cierre de entregas de las 13:00. El canal
de WhatsApp por Kapso (`feat/whatsapp-kapso`) no está fusionado y queda fuera, salvo donde se dice.

**Cómo se hizo:** lectura del código y de la documentación, `npm test` (70 pruebas, 70 pasan) y
`npm run eval` (33 de 35 anomalías halladas, 5 falsas alarmas: precisión 87,8 %, exhaustividad
94,3 %). **No se recorrió la demo en un navegador:** lo que se dice del onboarding sale del código
de `prototipo/front/`, no de verla en un celular.

La rúbrica citada es la de [`docs/reto-transparencia.md`](../reto-transparencia.md).

## Resumen

| # | Pregunta | Veredicto |
|---|---|---|
| 1 | Tesis | Existe y es buena, pero está enterrada: es el quinto titular de la portada y no abre el README. |
| 2 | Adopción por MinTIC | Viable como piloto de una ciudad y una fuente. Faltan persistencia, autenticación institucional y un remitente oficial. |
| 3 | Diferenciación en IA | Hoy el producto no llama a ningún modelo de IA. Su diferencia es la verificación, no la generación. Hay que decirlo así. |
| 4 | AI slop | Poco en el producto, más en el repositorio: plantillas ajenas, pendientes sin llenar, cifras viejas y una nota de voz fingida. |
| 5 | API de Claude | Cuatro usos acotados, todos con respaldo determinista y sin datos personales en el prompt. |
| 6 | Educación financiera | Ya hay una semilla («Cuentas claras»). Debe ir dentro del ciclo del apoyo y por SMS, no en una pestaña. |
| 7 | Los más alejados | El SMS está bien resuelto. Falta lo que no pasa por un celular propio: vale impreso, registro asistido, voz. |
| 8 | Onboarding de la demo | No. El recorrido muestra el camino feliz y deja sin mostrar lo que más puntúa. |

## 1. La tesis

> **Un apoyo no cuenta porque alguien diga que lo entregó: cuenta cuando quien lo recibe confirma
> que le llegó, y esa confirmación la puede comprobar cualquiera sin saber quién es.**

Los registros de ayuda actuales parten de quien entrega. Llegó parte de quien recibe. Tres
mecanismos sostienen la tesis:

1. **Código LLEGÓ de un solo uso.** La entrega queda «confirmada» solo si el comerciante dicta su
   código; sin él queda «sin confirmar» y le baja el porcentaje a la fuente (`prototipo/back/src/store.js`).
2. **Consulta de sí o no antes de entregar.** La fuente sabe si la persona ya tiene ese apoyo, no
   de quién ni cuándo. Evita el duplicado sin crear una lista que se pueda filtrar.
3. **Bitácora encadenada y agregados públicos.** Cada acto deja una huella sin datos personales y
   la ciudadanía recalcula la cadena en su navegador (`prototipo/back/src/bitacora.js`).

Qué la debilita hoy:

- **No está escrita donde se lee primero.** En la portada es el quinto titular
  (`prototipo/front/app.js:555`), después de «sellado en Bitcoin» (`app.js:421`). El README abre con
  «registro único», que es lo que pidió el reto, no lo que Llegó propone.
- **El medio le gana al mensaje.** Bitcoin, ClickHouse y Terraform ocupan más espacio en la
  documentación que la confirmación del receptor, que es la idea propia.
- **La confirmación depende de un celular.** Sin teléfono no hay código. El vale impreso está en el
  diseño del flujo pero no en el prototipo (ver sección 7).

**Antes de las 13:00:** abrir el README, el video y la publicación con la frase de la tesis.

## 2. Cómo puede adoptarla el MinTIC

La entidad del reto es la **Dirección de Apropiación de TIC**: forma en habilidades digitales, no
entrega apoyos ni administra registros de afectación. Eso define el camino de adopción.

**Lo que ya juega a favor**

- No reemplaza sistemas: cruza listas que ya existen y usa fuentes del Estado (Registraduría y RUES
  vía Croma, SECOP II, DANE).
- Licencia GPL v3 y API sin dependencias externas: la entidad puede auditarlo y alojarlo.
- Sirve para otras emergencias: el sismo es un «programa» configurable (hito 14).
- Publica solo agregados, con grupos de menos de 10 suprimidos y un escáner de privacidad en cada
  respuesta pública.

**Ruta propuesta**

1. **Piloto acotado:** una ciudad (Cali, que ya tiene Formulario Único y Tablero Unificado), una
   fuente de apoyo y un tipo de apoyo, durante unas semanas.
2. **Papel del MinTIC:** poner el canal y la apropiación (línea oficial, formación de comerciantes y
   de operadores en terreno) y la norma de interoperabilidad. Las alcaldías son dueñas del registro.
3. **Medir** las dos métricas del reto: comerciantes en un registro único y apoyos consultables
   públicamente. Hoy no tienen línea base.

**Lo que falta para que una entidad lo pueda recibir**

| Requisito | Estado hoy |
|---|---|
| Persistencia | El estado vive en memoria y se pierde al reiniciar. |
| Autenticación | Usuario y clave de demostración en el código (`prototipo/back/src/login.js`). |
| Identidad de las fuentes | Lista fija; no hay cuentas institucionales ni NIT verificado al entrar. |
| Remitente oficial | SMS por un proveedor de prueba con 100 mensajes; WhatsApp simulado en `master`. |
| Tratamiento de datos (Ley 1581) | Hay consentimiento en el chat. Faltan responsable, política, encargado y el trámite de supresión. |
| Tablero público real | Parte de la portada usa el estado local del navegador, no `/api/publico`. |
| Contratación | El reto lo dice: el prototipo no compromete compra. Al ser software libre, la vía es adopción y operación, no licencia. |
| Dependencia de terceros | Croma y ClickHouse Cloud son servicios privados; en producción irían por convenio o por X-Road. |

Quiénes deben estar en la mesa, según el reto: secretarías de desarrollo económico de las tres
alcaldías, gobernaciones, MinCIT, cámaras de comercio, UNGRD y operadores de pagos.

## 3. Qué la diferencia de una solución genérica de IA

**Primero el hecho:** en `master` no hay ninguna llamada a un modelo de lenguaje. La detección de
anomalías son reglas y estadística (`prototipo/back/src/anomalias.js`). La rúbrica de solución
técnica (25 %) dice «usa IA y datos con criterio», y uno de los jurados viene de Claude Community.
Presentar a Llegó como «una solución de IA» sería falso y se nota al abrir el repositorio.

Lo que sí la separa de la respuesta genérica («un chatbot y un tablero»):

| La solución genérica | Llegó |
|---|---|
| Un chatbot que responde preguntas | Un flujo corto y determinista que cabe en un SMS de 160 caracteres. |
| La IA decide o puntúa a las personas | Las reglas explican por qué algo es raro y una persona decide. Solo una cédula cancelada por muerte bloquea sola. |
| Precisión afirmada | Precisión medida con un conjunto que el detector no vio, con los fallos publicados (`docs/hitos.md`). |
| Datos personales hacia un modelo | Nada personal sale del registro: ni al tablero, ni a la analítica, ni a la bitácora. |
| «Confíe en el sistema» | Verificación que corre en el navegador de quien mira. |

**La posición honesta, y la más fuerte ante este jurado:** «el criterio fue no poner un modelo
donde una regla explicable basta, y medir lo que hay». Eso es usar IA con criterio. Lo que falta es
mostrar **dónde sí** aporta un modelo sin romper la tesis: en entender a la gente, no en decidir
sobre ella (sección 5).

## 4. Rastros de AI slop

Ordenados por cuánto le cuestan al equipo ante el jurado.

| Hallazgo | Dónde | Por qué importa | Qué hacer |
|---|---|---|---|
| Nota de voz fingida | `prototipo/front/app.js:866` y `:788` | El botón de voz inserta una frase escrita de antemano y la muestra como «Transcripción». Parece una función de IA que no existe. | Rotularla como simulación o quitarla. Es el mejor candidato para una función real (sección 5). |
| Plantillas ajenas en la raíz | `AGENTIC-LOOP-TEMPLATE.md`, `AGENT-ORCHESTRATION-TEMPLATE.md` | 671 líneas sobre cómo configurar agentes, sin relación con el producto, en un repositorio público. | Sacarlas del repositorio. **Pendiente de confirmar con el equipo.** |
| Pendientes sin llenar | `.claude/CLAUDE.md`, `.claude/agents/implementador.md` | Marcadores `<PENDIENTE>` de una plantilla que nunca se completó. | Corregido en esta rama. |
| Cifra vieja | `docs/hitos.md:11` decía «49 pruebas» | Hay 70. Una cifra falsa en el documento de «cómo se comprueba». | Corregido en esta rama. |
| Rúbrica equivocada | `video/guion.md:12` | El guion se ordenó con criterios que no son los del reto (30/25/25/20 en vez de 30/25/20/15/10): le da 20 % a «ejecución» y nada a innovación ni a pitch. | Corregido en esta rama. Revisar el video contra la tabla nueva. |
| Promesa sin respaldo | `docs/hitos.md`, hito 1 | Decía «se inscribe por WhatsApp»; en `master` WhatsApp es una simulación en la página. | Corregido en esta rama. |
| Metadato sin uso | `prototipo/front/index.html:7` | `<meta name="claude:search">` no es un estándar ni lo lee nada. | Cambiarlo por `<meta name="description">`. |
| Amplitud sobre profundidad | 16 hitos; Bitcoin, ClickHouse, Terraform, Croma | Mucha superficie con «simulado por defecto», mientras el tablero público no lee la API. Es la forma típica de un proyecto generado: muchas piezas, pocas conectadas. | En el pitch, mostrar tres cosas que funcionan de verdad, no dieciséis. |
| Un solo archivo de 173 kB | `prototipo/front/app.js` | 1.777 líneas con HTML en cadenas y estilos en línea. Funciona, pero nadie lo puede mantener. | Después de la entrega. |
| Documentación que se contradice | `prototipo/README.md` | La sección «Pendiente» y «Limitaciones» repiten y a veces difieren del README raíz. | Después de la entrega: una sola lista de pendientes. |

**Lo que no es slop y conviene conservar:** el eval con semilla oculta y fallos publicados, la
sección «Lo que no está probado», los titulares que dicen el hallazgo, `DISEÑO.md` con reglas de
color con significado, y el SMS limitado a un segmento GSM-7. Eso es criterio, y un jurado técnico
lo reconoce.

## 5. AI Engineering con la API de Claude

Regla de diseño: **el modelo entiende y explica; el registro decide.** Ningún uso de abajo cambia
quién recibe un apoyo, y todos tienen un camino determinista cuando la API no responde, igual que
Croma degrada a «por confirmar».

### Cuatro usos, por valor

| # | Uso | Dónde entra | Qué recibe el modelo | Qué devuelve |
|---|---|---|---|---|
| 1 | **Entender texto libre en SMS y WhatsApp** | `prototipo/back/src/sms.js`, estados `datos` y `venta` | El mensaje, con la cédula ya separada por expresión regular y reemplazada por un marcador | JSON validado: ciudad, actividad, tipo de daño, intención (`inscribir`, `estado`, `reportar`, `no_me_llego`) |
| 2 | **Explicar una anomalía en lenguaje llano** | `GET /api/funcionarios/anomalias` | El hallazgo ya calculado: tipo, cifras, fuente, sin personas | Dos frases para el funcionario y qué revisar primero |
| 3 | **Agrupar reportes ciudadanos** | `GET /api/funcionarios/reportes` | Textos anónimos de una comuna | Temas, cuántos reportes por tema, y cuáles parecen el mismo hecho |
| 4 | **Tutor de «Cuentas claras»** | Tras confirmar LLEGÓ (sección 6) | Costo, precio, gastos y días: solo números | Una explicación corta y un siguiente paso, en 160 caracteres |

El uso 1 es el que más cambia el producto: hoy el SMS exige `cédula, nombre, ciudad` separados por
comas y `actividad, daño` con un número. Quien escribe «soy rosa vendo arepas en la galeria se me
cayo el puesto» no pasa. Es además la versión real de la nota de voz que hoy se finge.

### Cómo construirlo

- **SDK oficial** `@anthropic-ai/sdk`, en un módulo aparte (`prototipo/back/src/ia.js`) con la misma
  forma que `croma.js`: caché, tiempo límite y modo simulado sin llave. Sería la primera dependencia
  de la API, que hoy no tiene ninguna: es una decisión del equipo, no un detalle.
- **Modelo:** `claude-opus-5-5` por defecto, con `output_config: { effort: "low" }` para
  clasificación y extracción (en ese modelo el pensamiento no se puede apagar; se regula con
  `effort`). Para el volumen de SMS, `claude-haiku-5-5` cuesta 40 veces menos por token
  ($0,10/$0,50 frente a $4/$20 por millón): la elección se toma **midiendo los dos con el eval**,
  no por intuición.
- **Salida estructurada:** `output_config.format` con un esquema JSON, o `client.messages.parse()`.
  Nada de pedirle «responde en JSON» y analizar texto. Revisar `stop_reason` antes de leer el
  contenido: puede ser `refusal` o `max_tokens`.
- **Caché de prompt:** las instrucciones y los ejemplos van fijos al inicio con `cache_control`; el
  mensaje del comerciante va al final. Sin fechas ni identificadores en la parte fija, o la caché no
  acierta.
- **Lotes:** los usos 2 y 3 no son urgentes; por la API de lotes cuestan la mitad.

### Guardarraíles, que aquí son el producto

1. **Sin datos personales en el prompt.** La cédula y el teléfono se extraen por regla y se
   sustituyen antes de llamar; el nombre no se envía. Extender el escáner de privacidad de `core.js`
   para que revise también lo que sale hacia la API.
2. **El modelo no escribe en el registro.** Propone campos; `store.js` valida ciudad, tipo de apoyo y
   duplicidad como hoy. Una salida que no valida cae al flujo de comas.
3. **Confirmación del comerciante.** Antes de inscribir, el sistema repite lo que entendió
   («Entendí: vende arepas en Pereira, perdió el puesto. 1 sí, 2 corregir»).
4. **Rastro.** Cada respuesta del modelo queda marcada como generada, con el modelo y la versión
   del prompt, y el funcionario ve siempre el dato original al lado.
5. **Tratamiento de datos.** Un proveedor de IA es un encargado y hay transferencia internacional:
   hay que declararlo en la política de la Ley 1581 antes de un piloto.

### Medirlo, como ya se mide lo demás

Extender `prototipo/back/eval/` con el mismo método: un generador con semilla que produzca mensajes
difíciles (sin comas, sin tildes, con errores, mezclando dos intenciones, con ruido) y su etiqueta
de verdad; un validador que cuente campos correctos por tipo; y la misma regla de no ajustar el
prompt mirando el conjunto oculto. La cifra que importa no es «acierta 95 %» sino **cuántas
inscripciones que hoy fallan pasan, y cuántas pasan mal**.

Para probarlo en local: `ant auth login` (o definir `ANTHROPIC_API_KEY`). La llave nunca va al
repositorio; se agrega a `prototipo/.env.example` vacía.

## 6. Educación financiera

**Lo que hay:** «Cuentas claras» (`prototipo/front/app.js:777`) calcula cuánto vender al día a
partir de costo, precio, gastos fijos y días, y lo lee en voz alta. Solo está en la web, dentro de la
vista del comerciante, plegada, y nada lleva hasta ella salvo una frase del chat (`app.js:960`).

**Dónde ponerla:** dentro del ciclo del apoyo, en los dos momentos en que el comerciante ya está
atento y tiene algo que decidir. Una pestaña «Aprende» sería lo genérico y nadie la abre.

| Momento | Qué se ofrece | Canal |
|---|---|---|
| Confirma LLEGÓ por un capital semilla o un kit | «¿Quiere saber cuánto vender al día para que le rinda? Responda CUENTAS.» | SMS, WhatsApp |
| Responde «a medias» o «no» a «¿volvió a vender?» | Una lección según lo que dijo que le falta | SMS, WhatsApp, voz |
| Recibe un segundo apoyo de otro tipo | La lección siguiente, no la misma | El mismo |

**Cómo se ve por SMS:** un comando nuevo en la máquina de estados de `sms.js`, con el mismo límite
de 160 caracteres y de cuota:

```
CUENTAS
> Cuanto le cuesta hacer una unidad? Responda solo el numero.
1200
> En cuanto la vende?
2500
> Gana 1300 por unidad. Para cubrir sus gastos debe vender 26 al dia. Responda MAS para el siguiente paso.
```

**Contenido:** cinco lecciones de un mensaje cada una, en este orden: separar la plata del negocio
de la de la casa; cuánto vender al día; qué es un «gota a gota» y cuánto cuesta de verdad; para qué
sirve una billetera digital y cómo recibir pagos con ella; cómo guardar para reponer mercancía. La
última es el puente a «reinventarse con tecnología»: cobrar por QR o por llave, y mostrar el
producto por WhatsApp.

**Tres condiciones**

- **El contenido no lo inventa el equipo ni un modelo.** La Dirección de Apropiación de TIC ya tiene
  programas de formación; el reto lo dice. Llegó es el canal que los lleva a quien no llega a un
  curso. Para lo financiero, el material de Banca de las Oportunidades. Un modelo puede adaptar el
  ejemplo al negocio de la persona (sección 5, uso 4), no redactar la lección.
- **Nunca es requisito para recibir.** Si la lección condiciona el apoyo, deja de ser educación.
- **Se mide en agregado y se publica:** cuántos empezaron, cuántos terminaron, y si quienes la
  tomaron responden más «sí volví a vender». Esa última cifra une la educación con la métrica de
  reactivación que ya está en la portada.

## 7. Llegar a quienes están más lejos de la tecnología

**Lo que ya está bien resuelto**

- SMS sin datos móviles, en un solo segmento GSM-7, sin tildes ni emojis (`sms.js:37`).
- «Inscribir a un compañero» desde el chat: una persona con celular inscribe a otra.
- Texto base de 18 px, controles de 44 px, lectura en voz alta de la calculadora.
- Cuatro respuestas para quedar inscrito.

**Lo que deja gente por fuera**

| Barrera | Quién queda por fuera | Propuesta |
|---|---|---|
| El código LLEGÓ llega a un celular | Quien no tiene teléfono o lo comparte | **Vale impreso** con códigos de un solo uso, entregado por el funcionario al inscribir. Está en el diseño del flujo y no en el prototipo. Es la brecha más importante: sin esto la tesis no cubre a los más vulnerables. |
| Hay que escribir con comas y números | Quien lee o escribe con dificultad | Texto libre (sección 5, uso 1) y **nota de voz real** por WhatsApp. |
| Hay que saber que existe | Quien no se entera | **Registro asistido** en plazas y galerías por operadores con una tableta, y líderes de asociación con cupo de inscripciones. El detector `inscripciones_en_lote` ya vigila el abuso. |
| Sin señal no hay código | Zonas con mala cobertura | La entrega queda «sin confirmar» y se confirma después; hay que decirlo en la pantalla de la fuente. Modo sin conexión solo para operadores institucionales. |
| Solo español escrito | Comunidades étnicas, personas sordas o con baja visión | El reto las nombra como prioridad. Mensajes de voz grabados y revisión de lectores de pantalla. |
| Miedo a la estafa | Quien desconfía de un SMS que pide la cédula | Un solo remitente oficial y la regla repetida en cada mensaje: Llegó no pide dinero ni envía enlaces. |
| Llamar es más natural que escribir | Adultos mayores | Línea de voz con menú (IVR) que corre la misma máquina de estados. |

**Para el pitch:** la frase es «el canal más sencillo no es WhatsApp, es una persona con una hoja».
El vale impreso y el registro asistido cuestan poco y son lo que la rúbrica de viabilidad llama
«fácil para personas con pocas habilidades digitales».

## 8. El onboarding de la demo

**Veredicto: no deja claro lo que tiene el proyecto.** El jurado ve bien el camino feliz y casi nada
de lo que distingue a Llegó.

**Lo que encuentra quien llega**

1. Un login (`prototipo/front/index.html:545`). Las credenciales están en la misma pantalla, lo cual
   ayuda, pero la página «pública» que la ciudadanía consulta «sin registrarse» queda detrás de una
   clave. Es una contradicción visible en los primeros cinco segundos.
2. La portada, con nueve secciones. La tesis es la quinta.
3. Un botón flotante «0/7 Recorrido» abajo a la derecha (`index.html:569`). Es la única guía y hay
   que descubrirla.

**Lo que el recorrido cubre y lo que no** (`STEPS` en `prototipo/front/app.js:1477`)

| Criterio de la rúbrica | En el recorrido | Existe pero no se muestra |
|---|---|---|
| Impacto (30 %): seguir un apoyo de principio a fin | Sí, los siete pasos | — |
| Técnica (25 %): cruce, duplicidades, agregados, datos abiertos | Consulta sí o no | El duplicado bloqueado, las anomalías y el caso dorado, las cifras de SECOP y DANE, la descarga de datos abiertos, la analítica |
| Innovación (20 %): canales que ya usa, abrir la información | Inscripción por chat | El SMS sin datos, la bitácora que se rompe al alterarla, el reporte ciudadano |
| Viabilidad (15 %): gama baja, pocas habilidades | — | «Cuentas claras» con voz, programas para otras emergencias |
| Pitch (10 %): la historia de un comerciante | Sí | — |

El recorrido nunca lleva al duplicado detenido, que es la escena 6 del video y la respuesta directa
a «unos reciben dos veces». Tampoco dice qué es real y qué es simulado; esa información está en el
README, que el jurado no lee mientras prueba.

**Otros tropiezos**

- El paso 1 dice «Por WhatsApp» y en `master` es una simulación local; el SMS sí usa la API.
- El paso 2 lleva a la vista `coordinacion`, que en pantalla se llama «Funcionarios»: dos nombres
  para lo mismo.
- Los pasos «se marcan solos» pero no dicen qué hacer al llegar a cada vista.
- Las cifras de la portada salen del estado del navegador y las de los datos abiertos, de la API;
  la propia página avisa que «pueden diferir» (`app.js:444`).

**Arreglos, por costo**

| Cuándo | Qué |
|---|---|
| Antes de las 13:00, sin código | En la entrega y en el README: una ruta de tres minutos con seis paradas y qué mirar en cada una, y la tabla de «real / simulado». |
| Antes de las 13:00, una línea | Abrir el recorrido la primera vez que alguien entra, en lugar de esperar a que encuentre el botón. |
| Antes de las 13:00, texto | Agregar tres pasos al recorrido: «Otra fuente intenta lo mismo: se bloquea», «Las alertas: decide una persona» y «Altera la bitácora y mira cómo se rompe». |
| Después | Sacar la portada pública de detrás del login y dejar la clave solo para los perfiles de trabajo. |
| Después | Una instrucción de una línea al llegar a cada vista desde el recorrido. |

## Prioridades para las horas que quedan

| # | Acción | Costo | A qué criterio le suma |
|---|---|---|---|
| 1 | Abrir README, video y publicación con la frase de la tesis | Minutos | Pitch, impacto |
| 2 | Decir de frente cómo se usa IA: reglas medidas hoy, modelo solo para entender a la gente | Minutos | Técnica |
| 3 | Revisar el video contra la rúbrica real (innovación 20 %, pitch 10 %) | Media hora | Todos |
| 4 | Ruta de tres minutos para el jurado, con el duplicado y la bitácora alterada | Media hora | Técnica, innovación |
| 5 | Rotular o quitar la nota de voz fingida | Minutos | Confianza |
| 6 | Decidir si se fusiona `feat/whatsapp-kapso`: convierte «WhatsApp simulado» en real | Riesgo a evaluar | Innovación |
| 7 | Mencionar el vale impreso y el registro asistido como siguiente paso | Minutos | Viabilidad |

Lo demás (API de Claude, educación financiera por SMS, persistencia) es la hoja de ruta: se cuenta,
no se construye hoy.
