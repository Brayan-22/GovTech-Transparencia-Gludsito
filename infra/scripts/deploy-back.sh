#!/usr/bin/env bash
# Fuerza un nuevo despliegue del servicio de ECS: la tarea nueva baja la imagen y vuelve a leer los
# secretos de SSM. Úsalo después de subir una imagen o de cambiar un secreto.
#
# OJO: el estado de Llegó vive en memoria. Cada despliegue reinicia el registro, las entregas, la
# bitácora y sus sellos, y la API queda fuera de servicio cerca de un minuto. No lo corras durante
# la demo ni mientras el jurado prueba.
# Uso: infra/scripts/deploy-back.sh [--sin-esperar]
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
necesita terraform aws

REGION="$(tf_out aws_region)"
CLUSTER="$(tf_out ecs_cluster_name)"
SERVICE="$(tf_out ecs_service_name)"

paso "Forzando un nuevo despliegue de $SERVICE en $CLUSTER"
aws ecs update-service --region "$REGION" --cluster "$CLUSTER" --service "$SERVICE" \
  --force-new-deployment --query 'service.deployments[0].{estado:rolloutState,tarea:taskDefinition}' --output table

if [ "${1:-}" = "--sin-esperar" ]; then
  echo "Despliegue en curso; no espero a que termine."
  exit 0
fi

paso "Esperando a que el servicio quede estable (hasta 10 minutos)"
if ! aws ecs wait services-stable --region "$REGION" --cluster "$CLUSTER" --services "$SERVICE"; then
  echo "El servicio no quedó estable. Últimos eventos:" >&2
  aws ecs describe-services --region "$REGION" --cluster "$CLUSTER" --services "$SERVICE" \
    --query 'services[0].events[:8].message' --output text >&2 || true
  echo "Logs: aws logs tail $(tf_out log_group) --region $REGION --since 15m" >&2
  exit 1
fi

URL="$(tf_out url)"
echo
echo "Servicio estable. Prueba: curl -s $URL/api/salud"
