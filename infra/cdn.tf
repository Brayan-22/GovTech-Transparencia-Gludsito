# CloudFront: un solo dominio para la interfaz (S3) y la API (ALB), como hacía nginx.
#   /        -> S3 privado (OAC)
#   /api/*   -> ALB, sin caché, con método, cuerpo, Authorization y query intactos

locals {
  origin_s3  = "front-s3"
  origin_api = "api-alb"
}

resource "aws_cloudfront_origin_access_control" "front" {
  name                              = "${local.name}-front"
  description                       = "Acceso de CloudFront al bucket de la interfaz"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

# Todo lo que manda el navegador (incluida Authorization, cookies y query) más la IP real del
# visitante en CloudFront-Viewer-Address, que el cliente no puede falsificar.
resource "aws_cloudfront_origin_request_policy" "api" {
  name    = "${local.name}-api"
  comment = "API de Llego: todo lo del visitante y CloudFront-Viewer-Address"

  headers_config {
    header_behavior = "allViewerAndWhitelistCloudFront"

    headers {
      items = ["CloudFront-Viewer-Address"]
    }
  }

  cookies_config {
    cookie_behavior = "all"
  }

  query_strings_config {
    query_string_behavior = "all"
  }
}

# Las mismas tres cabeceras de seguridad de front/nginx.conf. Sin CSP: la página usa scripts en
# línea y Google Fonts.
resource "aws_cloudfront_response_headers_policy" "security" {
  name    = "${local.name}-seguridad"
  comment = "Cabeceras de seguridad equivalentes a las de nginx"

  security_headers_config {
    content_type_options {
      override = true
    }

    referrer_policy {
      referrer_policy = "no-referrer"
      override        = true
    }

    frame_options {
      frame_option = "SAMEORIGIN"
      override     = true
    }
  }
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  comment             = "Llego (${var.environment}): interfaz y API"
  default_root_object = "index.html"
  is_ipv6_enabled     = true
  http_version        = "http2and3"
  price_class         = var.cloudfront_price_class
  aliases             = local.dominio_activo ? [var.domain_name, local.dominio_www] : []

  origin {
    origin_id                = local.origin_s3
    domain_name              = aws_s3_bucket.front.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.front.id
  }

  origin {
    origin_id   = local.origin_api
    domain_name = aws_lb.api.dns_name

    custom_origin_config {
      http_port                = 80
      https_port               = 443
      origin_protocol_policy   = "http-only" # el ALB no tiene certificado; ver trade-off en el README
      origin_ssl_protocols     = ["TLSv1.2"]
      origin_read_timeout      = 30
      origin_keepalive_timeout = 5
    }

    custom_header {
      name  = local.origin_header_name
      value = random_password.origin_secret.result
    }
  }

  # Interfaz. Los archivos se suben con «Cache-Control: no-cache», así que el navegador y CloudFront
  # revalidan siempre (igual que nginx) y la invalidación del script cubre el resto.
  default_cache_behavior {
    target_origin_id           = local.origin_s3
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  # API.
  ordered_cache_behavior {
    path_pattern               = "/api/*"
    target_origin_id           = local.origin_api
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.disabled.id
    origin_request_policy_id   = aws_cloudfront_origin_request_policy.api.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = local.dominio_activo ? null : true
    acm_certificate_arn            = local.dominio_activo ? aws_acm_certificate_validation.site[0].certificate_arn : null
    ssl_support_method             = local.dominio_activo ? "sni-only" : null
    minimum_protocol_version       = local.dominio_activo ? "TLSv1.2_2021" : "TLSv1"
  }
}
