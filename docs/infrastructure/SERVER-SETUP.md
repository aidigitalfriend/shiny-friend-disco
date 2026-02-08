# 🖥️ Infrastructure — Server, NGINX, PM2, Scaling

> Production: AWS EC2 | IP: 47.130.228.100  
> SSH: `ssh -i one-last-ai.pem ubuntu@47.130.228.100`  
> Path: `/home/ubuntu/shiny-friend-disco/`

---

## Server Setup

### EC2 Instance
| Property | Value |
|----------|-------|
| Provider | AWS EC2 |
| OS | Ubuntu |
| IP | 47.130.228.100 |
| SSH Key | `one-last-ai.pem` |
| App Path | `/home/ubuntu/shiny-friend-disco/` |
| Deploy Path | `/var/www/apps/` (user deployed apps) |

### Required Software
- Node.js (LTS)
- PM2 (process manager)
- NGINX (reverse proxy)
- PostgreSQL (via external connection)
- Redis (via Redis Cloud)
- Certbot/Let's Encrypt (SSL)

---

## PM2 Processes

| Process Name | Port | Command | Purpose |
|-------------|------|---------|---------|
| shiny-frontend | 3000 | `npm start` (Next.js) | Main website |
| shiny-backend | 3005 | `node server-simple.js` | Express API + Socket.io |
| canvas-app | 3001 | `npx vite preview` | GenCraft Pro IDE |
| neural-link-backend | 3200 | `node server.js` | Neural Link API |

### PM2 Commands
```bash
pm2 list                    # See all processes
pm2 restart all             # Restart everything
pm2 restart shiny-frontend  # Restart specific
pm2 logs shiny-backend      # View logs
pm2 monit                   # Monitor dashboard
pm2 save                    # Save process list
pm2 startup                 # Auto-start on boot
```

### ecosystem.config.cjs
```javascript
module.exports = {
  apps: [
    { name: 'shiny-frontend', script: 'npm', args: 'start', cwd: './frontend' },
    { name: 'shiny-backend', script: 'server-simple.js', cwd: './backend' },
    { name: 'canvas-app', script: 'npx', args: 'vite preview --port 3001', cwd: './canvas-app' },
    { name: 'neural-link-backend', script: 'server.js', cwd: './neural-link-backend', port: 3200 }
  ]
}
```

---

## NGINX Configuration

### Main Domain (onelastai.co)
```nginx
server {
    listen 443 ssl http2;
    server_name onelastai.co www.onelastai.co;

    # Frontend (Next.js)
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:3005;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }

    # Socket.io
    location /socket.io/ {
        proxy_pass http://localhost:3005;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
    }

    # Canvas App
    location /canvas-app/ {
        proxy_pass http://localhost:3001/;
    }

    # SSL (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/onelastai.co/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/onelastai.co/privkey.pem;
}
```

### Wildcard Subdomain (User Apps)
```nginx
server {
    listen 443 ssl http2;
    server_name *.apps.onelastai.co;

    # Extract subdomain
    set $subdomain "";
    if ($host ~* ^(.+)\.apps\.onelastai\.co$) {
        set $subdomain $1;
    }

    # Serve static files from user's deploy directory
    root /var/www/apps/$subdomain;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Wildcard SSL
    ssl_certificate /etc/letsencrypt/live/apps.onelastai.co/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/apps.onelastai.co/privkey.pem;
}
```

### Config File Locations
```
/etc/nginx/sites-available/onelastai.co.conf
/etc/nginx/sites-enabled/onelastai.co.conf  → symlink
```

### NGINX Commands
```bash
sudo nginx -t                # Test config
sudo systemctl reload nginx  # Apply changes
sudo systemctl restart nginx # Full restart
sudo certbot --nginx -d onelastai.co  # SSL setup
sudo certbot --nginx -d *.apps.onelastai.co --server https://acme-v02.api.letsencrypt.org/directory  # Wildcard SSL
```

---

## DNS Configuration

| Record | Type | Name | Value |
|--------|------|------|-------|
| Main site | A | onelastai.co | 47.130.228.100 |
| WWW | CNAME | www | onelastai.co |
| Wildcard apps | A | *.apps | 47.130.228.100 |
| Maula subdomain | CNAME | maula | onelastai.co |

---

## Environment Variables

### Backend Required
```env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# Redis
REDIS_URL=redis://user:pass@host:port

# CORS
ALLOWED_ORIGINS=https://onelastai.co,https://www.onelastai.co

# AI Providers
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GEMINI_API_KEY=AIza...
GROQ_API_KEY=gsk_...
CEREBRAS_API_KEY=csk-...
MISTRAL_API_KEY=...
XAI_API_KEY=xai-...

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# AWS
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
S3_BUCKET=...

# Email
SMTP_HOST=mail.privateemail.com
SMTP_USER=support@onelastai.co
SMTP_PASS=...

# Optional
ELEVENLABS_API_KEY=...
PINECONE_API_KEY=...
RUNWAY_API_KEY=...
```

---

## Port Allocation

| Port | Service | Type |
|------|---------|------|
| 80 | NGINX HTTP → 443 redirect | Reverse proxy |
| 443 | NGINX HTTPS | Reverse proxy |
| 3000 | Next.js frontend | Application |
| 3001 | Vite canvas-app | Application |
| 3005 | Express backend | Application |
| 3200 | Neural Link backend | Application |
| 5432 | PostgreSQL (external) | Database |
| 6379/19276 | Redis (external) | Cache |

**Only 5 application ports** serve unlimited users and apps.

---

## Deployment Flow

```bash
# 1. SSH into server
ssh -i one-last-ai.pem ubuntu@47.130.228.100

# 2. Pull latest code
cd /home/ubuntu/shiny-friend-disco
git pull origin main

# 3. Install dependencies
npm install
cd frontend && npm install && cd ..
cd backend && npm install && cd ..

# 4. Build frontend
cd frontend && npm run build && cd ..

# 5. Sync database schema
cd backend && npx prisma db push && cd ..

# 6. Restart processes
pm2 restart all

# 7. Verify
curl -s http://localhost:3005/api/health
curl -s http://localhost:3000
```

---

## Scaling Plan

| Stage | Users | Architecture | Cost |
|-------|-------|-------------|------|
| Current | 0-100 | Single EC2, NGINX static | ~$50/mo |
| Stage 2 | 100-1K | Add S3 for deployed apps | ~$100/mo |
| Stage 3 | 1K-10K | CloudFront CDN + S3 | ~$200/mo |
| Stage 4 | 10K+ | Docker containers, load balancer | ~$500/mo |
| Stage 5 | 100K+ | Kubernetes, multi-region | ~$2K+/mo |

### Static App Scaling Path
```
/var/www/apps/{slug}/  →  S3 bucket  →  CloudFront CDN
     (disk)               (cloud)         (edge)
```

### Dynamic App (Docker) Path
```
CanvasProject (hasBackend=true)
    │
    ▼
Build Docker image → Push to registry
    │
    ▼
Deploy container → Auto-assign port
    │
    ▼
NGINX proxy → subdomain.apps.onelastai.co → container:port
```

---

## Health Checks

| Endpoint | Expected | Purpose |
|----------|----------|---------|
| `GET /health` | `200 OK` | Server alive |
| `GET /api/health` | `200 {status: "ok"}` | API alive |
| `GET /api/status` | `200 {status, uptime, ...}` | Full system status |
| `GET /api/canvas/status` | `200 {providers: [...]}` | Canvas + active AI providers |

### Monitoring Commands
```bash
pm2 monit              # Real-time process monitor
pm2 logs --lines 100   # Recent logs
pm2 list               # Process status
curl -s localhost:3005/api/status | jq .  # System status
```
