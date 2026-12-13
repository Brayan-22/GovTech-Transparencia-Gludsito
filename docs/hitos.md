# Llegó: qué prometemos y cómo se comprueba

Cada hito dice qué hace Llegó, cómo lo verifica cualquier persona y qué evidencia lo demuestra.
Todo corre con datos sintéticos, salvo las cifras de SECOP II y del DANE, que son reales y citadas.

Para verificarlo todo:

```bash
cd prototipo
docker compose up -d --build     # abre http://localhost:8080
cd back && npm test              # 117 pruebas automáticas (con OTS_DESACTIVADO=1 si hay internet)
npm run eval                     # caso dorado oculto
```

## Hitos

| # | Hito (lo que pide el reto) | Cómo se verifica | Evidencia |
|---|---|---|---|
| 1 | **Registro por un canal sencillo.** El comerciante se inscribe por chat con su cédula y su negocio: por SMS con el motor de la API, o en el simulador de WhatsApp de la página (sin número real). | Vista *Comerciante*: elegir «SMS, sin datos», escribir `HOLA` y seguir la conversación. | Recorrido de la demo, paso 1. |
| 2 | **Registro único de las tres ciudades.** Una sola base para Manizales, Pereira y Cali. | `GET /api/salud` devuelve el total de personas del registro único. | Prueba «salud y catálogo». |
| 3 | **Duplicidades detectadas antes de entregar.** No se entrega dos veces el mismo tipo de apoyo a la misma persona, sin importar la ciudad ni la fuente. | `POST /api/entregas` dos veces con la misma cédula y el mismo apoyo: la segunda responde 409. | Prueba «consulta sí o no, entrega con código LLEGÓ y bloqueo de duplicado». |
| 4 | **Cédula verificada en la Registraduría.** Una cédula cancelada por muerte no recibe. | `POST /api/funcionarios/verificar-cedula` con `9555000111` (cédula de prueba). Con `CROMA_API_KEY` consulta la Registraduría real vía Croma. | Pruebas «una cédula fallecida no puede recibir» y «Croma real: traduce las respuestas y degrada a “por confirmar”». |
| 5 | **Entrega registrada: qué, cuánto, cuándo y dónde.** La entrega solo cuenta como confirmada cuando el comerciante dicta su código LLEGÓ. | Vista *Fuente de apoyo*: consultar una cédula, entregar y confirmar con el código. | Prueba del flujo de entrega; la constancia se consulta con `GET /api/constancias/:codigo`. |
| 6 | **El comerciante consulta su estado y puede reclamar.** Si no recibió, la entrega pasa a disputa y sale del conteo público. | Vista *Comerciante*: escribir `estado`; luego «No me llegó». | Prueba «disputa sale del conteo y la resuelve un funcionario». |
| 7 | **Tablero público solo con agregados.** Nunca cédulas, nombres ni grupos de menos de 10. | `GET /api/publico` incluye `verificacion_privacidad` con el resultado del escáner. | Prueba «los datos públicos no exponen cédulas, nombres ni grupos pequeños». |
| 8 | **La ciudadanía reporta irregularidades sin identificarse.** Con límite contra el abuso. | Portada: «Reportar algo raro». `POST /api/reportes` cuatro veces el mismo día: la cuarta se rechaza. | Prueba «reportes: límite de 3 por dispositivo al día». |
| 9 | **Anomalías detectadas solas; decide una persona.** Diez detectores explicables ordenados por riesgo. | Vista *Funcionarios*, pestaña Anomalías. `GET /api/funcionarios/anomalias`. | Pruebas «cada anomalía explica por qué y qué hacer» y «datos limpios no generan alertas de fuente». |
| 10 | **Caso dorado con validador.** Se siembran anomalías conocidas y el detector debe encontrarlas todas. | `GET /api/funcionarios/anomalias` → `caso_dorado.detectados` igual a `esperados` y `faltantes` vacío. | Prueba «el caso dorado se detecta completo» (4 de 4). |
| 11 | **Cifras reales de datos.gov.co y del DANE.** | Portada, sección de contratos de urgencia. `GET /api/datos-reales`. Para actualizar: `npm run datos`. | Prueba «datos reales: SECOP y DANE con fuente y enlace». Cada contrato enlaza a su página en SECOP. |
| 12 | **Analítica a escala.** Cada acción es un evento sin datos personales en ClickHouse Cloud; se cruza lo contratado en SECOP con lo confirmado. | Vista *Funcionarios*, pestaña Analítica. `GET /api/funcionarios/analitica` dice si calculó en `clickhouse` o en `memoria`. | Pruebas «ClickHouse: envía eventos sin datos personales y consulta con SQL fijo» y «ClickHouse apagado: la analítica se calcula en memoria sin red». |
| 13 | **Proceso a prueba de alteraciones.** Cada acto se encadena por hash y la huella se sella en Bitcoin con OpenTimestamps. | Portada: «Verificar en mi navegador»; en demo, «simular que alguien cambia una entrega vieja» rompe la cadena en ese acto. Fuera de Llegó: `ots verify` o opentimestamps.org con el sello y el `.ots`. | Pruebas de `test/bitacora.test.js`: encadenado, sin datos personales, alteración detectada, sello con 32 bytes y `.ots` válido, verificación idéntica en el navegador. El primer sello real lo aceptó el calendario de OpenTimestamps y el cliente oficial lo leyó como pendiente en Bitcoin. |
| 14 | **Sirve para cualquier emergencia.** El sismo es un programa; se pueden crear otros. | Vista *Funcionarios*, pestaña Programas. `POST /api/funcionarios/programas`. | Prueba «se puede crear otro programa (no solo el sismo)». |
| 15 | **Un apoyo se sigue de principio a fin.** Seis pasos con su huella: inscrito, verificado, cruzado, entregado, confirmado y sellado; se comprueba en el navegador. | Portada: «Sigue un apoyo», o «Sigue tu apoyo paso a paso» en la constancia. `GET /api/constancias/:codigo`. | Pruebas «constancia: pasos con huellas y sin cédula…», «los códigos de constancia no se pueden adivinar…» y el límite de 15 códigos inexistentes. |
| 16 | **Datos abiertos descargables.** Tablero agregado y bitácora en CSV y JSON. | Portada: «Descarga los datos». `GET /api/abiertos/tablero.csv`. | Pruebas «datos abiertos: …». |

## Caso dorado

Al arrancar, el sistema siembra cuatro anomalías que conocemos de antemano:

1. Una cédula cancelada por muerte que recibió capital semilla.
2. Una cédula registrada con un nombre totalmente distinto al del registro.
3. Una fundación que registró 13 entregas el mismo día en el mismo parque.
4. La misma fundación, con 0 % de entregas confirmadas, frente a un promedio mucho mayor.

El validador (`evaluarCasos` en `prototipo/back/src/anomalias.js`) compara lo esperado con lo
detectado. Si un cambio de código deja de encontrar alguna, la prueba falla.

## Caso dorado oculto

El caso dorado de arriba lo sembramos nosotros y lo conocemos: sirve de prueba de regresión, no de
medida. Para medir de verdad hay un conjunto aparte que el detector nunca vio.

- **Qué contiene** (`prototipo/back/eval/generador.js`, semilla 4081177, distinta de la demo): 327
  comerciantes ficticios de las tres ciudades (cédulas `97…` inventadas), 433 registros de tres tipos
  de lista, 209 entregas de 14 fuentes y 35 anomalías nuevas con su etiqueta de verdad: cédulas
  fallecidas y cédulas que no existen, misma cédula con otro nombre, doble apoyo (misma ciudad, entre
  ciudades y con error de digitación en la cédula), fuentes con baja confirmación o con disputas,
  ráfagas, entregas fuera del territorio, una fuente que consulta sin entregar, un lote de
  inscripciones de un líder, reportes concentrados en una comuna y montos fuera de rango.
- **Casos legítimos difíciles** para medir falsas alarmas: homónimos con cédulas distintas, dos apoyos
  distintos a la misma persona, entrega anulada y reentrega, comerciante que se mudó de ciudad, una
  jornada legítima de 7 entregas confirmadas, líderes con lotes pequeños y el mismo comerciante con
  el nombre escrito distinto o un dígito errado entre listas.
- **Cómo se corre:** `cd prototipo/back && npm run eval`. Sin red y sin `.env`: usa una Registraduría
  ficticia con la misma forma de respuesta que Croma. Escribe `prototipo/back/eval/resultado.json` con
  su resultado, sin fecha. Es determinista: el mismo comando da la misma tabla.
- **Regla:** este conjunto **no se usa para afinar** los detectores ni para decidir umbrales. Si se
  cambia un detector mirando este resultado, el conjunto deja de ser oculto: habría que generar otro
  con otra semilla. Se corre para medir y para publicar la cifra, tal como salga.

### Dos corridas, con la regla

La primera corrida usó la semilla 7340591 y sirvió para **encontrar fallos**; por eso esa semilla ya
no es oculta. Los fallos se corrigieron en `anomalias.js` y la medición vigente se hizo con una
semilla que no se había mirado (4081177), elegida y fijada antes de correrla. Una anomalía
«encontrada» es la que el detector señaló con el tipo correcto sobre la persona, la fuente o la
entrega correcta; una falsa alarma es un hallazgo que no corresponde a ninguna anomalía inyectada.
`npm run eval` usa la semilla vigente; `npm run eval -- --semilla N` prueba otra sin escribir el
resultado. `prototipo/back/eval/resultado.json` no lleva fecha: solo cambia si cambia el resultado.

**Corrida 1: semilla 7340591, antes de corregir (13-dic-2026).**

| Tipo | Casos | Halló | Escapó | Alarmas | Falsas | Precisión | Exhaustividad |
|---|---|---|---|---|---|---|---|
| apoyo_duplicado | 8 | 8 | 0 | 8 | 0 | 100 % | 100 % |
| cedula_fallecida | 5 | 5 | 0 | 5 | 0 | 100 % | 100 % |
| cedula_inexistente | 4 | 4 | 0 | 4 | 0 | 100 % | 100 % |
| cedula_nombres_distintos | 4 | 4 | 0 | 4 | 0 | 100 % | 100 % |
| ciudad_distinta | 0 | 0 | 0 | 7 | 4 | 42,9 % | — |
| consultas_sin_entrega | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| fuente_baja_confirmacion | 2 | 0 | 2 | 1 | 0 | 100 % | 0 % |
| fuente_disputas | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| fuera_de_territorio | 3 | 3 | 0 | 3 | 0 | 100 % | 100 % |
| inscripciones_en_lote | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| monto_fuera_de_rango (sin detector) | 3 | 0 | 3 | 0 | 0 | — | 0 % |
| rafaga_entregas | 2 | 2 | 0 | 3 | 1 | 66,7 % | 100 % |
| reportes_concentrados | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| **Total** | **35** | **30** | **5** | **39** | **5** | **87,2 %** | **85,7 %** |

Fallos que mostró y se corrigieron: el puntaje z de `fuente_baja_confirmacion` usaba media y
desviación de todas las fuentes, incluidas las malas, y se enmascaraba; y no existía un detector de
montos fuera de rango.

**Corrida 2: semilla 4081177, después de corregir (la medición vigente).**

| Tipo | Casos | Halló | Escapó | Alarmas | Falsas | Precisión | Exhaustividad |
|---|---|---|---|---|---|---|---|
| apoyo_duplicado | 8 | 8 | 0 | 8 | 0 | 100 % | 100 % |
| cedula_fallecida | 5 | 5 | 0 | 5 | 0 | 100 % | 100 % |
| cedula_inexistente | 4 | 4 | 0 | 4 | 0 | 100 % | 100 % |
| cedula_nombres_distintos | 4 | 4 | 0 | 4 | 0 | 100 % | 100 % |
| ciudad_distinta | 0 | 0 | 0 | 7 | 4 | 42,9 % | — |
| consultas_sin_entrega | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| fuente_baja_confirmacion | 2 | 0 | 2 | 0 | 0 | — | 0 % |
| fuente_disputas | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| fuera_de_territorio | 3 | 3 | 0 | 3 | 0 | 100 % | 100 % |
| inscripciones_en_lote | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| monto_fuera_de_rango | 3 | 3 | 0 | 3 | 0 | 100 % | 100 % |
| rafaga_entregas | 2 | 2 | 0 | 3 | 1 | 66,7 % | 100 % |
| reportes_concentrados | 1 | 1 | 0 | 1 | 0 | 100 % | 100 % |
| **Total** | **35** | **33** | **2** | **41** | **5** | **87,8 %** | **94,3 %** |

Lo que esta corrida muestra, sin maquillar:

- **El detector de montos funciona** (3 de 3, sin falsas alarmas).
- **`fuente_baja_confirmacion` sigue escapándose** (dos fuentes, con 10 % y 31 % confirmado). La
  estadística robusta no alcanzó: el conjunto tiene 5 fuentes malas entre 11 con 8 o más entregas
  (45 %), cerca del límite en que mediana y MAD también dejan de servir. Es un escenario extremo; queda
  como límite conocido y no se ajustó.
- **Falsas alarmas:** la jornada legítima de 7 entregas dispara `rafaga_entregas` (umbral mínimo de 6) y
  4 comerciantes que se mudaron dan «ciudad distinta» (severidad baja, que el propio detector describe
  como «puede ser legítimo»).
- **Brecha:** las ráfagas «en minutos» no se pueden medir porque la entrega solo guarda el día.
- El conjunto es pequeño (35 anomalías): las cifras indican, no demuestran. Otra semilla puede mover
  unos puntos.

## Cifras reales usadas

| Cifra | Valor | Fuente |
|---|---|---|
| Contratos de urgencia manifiesta en Cali, Pereira y Manizales desde el 10-ago-2026 | 566 contratos, $260,7 mil millones | [SECOP II, datos.gov.co (jbjy-vk9h)](https://www.datos.gov.co/Gastos-Gubernamentales/SECOP-II-Contratos-Electr-nicos/jbjy-vk9h), consultado el 12-dic-2026 |
| Los mismos, del 10-ago al 12-dic de 2025 | 9 contratos | Misma fuente |
| Contratos para comerciantes y unidades productivas desde el sismo | 13 contratos, $17,5 mil millones | Misma fuente (filtro en `prototipo/back/scripts/actualizar-datos.js`) |
| Proporción de ocupados informales, jul-sep 2026 | Cali A.M. 44,5 %; Pereira A.M. 38,4 %; Manizales A.M. 33,9 % | [DANE, GEIH, anexo de informalidad](https://www.dane.gov.co/files/operaciones/GEIH/anex-GEIHEISS-jul-sep2026.xlsx) |
| Ocupados informales, jul-sep 2026 | Cali A.M. 502.600; Pereira A.M. 116.700; Manizales A.M. 82.100 | Misma fuente |
| Unidades productivas afectadas en Cali | 7.263 | [Reto «Apoyos que se pueden seguir», MinTIC](https://hack.usecroma.com/retos/apoyos-que-se-pueden-seguir) |

## Lo que no está probado

- Croma solo se ha probado con respuestas simuladas; falta una consulta con la llave real.
- ClickHouse solo se ha probado con respuestas simuladas; falta la carga real con la contraseña del servicio.
- WhatsApp sigue simulado en la página. El SMS ya tiene canal con webhook firmado, simulador web conectado y presupuesto de cuota (ver «Canal SMS (prueba de concepto)» en `prototipo/README.md`); falta confirmar el envío real con la guía del proveedor y llenar el número de prueba.
- Los contratos de SECOP se filtran por palabras del objeto; un contrato para comerciantes con otra
  redacción no aparece.
- La demo abre sin usuario ni clave (sesión de invitado en modo demo): las vistas de funcionario y de fuente de apoyo quedan a la vista de cualquiera. Un despliegue real necesita autenticación institucional.
- La guía «Qué hacer con la plata del apoyo» es orientación general, no asesoría financiera. Las cifras del reparto salen de reglas fijas (`finanzas.js`); la explicación y las preguntas libres las redacta una IA (Claude, `asesor.js`) apoyada en esas reglas. Ni los textos ni las respuestas de la IA los ha revisado una entidad financiera, y la IA puede equivocarse. Sin `CLAUDE_API_KEY`, si la API falla o pasado el tope de consultas, responden solo las reglas fijas. Las preguntas viajan a la API de Anthropic sin números largos (cédulas, teléfonos), pero el texto libre podría llevar otros datos: el chat pide no escribirlos.
- El geovisor ubica cada comuna o sector de forma aproximada y depende de OpenStreetMap y de unpkg.com para cargar el mapa.
