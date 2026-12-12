# ALB público en HTTP, solo alcanzable desde CloudFront:
#   1. el security group solo admite la prefix list de CloudFront;
#   2. el listener responde 403 salvo que llegue la cabecera secreta que agrega nuestra distribución
#      (la prefix list incluye a todas las distribuciones de CloudFront, no solo a la nuestra).

resource "random_password" "origin_secret" {
  length  = 48
  special = false
}

resource "aws_lb" "api" {
  name               = "${local.name}-alb"
  load_balancer_type = "application"
  internal           = false
  security_groups    = [aws_security_group.alb.id]
  subnets            = aws_subnet.public[*].id

  idle_timeout               = 60
  drop_invalid_header_fields = true

  # El ALB no agrega su propio salto a X-Forwarded-For: la API recibe «[lo que mande el cliente,] IP del
  # visitante», que es estable por visitante. Ver «Cambios necesarios en la app» en el README.
  xff_header_processing_mode = "preserve"
}

resource "aws_lb_target_group" "api" {
  name                 = "${local.name}-api"
  port                 = var.container_port
  protocol             = "HTTP"
  target_type          = "ip"
  vpc_id               = aws_vpc.main.id
  deregistration_delay = 10

  health_check {
    path                = var.health_check_path
    matcher             = "200"
    interval            = 15
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.api.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "fixed-response"

    fixed_response {
      content_type = "text/plain"
      message_body = "Acceso solo por CloudFront."
      status_code  = "403"
    }
  }
}

resource "aws_lb_listener_rule" "from_cloudfront" {
  listener_arn = aws_lb_listener.http.arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api.arn
  }

  condition {
    http_header {
      http_header_name = local.origin_header_name
      values           = [random_password.origin_secret.result]
    }
  }
}
