# 🚀 PRODUCTION DEPLOYMENT GUIDE
## AWS EC2 Ubuntu + Nginx + MongoDB + onelastai.co

**Target Environment:**
- 🖥️ AWS EC2 Ubuntu t3.small
- 🗄️ MongoDB Database
- 🌐 Nginx Reverse Proxy
- 📦 AWS S3 Global Bucket
- 🔐 Cloudflare DNS (onelastai.co)
- 💳 PayPal + Stripe Payment
- 🔑 Auth.js (NextAuth)
- 📡 Direct Git → EC2 Deployment (No Docker)

---

## 📋 TABLE OF CONTENTS

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [AWS Setup](#aws-setup)
3. [EC2 Server Setup](#ec2-server-setup)
4. [MongoDB Setup](#mongodb-setup)
5. [Application Deployment](#application-deployment)
6. [Nginx Configuration](#nginx-configuration)
7. [SSL Certificate (Let's Encrypt)](#ssl-certificate)
8. [Cloudflare DNS](#cloudflare-dns)
9. [Environment Variables](#environment-variables)
10. [PM2 Process Manager](#pm2-process-manager)
11. [S3 Configuration](#s3-configuration)
12. [Payment Integration](#payment-integration)
13. [Monitoring & Logs](#monitoring--logs)
14. [Deployment Script](#deployment-script)
15. [Troubleshooting](#troubleshooting)

---

## 1. PRE-DEPLOYMENT CHECKLIST

### ✅ **Before You Start**

- [ ] AWS Account with billing enabled
- [ ] EC2 t3.small instance quota available
- [ ] Domain `onelastai.co` registered
- [ ] Cloudflare account with domain added
- [ ] MongoDB connection string ready
- [ ] All API keys collected:
  - [ ] OpenAI API key
  - [ ] Anthropic API key
  - [ ] Google Gemini API key
  - [ ] Cohere API key
  - [ ] ElevenLabs API key
  - [ ] Google Translate API key
  - [ ] Azure Speech API key
- [ ] Payment provider accounts:
  - [ ] Stripe API keys (test + live)
  - [ ] PayPal API keys (test + live)
- [ ] Email service for Auth.js:
  - [ ] SendGrid API key OR
  - [ ] Resend API key OR
  - [ ] SMTP credentials
- [ ] GitHub repository access token (for deployment)

---

## 2. AWS SETUP

### **Step 1: Launch EC2 Instance**

```bash
# Instance Configuration:
- AMI: Ubuntu Server 22.04 LTS
- Instance Type: t3.small (2 vCPU, 2GB RAM)
- Storage: 30GB gp3 SSD (minimum)
- Security Group: Create new "shiny-friend-disco-sg"
```

### **Step 2: Security Group Rules**

```bash
# Inbound Rules:
Port 22   (SSH)     - Your IP only
Port 80   (HTTP)    - 0.0.0.0/0
Port 443  (HTTPS)   - 0.0.0.0/0
Port 3000 (Frontend) - 127.0.0.1 (localhost only)
Port 3005 (Backend)  - 127.0.0.1 (localhost only)

# Outbound Rules:
All traffic - 0.0.0.0/0
```

### **Step 3: Elastic IP (Recommended)**

```bash
1. Allocate new Elastic IP
2. Associate with EC2 instance
3. Note the IP: __________________
```

### **Step 4: Key Pair**

```bash
# Download your .pem key file
# Save as: shiny-friend-disco-key.pem
# Set permissions:
chmod 400 shiny-friend-disco-key.pem
```

---

## 3. EC2 SERVER SETUP

### **Step 1: Connect to EC2**

```bash
# SSH into your EC2 instance
ssh -i shiny-friend-disco-key.pem ubuntu@YOUR_ELASTIC_IP
```

### **Step 2: Update System**

```bash
# Update package lists
sudo apt update && sudo apt upgrade -y

# Install essentials
sudo apt install -y curl wget git build-essential
```

### **Step 3: Install Node.js 18 LTS**

```bash
# Install Node.js using NodeSource
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node -v   # Should show v18.x.x
npm -v    # Should show v9.x.x or higher
```

### **Step 4: Install Nginx**

```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Check status
sudo systemctl status nginx
```

### **Step 5: Install PM2 (Process Manager)**

```bash
# Install PM2 globally
sudo npm install -g pm2

# Setup PM2 to start on boot
pm2 startup systemd
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu
```

### **Step 6: Install MongoDB (Optional - if self-hosted)**

```bash
# If using MongoDB Atlas, skip this section
# If self-hosting on same EC2:

# Import MongoDB public key
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | \
   sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor

# Create list file
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | \
   sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Install MongoDB
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Verify
sudo systemctl status mongod
```

---

## 4. MONGODB SETUP

### **Option A: MongoDB Atlas (Recommended)**

```bash
1. Go to: https://www.mongodb.com/cloud/atlas
2. Create free cluster (M0) or paid tier
3. Whitelist EC2 Elastic IP
4. Create database user
5. Get connection string:
   mongodb+srv://username:password@cluster.mongodb.net/shiny-friend-disco?retryWrites=true&w=majority

6. Save for .env file
```

### **Option B: Self-Hosted MongoDB**

```bash
# Create admin user
mongosh

use admin
db.createUser({
  user: "admin",
  pwd: "YOUR_STRONG_PASSWORD",
  roles: [ { role: "userAdminAnyDatabase", db: "admin" } ]
})

# Create application database
use shiny-friend-disco
db.createUser({
  user: "app_user",
  pwd: "YOUR_APP_PASSWORD",
  roles: [ { role: "readWrite", db: "shiny-friend-disco" } ]
})

exit

# Connection string:
mongodb://app_user:YOUR_APP_PASSWORD@localhost:27017/shiny-friend-disco
```

---

## 5. APPLICATION DEPLOYMENT

### **Step 1: Setup Application Directory**

```bash
# Create app directory
sudo mkdir -p /var/www/shiny-friend-disco
sudo chown ubuntu:ubuntu /var/www/shiny-friend-disco
cd /var/www/shiny-friend-disco
```

### **Step 2: Clone Repository**

```bash
# Generate SSH key for GitHub (if needed)
ssh-keygen -t ed25519 -C "your_email@example.com"
cat ~/.ssh/id_ed25519.pub
# Add this key to GitHub → Settings → SSH Keys

# Clone repository
git clone git@github.com:aidigitalfriend/shiny-friend-disco.git .

# Or using HTTPS with token:
git clone https://YOUR_GITHUB_TOKEN@github.com/aidigitalfriend/shiny-friend-disco.git .
```

### **Step 3: Install Dependencies**

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install backend dependencies
cd backend
npm install
cd ..
```

### **Step 4: Create Environment Files**

```bash
# Create backend .env
nano backend/.env
```

**Paste this (fill in your values):**

```bash
# =============================================
# BACKEND PRODUCTION ENVIRONMENT
# =============================================

# Server Configuration
NODE_ENV=production
PORT=3005
FRONTEND_URL=https://onelastai.co
NEXT_PUBLIC_API_URL=https://onelastai.co
NEXT_PUBLIC_APP_URL=https://onelastai.co
NEXT_PUBLIC_BASE_URL=https://onelastai.co

# Security
JWT_SECRET=YOUR_SUPER_SECURE_JWT_SECRET_CHANGE_THIS_NOW
NEXTAUTH_SECRET=YOUR_NEXTAUTH_SECRET_CHANGE_THIS_NOW
NEXTAUTH_URL=https://onelastai.co

# MongoDB Connection
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/shiny-friend-disco?retryWrites=true&w=majority

# AI Model API Keys
OPENAI_API_KEY=sk-your-openai-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key
GEMINI_API_KEY=your-gemini-key
COHERE_API_KEY=your-cohere-key

# Translation Services
GOOGLE_TRANSLATE_API_KEY=your-google-translate-key
GOOGLE_CLOUD_API_KEY=your-google-cloud-key
DEEPL_API_KEY=your-deepl-key

# Voice Services
ELEVENLABS_API_KEY=your-elevenlabs-key
AZURE_SPEECH_KEY=your-azure-speech-key
AZURE_SPEECH_REGION=your-azure-region

# Email Service (choose one)
SENDGRID_API_KEY=your-sendgrid-key
# OR
RESEND_API_KEY=your-resend-key
# OR
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your-email@gmail.com
MAIL_PASS=your-app-password

# Payment Gateways
STRIPE_SECRET_KEY=sk_live_your-stripe-secret-key
STRIPE_PUBLISHABLE_KEY=pk_live_your-stripe-publishable-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret

PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret
PAYPAL_MODE=live

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=shiny-friend-disco-assets

# Rate Limiting (upgrade to Redis recommended)
REDIS_URL=redis://localhost:6379

# Allowed Origins (for CORS)
ALLOWED_ORIGINS=https://onelastai.co,https://www.onelastai.co
```

**Save file:** `Ctrl+O` → `Enter` → `Ctrl+X`

---

```bash
# Create frontend .env
nano frontend/.env
```

**Paste this:**

```bash
# =============================================
# FRONTEND PRODUCTION ENVIRONMENT
# =============================================

# API Configuration (NO SECRETS HERE!)
NEXT_PUBLIC_API_URL=https://onelastai.co
NEXT_PUBLIC_APP_URL=https://onelastai.co
NEXT_PUBLIC_BASE_URL=https://onelastai.co

# Feature Flags
NEXT_PUBLIC_ENABLE_MULTILINGUAL=true
NEXT_PUBLIC_ENABLE_VOICE=true
NEXT_PUBLIC_ENABLE_MARKETPLACE=true

# Payment (Public keys only)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_your-stripe-publishable-key
NEXT_PUBLIC_PAYPAL_CLIENT_ID=your-paypal-client-id

# Analytics (optional)
NEXT_PUBLIC_GOOGLE_ANALYTICS=UA-XXXXXXXXX-X
NEXT_PUBLIC_HOTJAR_ID=your-hotjar-id
```

**Save file:** `Ctrl+O` → `Enter` → `Ctrl+X`

---

### **Step 5: Build Applications**

```bash
# Build frontend
cd /var/www/shiny-friend-disco/frontend
npm run build

# Build backend
cd /var/www/shiny-friend-disco/backend
npm run build

cd /var/www/shiny-friend-disco
```

---

## 6. NGINX CONFIGURATION

### **Step 1: Create Nginx Config**

```bash
sudo nano /etc/nginx/sites-available/onelastai.co
```

**Paste this configuration:**

```nginx
# Rate limiting zones
limit_req_zone $binary_remote_addr zone=general:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=api:10m rate=20r/s;

# Upstream backends
upstream frontend_upstream {
    server 127.0.0.1:3000 max_fails=3 fail_timeout=30s;
    keepalive 32;
}

upstream backend_upstream {
    server 127.0.0.1:3005 max_fails=3 fail_timeout=30s;
    keepalive 32;
}

# HTTP to HTTPS redirect
server {
    listen 80;
    listen [::]:80;
    server_name onelastai.co www.onelastai.co;

    # Let's Encrypt challenge
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    # Redirect all HTTP to HTTPS
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name onelastai.co www.onelastai.co;

    # SSL certificates (will be configured after Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/onelastai.co/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/onelastai.co/privkey.pem;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security headers
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Logging
    access_log /var/log/nginx/onelastai.co-access.log;
    error_log /var/log/nginx/onelastai.co-error.log;

    # Max upload size (for file uploads)
    client_max_body_size 10M;

    # Backend API routes
    location /api/ {
        limit_req zone=api burst=50 nodelay;
        
        proxy_pass http://backend_upstream;
        proxy_http_version 1.1;
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        
        proxy_cache_bypass $http_upgrade;
        proxy_buffering off;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Frontend Next.js app
    location / {
        limit_req zone=general burst=20 nodelay;
        
        proxy_pass http://frontend_upstream;
        proxy_http_version 1.1;
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        
        proxy_cache_bypass $http_upgrade;
        proxy_buffering off;
    }

    # Static files caching
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://frontend_upstream;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Next.js static files
    location /_next/static/ {
        proxy_pass http://frontend_upstream;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

**Save file:** `Ctrl+O` → `Enter` → `Ctrl+X`

---

### **Step 2: Enable Site**

```bash
# Create symlink
sudo ln -s /etc/nginx/sites-available/onelastai.co /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# If OK, reload Nginx
sudo systemctl reload nginx
```

---

## 7. SSL CERTIFICATE (Let's Encrypt)

### **Step 1: Install Certbot**

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Create webroot directory
sudo mkdir -p /var/www/certbot
```

### **Step 2: Obtain Certificate**

```bash
# Get SSL certificate
sudo certbot certonly --webroot \
    -w /var/www/certbot \
    -d onelastai.co \
    -d www.onelastai.co \
    --email your-email@example.com \
    --agree-tos \
    --no-eff-email

# Test renewal
sudo certbot renew --dry-run

# Setup auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### **Step 3: Reload Nginx with SSL**

```bash
# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

## 8. CLOUDFLARE DNS

### **Step 1: Configure DNS Records**

```
Log into Cloudflare → DNS → Add records:

Type: A
Name: @
Content: YOUR_EC2_ELASTIC_IP
Proxy: ON (Orange cloud)
TTL: Auto

Type: A
Name: www
Content: YOUR_EC2_ELASTIC_IP
Proxy: ON (Orange cloud)
TTL: Auto

Type: CNAME
Name: api
Content: onelastai.co
Proxy: ON (Orange cloud)
TTL: Auto
```

### **Step 2: SSL/TLS Settings**

```
SSL/TLS → Overview → Encryption mode: Full (strict)

SSL/TLS → Edge Certificates:
✅ Always Use HTTPS: ON
✅ Automatic HTTPS Rewrites: ON
✅ Minimum TLS Version: 1.2
```

### **Step 3: Security Settings**

```
Security → Settings:
- Security Level: Medium
- Challenge Passage: 30 minutes

Firewall → WAF:
- Enable managed ruleset

Speed → Optimization:
- Auto Minify: JS, CSS, HTML
- Brotli: ON
```

---

## 9. ENVIRONMENT VARIABLES

### **Important Security Notes:**

✅ **Backend `.env`**:
- Contains ALL API keys
- Never commit to git
- Server-side only

❌ **Frontend `.env`**:
- NO API keys (except public ones like Stripe publishable)
- Only NEXT_PUBLIC_* for client-side config

---

## 10. PM2 PROCESS MANAGER

### **Step 1: Create PM2 Ecosystem File**

```bash
cd /var/www/shiny-friend-disco
nano ecosystem.config.js
```

**Paste this:**

```javascript
module.exports = {
  apps: [
    {
      name: 'shiny-frontend',
      cwd: '/var/www/shiny-friend-disco/frontend',
      script: 'npm',
      args: 'start',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      error_file: '/var/log/pm2/frontend-error.log',
      out_file: '/var/log/pm2/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    },
    {
      name: 'shiny-backend',
      cwd: '/var/www/shiny-friend-disco/backend',
      script: 'server-simple.js',
      env: {
        NODE_ENV: 'production',
        PORT: 3005
      },
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      error_file: '/var/log/pm2/backend-error.log',
      out_file: '/var/log/pm2/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
}
```

**Save file:** `Ctrl+O` → `Enter` → `Ctrl+X`

---

### **Step 2: Start Applications with PM2**

```bash
# Create log directory
sudo mkdir -p /var/log/pm2
sudo chown ubuntu:ubuntu /var/log/pm2

# Start applications
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu

# Check status
pm2 status
pm2 logs
```

---

## 11. S3 CONFIGURATION

### **Step 1: Create S3 Bucket**

```bash
1. AWS Console → S3 → Create bucket
2. Bucket name: shiny-friend-disco-assets
3. Region: us-east-1 (or your preferred region)
4. Block all public access: OFF (configure below)
5. Versioning: Enable (optional)
6. Create bucket
```

### **Step 2: Configure Bucket Policy**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::shiny-friend-disco-assets/*"
    }
  ]
}
```

### **Step 3: Enable CORS**

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["https://onelastai.co", "https://www.onelastai.co"],
    "ExposeHeaders": ["ETag"]
  }
]
```

### **Step 4: Create IAM User for App**

```bash
1. IAM → Users → Add user
2. Username: shiny-friend-disco-app
3. Access type: Programmatic access
4. Permissions: Attach policy:
   - AmazonS3FullAccess (or custom policy)
5. Save Access Key ID and Secret Access Key
6. Add to backend/.env:
   AWS_ACCESS_KEY_ID=...
   AWS_SECRET_ACCESS_KEY=...
```

---

## 12. PAYMENT INTEGRATION

### **Stripe Setup**

```bash
1. Stripe Dashboard → Developers → API Keys
2. Copy:
   - Publishable key (pk_live_...) → frontend/.env
   - Secret key (sk_live_...) → backend/.env

3. Webhooks:
   - URL: https://onelastai.co/api/webhooks/stripe
   - Events: payment_intent.succeeded, customer.subscription.updated
   - Copy signing secret → backend/.env STRIPE_WEBHOOK_SECRET
```

### **PayPal Setup**

```bash
1. PayPal Developer → My Apps & Credentials
2. Create app: shiny-friend-disco
3. Copy:
   - Client ID → frontend/.env + backend/.env
   - Secret → backend/.env
4. Set mode to "live" in backend/.env
```

---

## 13. MONITORING & LOGS

### **PM2 Monitoring**

```bash
# Real-time monitoring
pm2 monit

# View logs
pm2 logs shiny-frontend
pm2 logs shiny-backend

# View all logs
pm2 logs

# Flush logs
pm2 flush
```

### **Nginx Logs**

```bash
# Access logs
sudo tail -f /var/log/nginx/onelastai.co-access.log

# Error logs
sudo tail -f /var/log/nginx/onelastai.co-error.log
```

### **System Monitoring**

```bash
# Install htop
sudo apt install -y htop

# Monitor resources
htop

# Check disk usage
df -h

# Check memory
free -h
```

---

## 14. DEPLOYMENT SCRIPT

### **Create Auto-Deploy Script**

```bash
cd /var/www/shiny-friend-disco
nano deploy.sh
```

**Paste this:**

```bash
#!/bin/bash

# =================================================
# Shiny Friend Disco - Deployment Script
# =================================================

set -e  # Exit on error

echo "🚀 Starting deployment..."

# Navigate to app directory
cd /var/www/shiny-friend-disco

# Pull latest code
echo "📥 Pulling latest code from GitHub..."
git pull origin main

# Install dependencies
echo "📦 Installing dependencies..."
npm install

echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Build frontend
echo "🏗️  Building frontend..."
cd frontend
npm run build
cd ..

# Build backend
echo "🏗️  Building backend..."
cd backend
npm run build
cd ..

# Restart applications
echo "🔄 Restarting applications..."
pm2 restart ecosystem.config.js

# Wait for apps to stabilize
echo "⏳ Waiting for applications to stabilize..."
sleep 5

# Check status
echo "✅ Checking application status..."
pm2 status

echo "🎉 Deployment complete!"
echo "🌐 Visit: https://onelastai.co"

# Show logs
pm2 logs --lines 20
```

**Save file** → Make executable:

```bash
chmod +x deploy.sh
```

### **Usage:**

```bash
# Deploy application
./deploy.sh

# Or create an alias
echo "alias deploy='cd /var/www/shiny-friend-disco && ./deploy.sh'" >> ~/.bashrc
source ~/.bashrc

# Now just run:
deploy
```

---

## 15. TROUBLESHOOTING

### **Application Won't Start**

```bash
# Check PM2 logs
pm2 logs

# Check environment variables
cd /var/www/shiny-friend-disco/backend
cat .env | grep -v "^#" | grep -v "^$"

# Check Node.js version
node -v  # Should be v18.x.x

# Restart applications
pm2 restart all
```

### **502 Bad Gateway**

```bash
# Check if apps are running
pm2 status

# Check Nginx error logs
sudo tail -f /var/log/nginx/onelastai.co-error.log

# Test backend
curl http://localhost:3005/health

# Test frontend
curl http://localhost:3000

# Restart Nginx
sudo systemctl restart nginx
```

### **SSL Certificate Issues**

```bash
# Check certificate
sudo certbot certificates

# Renew certificate
sudo certbot renew

# Check Nginx SSL config
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### **MongoDB Connection Failed**

```bash
# Test connection (for Atlas)
mongosh "YOUR_MONGODB_CONNECTION_STRING"

# Check environment variable
cat backend/.env | grep MONGODB_URI

# Check firewall (for self-hosted)
sudo ufw status
```

### **High Memory Usage**

```bash
# Check memory
free -h

# Check PM2 processes
pm2 monit

# Restart high-memory processes
pm2 restart shiny-frontend
pm2 restart shiny-backend
```

---

## 🎉 DEPLOYMENT CHECKLIST

### **Pre-Launch Checklist:**

- [ ] EC2 instance running and accessible
- [ ] Domain pointing to EC2 Elastic IP
- [ ] SSL certificate installed
- [ ] MongoDB connection working
- [ ] All environment variables set
- [ ] Applications built successfully
- [ ] PM2 processes running
- [ ] Nginx configured and running
- [ ] Cloudflare DNS configured
- [ ] S3 bucket created and accessible
- [ ] Stripe/PayPal webhooks configured
- [ ] Email service configured for Auth.js

### **Post-Launch Checklist:**

- [ ] Test website: https://onelastai.co
- [ ] Test all 18 AI agents
- [ ] Test user signup/login
- [ ] Test payment flows (Stripe + PayPal)
- [ ] Test file uploads (S3)
- [ ] Check SSL certificate (A+ rating)
- [ ] Monitor PM2 logs for errors
- [ ] Check Nginx access logs
- [ ] Test rate limiting
- [ ] Test on mobile devices
- [ ] Set up monitoring alerts
- [ ] Create backup strategy

---

## 📞 NEED HELP?

**Common Commands Quick Reference:**

```bash
# View application status
pm2 status

# View logs
pm2 logs

# Restart applications
pm2 restart all

# Deploy updates
cd /var/www/shiny-friend-disco && ./deploy.sh

# Check Nginx status
sudo systemctl status nginx

# Reload Nginx
sudo systemctl reload nginx

# View Nginx logs
sudo tail -f /var/log/nginx/onelastai.co-error.log

# Check disk space
df -h

# Check memory
free -h

# Check system resources
htop
```

---

**🚀 Ready to deploy! Follow the steps in order and you'll have onelastai.co live in production!**

**Estimated deployment time: 2-3 hours**

---

**Last Updated:** October 28, 2025  
**Status:** Ready for Production Deployment ✅
