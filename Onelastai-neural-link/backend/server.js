/**
 * NEURAL LINK BACKEND SERVER
 * Standalone Express API for the Neural Link AI Platform
 * 
 * Features:
 * - Cross-domain auth from One Last AI
 * - Credits-based billing system
 * - Multi-provider AI chat (Anthropic, OpenAI, Gemini, Mistral, xAI, Groq, Cerebras)
 * - Usage tracking & analytics
 * - Stripe integration for credit purchases
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import * as jose from 'jose';
import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

// Initialize Prisma
const prisma = new PrismaClient();

// Initialize Express
const app = express();
const PORT = process.env.NEURAL_LINK_PORT || 3200;
const SUBDOMAIN_SECRET = process.env.SUBDOMAIN_TOKEN_SECRET || process.env.JWT_SECRET || 'neural-link-secret';

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));

// CORS - Allow requests from main app and frontend
const allowedOrigins = [
  'https://onelastai.co',
  'https://www.onelastai.co',
  'https://maula.onelastai.co',
  process.env.FRONTEND_URL || 'http://localhost:3100',
  'http://localhost:3000',
  'http://localhost:5173', // Vite dev
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.some(allowed => origin.includes(allowed.replace('https://', '').replace('http://', '')))) {
      callback(null, true);
    } else {
      console.log(`[CORS] Blocked origin: ${origin}`);
      callback(null, false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================================================
// ROUTES
// ============================================================================

// Landing page
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Neural Link - One Last AI</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; color: white; }
    .container { text-align: center; padding: 2rem; }
    h1 { font-size: 3rem; margin-bottom: 1rem; background: linear-gradient(90deg, #00d4ff, #7c3aed, #f472b6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    p { font-size: 1.25rem; color: #a0aec0; margin-bottom: 2rem; }
    .btn { display: inline-block; padding: 1rem 2rem; background: linear-gradient(90deg, #7c3aed, #3b82f6); color: white; text-decoration: none; border-radius: 0.5rem; font-weight: 600; transition: transform 0.2s, box-shadow 0.2s; }
    .btn:hover { transform: translateY(-2px); box-shadow: 0 10px 40px rgba(124, 58, 237, 0.4); }
    .status { margin-top: 2rem; font-size: 0.875rem; color: #68d391; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🧠 Neural Link</h1>
    <p>Your AI-Powered Learning Companion</p>
    <a href="https://onelastai.co/dashboard" class="btn">Launch from Dashboard →</a>
    <p class="status">✓ System Operational</p>
  </div>
</body>
</html>
  `);
});

// Main App Interface - requires authentication
app.get('/app', async (req, res) => {
  const sessionToken = req.cookies.neural_link_session;
  
  if (!sessionToken) {
    return res.redirect('/?error=not_authenticated');
  }

  try {
    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(sessionToken, secret);
    
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { credits: true },
    });

    if (!user) {
      res.clearCookie('neural_link_session');
      return res.redirect('/?error=user_not_found');
    }

    // Serve the Neural Link app
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Neural Link - AI Chat</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #0f0f23; min-height: 100vh; color: white; }
    .app-container { display: flex; flex-direction: column; height: 100vh; max-width: 900px; margin: 0 auto; }
    
    /* Header */
    .header { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.5rem; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(15, 15, 35, 0.95); }
    .logo { display: flex; align-items: center; gap: 0.75rem; }
    .logo h1 { font-size: 1.25rem; background: linear-gradient(90deg, #00d4ff, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .user-info { display: flex; align-items: center; gap: 1rem; }
    .credits { background: linear-gradient(90deg, #7c3aed, #3b82f6); padding: 0.5rem 1rem; border-radius: 2rem; font-size: 0.875rem; font-weight: 600; }
    .user-name { color: #a0aec0; font-size: 0.875rem; }
    .logout-btn { background: transparent; border: 1px solid rgba(255,255,255,0.2); color: #a0aec0; padding: 0.5rem 1rem; border-radius: 0.5rem; cursor: pointer; font-size: 0.875rem; transition: all 0.2s; }
    .logout-btn:hover { border-color: #f472b6; color: #f472b6; }
    
    /* Chat Area */
    .chat-area { flex: 1; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }
    .message { max-width: 85%; padding: 1rem 1.25rem; border-radius: 1rem; line-height: 1.6; }
    .message.user { align-self: flex-end; background: linear-gradient(135deg, #7c3aed, #3b82f6); }
    .message.assistant { align-self: flex-start; background: rgba(255,255,255,0.1); }
    .welcome-message { text-align: center; color: #a0aec0; padding: 3rem 1rem; }
    .welcome-message h2 { font-size: 1.5rem; margin-bottom: 0.5rem; color: white; }
    .welcome-message p { margin-bottom: 1.5rem; }
    .suggestion-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center; }
    .suggestion-chip { background: rgba(124, 58, 237, 0.2); border: 1px solid rgba(124, 58, 237, 0.4); padding: 0.5rem 1rem; border-radius: 2rem; font-size: 0.875rem; cursor: pointer; transition: all 0.2s; color: #c4b5fd; }
    .suggestion-chip:hover { background: rgba(124, 58, 237, 0.4); border-color: #7c3aed; }
    
    /* Input Area */
    .input-area { padding: 1rem 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); background: rgba(15, 15, 35, 0.95); }
    .input-container { display: flex; gap: 0.75rem; }
    .input-container textarea { flex: 1; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 0.75rem; padding: 0.875rem 1rem; color: white; font-size: 1rem; resize: none; outline: none; transition: border-color 0.2s; font-family: inherit; }
    .input-container textarea:focus { border-color: #7c3aed; }
    .input-container textarea::placeholder { color: #64748b; }
    .send-btn { background: linear-gradient(90deg, #7c3aed, #3b82f6); border: none; border-radius: 0.75rem; padding: 0 1.5rem; cursor: pointer; font-size: 1rem; color: white; font-weight: 600; transition: transform 0.2s, box-shadow 0.2s; }
    .send-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 20px rgba(124, 58, 237, 0.4); }
    .send-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
    
    /* Provider Selector */
    .provider-selector { display: flex; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap; }
    .provider-btn { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 0.375rem 0.75rem; border-radius: 0.5rem; font-size: 0.75rem; cursor: pointer; color: #a0aec0; transition: all 0.2s; }
    .provider-btn.active { background: rgba(124, 58, 237, 0.3); border-color: #7c3aed; color: white; }
    .provider-btn:hover { border-color: #7c3aed; }
    
    /* Loading */
    .typing-indicator { display: flex; gap: 0.25rem; padding: 1rem; }
    .typing-dot { width: 8px; height: 8px; background: #7c3aed; border-radius: 50%; animation: typing 1.4s infinite; }
    .typing-dot:nth-child(2) { animation-delay: 0.2s; }
    .typing-dot:nth-child(3) { animation-delay: 0.4s; }
    @keyframes typing { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-10px); } }
  </style>
</head>
<body>
  <div class="app-container">
    <header class="header">
      <div class="logo">
        <span style="font-size: 1.5rem;">🧠</span>
        <h1>Neural Link</h1>
      </div>
      <div class="user-info">
        <span class="credits">💎 ${user.credits?.balance?.toFixed(1) || '0.0'} credits</span>
        <span class="user-name">${user.name || user.email}</span>
        <button class="logout-btn" onclick="logout()">Logout</button>
      </div>
    </header>
    
    <div class="chat-area" id="chatArea">
      <div class="welcome-message">
        <h2>Welcome to Neural Link! 👋</h2>
        <p>Your AI-powered learning companion. Ask me anything!</p>
        <div class="suggestion-chips">
          <span class="suggestion-chip" onclick="sendSuggestion(this)">Explain quantum computing</span>
          <span class="suggestion-chip" onclick="sendSuggestion(this)">Help me learn Python</span>
          <span class="suggestion-chip" onclick="sendSuggestion(this)">Write a creative story</span>
          <span class="suggestion-chip" onclick="sendSuggestion(this)">Solve a math problem</span>
        </div>
      </div>
    </div>
    
    <div class="input-area">
      <div class="provider-selector">
        <button class="provider-btn active" data-provider="anthropic">Claude</button>
        <button class="provider-btn" data-provider="openai">GPT-4</button>
        <button class="provider-btn" data-provider="gemini">Gemini</button>
      </div>
      <div class="input-container">
        <textarea id="messageInput" placeholder="Type your message..." rows="1" onkeydown="handleKeydown(event)"></textarea>
        <button class="send-btn" id="sendBtn" onclick="sendMessage()">Send</button>
      </div>
    </div>
  </div>
  
  <script>
    let selectedProvider = 'anthropic';
    let isLoading = false;
    const messages = [];
    
    // Provider selection
    document.querySelectorAll('.provider-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.provider-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedProvider = btn.dataset.provider;
      });
    });
    
    function handleKeydown(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    }
    
    function sendSuggestion(chip) {
      document.getElementById('messageInput').value = chip.textContent;
      sendMessage();
    }
    
    async function sendMessage() {
      const input = document.getElementById('messageInput');
      const message = input.value.trim();
      if (!message || isLoading) return;
      
      isLoading = true;
      input.value = '';
      document.getElementById('sendBtn').disabled = true;
      
      // Clear welcome message on first message
      const welcome = document.querySelector('.welcome-message');
      if (welcome) welcome.remove();
      
      // Add user message
      addMessage('user', message);
      messages.push({ role: 'user', content: message });
      
      // Show typing indicator
      const chatArea = document.getElementById('chatArea');
      const typingDiv = document.createElement('div');
      typingDiv.className = 'message assistant typing-indicator';
      typingDiv.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
      chatArea.appendChild(typingDiv);
      chatArea.scrollTop = chatArea.scrollHeight;
      
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            messages: messages,
            provider: selectedProvider,
            model: getModelForProvider(selectedProvider),
          }),
        });
        
        typingDiv.remove();
        
        if (!response.ok) {
          const error = await response.json();
          addMessage('assistant', 'Sorry, something went wrong: ' + (error.error || 'Unknown error'));
        } else {
          const data = await response.json();
          addMessage('assistant', data.content || data.message || 'No response');
          messages.push({ role: 'assistant', content: data.content || data.message });
          
          // Update credits display
          if (data.creditsRemaining !== undefined) {
            document.querySelector('.credits').textContent = '💎 ' + data.creditsRemaining.toFixed(1) + ' credits';
          }
        }
      } catch (error) {
        typingDiv.remove();
        addMessage('assistant', 'Connection error. Please try again.');
      }
      
      isLoading = false;
      document.getElementById('sendBtn').disabled = false;
      input.focus();
    }
    
    function addMessage(role, content) {
      const chatArea = document.getElementById('chatArea');
      const div = document.createElement('div');
      div.className = 'message ' + role;
      div.textContent = content;
      chatArea.appendChild(div);
      chatArea.scrollTop = chatArea.scrollHeight;
    }
    
    function getModelForProvider(provider) {
      const models = {
        anthropic: 'claude-sonnet-4-20250514',
        openai: 'gpt-4o',
        gemini: 'gemini-2.0-flash',
      };
      return models[provider] || 'claude-sonnet-4-20250514';
    }
    
    function logout() {
      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
        .then(() => window.location.href = '/');
    }
    
    // Auto-resize textarea
    const textarea = document.getElementById('messageInput');
    textarea.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 150) + 'px';
    });
  </script>
</body>
</html>
    `);
  } catch (error) {
    console.error('[App] Session verification failed:', error);
    res.clearCookie('neural_link_session');
    res.redirect('/?error=session_expired');
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'neural-link-backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Status
app.get('/api/status', async (req, res) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    
    res.json({
      success: true,
      status: 'operational',
      database: 'connected',
      providers: {
        anthropic: !!process.env.ANTHROPIC_API_KEY,
        openai: !!process.env.OPENAI_API_KEY,
        gemini: !!process.env.GEMINI_API_KEY,
        mistral: !!process.env.MISTRAL_API_KEY,
        xai: !!process.env.XAI_API_KEY,
        groq: !!process.env.GROQ_API_KEY,
        cerebras: !!process.env.CEREBRAS_API_KEY,
      },
      stripe: !!process.env.STRIPE_SECRET_KEY,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'degraded',
      error: error.message,
    });
  }
});

// ============================================================================
// AUTH ROUTES - Cross-domain authentication
// ============================================================================

// Auth callback - handles redirect from main app with token
app.get('/auth/callback', async (req, res) => {
  try {
    const { token, source } = req.query;
    
    if (!token) {
      return res.redirect('/?error=no_token');
    }

    // Verify the JWT
    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    let payload;
    try {
      const verified = await jose.jwtVerify(token, secret, {
        issuer: 'onelastai.co',
        audience: 'maula.onelastai.co',
      });
      payload = verified.payload;
    } catch (jwtError) {
      console.error('[Auth Callback] JWT verification failed:', jwtError.message);
      return res.redirect('/?error=invalid_token');
    }

    // Check if user exists in Neural Link database
    let user = await prisma.user.findUnique({
      where: { onelastaiUserId: payload.userId },
      include: { credits: true },
    });

    // Create user if first time
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: payload.email,
          name: payload.name || null,
          onelastaiUserId: payload.userId,
          isVerified: true,
          credits: {
            create: {
              balance: 5.0, // Start with 5 free credits
              freeCreditsMax: 5.0,
            },
          },
        },
        include: { credits: true },
      });
      console.log(`[Auth Callback] Created new Neural Link user: ${user.email}`);
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create session token for Neural Link
    const sessionToken = await new jose.SignJWT({
      userId: user.id,
      email: user.email,
      name: user.name,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(secret);

    // Set session cookie
    res.cookie('neural_link_session', sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    console.log(`[Auth Callback] User ${user.email} authenticated successfully`);

    // Redirect to the main app
    res.redirect('/app');
  } catch (error) {
    console.error('[Auth Callback] Error:', error);
    res.redirect('/?error=auth_failed');
  }
});

// Verify handoff token from main app
app.post('/api/auth/verify-handoff', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ success: false, error: 'Token required' });
    }

    // Verify the JWT
    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(token, secret, {
      issuer: 'onelastai.co',
      audience: 'maula.onelastai.co',
    });

    // Check if user exists in Neural Link database
    let user = await prisma.user.findUnique({
      where: { onelastaiUserId: payload.userId },
      include: { credits: true },
    });

    // Create user if first time
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: payload.email,
          name: payload.name || null,
          onelastaiUserId: payload.userId,
          isVerified: true,
          credits: {
            create: {
              balance: 5.0, // Start with 5 free credits
              freeCreditsMax: 5.0,
            },
          },
        },
        include: { credits: true },
      });
      console.log(`[Auth] Created new Neural Link user: ${user.email}`);
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create session token for Neural Link
    const sessionToken = await new jose.SignJWT({
      userId: user.id,
      email: user.email,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(secret);

    // Set cookie
    res.cookie('neural_link_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        credits: user.credits?.balance || 0,
      },
    });

  } catch (error) {
    console.error('[Auth] Handoff verification failed:', error);
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// Get current user
app.get('/api/auth/me', async (req, res) => {
  try {
    const sessionToken = req.cookies?.neural_link_session;
    
    if (!sessionToken) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(sessionToken, secret);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { credits: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        credits: user.credits?.balance || 0,
        lifetimeSpent: user.credits?.lifetimeSpent || 0,
      },
    });

  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid session' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('neural_link_session');
  res.json({ success: true });
});

// ============================================================================
// CREDITS ROUTES
// ============================================================================

// Auth middleware
const requireAuth = async (req, res, next) => {
  try {
    const sessionToken = req.cookies?.neural_link_session;
    
    if (!sessionToken) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
    const { payload } = await jose.jwtVerify(sessionToken, secret);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { credits: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid session' });
  }
};

// Get credit balance
app.get('/api/credits/balance', requireAuth, async (req, res) => {
  try {
    res.json({
      success: true,
      credits: {
        balance: req.user.credits?.balance || 0,
        lifetimeEarned: req.user.credits?.lifetimeEarned || 0,
        lifetimeSpent: req.user.credits?.lifetimeSpent || 0,
        freeCreditsUsed: req.user.credits?.freeCreditsUsed || 0,
        freeCreditsMax: req.user.credits?.freeCreditsMax || 5,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get balance' });
  }
});

// Get credit transaction history
app.get('/api/credits/history', requireAuth, async (req, res) => {
  try {
    const transactions = await prisma.creditTransaction.findMany({
      where: { userCreditsId: req.user.credits?.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get history' });
  }
});

// Get credit packages (for purchase)
app.get('/api/credits/packages', async (req, res) => {
  try {
    const packages = await prisma.creditPackage.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({ success: true, packages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get packages' });
  }
});

// ============================================================================
// USAGE ROUTES
// ============================================================================

// Get usage statistics
app.get('/api/usage/stats', requireAuth, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalUsage, providerBreakdown, dailyUsage] = await Promise.all([
      // Total usage this month
      prisma.usageLog.aggregate({
        where: {
          userId: req.user.id,
          createdAt: { gte: thirtyDaysAgo },
        },
        _sum: {
          totalTokens: true,
          creditsCost: true,
        },
        _count: true,
      }),

      // Usage by provider
      prisma.usageLog.groupBy({
        by: ['provider'],
        where: {
          userId: req.user.id,
          createdAt: { gte: thirtyDaysAgo },
        },
        _sum: {
          totalTokens: true,
          creditsCost: true,
        },
        _count: true,
      }),

      // Daily usage for chart
      prisma.$queryRaw`
        SELECT 
          DATE(created_at) as date,
          SUM(total_tokens) as tokens,
          SUM(credits_cost) as credits,
          COUNT(*) as requests
        FROM usage_logs
        WHERE user_id = ${req.user.id}
          AND created_at >= ${thirtyDaysAgo}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `,
    ]);

    res.json({
      success: true,
      stats: {
        total: {
          tokens: totalUsage._sum.totalTokens || 0,
          credits: totalUsage._sum.creditsCost || 0,
          requests: totalUsage._count || 0,
        },
        byProvider: providerBreakdown,
        daily: dailyUsage,
      },
    });
  } catch (error) {
    console.error('[Usage] Stats error:', error);
    res.status(500).json({ success: false, error: 'Failed to get stats' });
  }
});

// ============================================================================
// BILLING ROUTES (Stripe)
// ============================================================================

import Stripe from 'stripe';

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// Create checkout session for credit purchase
app.post('/api/billing/checkout', requireAuth, async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ success: false, error: 'Stripe not configured' });
  }

  try {
    const { packageId } = req.body;

    const creditPackage = await prisma.creditPackage.findUnique({
      where: { id: packageId },
    });

    if (!creditPackage || !creditPackage.stripePriceId) {
      return res.status(400).json({ success: false, error: 'Invalid package' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [{
        price: creditPackage.stripePriceId,
        quantity: 1,
      }],
      success_url: `${process.env.NEURAL_LINK_FRONTEND_URL || 'https://maula.onelastai.co'}/billing?success=true`,
      cancel_url: `${process.env.NEURAL_LINK_FRONTEND_URL || 'https://maula.onelastai.co'}/billing?canceled=true`,
      metadata: {
        userId: req.user.id,
        packageId: creditPackage.id,
        credits: creditPackage.credits.toString(),
      },
    });

    res.json({ success: true, url: session.url });
  } catch (error) {
    console.error('[Billing] Checkout error:', error);
    res.status(500).json({ success: false, error: 'Failed to create checkout' });
  }
});

// Stripe webhook
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ success: false, error: 'Stripe not configured' });
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.NEURAL_LINK_STRIPE_WEBHOOK_SECRET;

  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { userId, packageId, credits } = session.metadata;

      // Add credits to user
      await prisma.$transaction(async (tx) => {
        const userCredits = await tx.userCredits.update({
          where: { userId },
          data: {
            balance: { increment: parseFloat(credits) },
            lifetimeEarned: { increment: parseFloat(credits) },
          },
        });

        // Record transaction
        await tx.creditTransaction.create({
          data: {
            userCreditsId: userCredits.id,
            type: 'PURCHASE',
            amount: parseFloat(credits),
            balanceAfter: userCredits.balance,
            description: `Purchased ${credits} credits`,
            referenceId: session.payment_intent,
            referenceType: 'stripe',
          },
        });

        // Record billing history
        await tx.billingHistory.create({
          data: {
            userId,
            stripePaymentId: session.payment_intent,
            stripeCustomerId: session.customer,
            amount: session.amount_total / 100,
            creditsAdded: parseFloat(credits),
            status: 'SUCCEEDED',
          },
        });
      });

      console.log(`[Billing] Added ${credits} credits to user ${userId}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('[Billing] Webhook error:', error);
    res.status(400).json({ error: 'Webhook failed' });
  }
});

// Get billing history
app.get('/api/billing/history', requireAuth, async (req, res) => {
  try {
    const history = await prisma.billingHistory.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get history' });
  }
});

// ============================================================================
// CHAT ROUTES (placeholder - will be expanded)
// ============================================================================

// Import and mount chat routes
import chatRoutes from './routes/chat.js';
app.use('/api/chat', chatRoutes);

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
  });
});

// ============================================================================
// START SERVER
// ============================================================================

app.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   🧠 NEURAL LINK BACKEND');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`   🚀 Server running on port ${PORT}`);
  console.log(`   📊 Health: http://localhost:${PORT}/health`);
  console.log(`   🔗 API: http://localhost:${PORT}/api`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
});

export default app;
