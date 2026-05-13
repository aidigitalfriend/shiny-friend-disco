#!/usr/bin/env bash
# Deploy backend .env files to EC2 with server-only overrides injected.
#
# Why this exists:
#   The local Mac repo's .env files are missing or incorrect for production
#   database URLs (they reference a dead RDS instance). The EC2 box uses a
#   local Postgres. This script preserves the right behaviour by:
#     1. scp-ing the local .env to EC2 (so all the non-DB keys stay in sync)
#     2. Applying KEY=VALUE overrides from .env.ec2-overrides on the server
#     3. Restarting PM2 with --update-env
#
# Usage:
#   backend/scripts/deploy-env.sh                 # deploy all services
#   backend/scripts/deploy-env.sh universal-chat-backend canvas-studio-backend
#
# Required env (or inline at top):
#   EC2_KEY   - path to SSH key (default: ./shinyfriend.pem)
#   EC2_HOST  - ssh target (default: ubuntu@54.215.208.214)

set -euo pipefail

KEY="${EC2_KEY:-shinyfriend.pem}"
HOST="${EC2_HOST:-ubuntu@54.215.208.214}"
REMOTE_BASE="/home/ubuntu/shiny-friend-disco/backend"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
OVERRIDES_FILE="$SCRIPT_DIR/.env.ec2-overrides"

# All services that have a per-service .env on EC2
ALL_SERVICES=(
  universal-chat-backend
  ai-studio-demo-backend
  canvas-studio-backend
  community-backend
  lab-backend
  live-support-backend
  maula-editor-backend
  tools-backend
)

if [[ ! -f "$KEY" ]]; then
  echo "ERROR: SSH key not found at $KEY (set EC2_KEY)"; exit 1
fi
if [[ ! -f "$OVERRIDES_FILE" ]]; then
  echo "ERROR: overrides file missing: $OVERRIDES_FILE"; exit 1
fi

# Determine targets
if [[ $# -gt 0 ]]; then
  TARGETS=("$@")
else
  TARGETS=("${ALL_SERVICES[@]}")
fi

echo "=== Deploying .env to $HOST ==="
echo "Targets: ${TARGETS[*]}"
echo

# 1. Upload local .env files
echo "--- step 1: scp local .env files ---"
for svc in "${TARGETS[@]}"; do
  local_env="$REPO_ROOT/backend/$svc/.env"
  if [[ ! -f "$local_env" ]]; then
    echo "  skip $svc (no local .env)"
    continue
  fi
  echo "  upload $svc/.env"
  scp -q -i "$KEY" "$local_env" "$HOST:$REMOTE_BASE/$svc/.env"
done
echo

# 2. Build override commands and run on EC2 in one ssh session
echo "--- step 2: apply EC2 overrides on server ---"

# Upload overrides to a tmp file on EC2 so we don't have to escape it through ssh
REMOTE_OVERRIDES="/tmp/.env-overrides.$$"
scp -q -i "$KEY" "$OVERRIDES_FILE" "$HOST:$REMOTE_OVERRIDES"

ssh -i "$KEY" "$HOST" "REMOTE_BASE='$REMOTE_BASE' TARGETS='${TARGETS[*]}' OVERRIDES_FILE='$REMOTE_OVERRIDES' bash -s" <<'REMOTE'
set -euo pipefail
cd "$REMOTE_BASE"

python3 - "$REMOTE_BASE" "$TARGETS" "$OVERRIDES_FILE" <<'PY'
import os, re, sys, time

base = sys.argv[1]
targets = sys.argv[2].split()
overrides_path = sys.argv[3]

with open(overrides_path) as f:
    overrides_text = f.read()

# Parse overrides: lines of form  service|KEY="VALUE"   (service can be "*")
rules = []  # list of (service_filter, key, raw_assignment_line)
for line in overrides_text.splitlines():
    s = line.strip()
    if not s or s.startswith('#'):
        continue
    if '|' not in s:
        continue
    svc, kv = s.split('|', 1)
    m = re.match(r'^([A-Z_][A-Z0-9_]*)=', kv)
    if not m:
        continue
    rules.append((svc.strip(), m.group(1), kv))

for svc in targets:
    env_path = os.path.join(base, svc, '.env')
    if not os.path.isfile(env_path):
        print(f"  skip {svc} (no remote .env)")
        continue

    with open(env_path) as f:
        text = f.read()

    ts = int(time.time())
    backup = f"{env_path}.deploy-backup.{ts}"
    with open(backup, 'w') as f:
        f.write(text)

    applied = []
    for svc_filter, key, assignment in rules:
        if svc_filter != '*' and svc_filter != svc:
            continue
        pat = re.compile(rf'^{re.escape(key)}\s*=.*$', re.MULTILINE)
        if pat.search(text):
            text = pat.sub(assignment, text, count=1)
            applied.append(f"replaced {key}")
        else:
            if not text.endswith('\n'):
                text += '\n'
            text += assignment + '\n'
            applied.append(f"added {key}")

    with open(env_path, 'w') as f:
        f.write(text)

    print(f"  {svc}: {', '.join(applied) if applied else 'no overrides matched'}  (backup: {os.path.basename(backup)})")
PY

rm -f "$OVERRIDES_FILE"

echo
echo "--- step 3: pm2 restart with --update-env ---"
for svc in $TARGETS; do
  pm2 restart "$svc" --update-env 2>&1 | tail -2 || true
done
sleep 4
echo
echo "--- pm2 status ---"
pm2 list 2>&1 | grep -E "$(echo $TARGETS | sed 's/ /|/g')" || true
REMOTE

echo
echo "✅ deploy-env complete"
