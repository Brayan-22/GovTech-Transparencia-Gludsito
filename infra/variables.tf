variable "aws_region" {
  description = "Región de AWS para la red, el ALB, ECS, ECR y el bucket. El certificado de CloudFront siempre va en us-east-1."
  type        = string
  default     = "us-east-1"
}

variable "project" {
  description = "Nombre corto del proyecto; prefijo de todos los recursos."
  type        = string
  default     = "llego"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,11}$", var.project))
    error_message = "Usa de 2 a 12 caracteres: minúsculas, números o guiones, empezando por letra."
  }
}

variable "environment" {
  description = "Ambiente (demo, prod...)."
  type        = string
  default     = "demo"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,7}$", var.environment))
    error_message = "Usa de 2 a 8 caracteres: minúsculas, números o guiones, empezando por letra."
  }
}

variable "extra_tags" {
  description = "Etiquetas adicionales para todos los recursos."
  type        = map(string)
  default     = {}
}

# ---------- Red ----------

variable "vpc_cidr" {
  description = "Bloque CIDR de la VPC. Se crean dos subredes públicas /24 dentro de él."
  type        = string
  default     = "10.20.0.0/16"
}

# ---------- Backend ----------

variable "container_port" {
  description = "Puerto en el que escucha la API (variable PORT del contenedor)."
  type        = number
  default     = 3000
}

variable "task_cpu" {
  description = "CPU de la tarea Fargate (256 = 0,25 vCPU)."
  type        = number
  default     = 256
}

variable "task_memory" {
  description = "Memoria de la tarea Fargate en MiB."
  type        = number
  default     = 512
}

variable "image_tag" {
  description = "Etiqueta de la imagen en ECR que usa la tarea. El script de despliegue sube «latest» y la del commit."
  type        = string
  default     = "latest"
}

variable "health_check_path" {
  description = "Ruta de salud de la API."
  type        = string
  default     = "/api/salud"
}

variable "llego_demo" {
  description = "Modo demo de la API (LLEGO_DEMO): la respuesta de una entrega incluye el código LLEGÓ."
  type        = bool
  default     = true
}

variable "sello_minutos" {
  description = "Cada cuántos minutos la bitácora sella su cadena (SELLO_MINUTOS). Solo aplica si la app incluye la bitácora."
  type        = number
  default     = 30
}

variable "ots_desactivado" {
  description = "Desactiva el sellado en OpenTimestamps (OTS_DESACTIVADO=1). Solo aplica si la app incluye la bitácora."
  type        = bool
  default     = false
}

variable "clickhouse_user" {
  description = "Usuario de ClickHouse Cloud (no es secreto)."
  type        = string
  default     = "default"
}

variable "ssm_secrets" {
  description = <<-EOT
    Secretos que la tarea lee de SSM Parameter Store, en <prefijo>/<NOMBRE> (ver output ssm_prefix).
    Lista SOLO los que ya cargaste con «aws ssm put-parameter»: si falta uno, la tarea no arranca.
    Vacío: la API corre en modo simulado (sin Croma real, sin ClickHouse y sin token de funcionarios).
  EOT
  type        = set(string)
  default     = []

  validation {
    condition = alltrue([
      for s in var.ssm_secrets :
      contains(["FUNCIONARIOS_TOKEN", "CROMA_API_KEY", "CLICKHOUSE_URL", "CLICKHOUSE_PASSWORD", "CLICKHOUSE_SALT", "LLEGO_USUARIOS", "LLEGO_CODIGOS_SECRETO", "SMS_SECRET", "SMS_API_TOKEN", "KAPSO_API_KEY", "KAPSO_WEBHOOK_SECRET", "CLAUDE_API_KEY"], s)
    ])
    error_message = "Valores permitidos: FUNCIONARIOS_TOKEN, CROMA_API_KEY, CLICKHOUSE_URL, CLICKHOUSE_PASSWORD, CLICKHOUSE_SALT, LLEGO_USUARIOS, LLEGO_CODIGOS_SECRETO, SMS_SECRET, SMS_API_TOKEN, KAPSO_API_KEY, KAPSO_WEBHOOK_SECRET, CLAUDE_API_KEY."
  }
}

# ---------- Canal SMS ----------

variable "sms_provider" {
  description = "Proveedor del canal SMS (SMS_PROVIDER): simulado, infinireach o capcom6. Con «simulado» no sale ningún mensaje ni se gasta cuota. Los secretos SMS_SECRET y SMS_API_TOKEN van en ssm_secrets."
  type        = string
  default     = "simulado"

  validation {
    condition     = contains(["simulado", "infinireach", "capcom6"], var.sms_provider)
    error_message = "Usa simulado, infinireach o capcom6."
  }
}

variable "sms_send_url" {
  description = "URL de envío del proveedor (SMS_SEND_URL), por ejemplo https://api.infinireach.io/api/v1/messages. Vacío: no se define la variable."
  type        = string
  default     = ""
}

variable "sms_send_auth_header" {
  description = "Cabecera donde va el token del proveedor (SMS_SEND_AUTH_HEADER)."
  type        = string
  default     = "Authorization"
}

variable "sms_send_auth_prefix" {
  description = "Prefijo del token en esa cabecera (SMS_SEND_AUTH_PREFIX)."
  type        = string
  default     = "Bearer"
}

variable "sms_send_body" {
  description = "Plantilla JSON del envío con {to} y {text} (SMS_SEND_BODY). Vacío: no se define y la API usa la del proveedor."
  type        = string
  default     = ""
}

variable "sms_budget_max" {
  description = "Tope global de SMS salientes (SMS_BUDGET_MAX); el plan de prueba permite 100."
  type        = number
  default     = 85
}

variable "sms_budget_used" {
  description = "SMS salientes ya gastados al arrancar (SMS_BUDGET_USED). El archivo de cuota vive en el disco efímero de Fargate y se pierde en cada despliegue: antes de redesplegar sube este valor a los SMS ya gastados."
  type        = number
  default     = 0
}

variable "sms_budget_file" {
  description = "Ruta del archivo de cuota de SMS (SMS_BUDGET_FILE), relativa a la app. Disco efímero: se pierde al redesplegar."
  type        = string
  default     = "data/sms-budget.json"
}

variable "sms_max_per_number" {
  description = "Máximo de SMS salientes por número (SMS_MAX_PER_NUMBER)."
  type        = number
  default     = 12
}

variable "sms_debug_payload" {
  description = "Registra en los logs el cuerpo de los webhooks entrantes (SMS_DEBUG_PAYLOAD=1). Solo para depurar: puede incluir números de teléfono."
  type        = bool
  default     = false
}

# ---------- Canal WhatsApp (Kapso) ----------

variable "kapso_phone_number_id" {
  description = "ID del número de WhatsApp en Kapso (KAPSO_PHONE_NUMBER_ID). Vacío: WhatsApp simulado, no se define la variable. Los secretos KAPSO_API_KEY y KAPSO_WEBHOOK_SECRET van en ssm_secrets."
  type        = string
  default     = ""
}

variable "whatsapp_max" {
  description = "Máximo de mensajes de WhatsApp por conversación o número (WHATSAPP_MAX)."
  type        = number
  default     = 300
}

variable "log_retention_days" {
  description = "Días que CloudWatch conserva los logs de la API."
  type        = number
  default     = 7
}

# ---------- CDN y dominio ----------

variable "cloudfront_price_class" {
  description = "PriceClass_All incluye los puntos de presencia de Suramérica (Bogotá); PriceClass_100 solo Norteamérica y Europa."
  type        = string
  default     = "PriceClass_All"

  validation {
    condition     = contains(["PriceClass_All", "PriceClass_200", "PriceClass_100"], var.cloudfront_price_class)
    error_message = "Usa PriceClass_All, PriceClass_200 o PriceClass_100."
  }
}

variable "domain_name" {
  description = "Dominio raíz en punycode, por ejemplo xn--lleg-tqa.com (llegó.com). Vacío: se usa solo el dominio *.cloudfront.net."
  type        = string
  default     = ""

  validation {
    condition     = var.domain_name == "" || can(regex("^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$", var.domain_name))
    error_message = "Escribe el dominio en punycode y minúsculas (xn--lleg-tqa.com), sin tildes, sin «www.» y sin https://."
  }
}

variable "attach_domain" {
  description = "Conecta el dominio a CloudFront. Ponlo en true solo cuando el certificado de ACM ya esté emitido (registros de validación creados en el DNS)."
  type        = bool
  default     = false
}

variable "use_route53" {
  description = "Crea la zona del dominio en Route 53 con todos sus registros (alternativa a mantener el DNS en Hostinger). Exige cambiar los NS en Hostinger."
  type        = bool
  default     = false
}
