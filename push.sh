#!/usr/bin/env bash
# Fast deploy: git push + server git pull + pm2 reload all
# Usage: ./push.sh ["optional commit message"]
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
SSH_KEY="$REPO_ROOT/myinstances.pem"
SERVER="ubuntu@ec2-44-195-167-8.compute-1.amazonaws.com"
REMOTE_DIR="/home/ubuntu/shiny-friend-disco"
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
