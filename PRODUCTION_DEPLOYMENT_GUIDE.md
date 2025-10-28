# 🚀 Production Deployment Guide - AWS EC2

## ✅ Completed Setup Steps

1. **SSH Connection Established**
   - Server: `ec2-18-138-34-220.ap-southeast-1.compute.amazonaws.com`
   - Region: Singapore (ap-southeast-1)
   - Status: ✅ Connected successfully

2. **Node.js & npm Installed**
   - Node.js: v20.19.5 ✅
   - npm: v10.8.2 ✅
   - Git: v2.43.0 ✅

3. **PM2 Process Manager Installed**
   - Version: 6.0.13 ✅
   - Status: Daemon running

4. **Repository Cloned**
   - Source: https://github.com/aidigitalfriend/shiny-friend-disco.git ✅
   - Location: `/home/ubuntu/shiny-friend-disco`

5. **Dependencies Installed**
   - Backend: 516 packages ✅
   - Frontend: 473 packages ✅

---

## 🔧 Next Steps - Environment Setup

### Step 1: Create .env File on Server

SSH into the server and create the environment file:

```bash
ssh -i "one-last-ai.pem" ubuntu@ec2-18-138-34-220.ap-southeast-1.compute.amazonaws.com
cd shiny-friend-disco
nano .env
```

### Step 2: Add Your API Keys

Copy and paste your `.env` configuration. **Critical keys needed:**

```env
# MongoDB
MONGODB_URI=your_mongodb_uri
MONGODB_DB_NAME=your_database_name

# OpenAI (Working - 100%)
OPENAI_API_KEY=your_openai_key

# Google Gemini (Working - 100%)
GEMINI_API_KEY=your_gemini_key

# Mistral AI (Working - 100%)
MISTRAL_API_KEY=your_mistral_key

# Anthropic (Organization disabled - will skip)
ANTHROPIC_API_KEY=your_anthropic_key

# Cohere (Working - 67%)
COHERE_API_KEY=your_cohere_key

# NextAuth
NEXTAUTH_URL=http://18.138.34.220:3000
NEXTAUTH_SECRET=your_nextauth_secret

# AWS (if using S3, etc.)
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
AWS_REGION=ap-southeast-1

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret
STRIPE_PUBLISHABLE_KEY=your_stripe_public
STRIPE_WEBHOOK_SECRET=your_webhook_secret

# PayPal
PAYPAL_CLIENT_ID=your_paypal_client
PAYPAL_CLIENT_SECRET=your_paypal_secret

# Email (Nodemailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# Twilio (SMS)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number
```

**Save and exit:** Press `Ctrl+X`, then `Y`, then `Enter`

---

## 🏗️ Build & Deploy

### Option A: Build Both Apps (Recommended for Production)

```bash
# SSH into server
ssh -i "one-last-ai.pem" ubuntu@ec2-18-138-34-220.ap-southeast-1.compute.amazonaws.com

# Navigate to project
cd shiny-friend-disco

# Build frontend (Next.js static export)
cd frontend
npm run build
cd ..

# Start backend with PM2
cd backend
pm2 start npm --name "backend-api" -- run dev

# Start frontend with PM2
cd ../frontend
pm2 start npm --name "frontend-app" -- run start

# Save PM2 configuration
pm2 save

# Setup PM2 to auto-start on server reboot
pm2 startup
# Copy and run the command PM2 provides
```

### Option B: Development Mode (Quick Test)

```bash
# Start backend
cd ~/shiny-friend-disco/backend
pm2 start npm --name "backend-dev" -- run dev

# Start frontend
cd ~/shiny-friend-disco/frontend
pm2 start npm --name "frontend-dev" -- run dev

# Check status
pm2 status
```

---

## 🔍 Verify Deployment

### Check PM2 Status
```bash
pm2 status
pm2 logs backend-api
pm2 logs frontend-app
```

### Test API Endpoints
```bash
# Health check
curl http://localhost:3000/api/health

# Test Universal AI endpoint
curl -X POST http://localhost:3000/api/agents/universal \
  -H "Content-Type: application/json" \
  -d '{"action":"chat","agentId":"ben-sega","message":"Hello from production!"}'
```

### Access from Browser
- **Frontend:** http://18.138.34.220:3000
- **API:** http://18.138.34.220:3000/api

---

## 🔒 Security Configuration

### Configure AWS Security Group

1. Go to AWS EC2 Console
2. Select your instance
3. Click **Security** tab
4. Click on the security group
5. Add **Inbound Rules:**

| Type  | Protocol | Port Range | Source    | Description        |
|-------|----------|------------|-----------|--------------------|
| HTTP  | TCP      | 80         | 0.0.0.0/0 | HTTP traffic       |
| HTTPS | TCP      | 443        | 0.0.0.0/0 | HTTPS traffic      |
| Custom| TCP      | 3000       | 0.0.0.0/0 | Next.js app        |
| SSH   | TCP      | 22         | Your IP   | SSH access         |

### Setup Nginx Reverse Proxy (Recommended)

```bash
# Install Nginx
sudo apt update
sudo apt install nginx -y

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/shiny-friend-disco
```

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name 18.138.34.220;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/shiny-friend-disco /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 📊 Monitoring & Management

### PM2 Commands
```bash
pm2 status                  # Check all processes
pm2 logs                    # View all logs
pm2 logs backend-api        # View backend logs
pm2 logs frontend-app       # View frontend logs
pm2 restart all             # Restart all apps
pm2 stop all                # Stop all apps
pm2 delete all              # Remove all processes
pm2 monit                   # Real-time monitoring
```

### System Monitoring
```bash
htop                        # CPU/Memory monitoring
df -h                       # Disk space
free -h                     # Memory usage
pm2 monit                   # PM2 dashboard
```

---

## 🔄 Update Deployment

When you push new changes to GitHub:

```bash
# SSH into server
ssh -i "one-last-ai.pem" ubuntu@ec2-18-138-34-220.ap-southeast-1.compute.amazonaws.com

# Pull latest changes
cd shiny-friend-disco
git pull origin main

# Reinstall dependencies (if package.json changed)
cd backend && npm install --legacy-peer-deps
cd ../frontend && npm install --legacy-peer-deps

# Rebuild frontend (if needed)
cd frontend
npm run build

# Restart PM2 processes
pm2 restart all

# Check status
pm2 status
pm2 logs
```

---

## 🎯 Current System Status

### Working AI Providers (4 out of 5)
- ✅ **Gemini** (Primary) - 100% working
- ✅ **OpenAI** (Secondary) - 100% working  
- ✅ **Mistral** (Third) - 100% working
- ✅ **Cohere** (Fifth) - 67% working
- ❌ **Anthropic** (Fourth) - Organization disabled (need to add credits)

### Performance Metrics
- **Fastest Model:** Mistral small (454ms)
- **Total Chat Models:** 8 available
- **Total Embedding Providers:** 4 active
- **Success Rate:** 12/15 models (80%)

### Priority Fallback Chain
```
Gemini → OpenAI → Mistral → Cohere
(Anthropic skipped until credits added)
```

---

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Find process using port 3000
sudo lsof -i :3000
# Kill the process
sudo kill -9 <PID>
```

### PM2 Not Starting
```bash
pm2 kill
pm2 resurrect
```

### Out of Memory
```bash
# Check memory
free -h
# Increase swap space
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

### Dependencies Issues
```bash
cd backend
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps

cd ../frontend
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

---

## 📝 Important Notes

1. **Environment Variables:** Never commit `.env` to git - it's gitignored
2. **Anthropic Credits:** Add credits at https://console.anthropic.com when ready
3. **Database:** Make sure MongoDB is accessible from EC2 (whitelist IP or use 0.0.0.0/0)
4. **Backup:** Regular backups of `.env` file and database
5. **SSL Certificate:** Setup Let's Encrypt for HTTPS in production
6. **Domain:** Point your domain to `18.138.34.220` for production use

---

## 🚀 Quick Start Commands

**Complete deployment in one command block:**

```bash
ssh -i "one-last-ai.pem" ubuntu@ec2-18-138-34-220.ap-southeast-1.compute.amazonaws.com << 'EOF'
cd shiny-friend-disco
cd frontend && npm run build && cd ..
cd backend && pm2 start npm --name "backend-api" -- run dev && cd ..
cd frontend && pm2 start npm --name "frontend-app" -- run start && cd ..
pm2 save
pm2 status
EOF
```

---

## ✅ Deployment Checklist

- [x] SSH connection working
- [x] Node.js & npm installed
- [x] PM2 installed
- [x] Repository cloned
- [x] Dependencies installed
- [ ] `.env` file created with API keys ⚠️ **NEXT STEP**
- [ ] Frontend built
- [ ] Backend started with PM2
- [ ] Frontend started with PM2
- [ ] Security group configured
- [ ] Nginx configured (optional)
- [ ] SSL certificate (optional)
- [ ] Domain configured (optional)

---

**Current Status:** Ready for environment configuration and deployment! 🎉
