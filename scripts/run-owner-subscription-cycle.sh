#!/usr/bin/env bash
# Run the owner-subscription-cycle Playwright spec end-to-end.
#
#   1. SSH to EC2 -> bootstrap a fresh test user + session cookie via Prisma
#      (bypasses Turnstile)
#   2. Load STRIPE_SECRET_KEY from backend/.env (test mode key)
#   3. Run Playwright in headed Chromium, single worker, no timeout
#
# Usage:  ./scripts/run-owner-subscription-cycle.sh [--headless]
#
# Requires:
#   - ./shinyfriend.pem  (EC2 SSH key in repo root)
#   - backend/.env with STRIPE_SECRET_KEY=sk_test_...
#
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

HEADED_FLAG="--headed"
if [[ "${1:-}" == "--headless" ]]; then HEADED_FLAG=""; fi

KEY="$REPO_ROOT/shinyfriend.pem"
EC2="ubuntu@54.215.208.214"

if [[ ! -f "$KEY" ]]; then
  echo "ERROR: SSH key not found at $KEY"; exit 1
fi

echo "[1/3] Bootstrapping fresh test user on EC2 ..."
BOOTSTRAP_JSON=$(ssh -o StrictHostKeyChecking=no -i "$KEY" "$EC2" \
  'cd /home/ubuntu/shiny-friend-disco && node backend/scripts/test-bootstrap-session.cjs' \
  | tail -1)

if [[ -z "$BOOTSTRAP_JSON" || "$BOOTSTRAP_JSON" != \{* ]]; then
  echo "ERROR: bootstrap failed. Output:"; echo "$BOOTSTRAP_JSON"; exit 1
fi
echo "    -> $BOOTSTRAP_JSON"

# Extract Stripe secret key (test mode) from local backend env
STRIPE_KEY=$(grep -E '^STRIPE_SECRET_KEY=' "$REPO_ROOT/backend/.env" 2>/dev/null | cut -d= -f2- | tr -d '"' | tr -d "'")
if [[ -z "$STRIPE_KEY" ]]; then
  echo "WARN: STRIPE_SECRET_KEY not found in backend/.env — auto-renew assertion will be skipped."
fi

echo "[2/3] Installing Playwright browsers (idempotent) ..."
cd "$REPO_ROOT/frontend"
npx playwright install chromium --with-deps >/dev/null 2>&1 || npx playwright install chromium

echo "[3/3] Running spec ..."
STRIPE_TEST_BOOTSTRAP_JSON="$BOOTSTRAP_JSON" \
STRIPE_SECRET_KEY="$STRIPE_KEY" \
PLAYWRIGHT_BASE_URL="${PLAYWRIGHT_BASE_URL:-https://onelastai.co}" \
  npx playwright test tests/owner-subscription-cycle.spec.ts \
    --project=chromium $HEADED_FLAG --workers=1 --reporter=list

echo "DONE."
