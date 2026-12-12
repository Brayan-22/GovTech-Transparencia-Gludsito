PoC · Reto «Apoyos que se pueden seguir»

# llegó.com

Flujo por tipo de usuario, con un registro único que cruza las tres ciudades y una frontera clara entre lo privado y lo público.

## Cómo se conectan los perfiles

Un solo registro cruza las tres ciudades (Manizales, Pereira, Cali) y todas las fuentes de apoyo. Los datos identificables se quedan en la capa privada; al tablero público solo sale lo agregado o anonimizado, y la ciudadanía reporta irregularidades de vuelta a los funcionarios.

**Flujo central:** registro previo (importado o validado en terreno) → la fuente consulta el registro antes de entregar → entrega con código de confirmación → **el comerciante confirma: «LLEGÓ»** → el tablero público suma lo entregado y lo confirmado → los funcionarios ven a quién no le ha llegado nada.

1

## Comerciante informal

**Registro.** El comerciante no crea una cuenta por su cuenta ni recibe links. Su registro viene de los registros que ya existen (los de cada ciudad y el censo de unidades productivas de las Cámaras de Comercio; en la PoC, datos sintéticos) o lo crea un funcionario en terreno. Al registrarlo:

- Se verifica la cédula contra la Registraduría (vía Croma): que exista y que la persona no figure como fallecida.
- Se asocia un número de celular, verificado en el momento con un código.
- Se pide solo lo mínimo: ciudad, comuna, tipo de negocio y qué perdió (puesto, inventario, ambos).
- Una cédula, un registro: si ya existe en otra ciudad, se une al mismo registro en vez de crear otro.

**Entrega.** Quien entrega le pide la cédula física. Al comerciante le llega por SMS o WhatsApp un código de un solo uso y se lo dice a quien entrega, que lo digita para cerrar la entrega. Ese código es su confirmación: **«LLEGÓ»**. Si no tiene celular, usa un vale impreso con códigos de un solo uso que le entregó el funcionario al registrarlo (nunca la fuente, que así no conoce los códigos).

**Consulta.** Puede preguntar en cualquier momento por SMS o WhatsApp qué apoyos tiene registrados, y reportar «esto no me llegó» si aparece una entrega que no recibió.

La reactivación económica queda como fase futura.

2

## Fuente de apoyo

Alcaldías, Gobierno nacional, privados y donantes

**Registro y validación.**

- Entidades públicas: cuenta institucional (correo del dominio oficial) aprobada por un funcionario administrador.
- Privados y donantes: NIT verificado en el RUES (vía Croma) y representante legal identificado; la cuenta queda activa cuando un funcionario la aprueba.
- Todas las cuentas usan segundo factor.

**Declaración.** Declara lo que otorga: tipo de apoyo, cantidad, ciudad y fechas.

**Antes de entregar.** Consulta al comerciante en el registro único con su cédula. La respuesta es mínima: **«ya tiene un apoyo de este tipo: sí o no»**, sin decir de quién ni datos de la persona. Cada consulta queda en un registro de auditoría (quién consultó, qué cédula, cuándo) que revisan los funcionarios. **La fuente decide a quién le entrega**: el sistema no asigna beneficiarios, solo advierte duplicidades.

**Al entregar.** Digita el código que le dicta el comerciante y la entrega queda registrada como confirmada. Si el comerciante no tiene el código a mano, la entrega queda como «sin confirmar» y se puede confirmar después.

**Sin señal.** Sin señal no llega el SMS ni se puede validar el código, así que toda entrega hecha sin conexión queda «sin confirmar» y se cruza contra el registro al sincronizar. No se descargan listas al celular: con la lista y la clave de seudonimización se podría reconstruir quién es quién. *(Fase siguiente: modo sin conexión solo para operadores institucionales.)*

3

## Funcionarios públicos

Acceden solo por web.

- **Sin apoyo:** lista de comerciantes registrados sin ninguna entrega confirmada, por ciudad y comuna, ordenada por tiempo de espera y por pérdida reportada. Dentro de ella se separa el grupo «solo tiene entregas sin confirmar», para que una fuente descuidada no pueda dar a nadie por atendido. Es privada y sirve para priorizar y para pedirle a una fuente que llegue ahí.
- **Auditoría de consultas:** quién consultó qué cédulas; una fuente que consulta muchas cédulas sin entregar genera alerta.
- **Alertas de duplicidad:** entregas a quien ya tenía un apoyo igual de otra fuente.
- **Alertas de comportamiento raro:** una fuente con muchas entregas sin confirmar, demasiadas entregas en poco tiempo, comerciantes que niegan entregas confirmadas o cambios de celular repetidos.
- **Disputas:** entregas que el comerciante dice no haber recibido. El funcionario las revisa con la evidencia de la entrega.
- **Reportes ciudadanos:** irregularidades que llegan desde el tablero público.
- **Cambios sensibles:** cambiar el celular de un comerciante solo lo hace un funcionario, con verificación de identidad.

4

## Ciudadanía

Sin cuenta.

- **Tablero agregado y anonimizado:** apoyos por ciudad, comuna, tipo y fuente; porcentaje entregado y porcentaje confirmado por cada fuente; cobertura (comerciantes con al menos un apoyo frente a registrados). Se ocultan las cifras de grupos de menos de 10 personas.
- **Comprado frente a entregado:** contratos de emergencia publicados en SECOP (vía Croma) frente a las entregas registradas.
- **Reportes:** «en mi sector nadie ha recibido», «conozco a alguien que no está registrado», «esta colecta parece falsa». Son anónimos, con límite por dispositivo, y llegan a los funcionarios agrupados por comuna; un reporte solo nunca sanciona a nadie.

## Estados de una entrega

| Estado | Cuándo | En el tablero |
|---|---|---|
| Confirmada | El comerciante dio el código al recibir | Cuenta como entregada y confirmada |
| Sin confirmar | La fuente la registró sin código | Cuenta como entregada, no como confirmada; la fuente pierde porcentaje de confirmación |
| En disputa | El comerciante reporta que no le llegó | Sale del conteo hasta que un funcionario la resuelva |

Una entrega sin confirmar o en disputa **igual cuenta para la alerta de duplicidad**: negar una entrega no habilita recibir otra igual.

## Reglas contra el fraude y la suplantación

- Llegó nunca envía links, nunca pide dinero y nunca pide el código fuera del momento de la entrega. Así se comunica en cada mensaje.
- Los mensajes salen de un solo remitente oficial (número verificado de WhatsApp Business o código corto de SMS).
- Robar el WhatsApp de un comerciante no basta para quedarse con una entrega: hay que presentarse ante quien entrega con la cédula física y, además, dar el código.
- Lo que se muestra por SMS o WhatsApp es mínimo: tipo de apoyo y fecha, nunca datos de otras personas.

## Qué entra en la PoC de 24 h y qué queda para después

| En la PoC (se construye y se muestra) | Fase siguiente (se explica en el video) |
|---|---|
| Registro único con datos sintéticos de las tres ciudades | Importar los registros reales de cada ciudad y de las Cámaras de Comercio |
| Consulta «ya tiene un apoyo: sí o no» antes de entregar, con auditoría | Alertas de comportamiento raro |
| Entrega con código de confirmación por un canal de prueba (SMS o WhatsApp simulado o sandbox) | Remitente oficial verificado (WhatsApp Business o código corto) |
| Estados confirmada, sin confirmar y en disputa | Flujo completo de resolución de disputas |
| Lista «sin apoyo» para funcionarios | Vales impresos con códigos |
| Tablero público agregado con supresión de grupos pequeños | Modo sin conexión para operadores institucionales |
| Verificación de cédula y NIT con Croma, **por confirmar**: tipo de llave (debe ser de organización) y tope de 100 consultas diarias por endpoint | Cruce SECOP comprado frente a entregado (si no alcanza el tiempo en la PoC) |
| | Segundo factor para las cuentas de las fuentes |
