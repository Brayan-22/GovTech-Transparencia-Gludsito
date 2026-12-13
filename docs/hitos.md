# Llegó: qué prometemos y cómo se comprueba

Cada hito dice qué hace Llegó, cómo lo verifica cualquier persona y qué evidencia lo demuestra.
Todo corre con datos sintéticos, salvo las cifras de SECOP II y del DANE, que son reales y citadas.

Para verificarlo todo:

```bash
cd prototipo
docker compose up -d --build     # abre http://localhost:8080
cd back && npm test              # 24 pruebas automáticas
```

## Hitos

| # | Hito (lo que pide el reto) | Cómo se verifica | Evidencia |
|---|---|---|---|
| 1 | **Registro por un canal sencillo.** El comerciante se inscribe por WhatsApp con su cédula y su negocio. | Vista *Comerciante*: escribir `hola` y seguir la conversación. | Recorrido de la demo, paso 1. |
| 2 | **Registro único de las tres ciudades.** Una sola base para Manizales, Pereira y Cali. | `GET /api/salud` devuelve el total de personas del registro único. | Prueba «salud y catálogo». |
| 3 | **Duplicidades detectadas antes de entregar.** No se entrega dos veces el mismo tipo de apoyo a la misma persona, sin importar la ciudad ni la fuente. | `POST /api/entregas` dos veces con la misma cédula y el mismo apoyo: la segunda responde 409. | Prueba «consulta sí o no, entrega con código LLEGÓ y bloqueo de duplicado». |
| 4 | **Cédula verificada en la Registraduría.** Una cédula cancelada por muerte no recibe. | `POST /api/funcionarios/verificar-cedula` con `9555000111` (cédula de prueba). Con `CROMA_API_KEY` consulta la Registraduría real vía Croma. | Pruebas «una cédula fallecida no puede recibir» y «Croma real: traduce las respuestas y degrada a “por confirmar”». |
| 5 | **Entrega registrada: qué, cuánto, cuándo y dónde.** La entrega solo cuenta como confirmada cuando el comerciante dicta su código LLEGÓ. | Vista *Fuente de apoyo*: consultar una cédula, entregar y confirmar con el código. | Prueba del flujo de entrega; la constancia se consulta con `GET /api/constancias/:codigo`. |
| 6 | **El comerciante consulta su estado y puede reclamar.** Si no recibió, la entrega pasa a disputa y sale del conteo público. | Vista *Comerciante*: escribir `estado`; luego «No me llegó». | Prueba «disputa sale del conteo y la resuelve un funcionario». |
| 7 | **Tablero público solo con agregados.** Nunca cédulas, nombres ni grupos de menos de 10. | `GET /api/publico` incluye `verificacion_privacidad` con el resultado del escáner. | Prueba «los datos públicos no exponen cédulas, nombres ni grupos pequeños». |
| 8 | **La ciudadanía reporta irregularidades sin identificarse.** Con límite contra el abuso. | Portada: «Reportar algo raro». `POST /api/reportes` cuatro veces el mismo día: la cuarta se rechaza. | Prueba «reportes: límite de 3 por dispositivo al día». |
| 9 | **Anomalías detectadas solas; decide una persona.** Ocho detectores explicables ordenados por riesgo. | Vista *Funcionarios*, pestaña Anomalías. `GET /api/funcionarios/anomalias`. | Pruebas «cada anomalía explica por qué y qué hacer» y «datos limpios no generan alertas de fuente». |
| 10 | **Caso dorado con validador.** Se siembran anomalías conocidas y el detector debe encontrarlas todas. | `GET /api/funcionarios/anomalias` → `caso_dorado.detectados` igual a `esperados` y `faltantes` vacío. | Prueba «el caso dorado se detecta completo» (4 de 4). |
| 11 | **Cifras reales de datos.gov.co y del DANE.** | Portada, sección de contratos de urgencia. `GET /api/datos-reales`. Para actualizar: `npm run datos`. | Prueba «datos reales: SECOP y DANE con fuente y enlace». Cada contrato enlaza a su página en SECOP. |
| 12 | **Analítica a escala.** Cada acción es un evento sin datos personales en ClickHouse Cloud; se cruza lo contratado en SECOP con lo confirmado. | Vista *Funcionarios*, pestaña Analítica. `GET /api/funcionarios/analitica` dice si calculó en `clickhouse` o en `memoria`. | Pruebas «ClickHouse: envía eventos sin datos personales y consulta con SQL fijo» y «ClickHouse apagado: la analítica se calcula en memoria sin red». |
| 13 | **Proceso a prueba de alteraciones.** Cada acto se encadena por hash y la huella se sella en Bitcoin con OpenTimestamps. | Portada: «Verificar en mi navegador»; en demo, «simular que alguien cambia una entrega vieja» rompe la cadena en ese acto. Fuera de Llegó: `ots verify` o opentimestamps.org con el sello y el `.ots`. | Pruebas de `test/bitacora.test.js`: encadenado, sin datos personales, alteración detectada, sello con 32 bytes y `.ots` válido, verificación idéntica en el navegador. El primer sello real lo aceptó el calendario de OpenTimestamps y el cliente oficial lo leyó como pendiente en Bitcoin. |
| 14 | **Sirve para cualquier emergencia.** El sismo es un programa; se pueden crear otros. | Vista *Funcionarios*, pestaña Programas. `POST /api/funcionarios/programas`. | Prueba «se puede crear otro programa (no solo el sismo)». |

## Caso dorado

Al arrancar, el sistema siembra cuatro anomalías que conocemos de antemano:

1. Una cédula cancelada por muerte que recibió capital semilla.
2. Una cédula registrada con un nombre totalmente distinto al del registro.
3. Una fundación que registró 13 entregas el mismo día en el mismo parque.
4. La misma fundación, con 0 % de entregas confirmadas, frente a un promedio mucho mayor.

El validador (`evaluarCasos` en `prototipo/back/src/anomalias.js`) compara lo esperado con lo
detectado. Si un cambio de código deja de encontrar alguna, la prueba falla.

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
- El acceso con usuario y clave es temporal y de demostración (credenciales en el código, sesión firmada de 12 h); no sustituye una autenticación institucional.
