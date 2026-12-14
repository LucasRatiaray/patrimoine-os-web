#!/bin/sh
# Remplace les marqueurs de security-headers.conf par les origines déduites
# des variables de build. Usage : render-nginx-conf.sh <entrée> <sortie>
set -eu

origin() {
  # https://api.exemple.fr/api/v1 -> https://api.exemple.fr (vide si vide)
  printf '%s' "${1:-}" | sed -E 's#^(https?://[^/]+).*#\1#'
}

api_origin=$(origin "${VITE_API_URL:-}")
if [ -z "$api_origin" ]; then
  echo "VITE_API_URL manquant : impossible de construire la CSP" >&2
  exit 1
fi
api_ws_origin=$(printf '%s' "$api_origin" | sed -E 's#^http#ws#')

script_extra=""
connect_extra=""
# Umami : le script et les envois (/api/send) partagent la même origine.
umami=$(origin "${VITE_UMAMI_SRC:-}")
if [ -n "$umami" ]; then
  script_extra=" $umami"
  connect_extra=" $umami"
fi
if [ -n "${VITE_SENTRY_DSN:-}" ]; then
  # https://clé@sentry.exemple.fr/1 -> https://sentry.exemple.fr
  sentry=$(printf '%s' "$VITE_SENTRY_DSN" | sed -E 's#^(https?://)([^@/]*@)?([^/]+).*#\1\3#')
  connect_extra="$connect_extra $sentry"
fi

sed -e "s#__API_ORIGIN__#$api_origin#g" \
    -e "s#__API_WS_ORIGIN__#$api_ws_origin#g" \
    -e "s#__SCRIPT_EXTRA__#$script_extra#g" \
    -e "s#__CONNECT_EXTRA__#$connect_extra#g" \
    "$1" > "$2"

if grep -q '__[A-Z_]*__' "$2"; then
  echo "Marqueur non remplacé dans $2" >&2
  exit 1
fi
