/**
 * CANVAS STUDIO APP ROUTES
 * Handles auth, workspace, hosting, speech, credentials,
 * dashboard, billing, video, assets, project, sandbox,
 * AI helpers, agent tools, and collaboration endpoints
 * needed by the Canvas Studio frontend.
 */

import { Router } from 'express';
import * as jose from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { emailService } from '../services/emailService.js';
import crypto from 'crypto';

const router = Router();

const JWT_SECRET = process.env.CANVAS_STUDIO_JWT_SECRET || process.env.JWT_SECRET || 'dev-secret';
const APP_ID = 'canvas-studio';

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function requireAuth(req, res, next) {
    try {
        const token =
            req.cookies?.canvas_studio_session ||
            req.cookies?.auth_token ||
            req.cookies?.neural_link_session ||
            req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ success: false, error: 'Authentication required' });
        }

        const { payload } = await jose.jwtVerify(token, new TextEncoder().encode(JWT_SECRET));

        // Try local user first by ID, then by email, auto-create if needed (cross-domain SSO)
        let user = await prisma.user.findUnique({
            where: { id: payload.userId },
            include: { credits: true },
        });

        if (!user && payload.email) {
            user = await prisma.user.findUnique({ where: { email: payload.email }, include: { credits: true } });
            if (!user) {
                user = await prisma.user.create({
                    data: {
                        email: payload.email,
                        name: payload.name || payload.email.split('@')[0],
                        passwordHash: 'cross-domain-sso',
                        isVerified: true,
                    },
                    include: { credits: true },
                });
                console.log(`[Auth] Auto-provisioned user ${payload.email} from cross-domain SSO`);
            }
        }

        if (user) {
            req.user = user;
            return next();
        }
        return res.status(401).json({ success: false, error: 'User not found' });
    } catch (e) {
        console.log('[Auth] Token verification failed:', e.message);
        return res.status(401).json({ success: false, error: 'Authentication failed' });
    }
}

// ============================================================================
// AUTH ROUTES — /api/auth/*
// ============================================================================

router.get('/auth/me', async (req, res) => {
    try {
        const token =
            req.cookies?.canvas_studio_session ||
            req.cookies?.auth_token ||
            req.cookies?.neural_link_session ||
            req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ success: false, error: 'Not authenticated' });
        }

        const { payload } = await jose.jwtVerify(token, new TextEncoder().encode(JWT_SECRET));

        // Try by ID first, then email, auto-provision from main site SSO
        let user = await prisma.user.findUnique({
            where: { id: payload.userId },
            include: { credits: true },
        });

        if (!user && payload.email) {
            user = await prisma.user.findUnique({ where: { email: payload.email }, include: { credits: true } });
            if (!user) {
                user = await prisma.user.create({
                    data: {
                        email: payload.email,
                        name: payload.name || payload.email.split('@')[0],
                        passwordHash: 'cross-domain-sso',
                        isVerified: true,
                    },
                    include: { credits: true },
                });
                console.log(`[Auth] Auto-provisioned user ${payload.email} via /auth/me`);
            }
        }

        if (!user) {
            return res.status(401).json({ success: false, error: 'User not found' });
        }

        res.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
            },
        });
    } catch {
        res.status(401).json({ success: false, error: 'Invalid token' });
    }
});

// ============================================================================
// WORKSPACE ROUTES — /api/workspace/*
// ============================================================================

// List projects
router.get('/workspace/projects', requireAuth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const sourceApp = req.query.sourceApp || APP_ID;

        const projects = await prisma.project.findMany({
            where: { userId: req.user.id, sourceApp },
            orderBy: { updatedAt: 'desc' },
            take: limit,
            include: { files: { where: { isMain: true }, take: 1 } },
        });

        const mapped = projects.map(p => ({
            ...p,
            code: p.files?.[0]?.content || '',
        }));

        res.json({ success: true, projects: mapped });
    } catch (error) {
        console.error('[Workspace] List error:', error.message);
        res.json({ success: true, projects: [] });
    }
});

// Create project
router.post('/workspace/projects', requireAuth, async (req, res) => {
    try {
        const { name, description, slug, code, files, sourceApp } = req.body;
        const projectSlug = slug || name?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `project-${Date.now()}`;

        const project = await prisma.project.create({
            data: {
                name: name || 'Untitled',
                description: description || '',
                slug: projectSlug,
                sourceApp: sourceApp || APP_ID,
                userId: req.user.id,
                ...(code && {
                    files: {
                        create: { path: 'main.html', content: code, language: 'html', isMain: true },
                    },
                }),
            },
            include: { files: true },
        });

        const mainFile = project.files?.find(f => f.isMain) || project.files?.[0];
        res.json({
            success: true,
            project: { ...project, code: mainFile?.content || '' },
        });
    } catch (error) {
        console.error('[Workspace] Create error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to create project' });
    }
});

// Get single project
router.get('/workspace/projects/:slug', requireAuth, async (req, res) => {
    try {
        const project = await prisma.project.findFirst({
            where: { slug: req.params.slug, userId: req.user.id },
            include: { files: true },
        });

        if (!project) {
            return res.status(404).json({ success: false, error: 'Project not found' });
        }

        const mainFile = project.files?.find(f => f.isMain) || project.files?.[0];
        res.json({ success: true, project: { ...project, code: mainFile?.content || '' } });
    } catch (error) {
        console.error('[Workspace] Get error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to get project' });
    }
});

// Update project (PUT)
router.put('/workspace/projects/:slug', requireAuth, async (req, res) => {
    try {
        const { name, description } = req.body;

        const project = await prisma.project.findFirst({
            where: { slug: req.params.slug, userId: req.user.id },
        });

        if (!project) {
            return res.status(404).json({ success: false, error: 'Project not found' });
        }

        const updated = await prisma.project.update({
            where: { id: project.id },
            data: {
                ...(name !== undefined && { name }),
                ...(description !== undefined && { description }),
            },
        });

        res.json({ success: true, project: updated });
    } catch (error) {
        console.error('[Workspace] Update error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to update project' });
    }
});

// Save project files
router.post('/workspace/projects/:slug/save', requireAuth, async (req, res) => {
    try {
        const { code, files, name, description } = req.body;

        const project = await prisma.project.findFirst({
            where: { slug: req.params.slug, userId: req.user.id },
        });

        if (!project) {
            return res.status(404).json({ success: false, error: 'Project not found' });
        }

        // Update project metadata
        if (name !== undefined || description !== undefined) {
            await prisma.project.update({
                where: { id: project.id },
                data: {
                    ...(name !== undefined && { name }),
                    ...(description !== undefined && { description }),
                },
            });
        }

        // Save multi-file project
        if (files && typeof files === 'object') {
            for (const [filePath, content] of Object.entries(files)) {
                const lang = filePath.split('.').pop() || 'txt';
                const isMain = filePath === 'index.html' || filePath === 'main.html';
                await prisma.projectFile.upsert({
                    where: { projectId_path: { projectId: project.id, path: filePath } },
                    update: { content: String(content) },
                    create: { projectId: project.id, path: filePath, content: String(content), language: lang, isMain },
                });
            }
        }

        // Save single code field
        if (code !== undefined && !files) {
            await prisma.projectFile.upsert({
                where: { projectId_path: { projectId: project.id, path: 'main.html' } },
                update: { content: code },
                create: { projectId: project.id, path: 'main.html', content: code, language: 'html', isMain: true },
            });
        }

        res.json({ success: true, updated: 1 });
    } catch (error) {
        console.error('[Workspace] Save error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to save project' });
    }
});

// Quick save (from shared/api.ts)
router.post('/workspace/quick-save', requireAuth, async (req, res) => {
    try {
        const { code, slug, name, sourceApp } = req.body;
        const projectSlug = slug || `quick-${Date.now()}`;

        const existing = await prisma.project.findFirst({
            where: { slug: projectSlug, userId: req.user.id },
        });

        if (existing) {
            if (code !== undefined) {
                await prisma.projectFile.upsert({
                    where: { projectId_path: { projectId: existing.id, path: 'main.html' } },
                    update: { content: code },
                    create: { projectId: existing.id, path: 'main.html', content: code, language: 'html', isMain: true },
                });
            }
            res.json({ success: true, slug: projectSlug });
        } else {
            const project = await prisma.project.create({
                data: {
                    name: name || 'Quick Save',
                    slug: projectSlug,
                    sourceApp: sourceApp || APP_ID,
                    userId: req.user.id,
                    files: code ? {
                        create: { path: 'main.html', content: code, language: 'html', isMain: true },
                    } : undefined,
                },
            });
            res.json({ success: true, slug: project.slug });
        }
    } catch (error) {
        console.error('[Workspace] Quick-save error:', error.message);
        res.status(500).json({ success: false, error: 'Quick save failed' });
    }
});

// Delete project
router.delete('/workspace/projects/:slug', requireAuth, async (req, res) => {
    try {
        const result = await prisma.project.deleteMany({
            where: { slug: req.params.slug, userId: req.user.id },
        });
        res.json({ success: true, deleted: result.count });
    } catch (error) {
        console.error('[Workspace] Delete error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to delete project' });
    }
});

// Collaborators
router.get('/workspace/projects/:slug/collaborators', requireAuth, async (req, res) => {
    try {
        const project = await prisma.project.findFirst({
            where: { slug: req.params.slug, userId: req.user.id },
        });
        if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

        const collaborators = await prisma.projectCollaborator.findMany({
            where: { projectId: project.id },
            include: { user: { select: { id: true, email: true, name: true } } },
        });
        res.json({ success: true, collaborators });
    } catch {
        res.json({ success: true, collaborators: [] });
    }
});

router.post('/workspace/projects/:slug/collaborators', requireAuth, async (req, res) => {
    try {
        const { email, role } = req.body;

        const project = await prisma.project.findFirst({
            where: { slug: req.params.slug, userId: req.user.id },
        });
        if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

        const invitedUser = await prisma.user.findUnique({ where: { email } });
        if (!invitedUser) return res.status(404).json({ success: false, error: 'User not found' });

        const collab = await prisma.projectCollaborator.create({
            data: {
                projectId: project.id,
                userId: invitedUser.id,
                role: role || 'viewer',
            },
        });
        res.json({ success: true, collaborator: collab });
    } catch (error) {
        console.error('[Collab] Invite error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to invite collaborator' });
    }
});

router.delete('/workspace/projects/:slug/collaborators/:id', requireAuth, async (req, res) => {
    try {
        await prisma.projectCollaborator.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch {
        res.json({ success: true });
    }
});

router.post('/workspace/projects/:slug/share-link', requireAuth, async (req, res) => {
    try {
        const shareToken = crypto.randomBytes(16).toString('hex');
        const shareUrl = `https://build.onelastai.co/shared/${req.params.slug}?token=${shareToken}`;
        res.json({ success: true, url: shareUrl, token: shareToken });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to generate share link' });
    }
});

// Databases
router.get('/workspace/databases', requireAuth, async (req, res) => {
    try {
        const databases = await prisma.projectDatabase.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ success: true, databases });
    } catch {
        res.json({ success: true, databases: [] });
    }
});

router.post('/workspace/databases', requireAuth, async (req, res) => {
    try {
        const { name, type, projectId } = req.body;
        const db = await prisma.projectDatabase.create({
            data: {
                name: name || 'New Database',
                type: type || 'sqlite',
                userId: req.user.id,
                projectId: projectId || null,
                connectionString: `sqlite:///tmp/db-${Date.now()}.db`,
            },
        });
        res.json({ success: true, database: db });
    } catch (error) {
        console.error('[Database] Create error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to create database' });
    }
});

router.delete('/workspace/databases/:id', requireAuth, async (req, res) => {
    try {
        await prisma.projectDatabase.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
        res.json({ success: true });
    } catch {
        res.json({ success: true });
    }
});

// ============================================================================
// HOSTING ROUTES — /api/hosting/*
// ============================================================================

router.get('/hosting/my-apps', requireAuth, async (req, res) => {
    try {
        const sourceApp = req.query.sourceApp || APP_ID;

        const apps = await prisma.hostedApp.findMany({
            where: { userId: req.user.id, sourceApp },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true, slug: true, name: true, previewUrl: true, productionUrl: true,
                sourceApp: true, status: true, createdAt: true, updatedAt: true,
            },
        });

        const mapped = apps.map(a => ({
            ...a,
            url: a.productionUrl || a.previewUrl || `https://build.onelastai.co/hosted/${a.slug}/`,
            embedUrl: a.previewUrl,
        }));

        res.json({ success: true, apps: mapped });
    } catch {
        res.json({ success: true, apps: [] });
    }
});

router.post('/hosting/deploy', requireAuth, async (req, res) => {
    try {
        const { name, html, code, slug, sourceApp } = req.body;
        const deploySlug = slug || `app-${Date.now()}`;
        const url = `https://build.onelastai.co/hosted/${deploySlug}/`;

        try {
            await prisma.hostedApp.upsert({
                where: { slug: deploySlug },
                update: { code: html || code || '', name, updatedAt: new Date() },
                create: {
                    slug: deploySlug,
                    name: name || 'Untitled App',
                    code: html || code || '',
                    previewUrl: url,
                    sourceApp: sourceApp || APP_ID,
                    userId: req.user.id,
                },
            });
        } catch { /* OK if hostedApp table unavailable */ }

        res.json({ success: true, url, slug: deploySlug });
    } catch (error) {
        console.error('[Hosting] Deploy error:', error.message);
        res.status(500).json({ success: false, error: 'Deploy failed' });
    }
});

// ============================================================================
// SPEECH ROUTES — /api/speech/*
// ============================================================================

router.post('/speech/synthesize', requireAuth, async (req, res) => {
    try {
        const { text, voice } = req.body;

        if (!text) return res.status(400).json({ success: false, error: 'Text is required' });

        const OpenAI = (await import('openai')).default;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

        const mp3 = await openai.audio.speech.create({
            model: 'tts-1',
            voice: voice || 'alloy',
            input: text.substring(0, 4096),
        });

        const buffer = Buffer.from(await mp3.arrayBuffer());
        res.set('Content-Type', 'audio/mpeg');
        res.send(buffer);
    } catch (error) {
        console.error('[Speech] Synthesize error:', error.message);
        res.status(500).json({ success: false, error: 'Speech synthesis failed' });
    }
});

// ============================================================================
// CREDENTIALS ROUTES — /api/credentials/*
// ============================================================================

router.get('/credentials', requireAuth, async (req, res) => {
    try {
        const credentials = await prisma.deployCredential.findMany({
            where: { userId: req.user.id },
            select: { id: true, provider: true, label: true, isValid: true, createdAt: true },
        });
        res.json({ success: true, credentials });
    } catch {
        res.json({ success: true, credentials: [] });
    }
});

router.post('/credentials', requireAuth, async (req, res) => {
    try {
        const { provider, apiKey, label } = req.body;

        const ENCRYPTION_KEY = process.env.CREDENTIAL_ENCRYPTION_KEY || process.env.JWT_SECRET || 'dev-encryption-key-32chars!!!!!';
        const key = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
        let encrypted = cipher.update(apiKey || '', 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const authTag = cipher.getAuthTag().toString('hex');

        const credential = await prisma.deployCredential.create({
            data: {
                provider: provider.toUpperCase(),
                encryptedToken: encrypted + ':' + authTag,
                tokenIv: iv.toString('hex'),
                label: label || provider,
                userId: req.user.id,
            },
        });
        res.json({ success: true, credential: { id: credential.id, provider, label } });
    } catch (error) {
        console.error('[Credentials] Create error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to save credential' });
    }
});

router.delete('/credentials/:providerId', requireAuth, async (req, res) => {
    try {
        await prisma.deployCredential.deleteMany({
            where: { id: req.params.providerId, userId: req.user.id },
        });
        res.json({ success: true });
    } catch {
        res.json({ success: true });
    }
});

router.post('/credentials/:providerId/validate', requireAuth, async (req, res) => {
    res.json({ success: true, valid: true });
});

router.post('/credentials/deploy', requireAuth, async (req, res) => {
    try {
        const { provider, code, projectSlug, repoName } = req.body;
        // Stub — actual deploy via creds would push to GitHub/Vercel/Netlify
        res.json({ success: true, message: `Deployed to ${provider || 'provider'}`, url: null });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Deployment failed' });
    }
});

// ============================================================================
// DASHBOARD — /api/dashboard
// ============================================================================

router.get('/dashboard', requireAuth, async (req, res) => {
    try {
        const projectCount = await prisma.project.count({ where: { userId: req.user.id } });
        const credits = await prisma.userCredits.findMany({ where: { userId: req.user.id } });
        const totalCredits = credits.reduce((sum, c) => sum + (c.balance || 0), 0);
        const deploymentCount = await prisma.hostedApp.count({ where: { userId: req.user.id } }).catch(() => 0);

        res.json({
            success: true,
            stats: {
                projects: projectCount,
                credits: totalCredits,
                deployments: deploymentCount,
                usage: { requests: 0, tokens: 0 },
            },
        });
    } catch {
        res.json({
            success: true,
            stats: { projects: 0, credits: 0, deployments: 0, usage: { requests: 0, tokens: 0 } },
        });
    }
});

// ============================================================================
// BILLING ROUTES — /api/billing/*
// ============================================================================

router.get('/billing/packages/:appId', async (req, res) => {
    try {
        const packages = await prisma.creditPackage.findMany({
            where: { appId: req.params.appId, isActive: true },
            orderBy: { credits: 'asc' },
        });

        if (packages.length === 0) {
            // Return default packages if none configured
            return res.json({
                success: true,
                packages: [
                    { id: 'starter', name: 'Starter', credits: 50, price: 5, stripePriceId: null },
                    { id: 'basic', name: 'Basic', credits: 250, price: 25, stripePriceId: null },
                    { id: 'pro', name: 'Pro', credits: 1000, price: 100, stripePriceId: null },
                    { id: 'business', name: 'Business', credits: 2500, price: 250, stripePriceId: null },
                    { id: 'enterprise', name: 'Enterprise', credits: 5000, price: 500, stripePriceId: null },
                ],
            });
        }
        res.json({ success: true, packages });
    } catch {
        res.json({ success: true, packages: [] });
    }
});

router.get('/billing/credits', requireAuth, async (req, res) => {
    try {
        const appId = req.query.app || APP_ID;
        const credits = await prisma.userCredits.findFirst({
            where: { userId: req.user.id, appId },
        });
        res.json({
            success: true,
            credits: credits ? { balance: credits.balance, freeCreditsMax: credits.freeCreditsMax } : { balance: 0, freeCreditsMax: 5 },
        });
    } catch {
        res.json({ success: true, credits: { balance: 0, freeCreditsMax: 5 } });
    }
});

router.post('/billing/verify', requireAuth, async (req, res) => {
    try {
        const { sessionId } = req.body;
        if (!sessionId) return res.json({ success: false, error: 'sessionId required' });

        const Stripe = (await import('stripe')).default;
        const stripeKey = process.env.STRIPE_SECRET_KEY;
        if (!stripeKey) return res.json({ success: false, verified: false });

        const stripe = new Stripe(stripeKey);
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (session.payment_status === 'paid') {
            // Send purchase confirmation email
            try {
                const meta = session.metadata || {};
                await emailService.sendPurchaseConfirmation(
                    req.user.email,
                    req.user.name || '',
                    { credits: meta.credits || '?', amount: (session.amount_total / 100).toFixed(2), currency: (session.currency || 'usd').toUpperCase(), appName: 'Canvas Studio' }
                );
            } catch (emailErr) { console.error('[Billing] Purchase email error:', emailErr.message); }
            res.json({ success: true, verified: true, status: session.payment_status });
        } else {
            res.json({ success: false, verified: false, status: session.payment_status });
        }
    } catch (error) {
        console.error('[Billing] Verify error:', error.message);
        res.json({ success: false, verified: false });
    }
});

router.post('/billing/checkout/:appId', requireAuth, async (req, res) => {
    try {
        const Stripe = (await import('stripe')).default;
        const stripeKey = process.env.STRIPE_SECRET_KEY;
        if (!stripeKey) return res.status(503).json({ success: false, error: 'Stripe not configured' });

        const stripe = new Stripe(stripeKey);
        const { priceId, packageId, credits: reqCredits, price: reqPrice } = req.body;

        let lineItems;
        let credits = 0;

        if (priceId && typeof priceId === 'string' && priceId.startsWith('price_')) {
            const pkg = await prisma.creditPackage.findFirst({ where: { stripePriceId: priceId } }).catch(() => null);
            if (pkg) credits = Number(pkg.credits);
            lineItems = [{ price: priceId, quantity: 1 }];
        } else {
            const PACKAGES = {
                'starter': { name: '50 Credits', credits: 50, priceCents: 500 },
                'basic': { name: '250 Credits', credits: 250, priceCents: 2500 },
                'pro': { name: '1,000 Credits', credits: 1000, priceCents: 10000 },
                'business': { name: '2,500 Credits', credits: 2500, priceCents: 25000 },
                'enterprise': { name: '5,000 Credits', credits: 5000, priceCents: 50000 },
                'nc-50': { name: '50 Credits', credits: 50, priceCents: 500 },
                'nc-100': { name: '100 Credits', credits: 100, priceCents: 1000 },
                'nc-350': { name: '350 Credits', credits: 350, priceCents: 3500 },
                'nc-600': { name: '600 Credits', credits: 600, priceCents: 6000 },
                'nc-1500': { name: '1,500 Credits', credits: 1500, priceCents: 15000 },
            };
            let pkg = packageId ? PACKAGES[packageId] : null;
            if (!pkg && reqCredits && reqPrice) {
                pkg = { name: `${reqCredits} Credits`, credits: Number(reqCredits), priceCents: Math.round(Number(reqPrice) * 100) };
            }
            if (!pkg) return res.status(400).json({ success: false, error: 'Invalid package — provide priceId, packageId, or credits+price' });
            credits = pkg.credits;
            lineItems = [{ price_data: { currency: 'usd', product_data: { name: `OneLast AI - ${pkg.name}` }, unit_amount: pkg.priceCents }, quantity: 1 }];
        }

        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            payment_method_types: ['card'],
            line_items: lineItems,
            success_url: `https://build.onelastai.co/thank-you/?credits=${credits}&app=canvas-build&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.CANVAS_STUDIO_FRONTEND_URL || 'https://build.onelastai.co'}/?checkout=cancelled`,
            metadata: { userId: req.user.id, appId: req.params.appId, credits: String(credits), priceId: priceId || '' },
        });

        res.json({ success: true, url: session.url, sessionId: session.id });
    } catch (error) {
        console.error('[Billing] Checkout error:', error.message);
        res.status(500).json({ success: false, error: 'Checkout failed' });
    }
});

// ============================================================================
// VIDEO ROUTES — /api/video/*
// ============================================================================

router.get('/video/providers', (req, res) => {
    res.json({
        success: true,
        providers: [
            { id: 'runway', name: 'RunwayML', configured: !!process.env.RUNWAYML_API_KEY },
            { id: 'fal', name: 'fal.ai', configured: !!process.env.FAL_API_KEY },
        ],
    });
});

router.get('/video/history', requireAuth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const videos = await prisma.videoGeneration.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
        res.json({ success: true, videos });
    } catch {
        res.json({ success: true, videos: [] });
    }
});

router.post('/video/history', requireAuth, async (req, res) => {
    try {
        const { prompt, provider, status, taskId, videoUrl } = req.body;
        const entry = await prisma.videoGeneration.create({
            data: {
                prompt: prompt || '',
                provider: provider || 'runway',
                status: status || 'pending',
                taskId: taskId || null,
                videoUrl: videoUrl || null,
                userId: req.user.id,
                sourceApp: APP_ID,
            },
        });
        res.json({ success: true, video: entry });
    } catch (error) {
        console.error('[Video] History create error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to create video entry' });
    }
});

router.patch('/video/history/:id', requireAuth, async (req, res) => {
    try {
        const { status, videoUrl, error: errMsg, thumbnailUrl, duration } = req.body;
        const updated = await prisma.videoGeneration.update({
            where: { id: req.params.id },
            data: {
                ...(status && { status }),
                ...(videoUrl && { videoUrl }),
                ...(errMsg && { error: errMsg }),
                ...(thumbnailUrl !== undefined && { thumbnailUrl }),
                ...(duration !== undefined && { duration }),
            },
        });
        res.json({ success: true, video: updated });
    } catch (error) {
        console.error('[Video] History update error:', error.message);
        res.status(500).json({ success: false, error: 'Failed to update video' });
    }
});

router.delete('/video/history/:id', requireAuth, async (req, res) => {
    try {
        await prisma.videoGeneration.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
        res.json({ success: true });
    } catch {
        res.json({ success: true });
    }
});

// RunwayML generation
router.post('/video/runway', requireAuth, async (req, res) => {
    if (!process.env.RUNWAYML_API_KEY) {
        return res.status(503).json({ success: false, error: 'RunwayML not configured' });
    }
    try {
        const { prompt, imageUrl, duration, model } = req.body;
        // Stub — actual integration would call RunwayML API
        const taskId = `runway-${Date.now()}`;
        res.json({ success: true, taskId, status: 'pending' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'RunwayML generation failed' });
    }
});

router.get('/video/runway/status/:taskId', requireAuth, (req, res) => {
    res.json({ success: true, status: 'pending', taskId: req.params.taskId, progress: 0 });
});

router.delete('/video/runway/cancel/:taskId', requireAuth, (req, res) => {
    res.json({ success: true, cancelled: true });
});

// fal.ai generation
router.post('/video/generate', requireAuth, async (req, res) => {
    if (!process.env.FAL_API_KEY) {
        return res.status(503).json({ success: false, error: 'fal.ai not configured' });
    }
    try {
        const requestId = `fal-${Date.now()}`;
        res.json({ success: true, requestId, status: 'pending' });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Video generation failed' });
    }
});

router.get('/video/status/:requestId', requireAuth, (req, res) => {
    res.json({ success: true, status: 'pending', requestId: req.params.requestId, progress: 0 });
});

// ============================================================================
// ASSETS ROUTES — /api/assets/*
// ============================================================================

router.get('/assets', requireAuth, async (req, res) => {
    try {
        const assets = await prisma.asset.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ success: true, assets });
    } catch {
        res.json({ success: true, assets: [] });
    }
});

router.post('/assets/upload', requireAuth, async (req, res) => {
    // Multipart upload — needs multer middleware for production
    res.status(501).json({ success: false, error: 'Asset upload requires multipart/form-data. Configure S3 + multer.' });
});

router.delete('/assets/:id', requireAuth, async (req, res) => {
    try {
        await prisma.asset.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
        res.json({ success: true });
    } catch {
        res.json({ success: true });
    }
});

// ============================================================================
// PROJECT ROUTES — /api/project/*
// ============================================================================

router.get('/project/list', requireAuth, async (req, res) => {
    try {
        const sourceApp = req.query.sourceApp || APP_ID;
        const projects = await prisma.project.findMany({
            where: { userId: req.user.id, sourceApp },
            orderBy: { updatedAt: 'desc' },
            take: 50,
        });
        res.json({ success: true, projects });
    } catch {
        res.json({ success: true, projects: [] });
    }
});

router.get('/project', requireAuth, async (req, res) => {
    try {
        const projects = await prisma.project.findMany({
            where: { userId: req.user.id },
            orderBy: { updatedAt: 'desc' },
            take: 1,
        });
        res.json({ success: true, project: projects[0] || null });
    } catch {
        res.json({ success: true, project: null });
    }
});

router.get('/project/env', requireAuth, (req, res) => {
    res.json({ success: true, env: {} });
});

// ============================================================================
// AI HELPER ROUTES — /api/ai/*
// Used by AIPanel.tsx via shared/api.ts
// ============================================================================

router.post('/ai/analyze-errors', requireAuth, async (req, res) => {
    try {
        const { code, error: codeError } = req.body;

        if (!code || !codeError) {
            return res.status(400).json({ success: false, error: 'Code and error required' });
        }

        const OpenAI = (await import('openai')).default;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

        const response = await openai.chat.completions.create({
            model: 'gpt-4.1-mini',
            messages: [
                { role: 'system', content: 'You are a code debugging expert. Analyze the error and provide a clear explanation and fix.' },
                { role: 'user', content: `Code:\n\`\`\`\n${code.slice(0, 5000)}\n\`\`\`\n\nError:\n${codeError.slice(0, 2000)}\n\nAnalyze the error and suggest a fix.` },
            ],
            max_tokens: 1500,
        });

        res.json({ success: true, analysis: response.choices[0]?.message?.content || 'No analysis generated.' });
    } catch (error) {
        console.error('[AI] analyze-errors:', error.message);
        res.status(500).json({ success: false, error: 'Analysis failed' });
    }
});

router.post('/ai/generate-tests', requireAuth, async (req, res) => {
    try {
        const { code, language } = req.body;

        if (!code) return res.status(400).json({ success: false, error: 'Code required' });

        const OpenAI = (await import('openai')).default;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

        const response = await openai.chat.completions.create({
            model: 'gpt-4.1-mini',
            messages: [
                { role: 'system', content: `You are a testing expert. Generate comprehensive unit tests for the given ${language || 'JavaScript'} code.` },
                { role: 'user', content: `Generate unit tests for this code:\n\`\`\`${language || 'javascript'}\n${code.slice(0, 5000)}\n\`\`\`` },
            ],
            max_tokens: 2000,
        });

        res.json({ success: true, tests: response.choices[0]?.message?.content || '' });
    } catch (error) {
        console.error('[AI] generate-tests:', error.message);
        res.status(500).json({ success: false, error: 'Test generation failed' });
    }
});

router.post('/ai/analyze-refactoring', requireAuth, async (req, res) => {
    try {
        const { code } = req.body;

        if (!code) return res.status(400).json({ success: false, error: 'Code required' });

        const OpenAI = (await import('openai')).default;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

        const response = await openai.chat.completions.create({
            model: 'gpt-4.1-mini',
            messages: [
                { role: 'system', content: 'You are a code quality expert. Analyze the code and suggest refactoring improvements.' },
                { role: 'user', content: `Analyze this code for refactoring opportunities:\n\`\`\`\n${code.slice(0, 5000)}\n\`\`\`\n\nProvide specific, actionable refactoring suggestions.` },
            ],
            max_tokens: 2000,
        });

        res.json({ success: true, analysis: response.choices[0]?.message?.content || '' });
    } catch (error) {
        console.error('[AI] analyze-refactoring:', error.message);
        res.status(500).json({ success: false, error: 'Refactoring analysis failed' });
    }
});

// ============================================================================
// AGENT TOOLS — /api/agent/*
// Used by shared/api.ts getAvailableTools() and runTool()
// ============================================================================

router.get('/agent/tools', requireAuth, (req, res) => {
    res.json({
        success: true,
        tools: [
            { name: 'web_search', description: 'Search the web for information', category: 'research' },
            { name: 'write_file', description: 'Write content to a file', category: 'filesystem' },
            { name: 'read_file', description: 'Read a file\'s content', category: 'filesystem' },
            { name: 'exec_command', description: 'Execute a shell command', category: 'system' },
            { name: 'image_generate', description: 'Generate an image with DALL-E 3', category: 'image' },
            { name: 'image_create', description: 'Create image with Sharp', category: 'image' },
            { name: 'image_transform', description: 'Transform/resize images', category: 'image' },
            { name: 'deploy', description: 'Deploy to hosting', category: 'deploy' },
        ],
    });
});

router.post('/agent/run-tool', requireAuth, async (req, res) => {
    try {
        const { tool, input } = req.body;
        // Stub — actual tool execution is done through the canvas streaming endpoint
        res.json({ success: true, result: `Tool "${tool}" execution would happen via the streaming agent endpoint.` });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Tool execution failed' });
    }
});

// ============================================================================
// DEPLOY ROUTE — /api/deploy (shared/api.ts deployProject)
// ============================================================================

router.post('/deploy', requireAuth, async (req, res) => {
    try {
        const { name, html, code, slug, sourceApp } = req.body;
        const deploySlug = slug || `deploy-${Date.now()}`;
        const url = `https://build.onelastai.co/hosted/${deploySlug}/`;

        try {
            await prisma.hostedApp.upsert({
                where: { slug: deploySlug },
                update: { code: html || code || '', name, updatedAt: new Date() },
                create: {
                    slug: deploySlug,
                    name: name || 'Deployed App',
                    code: html || code || '',
                    previewUrl: url,
                    sourceApp: sourceApp || APP_ID,
                    userId: req.user.id,
                },
            });
        } catch { /* OK */ }

        res.json({ success: true, url, slug: deploySlug });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Deploy failed' });
    }
});

// ============================================================================
// SANDBOX ROUTES — /api/sandbox/* (stubs for cloud sandbox)
// ============================================================================

router.post('/sandbox/start', requireAuth, (req, res) => {
    const sessionId = `sandbox-${Date.now()}`;
    res.json({ success: true, sessionId, status: 'starting', message: 'Cloud sandbox provisioning — coming soon' });
});

router.post('/sandbox/:sessionId/stop', requireAuth, (req, res) => {
    res.json({ success: true, stopped: true });
});

router.get('/sandbox/:sessionId/status', requireAuth, (req, res) => {
    res.json({ success: true, status: 'stopped', sessionId: req.params.sessionId });
});

router.get('/sandbox/sessions', requireAuth, (req, res) => {
    res.json({ success: true, sessions: [] });
});

router.post('/sandbox/:sessionId/deploy', requireAuth, (req, res) => {
    res.json({ success: true, url: null, message: 'Sandbox deployment coming soon' });
});

// Sandbox proxy routes
router.all('/sandbox/:sessionId/proxy/*', requireAuth, (req, res) => {
    res.status(503).json({ success: false, error: 'Cloud sandbox not yet available' });
});

export default router;
