data "aws_caller_identity" "current" {}
data "aws_partition" "current" {}

data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  name = "${var.project}-${var.environment}"

  tags = merge({
    Proyecto  = var.project
    Ambiente  = var.environment
    Gestion   = "terraform"
    Evento    = "govtech-hackathon-2026"
    Borrar_en = "despues-del-hackathon"
  }, var.extra_tags)

  account_id = data.aws_caller_identity.current.account_id

  # Dominio: «tiene_dominio» crea el certificado; «dominio_activo» lo conecta a CloudFront.
  tiene_dominio  = var.domain_name != ""
  dominio_activo = local.tiene_dominio && var.attach_domain
  dominio_www    = "www.${var.domain_name}"
  usar_route53   = local.tiene_dominio && var.use_route53

  # Los secretos viven en SSM Parameter Store bajo este prefijo; los crea el usuario, no Terraform.
  ssm_prefix     = "/${var.project}/${var.environment}"
  ssm_arn_prefix = "arn:${data.aws_partition.current.partition}:ssm:${var.aws_region}:${local.account_id}:parameter${local.ssm_prefix}"

  # Cabecera que CloudFront agrega y el ALB exige: sin ella, el ALB responde 403.
  origin_header_name = "X-Origin-Verify"
}
