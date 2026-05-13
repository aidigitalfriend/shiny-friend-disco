#!/usr/bin/env bash
# Patches the three sub-backend .env files in place to use the test-mode
# price IDs produced by setup-stripe-sandbox.js.
#
# - Updates existing STRIPE_PRICE_<AGENT>_<PLAN>= lines
# - Appends new ones if missing
# - Backs up each .env to .env.live-backup.<timestamp> on first run

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/backend/scripts/.stripe-test-prices.env"
TS=$(date +%s)

if [[ ! -f "$SRC" ]]; then
  echo "Missing $SRC. Run: node backend/scripts/setup-stripe-sandbox.js"
  exit 1
fi

TARGETS=(
  "$ROOT/backend/ai-studio-demo-backend/.env"
  "$ROOT/backend/canvas-studio-backend/.env"
  "$ROOT/backend/universal-chat-backend/.env"
)

for target in "${TARGETS[@]}"; do
  if [[ ! -f "$target" ]]; then
    echo "Skip (not found): $target"
    continue
  fi
  echo "Patching: $target"
  cp "$target" "$target.live-backup.$TS"

  python3 - "$target" "$SRC" <<'PY'
import sys, re
target, src = sys.argv[1], sys.argv[2]
new = {}
for line in open(src):
    line = line.strip()
    if line.startswith('#') or '=' not in line:
        continue
    k, v = line.split('=', 1)
    new[k] = v

content = open(target).read()
lines = content.splitlines()
seen = set()
out = []
for line in lines:
    m = re.match(r'^(STRIPE_(?:PRICE|PRODUCT)_[A-Z0-9_-]+)=', line)
    if m and m.group(1) in new:
        key = m.group(1)
        out.append(f'{key}={new[key]}')
        seen.add(key)
    else:
        out.append(line)
# Append any keys that weren't in the file
missing = [k for k in new if k not in seen]
if missing:
    out.append('')
    out.append('# Added by patch-sub-backend-envs.sh')
    for k in missing:
        out.append(f'{k}={new[k]}')
open(target, 'w').write('\n'.join(out) + '\n')
print(f'  updated {len(seen)} existing, added {len(missing)} new')
PY
done

echo
echo "Done. Backups: *.env.live-backup.$TS"
echo "Verify with: grep -c '^STRIPE_PRICE_' backend/*/.env"
