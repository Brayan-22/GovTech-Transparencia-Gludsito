resource "aws_ecs_cluster" "main" {
  name = local.name

  setting {
    name  = "containerInsights"
    value = "disabled" # ahorra costo; los logs van a CloudWatch igual
  }
}

resource "aws_cloudwatch_log_group" "api" {
  name              = "/ecs/${local.name}-api"
  retention_in_days = var.log_retention_days
}

# ---------- IAM ----------

data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# Rol de ejecución: lo usa ECS para bajar la imagen, escribir logs y leer los secretos.
resource "aws_iam_role" "execution" {
  name               = "${local.name}-ecs-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "execution" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:${data.aws_partition.current.partition}:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Rol de la tarea: la API no llama servicios de AWS, así que no tiene permisos.
resource "aws_iam_role" "task" {
  name               = "${local.name}-ecs-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

# ---------- Tarea y servicio ----------

resource "aws_ecs_task_definition" "api" {
  family                   = "${local.name}-api"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.task_cpu
  memory                   = var.task_memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }

  container_definitions = jsonencode([{
    name      = "api"
    image     = "${aws_ecr_repository.back.repository_url}:${var.image_tag}"
    essential = true

    portMappings = [{
      containerPort = var.container_port
      protocol      = "tcp"
    }]

    environment = concat([
      { name = "NODE_ENV", value = "production" },
      { name = "PORT", value = tostring(var.container_port) },
      { name = "LLEGO_DEMO", value = var.llego_demo ? "1" : "0" },
      { name = "CLICKHOUSE_USER", value = var.clickhouse_user },
      # Bitácora (rama feat/trazabilidad-blockchain); la app las ignora si aún no la incluye.
      { name = "SELLO_MINUTOS", value = tostring(var.sello_minutos) },
      { name = "OTS_DESACTIVADO", value = var.ots_desactivado ? "1" : "0" },
      # Canal SMS. CONFIAR_CF_IP no se define: solo aplica al túnel de Cloudflare.
      { name = "SMS_PROVIDER", value = var.sms_provider },
      { name = "SMS_SEND_AUTH_HEADER", value = var.sms_send_auth_header },
      { name = "SMS_SEND_AUTH_PREFIX", value = var.sms_send_auth_prefix },
      { name = "SMS_BUDGET_MAX", value = tostring(var.sms_budget_max) },
      { name = "SMS_BUDGET_USED", value = tostring(var.sms_budget_used) },
      { name = "SMS_BUDGET_FILE", value = var.sms_budget_file },
      { name = "SMS_MAX_PER_NUMBER", value = tostring(var.sms_max_per_number) },
      { name = "SMS_DEBUG_PAYLOAD", value = var.sms_debug_payload ? "1" : "0" },
      # Canal WhatsApp (Kapso). KAPSO_API_URL no se define: la API usa su valor por defecto.
      { name = "WHATSAPP_MAX", value = tostring(var.whatsapp_max) },
      ],
      # Vacías equivalen a no definidas: no se mandan.
      var.sms_send_url == "" ? [] : [{ name = "SMS_SEND_URL", value = var.sms_send_url }],
      var.sms_send_body == "" ? [] : [{ name = "SMS_SEND_BODY", value = var.sms_send_body }],
      var.kapso_phone_number_id == "" ? [] : [{ name = "KAPSO_PHONE_NUMBER_ID", value = var.kapso_phone_number_id }],
    )

    secrets = local.container_secrets

    healthCheck = {
      command     = ["CMD-SHELL", "wget -q -O /dev/null http://127.0.0.1:${var.container_port}${var.health_check_path} || exit 1"]
      interval    = 30
      timeout     = 5
      retries     = 3
      startPeriod = 15
    }

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        "awslogs-group"         = aws_cloudwatch_log_group.api.name
        "awslogs-region"        = var.aws_region
        "awslogs-stream-prefix" = "api"
      }
    }
  }])
}

resource "aws_ecs_service" "api" {
  name            = "${local.name}-api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.api.arn
  launch_type     = "FARGATE"

  # El estado vive en memoria: nunca más de una tarea, tampoco durante un despliegue.
  # Con 0 % / 100 % ECS detiene la tarea vieja antes de arrancar la nueva (corte de ~1 minuto).
  desired_count                      = 1
  deployment_minimum_healthy_percent = 0
  deployment_maximum_percent         = 100
  # El rebalanceo entre zonas exige un máximo mayor a 100 %; con una sola tarea no aporta nada.
  availability_zone_rebalancing = "DISABLED"

  health_check_grace_period_seconds = 30

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.task.id]
    assign_public_ip = true # sin NAT Gateway: la IP pública es la salida a internet
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = var.container_port
  }

  depends_on = [
    aws_lb_listener_rule.from_cloudfront,
    aws_iam_role_policy_attachment.execution,
    aws_iam_role_policy.execution_read_secrets,
  ]
}
