#!/bin/bash
set -e
cd ~/shiny-friend-disco

echo "=== Step 1: packages/database ==="
cd packages/database
npm install
npx prisma generate
cd ../..

echo "=== Step 2: Backend install ==="
cd backend
npm install
echo "=== Step 3: Prisma generate ==="
npx prisma generate --schema=../packages/database/prisma/schema.prisma
echo "=== Step 4: Prisma db push ==="
npx prisma db push --schema=../packages/database/prisma/schema.prisma --accept-data-loss 2>&1 || echo "Shared schema push failed, trying backend schema"
npx prisma db push --accept-data-loss 2>&1 || echo "Backend schema push also had issues"
cd ..

echo "=== Step 5: Frontend install + build ==="
cd frontend
npm install
NEXT_TELEMETRY_DISABLED=1 npm run build

echo "=== Step 6: Restart PM2 ==="
cd ..
pm2 restart shiny-backend || pm2 start backend/server-simple.js --name shiny-backend
pm2 restart shiny-frontend || (cd frontend && pm2 start npm --name shiny-frontend -- start)

echo "=== Step 7: Copy NGINX config ==="
sudo cp ~/shiny-friend-disco/nginx/onelastai.co.conf /etc/nginx/sites-available/onelastai.co.conf 2>/dev/null || true
sudo cp ~/shiny-friend-disco/nginx/onelastai.co.conf /etc/nginx/sites-enabled/onelastai.co.conf 2>/dev/null || true
sudo nginx -t && sudo systemctl reload nginx

echo "=== DEPLOY COMPLETE ==="
pm2 list
