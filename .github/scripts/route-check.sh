#!/bin/sh
# Probes each URL with a junk token and requires a JSON 401 or 403 back:
# api.paubox.com answers unrouted paths with an empty or HTML 404, so a wrong
# base or a misspelled resource segment fails here without credentials.
#
# Usage: route-check.sh "[METHOD] <url>" ...
#        <command printing one "[METHOD] <url>" per line> | route-check.sh
set -eu

TOKEN='route-check-not-a-real-key'
ALLOW_EMPTY="${ROUTE_CHECK_ALLOW_EMPTY_BODY:-0}"

urls=$(mktemp)
fails=$(mktemp)
body=$(mktemp)
trap 'rm -f "$urls" "$fails" "$body"' EXIT

if [ "$#" -gt 0 ]; then
  for u in "$@"; do echo "$u"; done > "$urls"
else
  cat > "$urls"
fi

sed -e 's#/*$##' -e 's#^https://#GET https://#' "$urls" | grep -E '^[A-Z]+ https://' | sort -u > "$urls.clean" || true
mv "$urls.clean" "$urls"

if [ ! -s "$urls" ]; then
  echo "route-check: no URLs given" >&2
  exit 1
fi

while read -r method url; do
  if [ "$method" = GET ]; then
    status=$(curl -sS -m 20 -o "$body" -w '%{http_code}' \
      -H "Authorization: Token token=$TOKEN" "$url" || echo 000)
  else
    status=$(curl -sS -m 20 -o "$body" -w '%{http_code}' -X "$method" \
      -H "Authorization: Token token=$TOKEN" -H 'Content-Type: application/json' \
      -d '{}' "$url" || echo 000)
  fi
  case "$status" in
    401|403)
      if [ ! -s "$body" ] && [ "$ALLOW_EMPTY" = 1 ]; then
        echo "ok   $status $method $url"
      elif jq -e 'type == "object"' "$body" > /dev/null 2>&1; then
        echo "ok   $status $method $url"
      else
        echo "FAIL $status $method $url  <- 401/403 without a JSON body"
        echo "$method $url" >> "$fails"
      fi
      ;;
    *)
      echo "FAIL $status $method $url  <- not routed, expected a JSON 401 or 403"
      echo "$method $url" >> "$fails"
      ;;
  esac
done < "$urls"

if [ -s "$fails" ]; then
  echo "See https://docs.paubox.com for the documented base URLs." >&2
  exit 1
fi
