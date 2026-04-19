#!/bin/bash
# Health Monitor — One Last AI Platform
# Runs via cron every 5 minutes. Checks all services, auto-restarts dead ones,
# alerts on critical conditions (disk full, memory pressure, stuck processes).
#
# Install: crontab -e → */5 * * * * /home/ubuntu/shiny-friend-disco/scripts/health-monitor.sh >> /var/log/onelastai-health.log 2>&1

set -euo pipefail

export PATH="$PATH:/home/ubuntu/.nvm/versions/node/v20.20.2/bin"
LOG_PREFIX="[health $(date '+%Y-%m-%d %H:%M:%S')]"

# ─── Thresholds ────────────────────────────────────────────────
DISK_WARN_PERCENT=85
DISK_CRIT_PERCENT=95
MEM_WARN_PERCENT=85
SWAP_WARN_MB=1024

# ─── PM2 Process Health ───────────────────────────────────────
check_pm2() {
  local stopped_count=0
  local errored_count=0
  local restarted=()

  # Get PM2 process list as JSON
  local pm2_json
  pm2_json=$(pm2 jlist 2>/dev/null) || {
    echo "$LOG_PREFIX ERROR: pm2 jlist failed — is PM2 running?"
    return 1
  }

  # Check each process
  while IFS= read -r line; do
    local name status restarts
    name=$(echo "$line" | cut -d'|' -f1)
    status=$(echo "$line" | cut -d'|' -f2)
    restarts=$(echo "$line" | cut -d'|' -f3)

    if [[ "$status" == "stopped" || "$status" == "errored" ]]; then
      echo "$LOG_PREFIX WARN: $name is $status (restarts: $restarts) — restarting..."
      pm2 restart "$name" 2>/dev/null
      restarted+=("$name")
      if [[ "$status" == "stopped" ]]; then
        ((stopped_count++))
      else
        ((errored_count++))
      fi
    fi
  done < <(echo "$pm2_json" | python3 -c "
import json, sys
try:
    data = json.load(sys.stdin)
    for p in data:
        if p.get('name') == 'pm2-logrotate':
            continue
        name = p['name']
        status = p['pm2_env']['status']
        restarts = p['pm2_env'].get('restart_time', 0)
        print(f'{name}|{status}|{restarts}')
except: pass
")

  if [[ ${#restarted[@]} -gt 0 ]]; then
    echo "$LOG_PREFIX ACTION: Restarted ${#restarted[@]} processes: ${restarted[*]}"
  fi
}

# ─── Disk Usage ────────────────────────────────────────────────
check_disk() {
  local usage
  usage=$(df / --output=pcent | tail -1 | tr -d ' %')

  if (( usage >= DISK_CRIT_PERCENT )); then
    echo "$LOG_PREFIX CRITICAL: Disk at ${usage}% — IMMEDIATE ACTION NEEDED"
    # Emergency cleanup: clear PM2 logs and npm cache
    pm2 flush 2>/dev/null
    npm cache clean --force 2>/dev/null
    echo "$LOG_PREFIX ACTION: Emergency disk cleanup executed"
  elif (( usage >= DISK_WARN_PERCENT )); then
    echo "$LOG_PREFIX WARN: Disk at ${usage}%"
  fi
}

# ─── Memory Usage ──────────────────────────────────────────────
check_memory() {
  local total_kb used_kb percent swap_used_kb
  read -r total_kb used_kb <<< $(free | awk '/^Mem:/ {print $2, $3}')
  percent=$(( used_kb * 100 / total_kb ))
  swap_used_kb=$(free | awk '/^Swap:/ {print $3}')
  local swap_used_mb=$(( swap_used_kb / 1024 ))

  if (( percent >= MEM_WARN_PERCENT )); then
    echo "$LOG_PREFIX WARN: Memory at ${percent}% (${used_kb}/${total_kb} KB)"
  fi

  if (( swap_used_mb >= SWAP_WARN_MB )); then
    echo "$LOG_PREFIX WARN: Swap usage ${swap_used_mb}MB — memory pressure detected"
  fi
}

# ─── HTTP Health Checks ───────────────────────────────────────
check_endpoints() {
  local endpoints=(
    "http://localhost:3005/health|shiny-backend"
    "http://localhost:3008/health|universal-chat-backend"
  )

  for entry in "${endpoints[@]}"; do
    local url name
    url=$(echo "$entry" | cut -d'|' -f1)
    name=$(echo "$entry" | cut -d'|' -f2)

    local status
    status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$url" 2>/dev/null) || status="000"

    if [[ "$status" != "200" ]]; then
      echo "$LOG_PREFIX WARN: $name health check failed (HTTP $status)"
    fi
  done
}

# ─── Run All Checks ───────────────────────────────────────────
check_pm2
check_disk
check_memory
check_endpoints
