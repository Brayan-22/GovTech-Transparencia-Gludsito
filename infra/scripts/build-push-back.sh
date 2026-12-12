#!/usr/bin/env bash
# Construye la imagen de la API (prototipo/back) y la sube a ECR con dos etiquetas:
# la del commit (trazabilidad) y la que usa la tarea (por defecto «latest»).
# Uso: infra/scripts/build-push-back.sh
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
necesita terraform aws docker git

REGION="$(tf_out aws_region)"
REPO_URL="$(tf_out ecr_repository_url)"
TAG_TAREA="$(tf_out image_tag)"
REGISTRY="${REPO_URL%%/*}"

COMMIT="$(git -C "$REPO_DIR" rev-parse --short=12 HEAD)"
if [ -n "$(git -C "$REPO_DIR" status --porcelain -- prototipo/back)" ]; then
  COMMIT="${COMMIT}-local-$(date +%Y%m%d%H%M%S)"
  echo "Aviso: prototipo/back tiene cambios sin commit; la imagen se etiqueta como $COMMIT."
fi

paso "Construyendo $REPO_URL:$COMMIT"
docker build --platform linux/amd64 -t "$REPO_URL:$COMMIT" -t "$REPO_URL:$TAG_TAREA" "$PROTO_DIR/back"

paso "Iniciando sesión en ECR ($REGISTRY)"
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$REGISTRY"

paso "Subiendo la imagen"
docker push "$REPO_URL:$COMMIT"
docker push "$REPO_URL:$TAG_TAREA"

echo
echo "Imagen publicada: $REPO_URL:$COMMIT (también como :$TAG_TAREA)."
echo "Falta desplegarla: infra/scripts/deploy-back.sh"
