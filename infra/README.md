# Llegó · infraestructura en AWS

Terraform para desplegar el prototipo: la interfaz en S3 + CloudFront y la API en ECS Fargate, todo
bajo un mismo dominio. Funciona sin dominio propio (`https://<id>.cloudfront.net`) y, cuando el DNS
esté listo, con `llegó.com` (`xn--lleg-tqa.com` en punycode).

> Crear estos recursos cuesta dinero (cerca de 1,3 USD al día). Ver [Costo](#costo) y
> [Destruir todo](#destruir-todo).

## Arquitectura

```mermaid
flowchart LR
  U["Celular o navegador"] -->|HTTPS| CF["CloudFront<br/>cabeceras de seguridad, compresión"]
  DNS["DNS de Hostinger<br/>www → CloudFront"] -.-> CF
  ACM["Certificado ACM<br/>us-east-1"] -.-> CF

  CF -->|"/ (OAC, privado)"| S3["S3: interfaz<br/>index.html, app.js, core.js..."]
  CF -->|"/api/* sin caché<br/>HTTP + cabecera secreta"| ALB["ALB público<br/>solo admite a CloudFront"]

  subgraph VPC["VPC · 2 subredes públicas · sin NAT"]
    ALB -->|puerto 3000| T["ECS Fargate · 1 tarea<br/>API Node, estado en memoria"]
  end

  ECR["ECR: imagen de la API"] -.-> T
  SSM["SSM Parameter Store<br/>secretos SecureString"] -.-> T
  T -.-> CW["CloudWatch Logs"]
  T -->|HTTPS saliente| EXT["Croma · ClickHouse Cloud<br/>OpenTimestamps"]
```

| Archivo | Qué crea |
|---|---|
| `providers.tf`, `main.tf` | Proveedores (AWS `~> 6.75`), etiquetas comunes y valores compartidos |
| `network.tf` | VPC, 2 subredes públicas, salida a internet y security groups |
| `ecr.tf` | Repositorio de la imagen de la API |
| `alb.tf` | ALB, target group con chequeo de salud y cabecera secreta |
| `ecs.tf` | Clúster, roles, definición de tarea, servicio y logs |
| `secrets.tf` | Referencias a los secretos de SSM y permiso para leerlos |
| `frontend.tf` | Bucket privado de la interfaz |
| `cdn.tf` | CloudFront: orígenes, rutas, políticas y cabeceras de seguridad |
| `acm.tf` | Certificado del dominio (opcional) |
| `dns.tf` | Zona en Route 53 (opcional, apagada por defecto) |
| `scripts/` | Construir y subir la imagen, desplegar la API, publicar la interfaz |

## Decisiones y trade-offs

**Una sola tarea, siempre.** El registro, las entregas y la bitácora con sus sellos viven en la
memoria del proceso. El servicio usa `desired_count = 1` y despliega con 0 % / 100 %: ECS detiene
la tarea vieja antes de arrancar la nueva, para que nunca convivan dos estados.
- No subas `desired_count` ni agregues autoescalado: cada tarea tendría un registro y una cadena
  distintos.
- Cada despliegue (o reinicio de la tarea) **borra el estado**: vuelve la semilla de la demo y la
  bitácora empieza una cadena nueva, sin los sellos anteriores. La API queda cerca de un minuto
  fuera de servicio. No despliegues durante la demo ni mientras el jurado prueba.
- Fargate puede reemplazar la tarea por mantenimiento; es raro en pocos días, pero es posible.

**ALB entre CloudFront y la tarea.** La IP pública de una tarea Fargate cambia en cada despliegue,
así que CloudFront necesita un nombre estable y un chequeo de salud: eso da el ALB. Cuesta unos
16 USD al mes más sus dos IP públicas. Alternativas descartadas: API Gateway + VPC Link (más piezas)
y CloudFront VPC origins con ALB interno (más seguro, pero más lento de crear y de depurar a pocas
horas de la entrega).

**Solo CloudFront llega al ALB**, con dos candados:
1. el security group del ALB solo admite la lista de rangos de CloudFront que mantiene AWS;
2. el listener responde 403 salvo que la petición traiga la cabecera `X-Origin-Verify` con un
   valor aleatorio que solo conoce nuestra distribución (la lista de rangos incluye a las
   distribuciones de cualquier cuenta).

**CloudFront habla con el ALB por HTTP.** Sin un dominio propio el ALB no puede tener un
certificado válido. El visitante siempre usa HTTPS hasta CloudFront, pero el tramo
CloudFront → ALB va sin cifrar, incluidos el token de funcionarios y la cabecera secreta. Es
aceptable para una demo con datos ficticios. Para producción: certificado para un subdominio del
origen (`origen.<dominio>`), listener 443 y `origin_protocol_policy = "https-only"`.

**Red sin NAT Gateway.** La tarea está en una subred pública con IP pública y así sale a internet
(ECR, SSM, Croma, ClickHouse, OpenTimestamps). Ahorra unos 33 USD al mes y varios recursos. A
cambio, la tarea tiene una IP pública: su security group no admite nada desde internet, solo al
ALB en el puerto 3000, y solo deja salir por 443 y 8443. En producción iría en subredes privadas
con NAT o VPC endpoints.

**Secretos fuera de Terraform.** Los valores se cargan a mano en SSM Parameter Store como
`SecureString`; Terraform solo arma la referencia y ECS los inyecta al arrancar. No quedan en el
repositorio, en `terraform.tfvars` ni en el estado. SSM estándar es gratis (Secrets Manager cobra
0,40 USD por secreto al mes).

**Estado de Terraform local.** `terraform.tfstate` queda en `infra/` y está ignorado en git, igual
que `*.tfvars`. Contiene la cabecera secreta del origen, así que no lo compartas. Si otra persona
del equipo va a aplicar, pásale el archivo por un canal privado o migren a un backend S3. Si se
pierde, hay que borrar los recursos a mano.

**Caché.** `/api/*` no se guarda nunca y reenvía método, cuerpo, `Authorization`, cookies y query.
La interfaz se sube con `Cache-Control: no-cache` (como nginx) y cada publicación invalida
CloudFront. Las descargas de la bitácora (`.txt`, `.ots` con `Content-Disposition`) pasan sin
cambios porque van por `/api/*`.

**Cabeceras de seguridad.** Las tres de `front/nginx.conf` (`X-Content-Type-Options: nosniff`,
`Referrer-Policy: no-referrer`, `X-Frame-Options: SAMEORIGIN`), en la interfaz y en la API. Sin
CSP: la página usa scripts en línea y Google Fonts.

**Sin página de error personalizada.** En CloudFront aplicaría también a `/api/*` y taparía los
404 y 401 en JSON de la API. La interfaz navega con `#`, así que no la necesita.

**CloudFront con todos los puntos de presencia** (`PriceClass_All`), para usar el de Bogotá. Con
el tráfico de un hackathon el costo no cambia.

## Despliegue paso a paso

Requisitos: terraform 1.10 o superior, aws-cli 2 con credenciales de la cuenta
(`aws sts get-caller-identity` debe responder), docker y git.

### 1. Configurar

```sh
cd infra
cp terraform.tfvars.example terraform.tfvars
terraform init
```

### 2. Cargar los secretos (opcional)

Sin secretos la API corre en modo simulado y puedes saltar este paso. Para usar los servicios
reales, carga cada valor en SSM. El prefijo es `/<project>/<environment>`; con los valores por
defecto, `/llego/demo`.

Escribe el valor con `read -s` para que no quede en el historial de la terminal (sirve en bash y
en zsh):

```sh
cargar() {  # uso: cargar NOMBRE
  local valor
  printf 'Valor de %s: ' "$1"; read -r -s valor; echo
  aws ssm put-parameter --region us-east-1 --type SecureString --overwrite \
    --name "/llego/demo/$1" --value "$valor"
}

cargar CROMA_API_KEY
cargar CLICKHOUSE_URL        # https://<host>:8443
cargar CLICKHOUSE_PASSWORD
cargar CLICKHOUSE_SALT       # por ejemplo, el resultado de: openssl rand -hex 32
cargar FUNCIONARIOS_TOKEN    # lee antes la nota de «Cambios necesarios en la app»
cargar SMS_SECRET            # canal SMS: firma HMAC del webhook de InfiniReach
cargar SMS_API_TOKEN         # canal SMS: token de la API de InfiniReach
cargar KAPSO_API_KEY         # canal WhatsApp: clave de la API de Kapso
cargar KAPSO_WEBHOOK_SECRET  # canal WhatsApp: secreto con el que Kapso firma el webhook
```

Después lista en `terraform.tfvars` **solo los que cargaste**:

```hcl
ssm_secrets = ["CROMA_API_KEY", "CLICKHOUSE_URL", "CLICKHOUSE_PASSWORD", "CLICKHOUSE_SALT"]
```

- Si un nombre está en la lista y no existe en SSM, la tarea no arranca
  (`ResourceInitializationError` en los eventos del servicio).
- SSM no admite valores vacíos: para desactivar algo, quítalo de la lista.
- Usa la misma región de `aws_region`.
- Cambiar un valor no reinicia la tarea: corre `scripts/deploy-back.sh` (reinicia el estado).
- **Canal SMS (InfiniReach).** Además de `SMS_SECRET` y `SMS_API_TOKEN` en `ssm_secrets`, define en
  `terraform.tfvars` `sms_provider = "infinireach"` y `sms_send_url` (ver `terraform.tfvars.example`).
  Configura en InfiniReach el webhook `https://<dominio de CloudFront>/api/sms/entrante`; la firma
  `X-Webhook-Signature` llega intacta porque la política de origen de `/api/*` reenvía todas las
  cabeceras. El archivo de cuota (`data/sms-budget.json`) vive en el disco efímero de Fargate y se
  pierde en cada despliegue: antes de redesplegar sube `sms_budget_used` a los SMS ya gastados.
- **Canal WhatsApp (Kapso).** Además de `KAPSO_API_KEY` y `KAPSO_WEBHOOK_SECRET` en `ssm_secrets`,
  define en `terraform.tfvars` `kapso_phone_number_id` (vacío: WhatsApp simulado) y, si quieres,
  `whatsapp_max` (ver `terraform.tfvars.example`). Configura en Kapso el webhook
  `https://<dominio de CloudFront>/api/whatsapp/entrante` con el evento `whatsapp.message.received`
  y el mismo secreto que `KAPSO_WEBHOOK_SECRET`. La salida a `api.kapso.ai` va por HTTPS 443, ya
  permitido por la regla `task_https`.

### 3. Crear la infraestructura

```sh
terraform plan
terraform apply
```

Tarda de 5 a 10 minutos (CloudFront es lo más lento). Al terminar, el servicio de ECS todavía no
tiene imagen y reintenta solo: es normal hasta el paso siguiente.

### 4. Subir la API y la interfaz

Desde la raíz del repositorio:

```sh
infra/scripts/deploy-all.sh
```

O por partes:

```sh
infra/scripts/build-push-back.sh   # construye prototipo/back y sube la imagen a ECR
infra/scripts/deploy-back.sh       # nuevo despliegue en ECS y espera a que quede estable
infra/scripts/publish-front.sh     # sube la interfaz a S3 e invalida CloudFront
```

`publish-front.sh` copia todos los `.html`, `.js` y `.json` de `prototipo/front/` resolviendo los
enlaces simbólicos (`core.js`, `anomalias.js`, `datos-reales.json` y `bitacora.js` cuando exista).

### 5. Probar

```sh
terraform -chdir=infra output url
curl -s "$(terraform -chdir=infra output -raw url)/api/salud"
```

Abre la URL: el pie de página debe decir «API conectada». Esa dirección `*.cloudfront.net` ya
sirve como link de entrega.

Si algo falla, mira los logs y los eventos del servicio:

```sh
aws logs tail "$(terraform -chdir=infra output -raw log_group)" --since 15m --follow
aws ecs describe-services --cluster "$(terraform -chdir=infra output -raw ecs_cluster_name)" \
  --services "$(terraform -chdir=infra output -raw ecs_service_name)" \
  --query 'services[0].events[:8].message' --output text
```

En una cuenta de AWS nueva conviene aplicar con tiempo (esta noche, no el domingo por la mañana):
- el primer `terraform apply` puede fallar al crear el servicio de ECS mientras AWS crea su rol
  interno; se arregla aplicando de nuevo;
- CloudFront puede pedir que la cuenta esté verificada antes de crear la distribución;
- el ALB puede no estar habilitado todavía; AWS lo activa tras validar la cuenta (a veces hay que
  abrir un caso de soporte).

### 6. Conectar llegó.com (opcional, no bloquea la entrega)

El dominio se escribe siempre en punycode: `xn--lleg-tqa.com`.

**Fase 1: pedir el certificado.** En `terraform.tfvars`:

```hcl
domain_name   = "xn--lleg-tqa.com"
attach_domain = false
```

```sh
terraform apply
terraform output dns_validacion_acm
```

Crea en Hostinger (hPanel → Dominios → DNS / Nameservers) los dos registros CNAME del output: uno
para el dominio raíz y otro para `www`.
- En «Nombre» usa `nombre_en_hostinger` (relativo a la zona, por ejemplo `_abc123` o
  `_def456.www`). Si el panel termina duplicando el dominio, es que esperaba ese nombre corto.
- En «Destino» usa `valor`.
- Si la zona tiene registros CAA, agrega uno que permita a Amazon (`0 issue "amazon.com"`); si no,
  ACM no emite el certificado.

Revisa el estado hasta que diga `ISSUED` (suele tardar de 5 a 30 minutos):

```sh
aws acm list-certificates --region us-east-1 \
  --query "CertificateSummaryList[?DomainName=='xn--lleg-tqa.com'].[DomainName,Status]" --output text
```

**Fase 2: conectar el dominio.** Con el certificado emitido:

```hcl
attach_domain = true
```

```sh
terraform apply
terraform output dns_sitio
```

Crea en Hostinger los registros del output:
1. `www` → CNAME hacia `<id>.cloudfront.net`. Es la dirección principal: `https://www.llegó.com`.
2. Dominio raíz (`@`): borra los registros A/AAAA de parking y elige una opción (ver abajo).

**El dominio raíz no admite CNAME.** Opciones, de la más rápida a la más sólida:

| Opción | Cómo | Cuándo |
|---|---|---|
| **A. `www` + ALIAS en `@`** (recomendada) | Si el editor de DNS de Hostinger ofrece el tipo ALIAS, crea `@` → `<id>.cloudfront.net`. El certificado y CloudFront ya aceptan el dominio raíz. | Si el panel tiene ALIAS |
| **B. `www` + redirección** | Redirección de dominio de Hostinger: `llegó.com` → `https://www.llegó.com`. Depende de que Hostinger atienda HTTPS en el dominio raíz; verifica que `https://llegó.com` no muestre un aviso de certificado. | Si no hay ALIAS |
| **C. Zona en Route 53** | `use_route53 = true`, `terraform apply`, y poner en Hostinger los servidores de `terraform output route53_name_servers`. Terraform crea la validación y los alias del dominio raíz y de `www`. Cuesta 0,50 USD al mes. | Después del hackathon, o si A y B fallan |

Recomendación para la entrega: publica `https://www.llegó.com` con la opción A (o B) y deja el
link `*.cloudfront.net` como respaldo. La opción C es la más limpia, pero el cambio de servidores
de nombres puede tardar horas en propagarse y no conviene hacerlo cerca del cierre. Con Route 53,
aplica primero con `attach_domain = false`, cambia los servidores en Hostinger, espera a que el
certificado diga `ISSUED` y luego pon `attach_domain = true`.

## Cambios necesarios en la app

La infraestructura no modifica `prototipo/`. Estos puntos quedan pendientes en el código:

1. **Límite de reportes por dispositivo** (`back/src/server.js`, función `clientId`). Hoy calcula
   el hash de toda la cabecera `x-forwarded-for`. Detrás de CloudFront esa cabecera llega como
   `[lo que envíe el cliente, ]IP del visitante` (el ALB está configurado para no agregar la IP
   variable de CloudFront). Funciona para un uso honesto, pero cualquiera puede saltarse el límite
   de 3 reportes enviando un `X-Forwarded-For` distinto cada vez. Corrección: usar la cabecera
   `cloudfront-viewer-address` (formato `IP:puerto`; la agrega CloudFront, ya se reenvía y el
   cliente no puede falsificarla) y, si no viene, el último valor de `x-forwarded-for`.
2. **Token de funcionarios.** La interfaz nunca envía `Authorization`. Si cargas
   `FUNCIONARIOS_TOKEN`, las pestañas de funcionarios reciben 401. Si no lo cargas, las rutas
   `/api/funcionarios/*` (y las de sellado de la bitácora) quedan abiertas en internet, y
   `verificar-cedula` y `verificar-nit` gastan la cuota real de Croma. Hay que decidir: enviar el
   token desde la interfaz, o desplegar sin token y sin `CROMA_API_KEY` real.
3. **Estado en memoria.** Mientras no haya almacenamiento persistente, todo reinicio borra el
   registro y la cadena de la bitácora. Persistirlo (por ejemplo en DynamoDB o S3) es lo que
   permitiría más de una tarea y despliegues sin corte.
4. **Chequeo de salud.** `GET /api/salud` sirve tal cual; no requiere cambios.

## Costo

Estimación en us-east-1, encendido todo el mes y con tráfico de demo:

| Recurso | USD al mes |
|---|---|
| ALB (0,0225 USD por hora, más uso mínimo) | 16 a 17 |
| Fargate, 1 tarea de 0,25 vCPU y 0,5 GB | 9 |
| 3 direcciones IPv4 públicas (2 del ALB, 1 de la tarea), 0,005 USD por hora cada una | 11 |
| CloudFront (dentro de la capa gratuita: 1 TB y 10 millones de peticiones) | 0 |
| S3, ECR y CloudWatch Logs (7 días de retención) | menos de 1 |
| SSM Parameter Store estándar y certificado de ACM | 0 |
| Route 53 (solo con `use_route53 = true`) | 0,50 |
| **Total aproximado** | **37 a 40 al mes, cerca de 1,3 al día** |

Los precios cambian; confírmalos en la calculadora de AWS. Lo que más pesa es el ALB con sus IP.

## Destruir todo

```sh
cd infra
terraform destroy
```

Borra también el contenido del bucket y las imágenes de ECR. CloudFront tarda varios minutos en
eliminarse. Terraform no creó los secretos, así que se borran aparte:

```sh
aws ssm delete-parameters --region us-east-1 --names \
  /llego/demo/CROMA_API_KEY /llego/demo/CLICKHOUSE_URL /llego/demo/CLICKHOUSE_PASSWORD \
  /llego/demo/CLICKHOUSE_SALT /llego/demo/FUNCIONARIOS_TOKEN /llego/demo/SMS_SECRET \
  /llego/demo/SMS_API_TOKEN /llego/demo/KAPSO_API_KEY /llego/demo/KAPSO_WEBHOOK_SECRET
```

Después quita de Hostinger los registros que apuntaban a CloudFront y los de validación. Si usaste
Route 53, devuelve antes los servidores de nombres a Hostinger. Para pausar el gasto de Fargate
sin destruir nada: `aws ecs update-service --cluster <clúster> --service <servicio> --desired-count 0`
(el ALB sigue cobrando).
