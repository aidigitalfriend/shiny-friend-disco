/**
 * EMAIL SERVICE — One Last AI
 * Handles all transactional emails via Namecheap Private Email SMTP
 * All emails sent from noreply@onelastai.co
 * Support contact: support@onelastai.co
 */

import nodemailer from 'nodemailer';

// Admin / support emails
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'support@onelastai.co';
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@onelastai.co';

// Namecheap Private Email SMTP Configuration
const SMTP_CONFIG = {
  host: process.env.SMTP_HOST || 'mail.privateemail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // Use STARTTLS
  auth: {
    user: process.env.SMTP_USER || 'noreply@onelastai.co',
    pass: process.env.SMTP_PASS || '',
  },
  from: process.env.SMTP_FROM || 'One Last AI <noreply@onelastai.co>',
};

// Create SMTP transporter (singleton)
let smtpTransporter = null;
function getSmtpTransporter() {
  if (!smtpTransporter && SMTP_CONFIG.auth.user && SMTP_CONFIG.auth.pass) {
    smtpTransporter = nodemailer.createTransport({
      host: SMTP_CONFIG.host,
      port: SMTP_CONFIG.port,
      secure: SMTP_CONFIG.secure,
      auth: SMTP_CONFIG.auth,
      tls: { rejectUnauthorized: false },
    });
  }
  return smtpTransporter;
}

// =====================================================
// SHARED EMAIL LAYOUT
// =====================================================

function emailWrapper(title, headerBg, headerIcon, headerTitle, headerSubtitle, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;background:#f4f4f7;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr><td style="background:${headerBg};padding:40px 30px;text-align:center;">
          <div style="width:64px;height:64px;margin:0 auto 16px;background:rgba(255,255,255,0.2);border-radius:50%;line-height:64px;font-size:32px;">${headerIcon}</div>
          <h1 style="color:#ffffff;font-size:26px;margin:0;font-weight:700;">${headerTitle}</h1>
          ${headerSubtitle ? `<p style="color:rgba(255,255,255,0.9);font-size:15px;margin:10px 0 0;">${headerSubtitle}</p>` : ''}
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:40px 30px;color:#333333;">
          ${bodyContent}
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f8f9fa;padding:30px;text-align:center;border-top:1px solid #e9ecef;">
          <p style="font-size:13px;color:#6c757d;margin:0 0 10px;">
            Need help? Contact us at <a href="mailto:${SUPPORT_EMAIL}" style="color:#667eea;text-decoration:none;font-weight:600;">${SUPPORT_EMAIL}</a>
          </p>
          <p style="font-size:13px;color:#6c757d;margin:0 0 10px;">
            <a href="https://onelastai.co" style="color:#667eea;text-decoration:none;">onelastai.co</a> &nbsp;|&nbsp;
            <a href="https://onelastai.co/legal/privacy-policy" style="color:#667eea;text-decoration:none;">Privacy Policy</a> &nbsp;|&nbsp;
            <a href="https://onelastai.co/legal/terms-of-service" style="color:#667eea;text-decoration:none;">Terms of Service</a>
          </p>
          <p style="font-size:12px;color:#adb5bd;margin:10px 0 0;">&copy; ${new Date().getFullYear()} One Last AI. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// =====================================================
// CORE SEND FUNCTIONS
// =====================================================

async function sendEmail(to, subject, html, text) {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    console.log(`[EMAIL] SMTP not configured. Would send "${subject}" to ${to}`);
    return false;
  }
  try {
    await transporter.sendMail({
      from: SMTP_CONFIG.from,
      to,
      subject,
      html,
      text: text || subject,
      replyTo: SUPPORT_EMAIL,
    });
    console.log(`[EMAIL] Sent: "${subject}" -> ${to}`);
    return true;
  } catch (error) {
    console.error(`[EMAIL] Failed: "${subject}" -> ${to}:`, error.message);
    return false;
  }
}

async function sendAdminEmail(subject, html, text) {
  return sendEmail(ADMIN_EMAIL, subject, html, text);
}

// =====================================================
// 1. WELCOME EMAIL (after signup)
// =====================================================

export async function sendWelcomeEmail(email, name) {
  const userName = name || email.split('@')[0];
  const html = emailWrapper(
    'Welcome to One Last AI',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    '&#x1F916;',
    'Welcome to One Last AI!',
    'Your journey into the future of AI begins now',
    `
      <p style="font-size:22px;color:#667eea;font-weight:600;margin:0 0 20px;">Hello ${userName}!</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        We're thrilled to have you join the One Last AI community! Your account is now active and ready to go.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border-radius:12px;margin:25px 0;">
        <tr>
          <td width="50%" style="padding:20px;text-align:center;border-right:1px solid #e9ecef;">
            <div style="font-size:28px;margin-bottom:8px;">&#x1F3A8;</div>
            <div style="font-weight:600;color:#667eea;font-size:15px;">AI Studio</div>
            <div style="font-size:12px;color:#666;margin-top:4px;">Chat with GPT-4, Claude, Gemini & more</div>
          </td>
          <td width="50%" style="padding:20px;text-align:center;">
            <div style="font-size:28px;margin-bottom:8px;">&#x1F9EA;</div>
            <div style="font-weight:600;color:#667eea;font-size:15px;">AI Lab</div>
            <div style="font-size:12px;color:#666;margin-top:4px;">Battle Arena, Image Gen, Voice Cloning</div>
          </td>
        </tr>
        <tr>
          <td width="50%" style="padding:20px;text-align:center;border-right:1px solid #e9ecef;border-top:1px solid #e9ecef;">
            <div style="font-size:28px;margin-bottom:8px;">&#x1F6E0;</div>
            <div style="font-weight:600;color:#667eea;font-size:15px;">Toolbox</div>
            <div style="font-size:12px;color:#666;margin-top:4px;">Network tools & dev utilities</div>
          </td>
          <td width="50%" style="padding:20px;text-align:center;border-top:1px solid #e9ecef;">
            <div style="font-size:28px;margin-bottom:8px;">&#x1F916;</div>
            <div style="font-weight:600;color:#667eea;font-size:15px;">AI Agents</div>
            <div style="font-size:12px;color:#666;margin-top:4px;">Specialized AI personalities</div>
          </td>
        </tr>
      </table>

      <div style="text-align:center;margin:30px 0;">
        <a href="https://onelastai.co/dashboard" style="display:inline-block;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:8px;font-weight:600;font-size:16px;box-shadow:0 4px 15px rgba(102,126,234,0.4);">
          Start Exploring Now
        </a>
      </div>

      <p style="font-size:16px;line-height:1.6;color:#555;">
        We can't wait to see what you'll create with One Last AI. Welcome aboard!
      </p>
    `
  );
  return sendEmail(email, 'Welcome to One Last AI — Let\'s Get Started!', html);
}

// =====================================================
// 2. EMAIL VERIFICATION (6-digit code)
// =====================================================

export async function sendVerificationEmail(email, name, code) {
  const userName = name || email.split('@')[0];
  const html = emailWrapper(
    'Verify Your Email - One Last AI',
    'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
    '&#x2709;',
    'Verify Your Email',
    'One more step to activate your account',
    `
      <p style="font-size:22px;color:#11998e;font-weight:600;margin:0 0 20px;">Hello ${userName}!</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        Please use the verification code below to confirm your email address and activate your One Last AI account.
      </p>

      <div style="text-align:center;margin:30px 0;">
        <div style="display:inline-block;background:#f0fdf4;border:2px dashed #22c55e;border-radius:12px;padding:24px 48px;">
          <div style="font-size:14px;color:#666;margin-bottom:8px;text-transform:uppercase;letter-spacing:2px;">Verification Code</div>
          <div style="font-size:42px;font-weight:800;color:#11998e;letter-spacing:12px;font-family:monospace;">${code}</div>
        </div>
      </div>

      <div style="background:#fff3cd;border-left:4px solid #ffc107;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#856404;font-size:14px;">
          This code expires in <strong>15 minutes</strong>. If you didn't create an account, please ignore this email.
        </p>
      </div>

      <p style="font-size:14px;color:#999;margin-top:20px;">
        Enter this code on the verification page to complete your signup.
      </p>
    `
  );
  return sendEmail(email, `Your Verification Code: ${code}`, html);
}

// =====================================================
// 3. LOGIN ALERT (with IP, device, time)
// =====================================================

export async function sendLoginAlertEmail(email, name, loginDetails) {
  const userName = name || email.split('@')[0];
  const { ip, device, browser, os, location, time } = loginDetails;
  const formattedTime = time || new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'long' });

  const html = emailWrapper(
    'New Login Detected - One Last AI',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    '&#x1F514;',
    'New Login Detected',
    'A new sign-in to your account was detected',
    `
      <p style="font-size:22px;color:#4facfe;font-weight:600;margin:0 0 20px;">Hello ${userName},</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:25px;">
        We detected a new sign-in to your One Last AI account. Here are the details:
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border-radius:12px;overflow:hidden;margin:20px 0;">
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;width:140px;">
            <strong style="color:#555;font-size:13px;">Date &amp; Time</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${formattedTime}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;">
            <strong style="color:#555;font-size:13px;">IP Address</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;font-family:monospace;">
            ${ip || 'Unknown'}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;">
            <strong style="color:#555;font-size:13px;">Location</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${location || 'Unknown'}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;">
            <strong style="color:#555;font-size:13px;">Device</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${device || 'Unknown'}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;">
            <strong style="color:#555;font-size:13px;">Browser</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${browser || 'Unknown'}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;">
            <strong style="color:#555;font-size:13px;">Operating System</strong>
          </td>
          <td style="padding:14px 20px;color:#333;font-size:14px;">
            ${os || 'Unknown'}
          </td>
        </tr>
      </table>

      <div style="background:#fee2e2;border-left:4px solid #ef4444;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#991b1b;font-size:14px;font-weight:600;">Wasn't you?</p>
        <p style="margin:8px 0 0;color:#991b1b;font-size:14px;">
          If you didn't sign in, your account may be compromised. Please 
          <a href="https://onelastai.co/auth/reset-password" style="color:#dc2626;font-weight:600;">change your password immediately</a> 
          and enable Two-Factor Authentication in your security settings.
        </p>
      </div>
    `
  );
  return sendEmail(email, 'New Login to Your One Last AI Account', html);
}

// =====================================================
// 4. PASSWORD RESET REQUEST (forgot password)
// =====================================================

export async function sendPasswordResetEmail(email, name, resetUrl) {
  const userName = name || email.split('@')[0];
  const html = emailWrapper(
    'Reset Your Password - One Last AI',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    '&#x1F510;',
    'Password Reset Request',
    'We received a request to reset your password',
    `
      <p style="font-size:22px;color:#f5576c;font-weight:600;margin:0 0 20px;">Hello ${userName}!</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        We received a request to reset the password for your One Last AI account. Click the button below to create a new password.
      </p>

      <div style="text-align:center;margin:30px 0;">
        <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#f093fb 0%,#f5576c 100%);color:#ffffff;text-decoration:none;padding:18px 45px;border-radius:8px;font-weight:600;font-size:17px;box-shadow:0 4px 15px rgba(245,87,108,0.4);">
          Reset My Password
        </a>
      </div>

      <div style="background:#f8f9fa;border-radius:8px;padding:16px 20px;text-align:center;margin:25px 0;">
        <p style="color:#6c757d;font-size:14px;margin:0;">This link expires in</p>
        <p style="color:#f5576c;font-weight:700;font-size:20px;margin:8px 0 4px;">1 Hour</p>
        <p style="color:#6c757d;font-size:13px;margin:0;">You'll need to request a new link after this time.</p>
      </div>

      <div style="background:#e7f3ff;border-left:4px solid #2196F3;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#0d47a1;font-size:14px;font-weight:600;">Steps:</p>
        <ol style="margin:10px 0 0;padding-left:20px;color:#0d47a1;font-size:14px;">
          <li>Click the "Reset My Password" button above</li>
          <li>Enter your new password (min 8 characters)</li>
          <li>Confirm your new password</li>
        </ol>
      </div>

      <div style="background:#fee2e2;border:1px solid #fecaca;border-radius:8px;padding:15px;text-align:center;margin:25px 0;">
        <p style="margin:0;color:#991b1b;font-size:14px;">
          Didn't request this? Ignore this email — your password won't change.
        </p>
      </div>

      <p style="font-size:13px;color:#999;word-break:break-all;margin-top:20px;">
        If the button doesn't work, copy this URL: ${resetUrl}
      </p>
    `
  );
  return sendEmail(email, 'Reset Your Password — One Last AI', html);
}

// =====================================================
// 5. PASSWORD CHANGED ALERT
// =====================================================

export async function sendPasswordChangedEmail(email, name, changeDetails) {
  const userName = name || email.split('@')[0];
  const { ip, time } = changeDetails || {};
  const formattedTime = time || new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'long' });

  const html = emailWrapper(
    'Password Changed - One Last AI',
    'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    '&#x1F512;',
    'Password Changed Successfully',
    'Your account password has been updated',
    `
      <p style="font-size:22px;color:#e91e63;font-weight:600;margin:0 0 20px;">Hello ${userName},</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        Your One Last AI account password was successfully changed.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border-radius:12px;overflow:hidden;margin:20px 0;">
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;width:140px;">
            <strong style="color:#555;font-size:13px;">Date &amp; Time</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${formattedTime}
          </td>
        </tr>
        ${ip ? `<tr>
          <td style="padding:14px 20px;">
            <strong style="color:#555;font-size:13px;">IP Address</strong>
          </td>
          <td style="padding:14px 20px;color:#333;font-size:14px;font-family:monospace;">
            ${ip}
          </td>
        </tr>` : ''}
      </table>

      <div style="background:#dcfce7;border-left:4px solid #22c55e;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#166534;font-size:14px;">
          If you made this change, no further action is needed.
        </p>
      </div>

      <div style="background:#fee2e2;border-left:4px solid #ef4444;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#991b1b;font-size:14px;font-weight:600;">Didn't make this change?</p>
        <p style="margin:8px 0 0;color:#991b1b;font-size:14px;">
          Contact us immediately at <a href="mailto:${SUPPORT_EMAIL}" style="color:#dc2626;font-weight:600;">${SUPPORT_EMAIL}</a> 
          to secure your account.
        </p>
      </div>
    `
  );
  return sendEmail(email, 'Your Password Was Changed — One Last AI', html);
}

// =====================================================
// 6. PLAN PURCHASE / SUBSCRIPTION CONFIRMATION
// =====================================================

export async function sendPlanPurchaseEmail(email, name, purchaseDetails) {
  const userName = name || email.split('@')[0];
  const { planName, agentName, price, currency, expiryDate, transactionId } = purchaseDetails;

  const html = emailWrapper(
    'Subscription Confirmed - One Last AI',
    'linear-gradient(135deg, #ffd700 0%, #ff8c00 100%)',
    '&#x1F389;',
    'Subscription Confirmed!',
    `You're now subscribed to ${agentName || planName || 'a plan'}`,
    `
      <p style="font-size:22px;color:#ff8c00;font-weight:600;margin:0 0 20px;">Hello ${userName}!</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:25px;">
        Thank you for your purchase! Your subscription is now active.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:2px solid #fbbf24;border-radius:12px;overflow:hidden;margin:20px 0;">
        <tr>
          <td colspan="2" style="padding:16px 20px;background:#fbbf24;text-align:center;">
            <strong style="color:#78350f;font-size:16px;">Subscription Details</strong>
          </td>
        </tr>
        ${agentName ? `<tr>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;width:140px;">
            <strong style="color:#92400e;font-size:13px;">Agent</strong>
          </td>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;color:#333;font-size:14px;">
            ${agentName}
          </td>
        </tr>` : ''}
        <tr>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;">
            <strong style="color:#92400e;font-size:13px;">Plan</strong>
          </td>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;color:#333;font-size:14px;font-weight:600;">
            ${planName || 'Premium'}
          </td>
        </tr>
        <tr>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;">
            <strong style="color:#92400e;font-size:13px;">Amount</strong>
          </td>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;color:#333;font-size:14px;">
            $${(price || 0).toFixed(2)} ${(currency || 'USD').toUpperCase()}
          </td>
        </tr>
        ${expiryDate ? `<tr>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;">
            <strong style="color:#92400e;font-size:13px;">Valid Until</strong>
          </td>
          <td style="padding:12px 20px;border-bottom:1px solid #fde68a;color:#333;font-size:14px;">
            ${new Date(expiryDate).toLocaleDateString('en-US', { dateStyle: 'long' })}
          </td>
        </tr>` : ''}
        ${transactionId ? `<tr>
          <td style="padding:12px 20px;">
            <strong style="color:#92400e;font-size:13px;">Transaction ID</strong>
          </td>
          <td style="padding:12px 20px;color:#333;font-size:13px;font-family:monospace;">
            ${transactionId}
          </td>
        </tr>` : ''}
      </table>

      <div style="text-align:center;margin:30px 0;">
        <a href="https://onelastai.co/dashboard" style="display:inline-block;background:linear-gradient(135deg,#ffd700 0%,#ff8c00 100%);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:8px;font-weight:600;font-size:16px;box-shadow:0 4px 15px rgba(255,140,0,0.4);">
          Go to Dashboard
        </a>
      </div>

      <p style="font-size:14px;color:#999;">
        Your subscription receipt has been recorded. If you have any questions about your plan, contact us at ${SUPPORT_EMAIL}.
      </p>
    `
  );
  return sendEmail(email, `Subscription Confirmed — ${agentName || planName || 'One Last AI'}`, html);
}

// =====================================================
// 7. AUTO-REPLY — Contact Form Received
// =====================================================

export async function sendContactAutoReply(email, name, subject, ticketId) {
  const userName = name || email.split('@')[0];
  const html = emailWrapper(
    'We Received Your Message - One Last AI',
    'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
    '&#x1F4EC;',
    'We Got Your Message!',
    'Our team will respond shortly',
    `
      <p style="font-size:22px;color:#11998e;font-weight:600;margin:0 0 20px;">Hello ${userName},</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        Thank you for reaching out to us! We've received your message and our team will review it soon.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border-radius:12px;overflow:hidden;margin:20px 0;">
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;width:140px;">
            <strong style="color:#555;font-size:13px;">Subject</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${subject}
          </td>
        </tr>
        ${ticketId ? `<tr>
          <td style="padding:14px 20px;">
            <strong style="color:#555;font-size:13px;">Reference</strong>
          </td>
          <td style="padding:14px 20px;color:#333;font-size:14px;font-family:monospace;">
            ${ticketId}
          </td>
        </tr>` : ''}
      </table>

      <div style="background:#e7f3ff;border-left:4px solid #2196F3;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#0d47a1;font-size:14px;">
          <strong>Expected response time:</strong> Within 24 hours. For urgent matters, email us directly at 
          <a href="mailto:${SUPPORT_EMAIL}" style="color:#0d47a1;font-weight:600;">${SUPPORT_EMAIL}</a>.
        </p>
      </div>

      <p style="font-size:14px;color:#999;">
        Please keep this email for your records. You can reply to this email if you need to add more information.
      </p>
    `
  );
  return sendEmail(email, `We Received Your Message — ${subject}`, html);
}

// =====================================================
// 8. AUTO-REPLY — Support Ticket Created
// =====================================================

export async function sendTicketAutoReply(email, name, subject, ticketNumber, category, priority) {
  const userName = name || email.split('@')[0];
  const priorityColors = { low: '#22c55e', medium: '#f59e0b', high: '#f97316', urgent: '#ef4444' };
  const priorityColor = priorityColors[priority] || '#667eea';

  const html = emailWrapper(
    'Support Ticket Created - One Last AI',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    '&#x1F3AB;',
    'Support Ticket Created',
    `Ticket #${ticketNumber} has been opened`,
    `
      <p style="font-size:22px;color:#667eea;font-weight:600;margin:0 0 20px;">Hello ${userName},</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        Your support ticket has been created and assigned to our team. We'll get back to you as soon as possible.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border-radius:12px;overflow:hidden;margin:20px 0;">
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;width:140px;">
            <strong style="color:#555;font-size:13px;">Ticket #</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;font-weight:700;">
            ${ticketNumber}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;">
            <strong style="color:#555;font-size:13px;">Subject</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${subject}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;">
            <strong style="color:#555;font-size:13px;">Category</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;">
            ${category || 'General'}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;">
            <strong style="color:#555;font-size:13px;">Priority</strong>
          </td>
          <td style="padding:14px 20px;">
            <span style="display:inline-block;background:${priorityColor};color:#fff;padding:3px 12px;border-radius:4px;font-size:12px;font-weight:600;text-transform:uppercase;">
              ${priority || 'medium'}
            </span>
          </td>
        </tr>
      </table>

      <div style="text-align:center;margin:30px 0;">
        <a href="https://onelastai.co/support" style="display:inline-block;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-weight:600;font-size:15px;">
          View Your Tickets
        </a>
      </div>

      <p style="font-size:14px;color:#999;">
        You can track your ticket status at any time from our support page. Reply to this email if you need to add more details.
      </p>
    `
  );
  return sendEmail(email, `Support Ticket #${ticketNumber} Created — ${subject}`, html);
}

// =====================================================
// 9. AUTO-REPLY — Consultation Booked
// =====================================================

export async function sendConsultationAutoReply(email, name, consultationType, consultationNumber) {
  const userName = name || email.split('@')[0];
  const html = emailWrapper(
    'Consultation Request Received - One Last AI',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    '&#x1F4C5;',
    'Consultation Request Received',
    `Reference: ${consultationNumber}`,
    `
      <p style="font-size:22px;color:#4facfe;font-weight:600;margin:0 0 20px;">Hello ${userName},</p>
      <p style="font-size:16px;line-height:1.6;color:#555;margin-bottom:20px;">
        Thank you for your <strong>${consultationType}</strong> consultation request! Our team will review your request and get in touch to schedule a session.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border-radius:12px;overflow:hidden;margin:20px 0;">
        <tr>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;width:140px;">
            <strong style="color:#555;font-size:13px;">Type</strong>
          </td>
          <td style="padding:14px 20px;border-bottom:1px solid #e9ecef;color:#333;font-size:14px;font-weight:600;">
            ${consultationType}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 20px;">
            <strong style="color:#555;font-size:13px;">Reference</strong>
          </td>
          <td style="padding:14px 20px;color:#333;font-size:14px;font-family:monospace;">
            ${consultationNumber}
          </td>
        </tr>
      </table>

      <div style="background:#e7f3ff;border-left:4px solid #2196F3;padding:16px 20px;border-radius:8px;margin:25px 0;">
        <p style="margin:0;color:#0d47a1;font-size:14px;">
          We'll contact you within <strong>24-48 hours</strong> to schedule your consultation. Keep an eye on your inbox!
        </p>
      </div>
    `
  );
  return sendEmail(email, `Consultation Request Received — ${consultationType}`, html);
}

// =====================================================
// ADMIN NOTIFICATION EMAILS
// =====================================================

export async function notifyAdminContactForm(data) {
  const subject = `New Contact Form: ${data.subject}`;
  const html = emailWrapper(
    'New Contact Form - Admin',
    'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
    '&#x1F4EC;',
    'New Contact Message',
    '',
    `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
        <tr><td style="padding:8px 0;"><strong>From:</strong> ${data.name}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Email:</strong> <a href="mailto:${data.email}">${data.email}</a></td></tr>
        <tr><td style="padding:8px 0;"><strong>Subject:</strong> ${data.subject}</td></tr>
        ${data.ticketId ? `<tr><td style="padding:8px 0;"><strong>Ticket ID:</strong> ${data.ticketId}</td></tr>` : ''}
      </table>
      <div style="background:#f8f9fa;padding:20px;border-radius:8px;border-left:4px solid #11998e;white-space:pre-wrap;font-size:14px;line-height:1.6;">
        ${data.message}
      </div>
      <div style="text-align:center;margin-top:25px;">
        <a href="mailto:${data.email}?subject=Re: ${encodeURIComponent(data.subject)}" style="display:inline-block;background:linear-gradient(135deg,#11998e 0%,#38ef7d 100%);color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;">Reply to ${data.name}</a>
      </div>
    `
  );
  return sendAdminEmail(subject, html, `New Contact: ${data.subject}\nFrom: ${data.name} (${data.email})\n\n${data.message}`);
}

export async function notifyAdminSupportTicket(data) {
  const subject = `New Support Ticket #${data.ticketNumber}: ${data.subject}`;
  const html = emailWrapper(
    'New Support Ticket - Admin',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    '&#x1F3AB;',
    'New Support Ticket',
    '',
    `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
        <tr><td style="padding:8px 0;"><strong>Ticket #:</strong> ${data.ticketNumber}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Subject:</strong> ${data.subject}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Customer:</strong> ${data.userName} (<a href="mailto:${data.userEmail}">${data.userEmail}</a>)</td></tr>
        <tr><td style="padding:8px 0;"><strong>Category:</strong> ${data.category}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Priority:</strong> <span style="color:${data.priority === 'urgent' ? '#dc3545' : data.priority === 'high' ? '#fd7e14' : '#667eea'};font-weight:600;">${data.priority}</span></td></tr>
      </table>
      <div style="text-align:center;margin-top:25px;">
        <a href="https://onelastai.co/admin/support" style="display:inline-block;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;">View in Admin</a>
      </div>
    `
  );
  return sendAdminEmail(subject, html, `Ticket #${data.ticketNumber}: ${data.subject}\nFrom: ${data.userName} (${data.userEmail})\nPriority: ${data.priority}`);
}

export async function notifyAdminConsultation(data) {
  const subject = `New Consultation: ${data.consultationType} — ${data.userName}`;
  const html = emailWrapper(
    'New Consultation - Admin',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    '&#x1F4C5;',
    'New Consultation Request',
    '',
    `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
        <tr><td style="padding:8px 0;"><strong>Type:</strong> ${data.consultationType}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Reference:</strong> ${data.consultationNumber}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Name:</strong> ${data.userName}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Email:</strong> <a href="mailto:${data.userEmail}">${data.userEmail}</a></td></tr>
        ${data.userPhone ? `<tr><td style="padding:8px 0;"><strong>Phone:</strong> ${data.userPhone}</td></tr>` : ''}
      </table>
      <div style="background:#f8f9fa;padding:20px;border-radius:8px;border-left:4px solid #4facfe;white-space:pre-wrap;font-size:14px;line-height:1.6;">
        ${data.projectDescription}
      </div>
      <div style="text-align:center;margin-top:25px;">
        <a href="mailto:${data.userEmail}?subject=Re: ${encodeURIComponent(data.consultationType)} Consultation" style="display:inline-block;background:linear-gradient(135deg,#4facfe 0%,#00f2fe 100%);color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;">Schedule Call</a>
      </div>
    `
  );
  return sendAdminEmail(subject, html, `Consultation: ${data.consultationType}\nFrom: ${data.userName} (${data.userEmail})\n\n${data.projectDescription}`);
}

export async function notifyAdminJobApplication(data) {
  const subject = `New Application: ${data.position} — ${data.applicantName}`;
  const html = emailWrapper(
    'New Job Application - Admin',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    '&#x1F4BC;',
    'New Job Application',
    '',
    `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
        <tr><td style="padding:8px 0;"><strong>Position:</strong> ${data.position}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Application #:</strong> ${data.applicationNumber}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Applicant:</strong> ${data.applicantName}</td></tr>
        <tr><td style="padding:8px 0;"><strong>Email:</strong> <a href="mailto:${data.applicantEmail}">${data.applicantEmail}</a></td></tr>
        ${data.phone ? `<tr><td style="padding:8px 0;"><strong>Phone:</strong> ${data.phone}</td></tr>` : ''}
      </table>
      <div style="text-align:center;margin-top:25px;">
        <a href="mailto:${data.applicantEmail}?subject=Re: Application for ${encodeURIComponent(data.position)}" style="display:inline-block;background:linear-gradient(135deg,#f093fb 0%,#f5576c 100%);color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;">Contact Applicant</a>
      </div>
    `
  );
  return sendAdminEmail(subject, html, `Application: ${data.position}\nFrom: ${data.applicantName} (${data.applicantEmail})`);
}

export async function notifyAdminNewUser(data) {
  const subject = `New User: ${data.name} (${data.email})`;
  const html = emailWrapper(
    'New User - Admin',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    '&#x1F44B;',
    'New User Registered!',
    '',
    `
      <div style="text-align:center;padding:20px 0;">
        <div style="font-size:24px;color:#667eea;font-weight:600;">${data.name}</div>
        <div style="color:#666;margin-top:8px;">${data.email}</div>
        <p style="color:#888;margin-top:16px;font-size:14px;">A new user just joined One Last AI!</p>
      </div>
    `
  );
  return sendAdminEmail(subject, html, `New User: ${data.name} (${data.email})`);
}

// =====================================================
// UTILITY: Parse User-Agent for login alerts
// =====================================================

export function parseLoginDetails(req) {
  const ua = req.get('User-Agent') || '';
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
             req.headers['x-real-ip'] ||
             req.socket?.remoteAddress || 'Unknown';

  // Parse browser
  let browser = 'Unknown';
  if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Opera') || ua.includes('OPR')) browser = 'Opera';

  // Parse OS
  let os = 'Unknown';
  if (ua.includes('Windows NT 10')) os = 'Windows 10/11';
  else if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iOS') || ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  // Parse device
  let device = 'Desktop';
  if (ua.includes('Mobile') || ua.includes('Android') || ua.includes('iPhone')) device = 'Mobile';
  else if (ua.includes('Tablet') || ua.includes('iPad')) device = 'Tablet';

  return {
    ip,
    browser,
    os,
    device,
    location: 'N/A',
    time: new Date().toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    }),
  };
}

// Keep backward compatibility for legacy template callers
export function getWelcomeEmailTemplate(name) {
  return emailWrapper(
    'Welcome to One Last AI',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    '&#x1F916;',
    'Welcome to One Last AI!',
    'Your journey into the future of AI begins now',
    `<p style="font-size:22px;color:#667eea;font-weight:600;margin:0 0 20px;">Hello ${name}!</p>
     <p style="font-size:16px;line-height:1.6;color:#555;">Welcome aboard! Start exploring at <a href="https://onelastai.co/dashboard" style="color:#667eea;">onelastai.co/dashboard</a></p>`
  );
}

export function getPasswordResetEmailTemplate(name, resetUrl) {
  return emailWrapper(
    'Reset Your Password - One Last AI',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    '&#x1F510;',
    'Password Reset Request',
    '',
    `<p style="font-size:22px;color:#f5576c;font-weight:600;margin:0 0 20px;">Hello ${name}!</p>
     <p style="font-size:16px;line-height:1.6;color:#555;">Click below to reset your password:</p>
     <div style="text-align:center;margin:30px 0;">
       <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#f093fb 0%,#f5576c 100%);color:#fff;text-decoration:none;padding:16px 40px;border-radius:8px;font-weight:600;font-size:16px;">Reset Password</a>
     </div>
     <p style="font-size:13px;color:#999;word-break:break-all;">URL: ${resetUrl}</p>`
  );
}
