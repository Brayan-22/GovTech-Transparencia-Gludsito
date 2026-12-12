#!/usr/bin/env bash
# Funciones comunes de los scripts de despliegue. Se carga con «source», no se ejecuta.
# Todos los nombres salen de «terraform output»: no hay valores fijos.

SCRIPTS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPTS_DIR/.." && pwd)"
REPO_DIR="$(cd "$INFRA_DIR/.." && pwd)"
PROTO_DIR="$REPO_DIR/prototipo"

fallo() { echo "Error: $*" >&2; exit 1; }
paso() { echo; echo "==> $*"; }

necesita() {
  local c
  for c in "$@"; do
    command -v "$c" >/dev/null 2>&1 || fallo "falta el comando «$c»."
  done
}

# tf_out <nombre>: valor de un output de Terraform (lee el estado local, no llama a AWS).
tf_out() {
  local v
  v="$(terraform -chdir="$INFRA_DIR" output -raw "$1" 2>/dev/null)" \
    || fallo "no pude leer el output «$1». ¿Ya corriste «terraform apply» en $INFRA_DIR?"
  [ -n "$v" ] || fallo "el output «$1» está vacío."
  printf '%s' "$v"
}
