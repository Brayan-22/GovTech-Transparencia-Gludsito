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
      contains(["FUNCIONARIOS_TOKEN", "CROMA_API_KEY", "CLICKHOUSE_URL", "CLICKHOUSE_PASSWORD", "CLICKHOUSE_SALT", "LLEGO_USUARIOS"], s)
    ])
    error_message = "Valores permitidos: FUNCIONARIOS_TOKEN, CROMA_API_KEY, CLICKHOUSE_URL, CLICKHOUSE_PASSWORD, CLICKHOUSE_SALT, LLEGO_USUARIOS."
  }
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
