# Los secretos NO se crean con Terraform (sus valores quedarían en el tfstate y en algún tfvars).
# El usuario los carga a mano en SSM Parameter Store como SecureString (ver README) y aquí solo se
# construye la referencia que ECS resuelve al arrancar la tarea.

locals {
  container_secrets = [
    for nombre in sort(tolist(var.ssm_secrets)) : {
      name      = nombre
      valueFrom = "${local.ssm_arn_prefix}/${nombre}"
    }
  ]
}

data "aws_iam_policy_document" "read_secrets" {
  statement {
    sid       = "LeerSecretosDeLlego"
    actions   = ["ssm:GetParameters"]
    resources = ["${local.ssm_arn_prefix}/*"]
  }
}

# Con la llave administrada «aws/ssm» no hace falta permiso de KMS aparte.
resource "aws_iam_role_policy" "execution_read_secrets" {
  name   = "leer-secretos-ssm"
  role   = aws_iam_role.execution.id
  policy = data.aws_iam_policy_document.read_secrets.json
}
