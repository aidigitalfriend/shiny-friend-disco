#!/bin/bash

# =================================================
# Production Environment Configuration Script  
# Sets up proper environment variables for production
# =================================================

set -e

SERVER="ubuntu@47.129.43.231"
SSH_KEY_FILE="/Users/onelastai/Downloads/shiny-friend-disco/one-last-ai.pem"

echo "🔧 Setting up production environment variables..."

# Create production .env file content
cat > /tmp/production.env << 'ENV_CONTENT'
# Production Environment Variables
NODE_ENV=production

# MongoDB Configuration
MONGODB_URI=mongodb+srv://onelastai:onelastai-co@onelastai-co.0fsia.mongodb.net/onelastai?retryWrites=true&w=majority&appName=onelastai-co
NEXT_PUBLIC_MONGODB_URI=mongodb+srv://onelastai:onelastai-co@onelastai-co.0fsia.mongodb.net/onelastai?retryWrites=true&w=majority&appName=onelastai-co
MONGODB_DB=onelastai

# Authentication & Security
JWT_SECRET=prod-jwt-secret-onelastai-2025-secure-key-change-me
NEXTAUTH_SECRET=prod-nextauth-secret-onelastai-2025-secure-key

# API Keys - OpenAI
OPENAI_API_KEY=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

# API Keys - Gemini
GEMINI_API_KEY=AIzaSyDdVwdtDhhBudLiQQr4eM-uBxIgt3htndg
GOOGLE_AI_API_KEY=AIzaSyDdVwdtDhhBudLiQQr4eM-uBxIgt3htndg

# API Keys - Anthropic
ANTHROPIC_API_KEY=sk-ant-api03-UfleF029NP8iWEjdzYxXFxgiWIm7vAjPIHYNLSYgFQi7ZDz60RuMPhqQSwx59rlDQj9nu2lrBw-O740XQAA

# Google Maps API
GOOGLE_MAPS_API_KEY=AIzaSyBRvYE5ix0zuOb-6bPgFX6fcwd3duELO1s
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyBRvYE5ix0zuOb-6bPgFX6fcwd3duELO1s

# Stripe Configuration (Production Keys - Replace with actual prod keys)
STRIPE_SECRET_KEY=sk_test_51SVDGNGuJK0wquDUW43PMd1lvkDkmkqyDEYAnTTPtiog4HcigCMrGB5CzQBMM7wsqmLV9DvnPo0ikWD7utQetDlj00alvkCSRo
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51SVDGNGuJK0wquDU0DK0xZm6pXS8xAfuXJDOsllaBwOEKcmPFHmc8qJ3WhZAeNmql2Su4iU05xXBbD9wkWuhvvg000dpGGMHwp
STRIPE_WEBHOOK_SECRET=whsec_SbLuaAd69b4ah8VAfIs4zSxRpWJPU3nY

# Stripe Product IDs  
STRIPE_DAILY_PRODUCT_ID=prod_TSuDEWjIhWSjqX
STRIPE_WEEKLY_PRODUCT_ID=prod_TSuEOiHfZqKpEi
STRIPE_MONTHLY_PRODUCT_ID=prod_TSuFWXRAcysUCu

# AWS Configuration
AWS_ACCESS_KEY_ID=AKIAZI5D54PMJUETAHJX
AWS_SECRET_ACCESS_KEY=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
AWS_REGION=ap-southeast-1
AWS_S3_BUCKET=one-last-ai-bucket

# Application URLs
NEXTAUTH_URL=https://onelastai.co
NEXT_PUBLIC_APP_URL=https://onelastai.co

# API Configuration  
NEXT_PUBLIC_API_URL=https://onelastai.co/api
API_BASE_URL=https://onelastai.co/api

# MongoDB Connection Timeouts (Production Optimized)
MONGODB_SERVER_SELECTION_TIMEOUT_MS=5000
MONGODB_CONNECT_TIMEOUT_MS=5000
MONGODB_SOCKET_TIMEOUT_MS=10000
ENV_CONTENT

echo "📤 Copying production environment file to server..."
scp -i "$SSH_KEY_FILE" /tmp/production.env "$SERVER:~/production.env"

echo "🔧 Setting up environment files on production server..."
ssh -i "$SSH_KEY_FILE" "$SERVER" << 'EOF'
cd ~/shiny-friend-disco

# Backup existing env files
echo "🔄 Backing up existing environment files..."
[ -f frontend/.env ] && cp frontend/.env frontend/.env.backup.$(date +%Y%m%d_%H%M%S) || true
[ -f frontend/.env.production ] && cp frontend/.env.production frontend/.env.production.backup.$(date +%Y%m%d_%H%M%S) || true
[ -f backend/.env ] && cp backend/.env backend/.env.backup.$(date +%Y%m%d_%H%M%S) || true

# Copy production environment to both frontend and backend
echo "📋 Setting up production environment files..."
cp ~/production.env frontend/.env.production
cp ~/production.env frontend/.env
cp ~/production.env backend/.env
cp ~/production.env .env

# Set proper permissions
chmod 600 frontend/.env.production frontend/.env backend/.env .env

echo "✅ Environment files configured:"
echo "  - frontend/.env.production"
echo "  - frontend/.env" 
echo "  - backend/.env"
echo "  - .env (root)"

# Clean up
rm ~/production.env

# Verify environment setup
echo "🧪 Verifying environment configuration..."
echo "MONGODB_URI configured: $(grep -q MONGODB_URI frontend/.env && echo 'YES' || echo 'NO')"
echo "JWT_SECRET configured: $(grep -q JWT_SECRET frontend/.env && echo 'YES' || echo 'NO')"
echo "NODE_ENV: $(grep NODE_ENV frontend/.env | cut -d= -f2)"
EOF

# Clean up local temp file
rm /tmp/production.env

echo "🎉 Production environment configuration complete!"
echo ""
echo "Next steps:"
echo "1. Restart the production services with: ./deploy-production.sh"
echo "2. Test the diagnostic endpoint: curl https://onelastai.co/api/debug/environment"
echo "3. Check if RSC errors are resolved"