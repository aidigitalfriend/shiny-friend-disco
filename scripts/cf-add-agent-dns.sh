#!/usr/bin/env bash
# Add Cloudflare DNS records for all 18 agent subdomains.
#
# Reads CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID from the environment.
# By default, creates a single wildcard *.onelastai.co A record (proxied)
# pointing at the EC2 origin. Pass MODE=individual to instead create one
# A record per agent slug.
#
# Usage:
#   export CLOUDFLARE_API_TOKEN=...
#   export CLOUDFLARE_ZONE_ID=...
#   bash scripts/cf-add-agent-dns.sh            # creates *.onelastai.co
#   MODE=individual bash scripts/cf-add-agent-dns.sh   # creates 18 records
#
# Idempotent: skips a name if a record already exists.
set -euo pipefail

: "${CLOUDFLARE_API_TOKEN:?CLOUDFLARE_API_TOKEN is required}"
: "${CLOUDFLARE_ZONE_ID:?CLOUDFLARE_ZONE_ID is required}"

ORIGIN_IP="${ORIGIN_IP:-54.215.208.214}"
PROXIED="${PROXIED:-true}"
MODE="${MODE:-wildcard}"

AGENTS=(
  ben-sega bishop-burger chef-biew chess-player comedy-king drama-queen
  einstein emma-emotional fitness-guru julie-girlfriend knight-logic
  lazy-pawn mrs-boss nid-gaming professor-astrology rook-jokey
  tech-wizard travel-buddy
)

cf () {
  curl -sS -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
           -H "Content-Type: application/json" "$@"
}

verify_token () {
  local out
  out=$(cf -X GET "https://api.cloudflare.com/client/v4/user/tokens/verify")
  if ! echo "$out" | grep -q '"success":true'; then
    echo "ERROR: Cloudflare token verify failed:" >&2
    echo "$out" >&2
    exit 1
  fi
  echo "Token: OK"
}

record_exists () {
  local name="$1"
  cf -X GET "https://api.cloudflare.com/client/v4/zones/${CLOUDFLARE_ZONE_ID}/dns_records?type=A&name=${name}" \
    | python3 -c "import sys,json; d=json.load(sys.stdin); sys.exit(0 if d.get('success') and d.get('result') else 1)"
}

create_a_record () {
  local name="$1"
  if record_exists "$name"; then
    echo "  SKIP  $name (record already exists)"
    return 0
  fi
  local body
  body=$(printf '{"type":"A","name":"%s","content":"%s","ttl":1,"proxied":%s}' "$name" "$ORIGIN_IP" "$PROXIED")
  local resp
  resp=$(cf -X POST "https://api.cloudflare.com/client/v4/zones/${CLOUDFLARE_ZONE_ID}/dns_records" --data "$body")
  if echo "$resp" | grep -q '"success":true'; then
    echo "  OK    $name -> $ORIGIN_IP (proxied=$PROXIED)"
  else
    echo "  FAIL  $name"
    echo "$resp" >&2
    return 1
  fi
}

verify_token

ZONE_NAME=$(cf -X GET "https://api.cloudflare.com/client/v4/zones/${CLOUDFLARE_ZONE_ID}" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['result']['name'])")
echo "Zone: ${ZONE_NAME}  (proxied=${PROXIED}, origin=${ORIGIN_IP})"

case "$MODE" in
  wildcard)
    echo "Mode: WILDCARD (*.${ZONE_NAME})"
    create_a_record "*.${ZONE_NAME}"
    ;;
  individual)
    echo "Mode: INDIVIDUAL (18 records)"
    for slug in "${AGENTS[@]}"; do
      create_a_record "${slug}.${ZONE_NAME}"
    done
    ;;
  *)
    echo "Unknown MODE=$MODE (expected: wildcard | individual)" >&2
    exit 1
    ;;
esac

echo
echo "Done."
