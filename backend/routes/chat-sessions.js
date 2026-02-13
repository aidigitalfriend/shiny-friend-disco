/**
 * CHAT SESSIONS ROUTES
 * Backend implementation for chat session management
 * Handles session CRUD operations with proper authentication
 */

import express from 'express';
import rateLimit from 'express-rate-limit';
import prisma from '../lib/prisma.js';

const router = express.Router();

// Rate limiting for chat sessions
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // 200 session operations per 15 min window
  message: {
    success: false,
    message: 'Chat session rate limit exceeded. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting
router.use(chatLimiter);

// ============================================
// AUTHENTICATION MIDDLEWARE
// ============================================

async function authenticateUser(req, res, next) {
  try {
    const sessionId = req.cookies.session_id || req.cookies.sessionId;

    if (!sessionId) {
      return res.status(401).json({
        success: false,
        message: 'No session ID provided',
      });
    }

    const sessionUser = await prisma.user.findFirst({
      where: {
        sessionId,
        sessionExpiry: { gt: new Date() }
      }
    });

    if (!sessionUser) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session',
      });
    }

    req.userId = sessionUser.id;
    req.user = sessionUser;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication failed',
    });
  }
}

// Check if user has active subscription for specific agent
async function checkAgentSubscription(userId, agentId) {
  try {
    const activeSubscription = await prisma.agentSubscription.findFirst({
      where: {
        userId: userId,
        agentId: agentId,
        status: 'active',
        expiryDate: { gt: new Date() }
      }
    });

    return !!activeSubscription;
  } catch (error) {
    console.error('Subscription check error:', error);
    return false;
  }
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================
// GET /api/chat/sessions - List all sessions for user
// ============================================

router.get('/', authenticateUser, async (req, res) => {
  try {
    const { agentId, limit = 50, offset = 0 } = req.query;
    const userId = req.userId;

    const where = {
      userId,
      ...(agentId && { agentId }),
    };

    const sessions = await prisma.chatSession.findMany({
      where,
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1, // Get latest message for preview
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    // Format sessions for frontend
    const formattedSessions = sessions.map(session => ({
      id: session.id,
      agentId: session.agentId,
      title: session.title || 'New Chat',
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      messageCount: session.messageCount || 0,
      lastMessage: session.messages[0]?.content || '',
      isActive: session.isActive,
    }));

    res.json({
      success: true,
      data: formattedSessions,
    });

  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get sessions',
    });
  }
});

// ============================================
// POST /api/chat/sessions - Create new session
// ============================================

router.post('/', authenticateUser, async (req, res) => {
  try {
    const { agentId, title, initialMessage } = req.body;
    const userId = req.userId;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: 'Agent ID is required',
      });
    }

    // Check subscription for paid agents
    const hasSubscription = await checkAgentSubscription(userId, agentId);
    if (!hasSubscription && !['free-agent', 'basic-agent'].includes(agentId)) {
      return res.status(403).json({
        success: false,
        message: 'Active subscription required for this agent',
      });
    }

    const sessionId = generateId();
    const session = await prisma.chatSession.create({
      data: {
        id: sessionId,
        userId,
        agentId,
        title: title || 'New Chat',
        isActive: true,
        messageCount: initialMessage ? 1 : 0,
      },
    });

    // Create initial message if provided
    if (initialMessage) {
      await prisma.chatMessage.create({
        data: {
          id: generateId(),
          sessionId,
          role: 'user',
          content: initialMessage,
          userId,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: {
        id: session.id,
        agentId: session.agentId,
        title: session.title,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        messageCount: session.messageCount,
        isActive: session.isActive,
      },
    });

  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create session',
    });
  }
});

// ============================================
// GET /api/chat/sessions/:sessionId - Get specific session
// ============================================

router.get('/:sessionId', authenticateUser, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.userId;

    const session = await prisma.chatSession.findFirst({
      where: {
        id: sessionId,
        userId,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    res.json({
      success: true,
      data: {
        id: session.id,
        agentId: session.agentId,
        title: session.title,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        messageCount: session.messageCount,
        isActive: session.isActive,
        messages: session.messages.map(msg => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          createdAt: msg.createdAt,
        })),
      },
    });

  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get session',
    });
  }
});

// ============================================
// PUT /api/chat/sessions/:sessionId - Update session
// ============================================

router.put('/:sessionId', authenticateUser, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { title, isActive } = req.body;
    const userId = req.userId;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (isActive !== undefined) updateData.isActive = isActive;

    const session = await prisma.chatSession.updateMany({
      where: {
        id: sessionId,
        userId,
      },
      data: updateData,
    });

    if (session.count === 0) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    res.json({
      success: true,
      message: 'Session updated successfully',
    });

  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update session',
    });
  }
});

// ============================================
// DELETE /api/chat/sessions/:sessionId - Delete session
// ============================================

router.delete('/:sessionId', authenticateUser, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.userId;

    // Delete messages first (cascade delete should handle this, but being explicit)
    await prisma.chatMessage.deleteMany({
      where: { sessionId },
    });

    // Delete session
    const deleted = await prisma.chatSession.deleteMany({
      where: {
        id: sessionId,
        userId,
      },
    });

    if (deleted.count === 0) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    res.json({
      success: true,
      message: 'Session deleted successfully',
    });

  } catch (error) {
    console.error('Delete session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete session',
    });
  }
});

export default router;