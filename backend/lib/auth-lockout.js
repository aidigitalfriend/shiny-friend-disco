/**
 * ═══════════════════════════════════════════════════════════════════
 * PROGRESSIVE AUTH LOCKOUT SYSTEM
 * ═══════════════════════════════════════════════════════════════════
 *
 * Tier 0 (initial):    3 failed attempts → locked 15 minutes
 * Tier 1 (escalated):  3 failed attempts → locked 24 hours
 * Tier 2 (final):      3 failed attempts → permanently locked
 *                       → must contact support to unlock
 *
 * Tracks per IP address. Successful login resets the counter
 * (but NOT the tier — tier only resets on manual unlock or
 * after a successful login following a lockout expiry).
 *
 * ═══════════════════════════════════════════════════════════════════
 */

import { prisma } from './prisma.js';

const LOCKOUT_CONFIG = {
  maxAttempts: 3,
  tiers: [
    { duration: 15 * 60 * 1000 },        // Tier 0 → 15 minutes
    { duration: 24 * 60 * 60 * 1000 },    // Tier 1 → 24 hours
    { duration: null },                     // Tier 2 → permanent
  ],
};

/**
 * Get client IP from request, respecting proxies.
 */
function getClientIp(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    req.connection?.remoteAddress ||
    req.ip ||
    'unknown'
  );
}

/**
 * Check if the IP is currently locked out.
 * Returns { locked: boolean, message: string, retryAfter?: string }
 */
export async function checkLockout(req) {
  const ip = getClientIp(req);

  try {
    const record = await prisma.authLockout.findUnique({
      where: { ipAddress: ip },
    });

    if (!record) {
      return { locked: false };
    }

    // Permanently locked
    if (record.permanentlyLocked) {
      return {
        locked: true,
        message: 'Your access has been permanently locked due to repeated failed attempts. Please contact support at support@onelastai.co to unlock your account.',
        retryAfter: 'permanent',
        tier: 2,
      };
    }

    // Check if there's an active time-based lock
    if (record.lockedUntil) {
      const now = new Date();
      if (now < record.lockedUntil) {
        const remainingMs = record.lockedUntil.getTime() - now.getTime();
        const remainingMin = Math.ceil(remainingMs / 60000);
        const remainingHours = Math.ceil(remainingMs / 3600000);

        const retryAfter = record.lockoutTier === 0
          ? `${remainingMin} minute${remainingMin !== 1 ? 's' : ''}`
          : `${remainingHours} hour${remainingHours !== 1 ? 's' : ''}`;

        const message = record.lockoutTier === 0
          ? `Too many failed attempts. Your IP is locked for ${retryAfter}. Please try again later.`
          : `Too many repeated failed attempts. Your IP is locked for ${retryAfter}. Next failure tier will result in permanent lock.`;

        return {
          locked: true,
          message,
          retryAfter,
          tier: record.lockoutTier,
        };
      }

      // Lock has expired — don't reset anything here,
      // just allow the attempt. If it fails again,
      // recordFailedAttempt will escalate the tier.
    }

    return { locked: false };
  } catch (error) {
    console.error('[auth-lockout] Error checking lockout:', error);
    // Fail open — don't block users if the DB check fails
    return { locked: false };
  }
}

/**
 * Record a failed authentication attempt.
 * Escalates lockout tier when maxAttempts is reached.
 */
export async function recordFailedAttempt(req, email) {
  const ip = getClientIp(req);

  try {
    // Upsert the record
    let record = await prisma.authLockout.findUnique({
      where: { ipAddress: ip },
    });

    if (!record) {
      record = await prisma.authLockout.create({
        data: {
          ipAddress: ip,
          failedAttempts: 1,
          lockoutTier: 0,
          lastFailedAt: new Date(),
          lastAttemptEmail: email || null,
        },
      });
    } else {
      // If lock expired, escalate tier and reset counter
      const now = new Date();
      let newTier = record.lockoutTier;
      let newAttempts = record.failedAttempts + 1;

      // If previously locked and lock has expired, we're in the next tier
      if (record.lockedUntil && now >= record.lockedUntil) {
        newTier = Math.min(record.lockoutTier + 1, 2);
        newAttempts = 1; // Reset counter for new tier
      }

      record = await prisma.authLockout.update({
        where: { ipAddress: ip },
        data: {
          failedAttempts: newAttempts,
          lockoutTier: newTier,
          lastFailedAt: new Date(),
          lastAttemptEmail: email || record.lastAttemptEmail,
          // Clear expired lock
          ...(record.lockedUntil && now >= record.lockedUntil ? { lockedUntil: null } : {}),
        },
      });
    }

    // Check if we've hit the threshold for this tier
    if (record.failedAttempts >= LOCKOUT_CONFIG.maxAttempts) {
      const tier = record.lockoutTier;
      const tierConfig = LOCKOUT_CONFIG.tiers[tier];

      if (!tierConfig || tierConfig.duration === null) {
        // Permanent lock
        await prisma.authLockout.update({
          where: { ipAddress: ip },
          data: {
            permanentlyLocked: true,
            lockedUntil: null,
          },
        });

        console.warn(`[auth-lockout] PERMANENT LOCK — IP: ${ip}, email: ${email}`);

        return {
          locked: true,
          message: 'Your access has been permanently locked due to repeated failed attempts. Please contact support at support@onelastai.co to unlock your account.',
          tier: 2,
        };
      }

      // Time-based lock
      const lockedUntil = new Date(Date.now() + tierConfig.duration);
      await prisma.authLockout.update({
        where: { ipAddress: ip },
        data: {
          lockedUntil,
          failedAttempts: 0, // Reset counter — next attempts after unlock start fresh for this tier
        },
      });

      const lockDuration = tier === 0 ? '15 minutes' : '24 hours';
      const nextWarning = tier === 0
        ? ' Next failure tier will lock you for 24 hours.'
        : ' Next failure tier will lock your access permanently.';

      console.warn(`[auth-lockout] Tier ${tier} lock — IP: ${ip}, email: ${email}, locked for ${lockDuration}`);

      return {
        locked: true,
        message: `Too many failed attempts. Your access is locked for ${lockDuration}.${nextWarning}`,
        tier,
      };
    }

    const remaining = LOCKOUT_CONFIG.maxAttempts - record.failedAttempts;
    return {
      locked: false,
      attemptsRemaining: remaining,
    };
  } catch (error) {
    console.error('[auth-lockout] Error recording failed attempt:', error);
    return { locked: false };
  }
}

/**
 * Record a successful authentication — resets failed attempts and tier.
 */
export async function recordSuccessfulAuth(req) {
  const ip = getClientIp(req);

  try {
    const record = await prisma.authLockout.findUnique({
      where: { ipAddress: ip },
    });

    if (record) {
      // Full reset on successful login
      await prisma.authLockout.update({
        where: { ipAddress: ip },
        data: {
          failedAttempts: 0,
          lockoutTier: 0,
          lockedUntil: null,
          permanentlyLocked: false,
        },
      });
    }
  } catch (error) {
    console.error('[auth-lockout] Error recording success:', error);
  }
}

/**
 * Express middleware — blocks request if IP is locked out.
 * Use before login/signup routes.
 */
export function authLockoutMiddleware(req, res, next) {
  checkLockout(req)
    .then((result) => {
      if (result.locked) {
        return res.status(423).json({
          success: false,
          message: result.message,
          locked: true,
          tier: result.tier,
          retryAfter: result.retryAfter,
        });
      }
      next();
    })
    .catch((err) => {
      console.error('[auth-lockout] Middleware error:', err);
      next(); // Fail open
    });
}
