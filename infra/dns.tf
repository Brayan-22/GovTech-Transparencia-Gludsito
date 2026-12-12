# Opcional (use_route53 = true): la zona del dominio en Route 53, con la validación de ACM y los
# alias del dominio raíz y de www hacia CloudFront. Después hay que poner en Hostinger los
# servidores de nombres del output «route53_name_servers».
# Por defecto (false) el DNS sigue en Hostinger y los registros se crean a mano desde los outputs.

resource "aws_route53_zone" "site" {
  count = local.usar_route53 ? 1 : 0

  name          = var.domain_name
  comment       = "Llego (${var.environment})"
  force_destroy = true
}

resource "aws_route53_record" "acm_validation" {
  for_each = local.usar_route53 ? {
    for o in aws_acm_certificate.site[0].domain_validation_options : o.domain_name => {
      name  = o.resource_record_name
      type  = o.resource_record_type
      value = o.resource_record_value
    }
  } : {}

  zone_id         = aws_route53_zone.site[0].zone_id
  name            = each.value.name
  type            = each.value.type
  ttl             = 300
  records         = [each.value.value]
  allow_overwrite = true
}

locals {
  # Dominio raíz y www, en IPv4 (A) e IPv6 (AAAA). El alias de Route 53 sí funciona en el dominio raíz.
  route53_alias = local.usar_route53 ? {
    for par in setproduct([var.domain_name, local.dominio_www], ["A", "AAAA"]) :
    "${par[0]}-${par[1]}" => { name = par[0], type = par[1] }
  } : {}
}

resource "aws_route53_record" "site" {
  for_each = local.route53_alias

  zone_id = aws_route53_zone.site[0].zone_id
  name    = each.value.name
  type    = each.value.type

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}
