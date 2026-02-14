# Canvas-App Backend/Lib Usage – Quick Reference

## ✅ USED by Canvas-App (Via HTTP Routes)

| Backend/Lib File | Used By Canvas-App | Route |
|---|---|---|
| **prisma.js** | ✅ YES | Build, Video, Editor saves → `/api/canvas/*` |
| **cache.js** | ✅ YES | ALL routes (rate limiting, session state) |
| **validation-utils.js** | ✅ YES | Build, Terminal, Video, Editor → input validation |
| **auth-middleware.js** | ✅ YES | ALL routes (automatic requireAuth) |
| **tracking-middleware.js** | ✅ YES | ALL routes (automatic event tracking) |
| **analytics-tracker.js** | ✅ YES | Build, Terminal, Video, Editor → event logging |
| **canvas-tool-definitions.js** | ✅ YES | Agent stream → tool schemas |
| **canvas-tool-executor.js** | ✅ YES | Agent stream → execute tools |
| **image-processing-service.js** | ✅ YES | Video upload → thumbnails |
| **video-processing-service.js** | ✅ YES | Video upload/export → encoding |
| **agent-tools-service.js** | ✅ YES | Agent stream → tool registry |
| **agent-memory-service.js** | ✅ YES | Agent stream → conversation context |
| **agent-intelligence-service.js** | ✅ YES | Agent stream → reasoning |
| **ai-canvas-provider.js** | ✅ YES | Agent stream → LLM calls (Claude/GPT) |

---

## 🔴 NOT USED by Canvas-App

| Backend/Lib File | Why Not Used |
|---|---|
| **agent-strict-prompts.js** | Server-side only |
| **multimodal-ai-service.js** | Server-side AI only |
| **personality-integration.js** | Server-side agent config |
| **azure-vision-service.js** | Server-side image analysis |
| **web-dev-tools-service.js** | Server-side dev utilities |
| **web-frontend-service.js** | Server-side build system |
| **stripe.js** | Billing routes only (not canvas) |
| **db.js** | Internal DB helper (prisma used instead) |
| **tool-definitions.js** | Not canvas-specific |
| **validation.js** | Legacy (validation-utils used) |
| **archive-processing-service.js** | Unused |

---

## Summary

| Category | Count | Used |
|---|---|---|
| **Total backend/lib files** | 28 | - |
| **Used by canvas-app** | 14 | ✅ |
| **Not used** | 11 | 🔴 |
| **Unclear/legacy** | 3 | ? |

**Key Point**: Canvas-app accesses backend/lib ONLY via HTTP routes, NEVER direct imports.

Canvas-app routes always use:
- `auth-middleware.js` (requireAuth)
- `cache.js` (rate limiting)
- `tracking-middleware.js` (auto-tracking)
- `analytics-tracker.js` (events)

Then depending on feature:
- **Build**: prisma, cache, validation
- **Terminal**: cache, validation
- **Video**: image-processing, video-processing, prisma
- **Editor**: prisma, cache, validation
- **Agent**: agent-tools, agent-memory, agent-intelligence, ai-canvas-provider
