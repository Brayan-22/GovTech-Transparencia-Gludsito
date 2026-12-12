# Certificado del dominio para CloudFront (siempre en us-east-1), con validación por DNS.
# Dos fases, para no bloquear el despliegue esperando al DNS:
#   1. domain_name = "xn--lleg-tqa.com"  -> crea el certificado y muestra los registros de validación.
#   2. attach_domain = true              -> espera a que esté emitido y lo conecta a CloudFront.

resource "aws_acm_certificate" "site" {
  count    = local.tiene_dominio ? 1 : 0
  provider = aws.us_east_1

  domain_name               = var.domain_name
  subject_alternative_names = [local.dominio_www]
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# No crea nada en AWS: solo espera (máximo 20 minutos) a que ACM emita el certificado.
resource "aws_acm_certificate_validation" "site" {
  count    = local.dominio_activo ? 1 : 0
  provider = aws.us_east_1

  certificate_arn         = aws_acm_certificate.site[0].arn
  validation_record_fqdns = local.usar_route53 ? [for r in aws_route53_record.acm_validation : r.fqdn] : null

  timeouts {
    create = "20m"
  }
}
