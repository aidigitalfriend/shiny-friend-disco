#!/usr/bin/env bash
# Fast deploy: git push + server git pull + pm2 reload all
# Usage: ./push.sh ["optional commit message"]
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"

# Load deploy config (gitignored — never commit credentials)
DEPLOY_ENV="$REPO_ROOT/.deploy.env"
if [[ ! -f "$DEPLOY_ENV" ]]; then
  echo "ERROR: $DEPLOY_ENV not found. Copy .deploy.env.example and fill in values." >&2
  exit 1
fi
# shellcheck source=/dev/null
source "$DEPLOY_ENV"

SSH_KEY="${SSH_KEY_PATH:?Set SSH_KEY_PATH in .deploy.env}"
# Resolve relative paths against repo root
[[ "$SSH_KEY" != /* ]] && SSH_KEY="$REPO_ROOT/$SSH_KEY"
SERVER="${DEPLOY_SERVER:?Set DEPLOY_SERVER in .deploy.env}"
REMOTE_DIR="${DEPLOY_REMOTE_DIR:?Set DEPLOY_REMOTE_DIR in .deploy.env}"
MSG="${1:-chore: deploy $(date +'%Y-%m-%d %H:%M:%S')}"

cd "$REPO_ROOT"

# 1) commit + push
git add -A
git diff --cached --quiet || git commit -m "$MSG"
git push origin main

# 2) sync ecosystem config (gitignored, must scp)
scp -i "$SSH_KEY" -o StrictHostKeyChecking=no \
  "$REPO_ROOT/ecosystem.config.cjs" \
  "$SERVER:$REMOTE_DIR/ecosystem.config.cjs"

# 3) server: pull + reload
ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$SERVER" \
  "cd $REMOTE_DIR && git pull origin main && pm2 reload ecosystem.config.cjs --update-env && pm2 save && pm2 ls"
