# 🏗️ One Last AI - Complete System Structure

> **Created:** December 15, 2025  
> **Purpose:** Master reference for frontend, backend, and database architecture

---

## 📋 Table of Contents

1. [Frontend Structure](#1-frontend-structure)
2. [Backend Structure](#2-backend-structure)
3. [Database Structure](#3-database-structure)

---

## 1️⃣ FRONTEND STRUCTURE

### 🔧 Core Configuration

```
Frontend Framework: Next.js 16.0.6 (Turbopack)
Port: 3000
Process: PM2 (shiny-frontend)
Build Command: npm run build
```

### 📁 Key Files & Directories

#### **Authentication & User**

- `/frontend/app/api/auth/login/route.ts` - User login endpoint
- `/frontend/app/api/auth/signup/route.ts` - User registration endpoint
- `/frontend/app/api/auth/logout/route.ts` - Logout endpoint
- `/frontend/app/api/auth/verify/route.ts` - Token verification

#### **Stripe Payment Integration**

- `/frontend/lib/stripe-client.ts` - Main Stripe configuration

  - Mode: `subscription` (with `cancel_at_period_end: true`)
  - Account: `acct_1SeLtCKFZS9GJlva`
  - Secret Key: `sk_test_51SeLtCKFZS9GJlva...`
  - Contains: `AGENT_PRODUCTS` mapping (18 agents)

- `/frontend/app/api/stripe/checkout/route.ts` - Create checkout session
- `/frontend/app/api/stripe/verify-session/route.ts` - Verify payment & create subscription
- `/frontend/app/api/stripe/webhook/route.ts` - Handle Stripe webhooks

#### **Subscription Management**

- `/frontend/app/api/subscriptions/route.ts` - Get user subscriptions
- `/frontend/app/api/subscriptions/check/route.ts` - Check agent access
- `/frontend/models/AgentSubscription.ts` - Subscription data model
  - Collection: `subscriptions`
  - Fields: userId, agentId, plan, price, status, startDate, expiryDate, autoRenew

#### **Agent Pages (18 Total)**

**Configured with Stripe Products (12):**

1. julie-girlfriend
2. emma-emotional
3. einstein
4. tech-wizard
5. mrs-boss
6. comedy-king
7. chess-player
8. fitness-guru
9. travel-buddy
10. drama-queen
11. chef-biew
12. professor-astrology

**Using Fallback Products (6):** 13. nid-gaming 14. ben-sega 15. bishop-burger 16. knight-logic 17. lazy-pawn 18. rook-jokey

#### **Environment Variables (.env)**

```env
# Stripe Keys (Test Mode)
STRIPE_SECRET_KEY=sk_test_51SeLtCKFZS9GJlva...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51SeLtCKFZS9GJlva...
STRIPE_WEBHOOK_SECRET=whsec_0bupE69bZ5KC6Uc2CLIlcnxZ75k8kCzJ

# AI APIs
OPENAI_API_KEY=sk-proj-...
GEMINI_API_KEY=AIzaSy...
ANTHROPIC_API_KEY=sk-ant-api03-...

# Database
MONGODB_URI=mongodb+srv://onelastai:onelastai-co@onelastai-co.0fsia.mongodb.net/onelastai
NEXT_PUBLIC_MONGODB_URI=mongodb+srv://...

# AWS S3
AWS_ACCESS_KEY_ID=AKIAZI5D54PMJUETAHJX
AWS_SECRET_ACCESS_KEY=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
AWS_REGION=ap-southeast-1
AWS_S3_BUCKET=one-last-ai-bucket
```

### 📊 Frontend Flow

```
User Action → Next.js API Route → MongoDB/Stripe → Response
    ↓
1. User clicks "Subscribe Weekly"
2. /api/stripe/checkout creates session (subscription mode)
3. User redirected to Stripe checkout
4. Payment completed → Stripe redirects to /subscription-success
5. Frontend calls /api/stripe/verify-session
6. Backend verifies payment, creates subscription record in MongoDB
7. User gains access to agent
```

---

## 2️⃣ BACKEND STRUCTURE

### 🔧 Core Configuration

```
Framework: Express.js + Mongoose
Port: 3005
Process: PM2 (shiny-backend)
Start Command: node server-simple.js
```

### 📁 Key Files & Directories

#### **Server Entry Point**

- `/backend/server-simple.js` - Main Express server
  - Connects to MongoDB
  - Serves REST API endpoints
  - CORS enabled for frontend

#### **Models**

- `/backend/models/User.js` - User schema
- `/backend/models/AgentSubscription.js` - Subscription schema (if exists)

#### **Routes (Legacy REST API)**

- `/backend/routes/auth.js` - Authentication routes
- `/backend/routes/subscriptions.js` - Subscription routes
- `/backend/routes/users.js` - User management

#### **Environment Variables (.env)**

```env
# Application
NODE_ENV=production
PORT=3005
API_URL=https://onelastai.co
APP_DOMAIN=onelastai.co

# Authentication
JWT_SECRET=872CMUf8STQzY5vohsjic9NkMKsOocZMQ/LD5Nx627k=
JWT_EXPIRY=7d
BCRYPT_ROUNDS=12
NEXTAUTH_SECRET=HMw7zuhLNvGqLFsBb2rVv5ZaWchais28CpIFsopUJ4U=

# Stripe (Same as Frontend)
STRIPE_ACCOUNT_ID=acct_1SeLtCKFZS9GJlva
STRIPE_SECRET_KEY=sk_test_51SeLtCKFZS9GJlva...
STRIPE_PUBLISHABLE_KEY=pk_test_51SeLtCKFZS9GJlva...
STRIPE_MODE=test

# All 12 Agent Stripe Product/Price IDs (same as frontend)
STRIPE_PRODUCT_JULIE-GIRLFRIEND_DAILY=prod_TbZO0rzMhIt9NJ
STRIPE_PRICE_JULIE-GIRLFRIEND_DAILY=price_1SeMFLKFZS9GJlvabsNzQPSJ
# ... (11 more agents)

# Database
MONGODB_URI=mongodb+srv://onelastai:onelastai-co@onelastai-co.0fsia.mongodb.net/onelastai
MONGODB_DB=onelastai

# AI APIs (Same as Frontend)
OPENAI_API_KEY=sk-proj-...
GEMINI_API_KEY=AIzaSy...
ANTHROPIC_API_KEY=sk-ant-api03-...
```

### 📊 Backend Flow

```
Frontend Request → Express Route → MongoDB → Response
    ↓
1. Frontend makes API call to /api/endpoint
2. Express middleware validates JWT token
3. Route handler processes request
4. Mongoose queries/updates MongoDB
5. Response sent back to frontend
```

---

## 3️⃣ DATABASE STRUCTURE

### 🔧 Core Configuration

```
Database: MongoDB Atlas
Cluster: onelastai-co.0fsia.mongodb.net
Database Name: onelastai
Connection String: mongodb+srv://onelastai:onelastai-co@...
```

### 📊 Collections & Schemas

#### **1. users**

```javascript
{
  _id: ObjectId,
  email: String (unique, required),
  password: String (hashed with bcrypt),
  name: String,
  role: String (default: 'user'),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:** email (unique)

#### **2. subscriptions** (Main Collection for Agent Access)

```javascript
{
  _id: ObjectId,
  userId: String (required),
  agentId: String (required), // e.g., "einstein", "tech-wizard"
  plan: String (required), // "daily", "weekly", "monthly"
  price: Number (required), // 1, 5, or 19
  status: String (default: "active"), // "active", "expired", "cancelled"
  startDate: Date (required),
  expiryDate: Date (required),
  autoRenew: Boolean (default: false), // Always false for one-time purchases
  stripeSubscriptionId: String (optional),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**

- userId + agentId (compound)
- status
- expiryDate

**Example Document:**

```json
{
  "_id": "675e1234abcd5678ef901234",
  "userId": "674e9abc12345def67890123",
  "agentId": "einstein",
  "plan": "weekly",
  "price": 5,
  "status": "active",
  "startDate": "2025-12-15T10:30:00.000Z",
  "expiryDate": "2025-12-22T10:30:00.000Z",
  "autoRenew": false,
  "stripeSubscriptionId": "sub_1Abc2Def3Ghi4Jkl",
  "createdAt": "2025-12-15T10:30:00.000Z",
  "updatedAt": "2025-12-15T10:30:00.000Z"
}
```

#### **3. Other Collections** (from schema files)

- `user_sessions` - Active user sessions
- `user_preferences` - User settings
- `usage_analytics` - Usage tracking
- `transactions` - Payment history
- `notification_settings` - User notifications

### 🔄 Database Flow

```
Stripe Payment → verify-session API → MongoDB Write
    ↓
1. User completes Stripe checkout
2. Stripe redirects to success page with session_id
3. Frontend calls /api/stripe/verify-session with session_id
4. Backend:
   - Retrieves session from Stripe
   - Extracts subscription data (period_start, period_end)
   - Checks if user already has subscription for agent
   - Creates/Updates document in "subscriptions" collection
5. Frontend reads subscription status via /api/subscriptions/check
```

---

## 🔗 INTEGRATION POINTS

### Frontend ↔ Backend

```
Frontend (Next.js API Routes) → MongoDB (Direct Connection)
Frontend → Express Backend (3005) [Legacy, minimal usage]
```

### Frontend ↔ Stripe

```
Frontend → stripe-client.ts → Stripe API
    ↓
- Create checkout session
- Verify payment session
- Get subscription details
```

### Frontend ↔ Database

```
Frontend API Routes → MongoDB Client → Atlas Cluster
    ↓
- Authentication (users collection)
- Subscriptions (subscriptions collection)
- User data (user_preferences, etc.)
```

---

## 🚨 CRITICAL CONFIGURATION RULES

### ✅ MUST BE SYNCHRONIZED

#### **1. Stripe Account**

- Frontend: `sk_test_51SeLtCKFZS9GJlva...`
- Backend: `sk_test_51SeLtCKFZS9GJlva...`
- **Status:** ✅ SYNCED

#### **2. Stripe Product/Price IDs**

- All 12 agent products in both `.env` files
- Format: `STRIPE_PRODUCT_[AGENT]_[PLAN]` and `STRIPE_PRICE_[AGENT]_[PLAN]`
- **Status:** ✅ SYNCED

#### **3. MongoDB Connection**

- Frontend: `mongodb+srv://onelastai:onelastai-co@...`
- Backend: `mongodb+srv://onelastai:onelastai-co@...`
- **Status:** ✅ SYNCED

#### **4. Collection Names**

- Frontend Model: `subscriptions` (line 88 in AgentSubscription.ts)
- Backend Model: `subscriptions` (if different, causes errors)
- **Status:** ✅ SYNCED

---

## 🎯 DEPLOYMENT CHECKLIST

### Before Every Deploy:

- [ ] Verify `.env` files match between frontend/backend
- [ ] Check Stripe keys are from same account
- [ ] Confirm MongoDB URI is identical
- [ ] Test subscription flow locally
- [ ] Verify all agent product IDs exist in Stripe dashboard

### Deploy Commands:

```bash
# 1. Commit changes
git add -A
git commit -m "Your commit message"
git push origin main

# 2. Upload .env files to production
scp -i one-last-ai.pem backend/.env ubuntu@47.129.43.231:/home/ubuntu/shiny-friend-disco/backend/.env
scp -i one-last-ai.pem frontend/.env ubuntu@47.129.43.231:/home/ubuntu/shiny-friend-disco/frontend/.env.production

# 3. Deploy to production server
ssh -i one-last-ai.pem ubuntu@47.129.43.231 'cd /home/ubuntu/shiny-friend-disco && git pull origin main && pm2 restart shiny-backend && cd frontend && npm run build && pm2 restart shiny-frontend'
```

---

## 📝 QUICK REFERENCE

### PM2 Processes

```bash
# Check status
pm2 list

# Restart services
pm2 restart shiny-backend
pm2 restart shiny-frontend

# View logs
pm2 logs shiny-backend
pm2 logs shiny-frontend
```

### Current Production State

- Server: `ubuntu@47.129.43.231`
- Backend PID: `1587706`
- Frontend PID: `1594262`
- SSH Key: `one-last-ai.pem`

---

## ⚠️ KNOWN ISSUES & SOLUTIONS

### Issue: "No such price" error

**Cause:** Stripe keys don't match product/price IDs  
**Solution:** Ensure both frontend/backend use `acct_1SeLtCKFZS9GJlva`

### Issue: "payment mode but passed recurring price"

**Cause:** Used `mode: 'payment'` with subscription prices  
**Solution:** Use `mode: 'subscription'` with `cancel_at_period_end: true`

### Issue: Subscription not persisting

**Cause:** Collection name mismatch  
**Solution:** Both use `subscriptions` collection

### Issue: 404 on /api/subscriptions/check

**Cause:** Frontend API route not created or not deployed  
**Solution:** Rebuild frontend after adding route

---

**Last Updated:** December 15, 2025  
**Maintained By:** Development Team  
**Version:** 2.0.0
