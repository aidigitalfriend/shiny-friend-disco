/**
 * Newsletter & Early Access Subscription Routes
 * Handles email subscriptions, notifications, and list management
 */

import express from 'express';
import { prisma } from '../lib/prisma.js';
import { rateLimiters } from '../lib/cache.js';
import nodemailer from 'nodemailer';

const router = express.Router();

// SMTP Configuration
const SMTP_CONFIG = {
  host: process.env.SMTP_HOST || 'mail.privateemail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'noreply@onelastai.co',
    pass: process.env.SMTP_PASS || '',
  },
};

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'support@onelastai.co';
const FROM_EMAIL = process.env.SMTP_FROM || 'One Last AI <noreply@onelastai.co>';

// Create transporter
let transporter = null;
function getTransporter() {
  if (!transporter && SMTP_CONFIG.auth.user && SMTP_CONFIG.auth.pass) {
    transporter = nodemailer.createTransport({
      host: SMTP_CONFIG.host,
      port: SMTP_CONFIG.port,
      secure: SMTP_CONFIG.secure,
      auth: SMTP_CONFIG.auth,
    });
  }
  return transporter;
}

// =====================================================
// EMAIL TEMPLATES
// =====================================================

function getSubscriberConfirmationEmail(name, source) {
  const greeting = name ? `Hi ${name}!` : 'Hi there!';
  const sourceText = source === 'early_access' ? 'early access list' : 'newsletter';
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to One Last AI</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
  <div style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.3);">
    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 50px 30px; text-align: center;">
      <h1 style="color: #ffffff; font-size: 32px; margin: 0 0 10px;">🎉 You're In!</h1>
      <p style="color: rgba(255,255,255,0.9); font-size: 18px; margin: 0;">Welcome to One Last AI</p>
    </div>
    <div style="padding: 40px 30px;">
      <p style="font-size: 18px; color: #764ba2; font-weight: 600; margin: 0 0 20px;">${greeting}</p>
      <p style="font-size: 16px; line-height: 1.8; color: #555; margin-bottom: 25px;">
        Thank you for joining our ${sourceText}! You're now part of an exclusive community of AI enthusiasts and innovators.
      </p>
      
      <div style="background: #f8f9fa; border-radius: 12px; padding: 25px; margin: 25px 0;">
        <h3 style="color: #333; margin: 0 0 15px; font-size: 18px;">🚀 What to expect:</h3>
        <ul style="margin: 0; padding-left: 20px; color: #555; line-height: 2;">
          <li>Exclusive product updates & new features</li>
          <li>AI tips, tutorials, and best practices</li>
          <li>Early access to new AI agents & tools</li>
          <li>Special offers and promotions</li>
        </ul>
      </div>
      
      <div style="text-align: center; margin: 35px 0;">
        <a href="https://onelastai.co" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white !important; text-decoration: none; padding: 16px 50px; border-radius: 50px; font-weight: 600; font-size: 16px; box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);">
          Explore One Last AI →
        </a>
      </div>
      
      <p style="font-size: 14px; color: #888; text-align: center; margin-top: 30px;">
        Questions? Just reply to this email - we'd love to hear from you! 💕
      </p>
    </div>
    <div style="background: #f8f9fa; padding: 25px; text-align: center; border-top: 1px solid #e9ecef;">
      <p style="color: #6c757d; font-size: 12px; margin: 0;">
        © ${new Date().getFullYear()} One Last AI. All rights reserved.<br>
        <a href="https://onelastai.co/unsubscribe" style="color: #6c757d;">Unsubscribe</a> | 
        <a href="https://onelastai.co/privacy" style="color: #6c757d;">Privacy Policy</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

function getAdminNotificationEmail(email, name, source, metadata) {
  const sourceLabel = {
    newsletter: '📰 Newsletter',
    early_access: '🚀 Early Access',
    footer: '📍 Footer',
    popup: '💬 Popup',
    blog: '📝 Blog',
    other: '📧 Other',
  }[source] || '📧 Subscription';

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding: 30px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .label { font-size: 12px; color: #666; text-transform: uppercase; font-weight: 600; margin-bottom: 5px; }
    .value { font-size: 18px; color: #333; margin-bottom: 20px; font-weight: 500; }
    .meta { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-top: 20px; }
    .meta-item { font-size: 13px; color: #666; margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${sourceLabel} Signup!</h1>
    </div>
    <div class="content">
      <div class="label">Email</div>
      <div class="value"><a href="mailto:${email}">${email}</a></div>
      
      ${name ? `<div class="label">Name</div><div class="value">${name}</div>` : ''}
      
      <div class="label">Source</div>
      <div class="value">${source}</div>
      
      <div class="label">Subscribed At</div>
      <div class="value">${new Date().toLocaleString()}</div>
      
      ${metadata ? `
      <div class="meta">
        <div class="meta-item"><strong>IP:</strong> ${metadata.ip || 'Unknown'}</div>
        <div class="meta-item"><strong>Referrer:</strong> ${metadata.referrer || 'Direct'}</div>
        <div class="meta-item"><strong>User Agent:</strong> ${metadata.userAgent || 'Unknown'}</div>
      </div>
      ` : ''}
    </div>
  </div>
</body>
</html>`;
}

// =====================================================
// ROUTES
// =====================================================

/**
 * POST /api/newsletter/subscribe
 * Subscribe to newsletter or early access
 */
router.post('/subscribe', rateLimiters.api, async (req, res) => {
  try {
    const { email, name, source = 'newsletter' } = req.body;

    // Validate email
    if (!email || !email.includes('@')) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Get metadata
    const metadata = {
      ip: req.headers['x-forwarded-for'] || req.ip || 'Unknown',
      userAgent: req.headers['user-agent'] || 'Unknown',
      referrer: req.headers['referer'] || req.body.referrer || 'Direct',
    };

    // Check if already subscribed
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      // If previously unsubscribed, reactivate
      if (existing.status === 'unsubscribed') {
        await prisma.newsletterSubscriber.update({
          where: { email: normalizedEmail },
          data: {
            status: 'active',
            source: source,
            name: name || existing.name,
            unsubscribedAt: null,
            confirmedAt: new Date(),
          },
        });

        console.log(`📧 Reactivated subscriber: ${normalizedEmail}`);
        
        return res.json({
          success: true,
          message: 'Welcome back! You have been resubscribed.',
          isResubscribe: true,
        });
      }

      // Already active subscriber
      return res.json({
        success: true,
        message: 'You are already subscribed! Stay tuned for updates.',
        alreadySubscribed: true,
      });
    }

    // Create new subscriber
    const subscriber = await prisma.newsletterSubscriber.create({
      data: {
        email: normalizedEmail,
        name: name || null,
        source: source,
        status: 'active',
        confirmedAt: new Date(),
        ipAddress: metadata.ip,
        userAgent: metadata.userAgent,
        referrer: metadata.referrer,
      },
    });

    console.log(`✅ New subscriber: ${normalizedEmail} (${source})`);

    // Send emails asynchronously (don't block response)
    const mailer = getTransporter();
    if (mailer) {
      // Send confirmation to subscriber
      mailer.sendMail({
        from: FROM_EMAIL,
        to: normalizedEmail,
        subject: '🎉 Welcome to One Last AI!',
        html: getSubscriberConfirmationEmail(name, source),
      }).then(() => {
        console.log(`📧 Confirmation email sent to ${normalizedEmail}`);
      }).catch((err) => {
        console.error('Failed to send confirmation email:', err.message);
      });

      // Notify admin
      mailer.sendMail({
        from: FROM_EMAIL,
        to: ADMIN_EMAIL,
        subject: `📬 New ${source === 'early_access' ? 'Early Access' : 'Newsletter'} Signup: ${normalizedEmail}`,
        html: getAdminNotificationEmail(normalizedEmail, name, source, metadata),
      }).then(() => {
        console.log(`📧 Admin notified of new subscriber`);
      }).catch((err) => {
        console.error('Failed to send admin notification:', err.message);
      });
    }

    res.json({
      success: true,
      message: 'Successfully subscribed! Check your inbox for a confirmation.',
      subscriberId: subscriber.id,
    });
  } catch (error) {
    console.error('Newsletter subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.',
    });
  }
});

/**
 * POST /api/newsletter/unsubscribe
 * Unsubscribe from newsletter
 */
router.post('/unsubscribe', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const subscriber = await prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    });

    if (!subscriber) {
      return res.status(404).json({
        success: false,
        message: 'Email not found in our mailing list.',
      });
    }

    await prisma.newsletterSubscriber.update({
      where: { email: normalizedEmail },
      data: {
        status: 'unsubscribed',
        unsubscribedAt: new Date(),
      },
    });

    console.log(`📧 Unsubscribed: ${normalizedEmail}`);

    res.json({
      success: true,
      message: 'You have been successfully unsubscribed.',
    });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.',
    });
  }
});

/**
 * GET /api/newsletter/stats
 * Get subscriber statistics (admin only - should add auth)
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await prisma.newsletterSubscriber.groupBy({
      by: ['status', 'source'],
      _count: { id: true },
    });

    const total = await prisma.newsletterSubscriber.count();
    const active = await prisma.newsletterSubscriber.count({
      where: { status: 'active' },
    });

    const recentSubscribers = await prisma.newsletterSubscriber.findMany({
      where: { status: 'active' },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        email: true,
        name: true,
        source: true,
        createdAt: true,
      },
    });

    res.json({
      success: true,
      stats: {
        total,
        active,
        breakdown: stats,
        recent: recentSubscribers,
      },
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch stats.',
    });
  }
});

export default router;
