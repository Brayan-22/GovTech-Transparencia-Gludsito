#!/usr/bin/env bash
# Despliegue completo: imagen de la API, nuevo despliegue en ECS y publicación de la interfaz.
# Reinicia el estado en memoria de la API (ver deploy-back.sh).
# Uso: infra/scripts/deploy-all.sh
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

"$DIR/build-push-back.sh"
"$DIR/deploy-back.sh"
"$DIR/publish-front.sh"
