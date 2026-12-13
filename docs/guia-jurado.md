# Guía del jurado: cada criterio, dónde verlo y cómo comprobarlo

Llegó es un registro único de apoyos para comerciantes y vendedores informales afectados por el
sismo en Manizales, Pereira y Cali. Antes de entregar, la entidad consulta si la persona ya recibió;
la entrega solo cuenta cuando el comerciante dicta su código LLEGÓ; la ciudadanía ve cifras
agregadas y cualquiera puede comprobar que nadie cambió el historial.

- **Probarlo:** <PENDIENTE: enlace desplegado> · usuario `jurado`, clave `Llego2026`.
- **Recorrido guiado:** botón «Recorrido de la demo» (abajo a la derecha), siete pasos.
- **Todo con datos ficticios**, salvo las cifras de SECOP II (datos.gov.co) y del DANE, reales y
  enlazadas a su fuente.
- **En local:** `cd prototipo && docker compose up -d --build` (http://localhost:8080) y
  `cd back && npm test` (49 pruebas) · `npm run eval` (caso dorado oculto).

Los criterios y pesos son los de la página del reto «Apoyos que se pueden seguir». Las pruebas se
citan por su nombre en `prototipo/back/test/`.

## Impacto público (30 %): un apoyo se sigue de principio a fin y el comerciante sabe en qué va

| Qué pide | Dónde se ve | Cómo se comprueba |
|---|---|---|
| Seguir un apoyo de principio a fin | **Sigue tu apoyo**: portada → «Sigue un apoyo» (botón del titular y segunda sección) → «Probar con un apoyo de ejemplo» (usa `GET /api/apoyo-ejemplo`, una entrega sembrada y ya sellada), o el botón «Sigue tu apoyo paso a paso» en la constancia. Seis pasos: inscrito → cédula verificada → cruzado sin duplicados → entregado → confirmado por el comerciante → sellado | `GET /api/constancias/:codigo`. Prueba «constancia: pasos con huellas y sin cédula, nombre, teléfono, código LLEGÓ ni lugar exacto» |
| Que el comerciante sepa en qué va | Vista *Comerciante*: escribir `hola`, luego `estado`; si no recibió, «No me llegó» | Prueba «disputa sale del conteo y la resuelve un funcionario» y «constancia: refleja disputa y anulación tal cual» |
| Que el informal, hoy por fuera de los registros, quede identificado | Inscripción por chat (WhatsApp o SMS sin datos) y verificación de la cédula en la Registraduría | Vista *Funcionarios*: la lista de quienes **siguen sin apoyo**, por ciudad |

## Solución técnica (25 %): cruza las tres ciudades, detecta duplicidades y publica solo agregados

| Qué pide | Dónde se ve | Cómo se comprueba |
|---|---|---|
| Cruce de las tres ciudades y de todas las fuentes | Un solo registro para Manizales, Pereira y Cali; la llave es la cédula, con tolerancia a errores de digitación | `GET /api/salud` (personas únicas). Vista *Funcionarios*: «estaban en más de una lista» |
| Duplicidades **antes** de entregar | Vista *Fuente de apoyo*: la consulta responde solo «sí, ya tiene» o «no tiene» | `POST /api/entregas` dos veces con la misma cédula y apoyo: la segunda da 409. Prueba «consulta sí o no, entrega con código LLEGÓ y bloqueo de duplicado» |
| Solo información agregada o anonimizada | Tablero público; ningún grupo de menos de 10 personas | Prueba «los datos públicos no exponen cédulas, nombres ni grupos pequeños» |
| Datos de datos.gov.co y del DANE | Portada, sección de contratos: SECOP II con enlace a cada contrato, informalidad del DANE por ciudad | `GET /api/datos-reales`. Prueba «datos reales: SECOP y DANE con fuente y enlace» |
| IA y datos con criterio | Diez detectores de anomalías explicables; decide una persona | Caso dorado sembrado: prueba «el caso dorado se detecta completo» |
| Validación contra lo que el sistema nunca vio | **Caso dorado oculto**: anomalías nuevas con otra semilla | `npm run eval`: 33 de 35 halladas, 87,8 % de precisión. Las dos corridas, los fallos y la regla de no afinar con el conjunto están en [`hitos.md`](hitos.md#caso-dorado-oculto) |

## Innovación (20 %): llegar al informal por los canales que ya usa y abrir la información

| Qué pide | Dónde se ve | Cómo se comprueba |
|---|---|---|
| Canales que el informal ya usa | Vista *Comerciante*: chat tipo WhatsApp y SMS sin datos. Llegó nunca envía enlaces ni pide dinero | Simulado en la página: ver [lo que no está probado](hitos.md#lo-que-no-está-probado) |
| El apoyo cuenta cuando quien recibe dice que llegó | Código LLEGÓ de 4 dígitos, que dicta el comerciante al recibir | Prueba «consulta sí o no, entrega con código LLEGÓ y bloqueo de duplicado» |
| Abrir la información a la ciudadanía | Portada → «Descarga los datos»: tablero y bitácora en CSV y JSON, con explicación de campos | `GET /api/abiertos/tablero.csv` (y `.json`, `bitacora.csv`, `bitacora.json`). Pruebas «datos abiertos: …» |
| Nadie puede cambiar una entrega a escondidas | Cada acto se encadena y se sella en Bitcoin (OpenTimestamps). «Verifica que nadie lo cambió» recalcula todo **en el navegador**; «simular que alguien cambia una entrega vieja» lo pone en rojo | Pruebas «bitácora: alterar o borrar un acto rompe la cadena en ese punto» y «el navegador verifica igual que el servidor (Web Crypto)» |
| Sirve para cualquier emergencia | Vista *Funcionarios*, pestaña Programas | Prueba «se puede crear otro programa (no solo el sismo)» |

## Viabilidad (15 %): gama baja, poca conectividad, pocas habilidades digitales, sin datos reales

| Qué pide | Dónde se ve | Cómo se comprueba |
|---|---|---|
| Celulares de gama baja | Página estática sin frameworks ni compilación; fuentes recortadas a los ejes que se usan; animaciones solo con transform y opacidad, apagadas con «reducir movimiento» | Diseño revisado a 360 px: botones de 44 px o más, contraste AA. Reglas en [`prototipo/front/DISEÑO.md`](../prototipo/front/DISEÑO.md). <PENDIENTE: medición Lighthouse en modo celular> |
| Poca habilidad digital | El comerciante no instala nada ni crea contraseñas: usa el chat que ya tiene. La consulta responde solo sí o no | Vista *Comerciante* |
| Ningún dato personal real | Datos sintéticos; la página de un apoyo muestra solo la ciudad. Los códigos de constancia no se pueden adivinar y hay límite de intentos | Pruebas «los códigos de constancia no se pueden adivinar…» y «GET /api/constancias/:codigo: 15 códigos inexistentes bloquean al cliente…» |
| Se puede operar y pagar | AWS con Terraform: CloudFront, S3 y un contenedor en ECS. Unos 37 a 40 USD al mes, estimado con precios de memoria | [`infra/README.md`](../infra/README.md) |

## Pitch (10 %): la historia de un comerciante

En la demo, la historia completa se recorre en cinco minutos:

1. Vista *Comerciante*: se inscribe por chat.
2. Vista *Fuente de apoyo*: la alcaldía consulta su cédula, entrega y él dicta su código LLEGÓ.
3. «Sigue tu apoyo»: ve los seis pasos y comprueba que nadie los cambió (sin entrega propia, sirve «Probar con un apoyo de ejemplo»).
4. Portada: la ciudadanía ve la entrega reflejada en el tablero agregado y puede reportar algo raro.

## Límites conocidos

Lo que todavía no funciona o no se ha probado está en
[`hitos.md` → Lo que no está probado](hitos.md#lo-que-no-está-probado) y en la sección «Caso dorado
oculto» del mismo archivo (detector de fuentes con baja confirmación cuando casi la mitad de las
fuentes falla).
