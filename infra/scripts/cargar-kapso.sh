#!/usr/bin/env bash
# Carga en SSM Parameter Store los dos secretos de WhatsApp por Kapso:
#   - KAPSO_API_KEY: la pide sin mostrarla en pantalla (Kapso → Integrate → API keys).
#   - KAPSO_WEBHOOK_SECRET: la genera con openssl y la muestra UNA vez, para pegarla en el webhook
#     de Kapso. Si ya tienes una, responde «n» y pégala.
# Ningún valor queda en el historial de la terminal ni en archivos.
# Córrelo en tu propia terminal (necesita poder leer el teclado): infra/scripts/cargar-kapso.sh
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
necesita terraform aws openssl

REGION="$(tf_out aws_region)"
PREFIJO="$(tf_out ssm_prefix)"

guardar() { # guardar NOMBRE VALOR
  [ -n "$2" ] || fallo "el valor de $1 está vacío; no se guarda."
  local v
  v="$(aws ssm put-parameter --region "$REGION" --type SecureString --overwrite \
    --name "$PREFIJO/$1" --value "$2" --query Version --output text)"
  echo "  $PREFIJO/$1 guardado (versión $v)."
}

paso "KAPSO_API_KEY"
printf 'Pega la API key de Kapso (no se verá): '
read -r -s API_KEY; echo
guardar KAPSO_API_KEY "$API_KEY"
unset API_KEY

paso "KAPSO_WEBHOOK_SECRET"
printf '¿Genero un secreto nuevo? [S/n]: '
read -r RESP
if [ "${RESP:-s}" = "n" ] || [ "${RESP:-s}" = "N" ]; then
  printf 'Pega el secreto del webhook (no se verá): '
  read -r -s SECRETO; echo
  guardar KAPSO_WEBHOOK_SECRET "$SECRETO"
else
  SECRETO="$(openssl rand -hex 32)"
  guardar KAPSO_WEBHOOK_SECRET "$SECRETO"
  echo
  echo "  Copia este secreto en el webhook de Kapso (se muestra solo esta vez):"
  echo
  echo "    $SECRETO"
fi
unset SECRETO

echo
echo "Listo. Webhook en Kapso (número «Llegó» → Webhooks):"
echo "  URL:    https://www.xn--lleg-tqa.com/api/whatsapp/entrante"
echo "  Evento: whatsapp.message.received"
echo "  Secreto: el de arriba"
