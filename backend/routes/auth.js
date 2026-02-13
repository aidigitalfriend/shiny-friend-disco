/**
 * AUTHENTICATION ROUTES
 * Backend implementation for user authentication
 * Handles login, signup, logout, password reset, etc.
 */

import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import prisma from '../lib/prisma.js';

const router = express.Router();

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

    // Find user by email using Prisma
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check password
    const isPasswordValid = user.password
      ? await bcrypt.compare(password, user.password)
      : false;
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Generate secure session ID
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Update user with session info and last login time
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        sessionId,
        sessionExpiry,
        lastLoginAt: new Date()
      }
    });

    // Set secure HttpOnly session cookies
    const isProduction = req.headers['x-forwarded-proto'] === 'https' ||
                        req.get('host')?.includes('onelastai.co');

    // Domain set to .onelastai.co for cross-subdomain sharing
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;

    // Clear any existing session cookies first
    res.clearCookie('session_id', { path: '/', domain: cookieDomain });
    res.clearCookie('sessionId', { path: '/', domain: cookieDomain });

    res.cookie('session_id', sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
      path: '/',
      domain: cookieDomain,
    });

    res.cookie('sessionId', sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
      domain: cookieDomain,
    });

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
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
        lastLoginAt: new Date()
      }
    });

    // Set session cookies
    const isProduction = req.headers['x-forwarded-proto'] === 'https' ||
                        req.get('host')?.includes('onelastai.co');
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;

    res.cookie('session_id', sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
      domain: cookieDomain,
    });

    res.cookie('sessionId', sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
      domain: cookieDomain,
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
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
    // Clear session cookies
    const isProduction = req.headers['x-forwarded-proto'] === 'https' ||
                        req.get('host')?.includes('onelastai.co');
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;

    res.clearCookie('session_id', { path: '/', domain: cookieDomain });
    res.clearCookie('sessionId', { path: '/', domain: cookieDomain });

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// =====================================================
// VERIFY SESSION ENDPOINT (alias for /verify)
// =====================================================

router.get('/session', async (req, res) => {
  try {
    const sessionId = req.cookies.session_id || req.cookies.sessionId;

    if (!sessionId) {
      return res.json({
        success: false,
        user: null,
      });
    }

    // Find user by session ID
    const user = await prisma.user.findFirst({
      where: {
        sessionId,
        sessionExpiry: {
          gt: new Date()
        }
      }
    });

    if (!user) {
      return res.json({
        success: false,
        user: null,
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        authMethod: user.authMethod,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    console.error('Verify session error:', error);
    res.status(500).json({
      success: false,
      user: null,
    });
  }
});

export default router;