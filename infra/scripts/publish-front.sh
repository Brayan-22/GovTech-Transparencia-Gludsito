#!/usr/bin/env bash
# Publica la interfaz en S3 y limpia la caché de CloudFront.
# Copia lo mismo que front/Dockerfile: index.html, app.js y los archivos compartidos con el backend
# (core.js, anomalias.js, bitacora.js si existe, datos-reales.json), que en front/ son enlaces
# simbólicos: aquí se resuelven y se sube el contenido real.
# Uso: infra/scripts/publish-front.sh
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
necesita terraform aws

REGION="$(tf_out aws_region)"
BUCKET="$(tf_out front_bucket)"
DIST_ID="$(tf_out cloudfront_distribution_id)"
FRONT_DIR="$PROTO_DIR/front"

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

paso "Preparando los archivos (enlaces simbólicos resueltos)"
shopt -s nullglob
ARCHIVOS=("$FRONT_DIR"/*.html "$FRONT_DIR"/*.js "$FRONT_DIR"/*.json "$FRONT_DIR"/*.webp)
shopt -u nullglob
[ "${#ARCHIVOS[@]}" -gt 0 ] || fallo "no encontré archivos en $FRONT_DIR."
for f in "${ARCHIVOS[@]}"; do
  [ -e "$f" ] || fallo "el enlace $f está roto (¿falta el archivo en back/?)."
  cp -L "$f" "$STAGE/"
done
for obligatorio in index.html app.js core.js anomalias.js datos-reales.json; do
  [ -s "$STAGE/$obligatorio" ] || fallo "falta $obligatorio en $FRONT_DIR."
done
ls -l "$STAGE"

# «no-cache» obliga a revalidar siempre, como hacía nginx: nadie ve una versión vieja.
paso "Subiendo a s3://$BUCKET"
aws s3 sync "$STAGE/" "s3://$BUCKET/" --region "$REGION" --delete --cache-control "no-cache"
# Las imágenes webp se resubieron sin tipo: se fija image/webp.
aws s3 cp "$STAGE/" "s3://$BUCKET/" --region "$REGION" --recursive --exclude "*" --include "*.webp" \
  --content-type image/webp --cache-control "no-cache" --metadata-directive REPLACE

paso "Invalidando la caché de CloudFront ($DIST_ID)"
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" \
  --query 'Invalidation.{id:Id,estado:Status}' --output table

echo
echo "Interfaz publicada: $(tf_out url)"
