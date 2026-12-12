output "url" {
  description = "Dirección para probar el despliegue."
  value       = local.dominio_activo ? "https://${local.dominio_www}" : "https://${aws_cloudfront_distribution.site.domain_name}"
}

output "cloudfront_domain_name" {
  description = "Dominio de la distribución (siempre funciona, con o sin dominio propio)."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "cloudfront_distribution_id" {
  description = "Id de la distribución; lo usa el script de publicación para invalidar."
  value       = aws_cloudfront_distribution.site.id
}

output "front_bucket" {
  description = "Bucket de la interfaz."
  value       = aws_s3_bucket.front.bucket
}

output "aws_region" {
  description = "Región de los recursos."
  value       = var.aws_region
}

output "ecr_repository_url" {
  description = "Repositorio de la imagen de la API."
  value       = aws_ecr_repository.back.repository_url
}

output "image_tag" {
  description = "Etiqueta que usa la tarea."
  value       = var.image_tag
}

output "ecs_cluster_name" {
  description = "Clúster de ECS."
  value       = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  description = "Servicio de ECS de la API."
  value       = aws_ecs_service.api.name
}

output "log_group" {
  description = "Grupo de logs de la API en CloudWatch."
  value       = aws_cloudwatch_log_group.api.name
}

output "alb_dns_name" {
  description = "ALB de la API. Directo responde 403: solo se llega por CloudFront."
  value       = aws_lb.api.dns_name
}

output "ssm_prefix" {
  description = "Prefijo de SSM Parameter Store donde van los secretos: <prefijo>/<NOMBRE>."
  value       = local.ssm_prefix
}

output "ssm_secrets_activos" {
  description = "Secretos que la tarea espera encontrar en SSM."
  value       = sort(tolist(var.ssm_secrets))
}

# ---------- DNS en Hostinger ----------

output "dns_validacion_acm" {
  description = "Registros CNAME que hay que crear en Hostinger para que ACM emita el certificado. «nombre_en_hostinger» es el nombre relativo a la zona, como lo pide el panel."
  value = local.tiene_dominio ? [
    for o in aws_acm_certificate.site[0].domain_validation_options : {
      para                = o.domain_name
      tipo                = o.resource_record_type
      nombre_completo     = trimsuffix(o.resource_record_name, ".")
      nombre_en_hostinger = trimsuffix(trimsuffix(o.resource_record_name, "."), ".${var.domain_name}")
      valor               = trimsuffix(o.resource_record_value, ".")
    }
  ] : []
}

output "dns_sitio" {
  description = "Registros que apuntan el dominio a CloudFront (en Hostinger, salvo que uses Route 53)."
  value = local.tiene_dominio && !local.usar_route53 ? [
    {
      tipo                = "CNAME"
      nombre_en_hostinger = "www"
      nombre_completo     = local.dominio_www
      valor               = aws_cloudfront_distribution.site.domain_name
      nota                = "Obligatorio. Dirección principal del sitio."
    },
    {
      tipo                = "ALIAS (si el panel lo ofrece)"
      nombre_en_hostinger = "@"
      nombre_completo     = var.domain_name
      valor               = aws_cloudfront_distribution.site.domain_name
      nota                = "El dominio raíz no admite CNAME. Si Hostinger no tiene ALIAS, usa su redirección de dominio hacia https://${local.dominio_www}. Borra antes los registros A/AAAA de parking en @."
    },
  ] : []
}

output "route53_name_servers" {
  description = "Servidores de nombres para poner en Hostinger si use_route53 = true."
  value       = local.usar_route53 ? aws_route53_zone.site[0].name_servers : []
}
