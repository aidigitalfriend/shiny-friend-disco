# OneLast AI — Full Server + Database Restore Guide

**Backup Date:** April 14, 2026
**Source Server:** ubuntu@ec2-13-228-143-252.ap-southeast-1.compute.amazonaws.com
**Database:** PostgreSQL RDS — maula-ai-db.c7akgeqe4ruu.ap-southeast-1.rds.amazonaws.com

---

## What's Included

```
server-database-backend/
├── backend/                    # Complete backend code (server + all sub-backends)
│   ├── .env                    # Production environment variables (KEEP SECURE)
│   ├── .env.example            # Template for reference
│   ├── server-simple.js        # Main Express server entry point
│   ├── package.json            # Dependencies
│   ├── prisma/                 # Prisma schema + migrations
│   ├── routes/                 # API router
│   ├── lib/                    # Shared libs (cache, prisma, tracking)
│   ├── services/               # Shared services
│   ├── scripts/                # Utility scripts
│   ├── maula-editor-backend/   # Maula Editor sub-backend
│   ├── canvas-backend/         # Canvas sub-backend
│   ├── canvas-studio-backend/  # Canvas Studio sub-backend
│   ├── universal-chat-backend/ # Universal Chat sub-backend
│   ├── ai-studio-demo-backend/ # AI Studio Demo sub-backend
│   ├── community-backend/      # Community sub-backend
│   ├── lab-backend/            # Lab sub-backend
│   ├── live-support-backend/   # Live Support sub-backend
│   └── tools-backend/          # Tools sub-backend
├── database/
│   ├── onelastai_platform_full.dump  # Binary pg_dump (for pg_restore)
│   └── onelastai_platform_full.sql   # Plain SQL dump (human-readable)
├── config/
│   ├── root-package.json       # Root monorepo package.json
│   ├── ecosystem.config.cjs    # PM2 process config
│   └── root-env-example        # Root .env template
└── RESTORE.md                  # This file
```

---

## Restore Steps — New Instance

### 1. Set Up EC2 Instance (Ubuntu 24.04)

```bash
# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 globally
npm install -g pm2

# Install PostgreSQL client (for pg_restore)
sudo apt install -y postgresql-client
```

### 2. Copy Backend Code to Server

```bash
# From your local machine (where Google Drive is mounted):
scp -i YOUR_KEY.pem -r "backend/" ubuntu@NEW_SERVER_IP:/home/ubuntu/shiny-friend-disco/backend/
scp -i YOUR_KEY.pem "config/root-package.json" ubuntu@NEW_SERVER_IP:/home/ubuntu/shiny-friend-disco/package.json
scp -i YOUR_KEY.pem "config/ecosystem.config.cjs" ubuntu@NEW_SERVER_IP:/home/ubuntu/shiny-friend-disco/ecosystem.config.cjs
```

### 3. Install Dependencies on Server

```bash
ssh ubuntu@NEW_SERVER_IP
cd /home/ubuntu/shiny-friend-disco/backend
npm install
npx prisma generate
```

### 4. Restore Database

#### Option A: New RDS Instance (recommended)
```bash
# Create a new PostgreSQL RDS instance, then:
pg_restore \
  -h NEW_RDS_ENDPOINT \
  -p 5432 \
  -U YOUR_DB_USER \
  -d YOUR_DB_NAME \
  --no-owner \
  --no-privileges \
  /path/to/onelastai_platform_full.dump
```

#### Option B: Using plain SQL
```bash
PGPASSWORD="YOUR_PASSWORD" psql \
  -h NEW_RDS_ENDPOINT \
  -p 5432 \
  -U YOUR_DB_USER \
  -d YOUR_DB_NAME \
  -f /path/to/onelastai_platform_full.sql
```

### 5. Update .env

Edit `backend/.env` and update:
- `DATABASE_URL` — point to new RDS endpoint
- `ALLOWED_ORIGINS` — update with new domain/IPs
- `REDIS_URL` — point to new Redis if applicable
- Keep all API keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, etc.) as-is unless rotating

### 6. Start Server

```bash
cd /home/ubuntu/shiny-friend-disco
export PATH=$PATH:/home/ubuntu/.nvm/versions/node/v20.20.2/bin
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup  # auto-start on reboot
```

### 7. Verify

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/status
```

---

## Database Connection Details (Current Production)

- **Host:** maula-ai-db.c7akgeqe4ruu.ap-southeast-1.rds.amazonaws.com
- **Port:** 5432
- **Database:** onelastai_platform
- **User:** onelastai_app
- **SSL:** required

---

## Notes

- `node_modules/` was excluded from backup — run `npm install` on restore
- The `.env` file contains ALL production secrets — keep this backup secure
- Binary `.dump` format is preferred for restore (faster, supports parallel restore)
- SQL `.sql` format is provided for inspection and partial restores
- Prisma schema is at `backend/prisma/schema.prisma` (2137 lines)
