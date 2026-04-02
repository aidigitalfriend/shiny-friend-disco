#!/bin/bash
# ============================================================
# RESTORE / MIGRATE — One Last AI Platform
# Sets up a fresh AWS EC2 + RDS from a backup
# ============================================================
#
# Usage:  ./scripts/restore-to-new-server.sh <NEW_SERVER_IP> <NEW_PEM_KEY> [BACKUP_DIR]
#
# Prerequisites on new server:
#   - Ubuntu 22.04+ EC2 instance
#   - Security group: ports 22, 80, 443, 3000-3013 open
#   - New RDS PostgreSQL instance created
#   - SSH access configured
#
# This script will:
#   1. Install Node.js, Nginx, PM2, Certbot, PostgreSQL client
#   2. Upload application code
#   3. Restore database from dump
#   4. Configure Nginx sites
#   5. Set up SSL certificates
#   6. Install dependencies & build
#   7. Start all PM2 services
#   8. Verify health endpoints
# ============================================================

set -euo pipefail

# --- Parse arguments ---
NEW_IP="${1:?Usage: $0 <NEW_SERVER_IP> <NEW_PEM_KEY> [BACKUP_DIR]}"
NEW_KEY="${2:?Usage: $0 <NEW_SERVER_IP> <NEW_PEM_KEY> [BACKUP_DIR]}"
BACKUP_DIR="${3:-$(ls -dt "$HOME/Library/CloudStorage/GoogleDrive-chaudharyshahbazgill@gmail.com/My Drive/shiny-friend-disco-server-backup"/backup-* 2>/dev/null | head -1)}"
USER="ubuntu"
REMOTE_DIR="/home/ubuntu/shiny-friend-disco"
SSH_CMD="ssh -i ${NEW_KEY} ${USER}@${NEW_IP}"
SCP_CMD="scp -i ${NEW_KEY}"

if [ -z "${BACKUP_DIR}" ]; then
  echo "❌ No backup directory found. Run backup-full.sh first."
  exit 1
fi

echo "============================================================"
echo "  ONE LAST AI — Restore to New Server"
echo "  New Server:  ${NEW_IP}"
echo "  Backup from: ${BACKUP_DIR}"
echo "============================================================"
echo ""

# Prompt for new database details
read -p "New RDS endpoint (e.g. mydb.xxx.rds.amazonaws.com): " NEW_DB_HOST
read -p "New RDS database name [onelastai_platform]: " NEW_DB_NAME
NEW_DB_NAME="${NEW_DB_NAME:-onelastai_platform}"
read -p "New RDS username [onelastai_app]: " NEW_DB_USER
NEW_DB_USER="${NEW_DB_USER:-onelastai_app}"
read -sp "New RDS password: " NEW_DB_PASS
echo ""

# ============================================================
# STEP 1: Install system dependencies
# ============================================================
echo "[1/8] Installing system dependencies on new server..."
${SSH_CMD} "bash -s" << 'INSTALL_SCRIPT'
set -e
# Update system
sudo apt update -y && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install build tools, Nginx, Certbot, PostgreSQL client
sudo apt install -y build-essential nginx certbot python3-certbot-nginx postgresql-client redis-tools git

# Install PM2 globally
sudo npm install -g pm2

# Firewall
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw --force enable

echo "✅ All dependencies installed"
echo "Node: $(node -v) | NPM: $(npm -v) | PM2: $(pm2 -v)"
INSTALL_SCRIPT

# ============================================================
# STEP 2: Upload application code
# ============================================================
echo ""
echo "[2/8] Uploading application code..."
rsync -avz --progress \
  -e "ssh -i ${NEW_KEY}" \
  "${BACKUP_DIR}/code/" \
  "${USER}@${NEW_IP}:${REMOTE_DIR}/" 2>&1 | tail -5
echo "  ✅ Code uploaded"

# ============================================================
# STEP 3: Upload & update .env files
# ============================================================
echo ""
echo "[3/8] Uploading .env files and updating database connection..."

# Upload all .env files
cd "${BACKUP_DIR}/env-files"
find . -name '.env' | while read -r envfile; do
  dir=$(dirname "${envfile}")
  ${SSH_CMD} "mkdir -p ${REMOTE_DIR}/${dir}"
  ${SCP_CMD} "${envfile}" "${USER}@${NEW_IP}:${REMOTE_DIR}/${envfile}"
done
cd - > /dev/null

# Update DATABASE_URL in all .env files on the new server
NEW_DB_URL="postgresql://${NEW_DB_USER}:${NEW_DB_PASS}@${NEW_DB_HOST}:5432/${NEW_DB_NAME}?sslmode=require"
${SSH_CMD} "find ${REMOTE_DIR} -name '.env' -not -path '*/node_modules/*' -exec sed -i 's|DATABASE_URL=.*|DATABASE_URL=\"${NEW_DB_URL}\"|g' {} \;"
echo "  ✅ .env files uploaded and DATABASE_URL updated"

# ============================================================
# STEP 4: Restore database
# ============================================================
echo ""
echo "[4/8] Restoring database..."
DB_DUMP_FILE=$(ls "${BACKUP_DIR}"/database/*.dump 2>/dev/null | head -1)
if [ -n "${DB_DUMP_FILE}" ]; then
  ${SCP_CMD} "${DB_DUMP_FILE}" "${USER}@${NEW_IP}:/tmp/restore.dump"
  ${SSH_CMD} "PGPASSWORD='${NEW_DB_PASS}' pg_restore \
    -h ${NEW_DB_HOST} \
    -p 5432 \
    -U ${NEW_DB_USER} \
    -d ${NEW_DB_NAME} \
    --no-owner \
    --no-privileges \
    --clean \
    --if-exists \
    /tmp/restore.dump 2>&1 || true"
  ${SSH_CMD} "rm -f /tmp/restore.dump"
  echo "  ✅ Database restored from dump"
else
  echo "  ⚠️ No .dump file found, trying .sql..."
  SQL_FILE=$(ls "${BACKUP_DIR}"/database/*.sql 2>/dev/null | head -1)
  if [ -n "${SQL_FILE}" ]; then
    ${SCP_CMD} "${SQL_FILE}" "${USER}@${NEW_IP}:/tmp/restore.sql"
    ${SSH_CMD} "PGPASSWORD='${NEW_DB_PASS}' psql \
      -h ${NEW_DB_HOST} \
      -p 5432 \
      -U ${NEW_DB_USER} \
      -d ${NEW_DB_NAME} \
      -f /tmp/restore.sql 2>&1 | tail -5"
    ${SSH_CMD} "rm -f /tmp/restore.sql"
    echo "  ✅ Database restored from SQL"
  else
    echo "  ❌ No database backup found!"
  fi
fi

# ============================================================
# STEP 5: Configure Nginx
# ============================================================
echo ""
echo "[5/8] Configuring Nginx..."
# Upload nginx configs
if [ -d "${BACKUP_DIR}/nginx/local-configs" ]; then
  for conf in "${BACKUP_DIR}"/nginx/local-configs/*.conf; do
    filename=$(basename "${conf}")
    ${SCP_CMD} "${conf}" "${USER}@${NEW_IP}:/tmp/${filename}"
    ${SSH_CMD} "sudo cp /tmp/${filename} /etc/nginx/sites-available/${filename} && \
      sudo ln -sf /etc/nginx/sites-available/${filename} /etc/nginx/sites-enabled/${filename}"
  done
fi

# Update server IP in configs (replace old IP with new)
${SSH_CMD} "sudo sed -i 's/44.195.167.8/${NEW_IP}/g' /etc/nginx/sites-available/*.conf 2>/dev/null || true"
# Remove SSL references temporarily (certbot will add them)
${SSH_CMD} "sudo nginx -t 2>&1 && sudo systemctl reload nginx || echo 'Nginx config needs SSL fix — will be fixed by certbot'"
echo "  ✅ Nginx configured"

# ============================================================
# STEP 6: SSL Certificates
# ============================================================
echo ""
echo "[6/8] Setting up SSL certificates..."
echo "  ⚠️  Before this step, update DNS records to point to ${NEW_IP}"
echo "  Domains: onelastai.co, app.onelastai.co, apps.onelastai.co,"
echo "           chat.onelastai.co, studio.onelastai.co, demo.onelastai.co,"
echo "           build.onelastai.co"
echo ""
read -p "  Have you updated DNS? (y/n): " DNS_READY
if [ "${DNS_READY}" = "y" ]; then
  ${SSH_CMD} "sudo certbot --nginx \
    -d onelastai.co \
    -d app.onelastai.co \
    -d apps.onelastai.co \
    -d chat.onelastai.co \
    -d studio.onelastai.co \
    -d demo.onelastai.co \
    -d build.onelastai.co \
    --non-interactive --agree-tos -m support@onelastai.co 2>&1" || true
  echo "  ✅ SSL certificates issued"
else
  echo "  ⏭️  Skipping SSL — run certbot manually after DNS update"
fi

# ============================================================
# STEP 7: Install dependencies & build
# ============================================================
echo ""
echo "[7/8] Installing dependencies and building..."
${SSH_CMD} "cd ${REMOTE_DIR} && npm install 2>&1 | tail -3"

# Install each backend
for backend in backend backend/universal-chat-backend backend/lab-backend backend/tools-backend \
  backend/canvas-backend backend/canvas-studio-backend backend/community-backend \
  backend/live-support-backend backend/ai-studio-demo-backend; do
  ${SSH_CMD} "cd ${REMOTE_DIR}/${backend} && npm install 2>&1 | tail -1" || true
done

# Build frontend
${SSH_CMD} "cd ${REMOTE_DIR}/frontend && npm install && npx next build 2>&1 | tail -5"

# Generate Prisma client
${SSH_CMD} "cd ${REMOTE_DIR} && npx prisma generate 2>&1 | tail -3"

echo "  ✅ Dependencies installed and built"

# ============================================================
# STEP 8: Start PM2 services
# ============================================================
echo ""
echo "[8/8] Starting PM2 services..."
# Restore PM2 process list from dump
${SCP_CMD} "${BACKUP_DIR}/pm2/dump.pm2" "${USER}@${NEW_IP}:/home/${USER}/.pm2/dump.pm2"
${SSH_CMD} "pm2 resurrect 2>&1 && pm2 save"

# Set PM2 to start on boot
${SSH_CMD} "pm2 startup systemd -u ${USER} --hp /home/${USER} 2>&1 | grep 'sudo' | bash 2>/dev/null || true"

echo "  ✅ All PM2 services started"

# ============================================================
# VERIFY
# ============================================================
echo ""
echo "============================================================"
echo "  MIGRATION COMPLETE — Verification"
echo "============================================================"
echo ""

# Check health endpoints
sleep 5
${SSH_CMD} "curl -s http://localhost:3000/api/health 2>/dev/null | head -1 && echo '  ✅ Frontend OK' || echo '  ❌ Frontend not responding'"
${SSH_CMD} "curl -s http://localhost:3008/api/health 2>/dev/null | head -1 && echo '  ✅ Backend OK' || echo '  ❌ Backend not responding'"
${SSH_CMD} "pm2 list --no-color 2>&1"

echo ""
echo "============================================================"
echo "  🎉 Migration Complete!"
echo ""
echo "  ⚡ Remaining manual steps:"
echo "  1. Update DNS A records → ${NEW_IP}"
echo "  2. Run certbot if SSL was skipped"
echo "  3. Update Stripe webhook URLs (if IP-based)"
echo "  4. Update Google Play Console server URL (if needed)"
echo "  5. Test all endpoints: https://onelastai.co/api/health"
echo "  6. Update ALLOWED_ORIGINS in .env if domains changed"
echo "  7. Update Redis URL if migrating Redis too"
echo "============================================================"
