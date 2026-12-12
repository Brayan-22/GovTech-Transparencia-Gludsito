resource "aws_ecr_repository" "back" {
  name                 = "${local.name}-back"
  image_tag_mutability = "MUTABLE" # «latest» se reescribe en cada despliegue
  force_delete         = true      # permite «terraform destroy» aunque haya imágenes

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "back" {
  repository = aws_ecr_repository.back.name

  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Conservar las 10 imágenes más recientes"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 10
      }
      action = { type = "expire" }
    }]
  })
}
