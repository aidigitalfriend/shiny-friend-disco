/**
 * AUTHENTICATION ROUTES
 * Backend implementation for user authentication
 * Handles login, signup, logout, password reset, 2FA, etc.
 */

import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { TOTP } from 'otplib';
import { prisma } from '../lib/prisma.js';
import { ADMIN_EMAILS } from '../lib/auth-middleware.js';
import { checkLockout, recordFailedAttempt, recordSuccessfulAuth } from '../lib/auth-lockout.js';

// JWT secret for neural_link_session cookie
const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || 'one-last-ai-neural-link-jwt-secret-key';

const router = express.Router();

// Helper: set session cookies for cross-subdomain sharing
// userData: { userId, email } — used to generate JWT for neural_link_session
function setSessionCookies(res, req, sessionId, userData = {}) {
  const isProduction = req.headers['x-forwarded-proto'] === 'https' ||
                      req.get('host')?.includes('onelastai.co');
  const cookieDomain = isProduction ? '.onelastai.co' : undefined;

  // Clear any existing session cookies first
  res.clearCookie('session_id', { path: '/', domain: cookieDomain });
  res.clearCookie('sessionId', { path: '/', domain: cookieDomain });
  res.clearCookie('neural_link_session', { path: '/', domain: cookieDomain });
  res.clearCookie('neural_token', { path: '/', domain: cookieDomain });

  const cookieOpts = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
    domain: cookieDomain,
  };

  res.cookie('session_id', sessionId, cookieOpts);
  res.cookie('sessionId', sessionId, cookieOpts);

  // neural_link_session — JWT auth token (7 day expiry, matches session)
  if (userData.userId) {
    const neuralToken = jwt.sign(
      {
        userId: userData.userId,
        sessionId,
        email: userData.email || '',
        iat: Math.floor(Date.now() / 1000),
      },
      JWT_SECRET,
      { expiresIn: '7d', algorithm: 'HS256' }
    );
    res.cookie('neural_link_session', neuralToken, cookieOpts);
  }

  // neural_token — backup auth token (session-level, no maxAge = browser session)
  const backupToken = crypto.randomBytes(24).toString('hex');
  res.cookie('neural_token', backupToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    domain: cookieDomain,
    // No maxAge — session cookie, expires when browser closes
  });
}

// Helper: clear session cookies
function clearSessionCookies(res, req) {
  const isProduction = req.headers['x-forwarded-proto'] === 'https' ||
                      req.get('host')?.includes('onelastai.co');
  const cookieDomain = isProduction ? '.onelastai.co' : undefined;

  res.clearCookie('session_id', { path: '/', domain: cookieDomain });
  res.clearCookie('sessionId', { path: '/', domain: cookieDomain });
  res.clearCookie('neural_link_session', { path: '/', domain: cookieDomain });
  res.clearCookie('neural_token', { path: '/', domain: cookieDomain });
}

// Helper: resolve session ID from cookies (handles duplicates)
function resolveSessionId(req) {
  let sessionId = req.cookies?.sessionId || req.cookies?.session_id;

  const rawCookie = req.headers.cookie || '';
  const sessionIdMatches = rawCookie.match(/sessionId=([^;]+)/g);
  const session_idMatches = rawCookie.match(/session_id=([^;]+)/g);

  if (sessionIdMatches && sessionIdMatches.length > 1) {
    sessionId = sessionIdMatches[sessionIdMatches.length - 1].split('=')[1];
  } else if (session_idMatches && session_idMatches.length > 1) {
    sessionId = session_idMatches[session_idMatches.length - 1].split('=')[1];
  }

  return sessionId;
}

// =====================================================
// LOGIN ENDPOINT
// =====================================================

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Check if this email is locked out
    const lockStatus = await checkLockout(email);
    if (lockStatus.locked) {
      return res.status(423).json({
        success: false,
        message: lockStatus.message,
        locked: true,
        tier: lockStatus.tier,
        retryAfter: lockStatus.retryAfter,
      });
    }

    // Find user by email using Prisma
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      const lockResult = await recordFailedAttempt(email, req);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        ...(lockResult.attemptsRemaining !== undefined ? { attemptsRemaining: lockResult.attemptsRemaining } : {}),
        ...(lockResult.locked ? { locked: true, lockMessage: lockResult.message } : {}),
      });
    }

    // Check password
    const isPasswordValid = user.password
      ? await bcrypt.compare(password, user.password)
      : false;
    if (!isPasswordValid) {
      const lockResult = await recordFailedAttempt(email, req);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        ...(lockResult.attemptsRemaining !== undefined ? { attemptsRemaining: lockResult.attemptsRemaining } : {}),
        ...(lockResult.locked ? { locked: true, lockMessage: lockResult.message } : {}),
      });
    }

    // Check if 2FA is enabled for this user
    if (user.twoFactorEnabled) {
      const tempToken = crypto.randomBytes(32).toString('hex');
      const tempTokenExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await prisma.user.update({
        where: { id: user.id },
        data: { tempToken, tempTokenExpiry },
      });

      return res.json({
        success: true,
        requires2FA: true,
        tempToken,
        userId: user.id,
        message: '2FA verification required',
      });
    }

    // Generate session (no 2FA)
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        sessionId,
        sessionExpiry,
        lastLoginAt: new Date(),
      },
    });

    setSessionCookies(res, req, sessionId, { userId: user.id, email: user.email });

    // Successful login — reset lockout
    await recordSuccessfulAuth(email);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        avatar: updatedUser.avatar,
        role: updatedUser.role,
        authMethod: updatedUser.authMethod,
        createdAt: updatedUser.createdAt,
        lastLoginAt: updatedUser.lastLoginAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// =====================================================
// SIGNUP ENDPOINT
// =====================================================

router.post('/signup', async (req, res) => {
  try {
    const { email, name, password, authMethod } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Check if this email is locked out
    const lockStatus = await checkLockout(email);
    if (lockStatus.locked) {
      return res.status(423).json({
        success: false,
        message: lockStatus.message,
        locked: true,
        tier: lockStatus.tier,
        retryAfter: lockStatus.retryAfter,
      });
    }

    // Block reserved admin emails from public signup
    if (ADMIN_EMAILS.includes(email.toLowerCase().trim())) {
      return res.status(409).json({
        success: false,
        message: 'This email address is reserved and cannot be used for signup.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters',
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name: name || email.split('@')[0],
        password: hashedPassword,
        authMethod: authMethod || 'password',
      }
    });

    // Generate session for auto-login after signup
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Update user with session
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        sessionId,
        sessionExpiry,
        lastLoginAt: new Date(),
      },
    });

    setSessionCookies(res, req, sessionId, { userId: user.id, email: user.email });

    // Successful signup — reset any lockout
    await recordSuccessfulAuth(email);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        avatar: updatedUser.avatar,
        role: updatedUser.role,
        authMethod: updatedUser.authMethod,
        createdAt: updatedUser.createdAt,
        lastLoginAt: updatedUser.lastLoginAt,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// =====================================================
// LOGOUT ENDPOINT
// =====================================================

router.post('/logout', async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);

    // Clear server-side session
    if (sessionId) {
      const user = await prisma.user.findFirst({ where: { sessionId } });
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { sessionId: null, sessionExpiry: null },
        });
      }
    }

    clearSessionCookies(res, req);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    clearSessionCookies(res, req);
    res.json({ success: true });
  }
});

// =====================================================
// VERIFY 2FA DURING LOGIN
// =====================================================

router.post('/verify-2fa', async (req, res) => {
  try {
    const { tempToken, userId, code, isBackupCode } = req.body;

    if (!tempToken || !userId || !code) {
      return res.status(400).json({
        success: false,
        message: 'Token, user ID, and verification code are required',
      });
    }

    if (!isBackupCode && (code.length !== 6 || !/^\d+$/.test(code))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code format',
      });
    }

    // Find user with valid temp token
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        tempToken,
        tempTokenExpiry: { gt: new Date() },
      },
      include: { security: true },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired verification session. Please login again.',
      });
    }

    let isValid = false;

    if (isBackupCode) {
      const backupCodes = user.backupCodes || user.security?.backupCodes || [];
      const cleanCode = code.trim().toUpperCase();
      const codeIndex = backupCodes.findIndex(bc => bc.toUpperCase() === cleanCode);

      if (codeIndex !== -1) {
        isValid = true;
        const updatedCodes = [...backupCodes];
        updatedCodes.splice(codeIndex, 1);

        await prisma.user.update({
          where: { id: user.id },
          data: { backupCodes: updatedCodes },
        });

        if (user.security) {
          await prisma.userSecurity.update({
            where: { userId: user.id },
            data: { backupCodes: updatedCodes },
          });
        }
      }
    } else {
      // TOTP verification
      const twoFactorSecret = user.twoFactorSecret || user.security?.twoFactorSecret;

      if (!twoFactorSecret) {
        return res.status(400).json({
          success: false,
          message: '2FA is not properly configured. Please re-enable 2FA from security settings.',
        });
      }

      const totp = new TOTP();
      totp.options = { window: 2 };

      isValid = totp.verify({ token: code, secret: twoFactorSecret });
    }

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid verification code. Please try again.',
      });
    }

    // 2FA verified — create session
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        sessionId,
        sessionExpiry,
        lastLoginAt: new Date(),
        tempToken: null,
        tempTokenExpiry: null,
      },
    });

    setSessionCookies(res, req, sessionId, { userId: user.id, email: user.email });

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify 2FA code',
    });
  }
});

// =====================================================
// GET SESSION ENDPOINT
// =====================================================

router.get('/session', async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);

    if (!sessionId) {
      return res.json({ success: true, user: null });
    }

    const user = await prisma.user.findFirst({
      where: {
        sessionId,
        sessionExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      clearSessionCookies(res, req);
      return res.json({ success: true, user: null });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
        authMethod: user.authMethod,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    console.error('Session error:', error);
    res.json({ success: true, user: null });
  }
});

// =====================================================
// VERIFY AUTH ENDPOINT (alias with { valid } field)
// Used by frontend AuthContext, secure-auth-storage
// =====================================================

const handleAuthVerify = async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);

    if (!sessionId) {
      return res.json({ valid: false, success: true, user: null });
    }

    const user = await prisma.user.findFirst({
      where: {
        sessionId,
        sessionExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      clearSessionCookies(res, req);
      return res.json({ valid: false, success: true, user: null });
    }

    res.json({
      valid: true,
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Auth verify error:', error);
    res.json({ valid: false, success: false, user: null });
  }
};

router.get('/verify', handleAuthVerify);
router.post('/verify', handleAuthVerify);

// =====================================================
// ADMIN ACCESS — CHECK IF CURRENT USER CAN ACCESS ADMIN
// Returns whether the logged-in user is on the admin allow-list
// and whether they have 2FA enabled (so frontend knows which form to show)
// =====================================================

router.post('/admin/check', async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);
    if (!sessionId) {
      return res.status(401).json({ success: false, message: 'Not signed in' });
    }

    const user = await prisma.user.findFirst({
      where: { sessionId, sessionExpiry: { gt: new Date() } },
      select: { id: true, email: true, name: true, twoFactorEnabled: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }

    // Check email allow-list
    if (!ADMIN_EMAILS.includes(user.email.toLowerCase())) {
      return res.status(403).json({
        success: false,
        message: 'This account does not have admin access.',
      });
    }

    // Check if they already have a valid admin access token
    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { adminAccessToken: true, adminAccessExpiry: true },
    });

    const hasValidAdminSession =
      fullUser?.adminAccessToken &&
      fullUser?.adminAccessExpiry &&
      fullUser.adminAccessExpiry > new Date() &&
      req.cookies?.admin_access === fullUser.adminAccessToken;

    res.json({
      success: true,
      allowed: true,
      user: { id: user.id, email: user.email, name: user.name },
      twoFactorEnabled: user.twoFactorEnabled,
      alreadyVerified: hasValidAdminSession,
    });
  } catch (error) {
    console.error('Admin check error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// =====================================================
// ADMIN ACCESS — VERIFY PASSWORD + OPTIONAL 2FA
// Sets admin_access cookie valid for 4 hours
// =====================================================

router.post('/admin/verify-access', async (req, res) => {
  try {
    const { password, totpCode } = req.body;
    const sessionId = resolveSessionId(req);

    if (!sessionId) {
      return res.status(401).json({ success: false, message: 'Not signed in' });
    }

    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required' });
    }

    // Find the logged-in user
    const user = await prisma.user.findFirst({
      where: { sessionId, sessionExpiry: { gt: new Date() } },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }

    // Check email allow-list
    if (!ADMIN_EMAILS.includes(user.email.toLowerCase())) {
      return res.status(403).json({ success: false, message: 'This account does not have admin access.' });
    }

    // Verify password
    const isPasswordValid = user.password
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    // If 2FA is enabled, verify TOTP code
    if (user.twoFactorEnabled) {
      if (!totpCode) {
        return res.status(400).json({
          success: false,
          message: '2FA code is required.',
          requires2FA: true,
        });
      }

      const twoFactorSecret = user.twoFactorSecret;
      if (!twoFactorSecret) {
        return res.status(400).json({
          success: false,
          message: '2FA is not properly configured. Please re-enable from security settings.',
        });
      }

      const totp = new TOTP();
      totp.options = { window: 2 };
      const isValidTotp = totp.verify({ token: totpCode, secret: twoFactorSecret });

      if (!isValidTotp) {
        // Check backup codes as fallback
        const backupCodes = user.backupCodes || [];
        const cleanCode = totpCode.trim().toUpperCase();
        const codeIndex = backupCodes.findIndex((bc) => bc.toUpperCase() === cleanCode);

        if (codeIndex === -1) {
          return res.status(401).json({ success: false, message: 'Invalid 2FA code.' });
        }

        // Consume the backup code
        const updatedCodes = [...backupCodes];
        updatedCodes.splice(codeIndex, 1);
        await prisma.user.update({
          where: { id: user.id },
          data: { backupCodes: updatedCodes },
        });
      }
    }

    // Generate admin access token — valid for 4 hours
    const adminAccessToken = crypto.randomBytes(32).toString('hex');
    const adminAccessExpiry = new Date(Date.now() + 4 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { adminAccessToken, adminAccessExpiry },
    });

    // Set admin_access cookie
    const isProduction =
      req.headers['x-forwarded-proto'] === 'https' ||
      req.get('host')?.includes('onelastai.co');
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;

    res.cookie('admin_access', adminAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 4 * 60 * 60 * 1000, // 4 hours
      path: '/',
      domain: cookieDomain,
    });

    res.json({
      success: true,
      message: 'Admin access granted.',
      expiresAt: adminAccessExpiry.toISOString(),
    });
  } catch (error) {
    console.error('Admin verify-access error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// =====================================================
// ADMIN ACCESS — LOGOUT (clear admin_access cookie)
// =====================================================

router.post('/admin/logout', async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);
    if (sessionId) {
      const user = await prisma.user.findFirst({ where: { sessionId } });
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { adminAccessToken: null, adminAccessExpiry: null },
        });
      }
    }

    const isProduction =
      req.headers['x-forwarded-proto'] === 'https' ||
      req.get('host')?.includes('onelastai.co');
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;

    res.clearCookie('admin_access', { path: '/', domain: cookieDomain });
    res.json({ success: true, message: 'Admin session ended.' });
  } catch (error) {
    console.error('Admin logout error:', error);
    res.json({ success: true });
  }
});

export default router;