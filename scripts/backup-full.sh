#!/bin/bash
# ============================================================
# FULL BACKUP — One Last AI Platform
# Downloads EVERYTHING needed to restore on a new AWS account
# ============================================================
#
# Usage:  ./scripts/backup-full.sh
# Output: Google Drive → shiny-friend-disco-server-backup/backup-YYYY-MM-DD-HHMMSS/
#
# What it backs up:
#   1. PostgreSQL database (full pg_dump)
#   2. All .env files (credentials, API keys)
#   3. Nginx configs (all sites)
#   4. SSL certificate info (renewal configs)
#   5. PM2 ecosystem dump (process configs)
#   6. Application code (rsync, excludes node_modules)
#   7. Crontabs
#   8. System info (node version, OS, packages)
# ============================================================

set -euo pipefail

# --- Configuration ---
KEY="myinstances.pem"
HOST="ec2-44-195-167-8.compute-1.amazonaws.com"
USER="ubuntu"
REMOTE_DIR="/home/ubuntu/shiny-friend-disco"
TIMESTAMP=$(date +"%Y-%m-%d-%H%M%S")
BACKUP_DIR="$HOME/Library/CloudStorage/GoogleDrive-chaudharyshahbazgill@gmail.com/My Drive/shiny-friend-disco-server-backup/backup-${TIMESTAMP}"
SSH_CMD="ssh -i ${KEY} ${USER}@${HOST}"
SCP_CMD="scp -i ${KEY}"

# Database connection (from .env)
DB_HOST="database-1.cq3u0yy8ud8v.us-east-1.rds.amazonaws.com"
DB_PORT="5432"
DB_NAME="onelastai_platform"
DB_USER="onelastai_app"
DB_PASS="OLA2026SecureProd_x9k"

echo "============================================================"
echo "  ONE LAST AI — Full Platform Backup"
echo "  Timestamp: ${TIMESTAMP}"
echo "  Saving to: ${BACKUP_DIR}"
echo "============================================================"

# Create backup directories
mkdir -p "${BACKUP_DIR}"/{database,env-files,nginx,ssl,pm2,code,system}

# ============================================================
# 1. DATABASE BACKUP (PostgreSQL via pg_dump on server)
# ============================================================
echo ""
echo "[1/7] Backing up PostgreSQL database..."
${SSH_CMD} "PGPASSWORD='${DB_PASS}' pg_dump \
  -h ${DB_HOST} \
  -p ${DB_PORT} \
  -U ${DB_USER} \
  -d ${DB_NAME} \
  --no-owner \
  --no-privileges \
  --format=custom \
  --compress=9 \
  -f /tmp/onelastai-db-backup.dump 2>&1" && \
${SCP_CMD} "${USER}@${HOST}:/tmp/onelastai-db-backup.dump" \
  "${BACKUP_DIR}/database/onelastai-db-${TIMESTAMP}.dump" && \
echo "  ✅ Database backup: onelastai-db-${TIMESTAMP}.dump"

# Also get a plain SQL dump for maximum portability
${SSH_CMD} "PGPASSWORD='${DB_PASS}' pg_dump \
  -h ${DB_HOST} \
  -p ${DB_PORT} \
  -U ${DB_USER} \
  -d ${DB_NAME} \
  --no-owner \
  --no-privileges \
  --format=plain \
  -f /tmp/onelastai-db-backup.sql 2>&1" && \
${SCP_CMD} "${USER}@${HOST}:/tmp/onelastai-db-backup.sql" \
  "${BACKUP_DIR}/database/onelastai-db-${TIMESTAMP}.sql" && \
echo "  ✅ SQL dump: onelastai-db-${TIMESTAMP}.sql"

# Clean up remote temp files
${SSH_CMD} "rm -f /tmp/onelastai-db-backup.dump /tmp/onelastai-db-backup.sql"

# Also backup Prisma schema
cp backend/prisma/schema.prisma "${BACKUP_DIR}/database/schema.prisma" 2>/dev/null || \
  cp packages/database/prisma/schema.prisma "${BACKUP_DIR}/database/schema.prisma" 2>/dev/null || true
echo "  ✅ Prisma schema copied"

# ============================================================
# 2. ALL .ENV FILES (credentials & API keys)
# ============================================================
echo ""
echo "[2/7] Backing up .env files..."
${SSH_CMD} "find ${REMOTE_DIR} -name '.env' -not -path '*/node_modules/*' 2>/dev/null" | while read -r envfile; do
  # Create matching directory structure
  relative="${envfile#${REMOTE_DIR}/}"
  dir=$(dirname "${relative}")
  mkdir -p "${BACKUP_DIR}/env-files/${dir}"
  ${SCP_CMD} "${USER}@${HOST}:${envfile}" "${BACKUP_DIR}/env-files/${relative}"
  echo "  ✅ ${relative}"
done

# ============================================================
# 3. NGINX CONFIGS
# ============================================================
echo ""
echo "[3/7] Backing up Nginx configs..."
${SSH_CMD} "sudo tar czf /tmp/nginx-backup.tar.gz \
  /etc/nginx/sites-available/ \
  /etc/nginx/sites-enabled/ \
  /etc/nginx/nginx.conf \
  2>/dev/null" && \
${SCP_CMD} "${USER}@${HOST}:/tmp/nginx-backup.tar.gz" \
  "${BACKUP_DIR}/nginx/nginx-configs.tar.gz" && \
${SSH_CMD} "rm -f /tmp/nginx-backup.tar.gz"
echo "  ✅ Nginx configs saved"

# Also copy local nginx folder
if [ -d "nginx" ]; then
  cp -r nginx/ "${BACKUP_DIR}/nginx/local-configs/"
  echo "  ✅ Local nginx/ folder copied"
fi

# ============================================================
# 4. SSL CERTIFICATES & LET'S ENCRYPT
# ============================================================
echo ""
echo "[4/7] Backing up SSL certificates..."
${SSH_CMD} "sudo tar czf /tmp/ssl-backup.tar.gz \
  /etc/letsencrypt/ \
  2>/dev/null" && \
${SCP_CMD} "${USER}@${HOST}:/tmp/ssl-backup.tar.gz" \
  "${BACKUP_DIR}/ssl/letsencrypt-full.tar.gz" && \
${SSH_CMD} "rm -f /tmp/ssl-backup.tar.gz"
echo "  ✅ SSL certificates saved"

# List domains for reference
${SSH_CMD} "sudo ls /etc/letsencrypt/live/" > "${BACKUP_DIR}/ssl/domains.txt" 2>/dev/null
echo "  ✅ Domain list saved"

# ============================================================
# 5. PM2 CONFIGS
# ============================================================
echo ""
echo "[5/7] Backing up PM2 configs..."
${SSH_CMD} "pm2 save 2>/dev/null && cat ~/.pm2/dump.pm2" > "${BACKUP_DIR}/pm2/dump.pm2"
${SSH_CMD} "pm2 jlist 2>/dev/null" > "${BACKUP_DIR}/pm2/processes.json"
echo "  ✅ PM2 process configs saved"

# ============================================================
# 6. APPLICATION CODE (rsync, excludes heavy dirs)
# ============================================================
echo ""
echo "[6/7] Syncing application code (excluding node_modules)..."
rsync -avz --progress \
  -e "ssh -i ${KEY}" \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='dist' \
  --exclude='.git' \
  --exclude='*.log' \
  --exclude='android/.gradle' \
  --exclude='android/build' \
  --exclude='android/app/build' \
  "${USER}@${HOST}:${REMOTE_DIR}/" \
  "${BACKUP_DIR}/code/" 2>&1 | tail -5

echo "  ✅ Application code synced"

# ============================================================
# 7. SYSTEM INFO
# ============================================================
echo ""
echo "[7/7] Capturing system info..."
${SSH_CMD} "echo '=== OS ===' && cat /etc/os-release && \
echo '=== NODE ===' && node -v && \
echo '=== NPM ===' && npm -v && \
echo '=== INSTALLED GLOBAL PACKAGES ===' && npm list -g --depth=0 2>/dev/null && \
echo '=== PM2 ===' && pm2 -v 2>/dev/null && \
echo '=== POSTGRES CLIENT ===' && pg_dump --version 2>/dev/null && \
echo '=== DISK ===' && df -h / && \
echo '=== MEMORY ===' && free -h && \
echo '=== CRONTAB ===' && crontab -l 2>/dev/null || echo 'No crontab' && \
echo '=== SYSTEMD SERVICES ===' && systemctl list-unit-files --state=enabled --no-pager 2>/dev/null | head -20 && \
echo '=== PORTS IN USE ===' && sudo ss -tlnp 2>/dev/null | grep -E '300[0-9]|443|80'" \
  > "${BACKUP_DIR}/system/system-info.txt" 2>&1
echo "  ✅ System info captured"

# ============================================================
# SUMMARY
# ============================================================
echo ""
echo "============================================================"
echo "  BACKUP COMPLETE!"
echo "============================================================"
echo ""
TOTAL_SIZE=$(du -sh "${BACKUP_DIR}" | cut -f1)
echo "  📁 Location: ${BACKUP_DIR}"
echo "  📦 Total size: ${TOTAL_SIZE}"
echo ""
echo "  Contents:"
echo "  ├── database/     — PostgreSQL dump (.dump + .sql) + Prisma schema"
echo "  ├── env-files/    — All .env files with API keys & credentials"
echo "  ├── nginx/        — Nginx site configs"
echo "  ├── ssl/          — Let's Encrypt certificates"
echo "  ├── pm2/          — PM2 process configs"
echo "  ├── code/         — Full application source code"
echo "  └── system/       — OS, Node, package versions"
echo ""
echo "  🔑 External services (NOT AWS, no migration needed):"
echo "  ├── Redis: Redis Labs (redis-19276.c325.us-east-1-4.ec2.cloud.redislabs.com)"
echo "  ├── Stripe: stripe.com (API keys in .env files)"
echo "  ├── AI: OpenAI, Anthropic, Cerebras, Groq, Mistral (keys in .env)"
echo "  ├── SMTP: Namecheap Private Email (mail.privateemail.com)"
echo "  └── Domain: onelastai.co (DNS needs updating to new server IP)"
echo ""
echo "  ⚡ To restore on new AWS account, run:"
echo "     ./scripts/restore-to-new-server.sh <new-server-ip> <new-pem-key>"
echo "============================================================"
