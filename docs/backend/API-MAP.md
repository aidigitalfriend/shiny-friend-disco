# 🗺️ Backend API Map

> Every API endpoint with method, path, auth, and purpose  
> Backend: Express.js on port 3005

## Route Mounting (api-router.js)

```
/api/canvas          → canvas-routes.js + canvas-deploy-routes.js
/api/canvas-projects → canvas-project-routes.js
/api/canvas-builder  → canvas-builder-routes.js
/api/agents          → agents.js
/api/agent           → agentSubscriptions.js + agent-memory-routes.js
/api/agent-ops       → agent-system-routes.js
/api/ai              → ai-core-routes.js
/api/chat            → chat.js
/api/user            → user.js
/api/billing         → billing.js
/api/analytics       → analytics.js
/api/admin/analytics → admin-analytics.js
/api/community       → community.js
/api/gamification    → gamification.js
/api/support         → support.js
/api/careers         → careers.js
/api/webinars        → webinars.js
/api/favorites       → favorites.js
/api/suggestions     → suggestions.js
/api/newsletter      → newsletter.js
/api/uploads         → uploads.js
/api/media           → media-routes.js
/api/video           → video-router.js
/api/marketplace     → marketplace-routes.js
/api/apps            → apps-routes.js
```

---

## Canvas Routes — `/api/canvas/*`

### canvas-routes.js (Code Generation)
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| POST | `/api/canvas/generate` | Optional | apiLimiter | Generate code from prompt |
| POST | `/api/canvas/stream` | Optional | apiLimiter | Stream code generation (SSE) |
| GET | `/api/canvas/status` | No | No | API status + active providers |

### canvas-deploy-routes.js (Deployment)
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| GET | `/api/canvas/credentials` | Required | No | List user deploy credentials |
| POST | `/api/canvas/credentials` | Required | No | Save deploy credential |
| DELETE | `/api/canvas/credentials/:id` | Required | No | Remove credential |
| POST | `/api/canvas/credentials/:id/validate` | Required | agent | Validate credential |
| POST | `/api/canvas/deploy` | Required | agent | Deploy to platform |
| POST | `/api/canvas/build-validate` | Required | No | Validate project files |

---

## Canvas Builder — `/api/canvas-builder/*`

### canvas-builder-routes.js (Full Project Management)
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| GET | `/projects` | Required | No | List user projects |
| POST | `/projects` | Required | No | Create project |
| GET | `/projects/:id` | Optional | No | Get project details |
| PUT | `/projects/:id` | Required | No | Update project |
| DELETE | `/projects/:id` | Required | No | Delete project |
| GET | `/subdomains/check` | No | No | Check subdomain availability |
| POST | `/build/:projectId` | Required | agent | Start build |
| GET | `/build/:buildId/status` | Optional | No | Get build status |
| GET | `/build/:buildId/logs` | Optional | No | Get build logs |
| POST | `/deploy/:projectId` | Required | agent | Deploy project |
| GET | `/deploy/:projectId/status` | Optional | No | Get deploy status |
| DELETE | `/deploy/:projectId` | Required | No | Undeploy |
| GET | `/templates` | No | No | List templates |
| GET | `/templates/:id` | No | No | Get template details |
| GET | `/projects/:id/export` | Optional | No | Export project |
| POST | `/projects/from-template` | Required | No | Create from template |
| GET | `/gallery` | No | No | Public project gallery |
| POST | `/projects/:id/fork` | Required | No | Fork project |
| POST | `/generate` | Required | No | AI code generation |

---

## Canvas Projects — `/api/canvas-projects/*`

### canvas-project-routes.js (CRUD)
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| GET | `/` | Optional | apiLimiter | List projects |
| POST | `/` | Optional | apiLimiter | Create project |
| GET | `/:projectId` | Optional | No | Get project |
| PUT | `/:projectId` | Optional | No | Update project |
| DELETE | `/:projectId` | Optional | No | Delete project |
| POST | `/projects` | Optional | No | Alt create |
| GET | `/projects` | Optional | No | Alt list |
| GET | `/projects/:id` | Required | No | Alt get |
| PUT | `/projects/:id` | Required | No | Alt update |
| DELETE | `/projects/:id` | Required | No | Alt delete |
| POST | `/projects/:id/export` | Required | No | Export project |
| GET | `/projects/search` | Required | No | Search projects |

---

## AI Agents — `/api/agents/*` + `/api/agent/*`

### agents.js
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| GET | `/api/agents` | No | apiLimiter | List all agents |
| GET | `/api/agents/:agentId` | No | No | Get agent details |
| POST | `/api/agents/:agentId/chat` | Required | agent | Chat with agent |

### agentSubscriptions.js
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| GET | `/api/agent/subscriptions/user/:userId` | Required | No | Get user subs |
| POST | `/api/agent/subscriptions/verify-session` | Required | No | Verify Stripe session |
| POST | `/api/agent/subscriptions/create-checkout` | Required | No | Create checkout |

### agent-memory-routes.js
| Method | Path | Auth | Rate Limit | Purpose |
|--------|------|------|-----------|---------|
| GET | `/api/agent/memory/:agentId` | Required | No | Get agent memory |
| POST | `/api/agent/memory/:agentId` | Required | No | Save memory |

### Special Endpoints
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/agent/prompts` | No | Get all 19 strict agent prompts + temperatures |

---

## Agent Operations — `/api/agent-ops/*`

### agent-system-routes.js (Orchestrator)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/:projectId/execute` | Required | Execute agent plan |
| GET | `/:projectId/status` | Required | Get execution status |
| POST | `/:projectId/cancel` | Required | Cancel execution |
| POST | `/:projectId/diagnose` | Required | Run diagnostics |
| POST | `/:projectId/deploy` | Required | Agent-triggered deploy |
| POST | `/:projectId/rollback` | Required | Rollback deployment |
| GET | `/:projectId/infra` | Required | Infrastructure status |
| POST | `/:projectId/setup` | Required | Setup infrastructure |
| DELETE | `/:projectId/infra` | Required | Teardown infra |
| GET | `/:projectId/performance` | Required | Performance metrics |
| GET | `/:projectId/costs` | Required | Cost analysis |
| POST | `/:projectId/optimize-db` | Required | Optimize database |
| POST | `/:projectId/analyze-error` | Required | Error analysis |
| POST | `/:projectId/backup` | Required | Create backup |

---

## AI Core — `/api/ai/*`

### ai-core-routes.js
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/ai/langchain/chat` | Required | LangChain chat |
| POST | `/api/ai/langgraph/workflow` | Required | LangGraph workflow |
| POST | `/api/ai/rag/query` | Required | RAG query |
| POST | `/api/ai/rag/ingest` | Required | Ingest documents |

---

## Chat — `/api/chat/*`
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/chat/sessions` | Required | List chat sessions |
| POST | `/api/chat/sessions` | Required | Create session |
| GET | `/api/chat/sessions/:id` | Required | Get session |
| DELETE | `/api/chat/sessions/:id` | Required | Delete session |
| POST | `/api/chat/sessions/:id/messages` | Required | Send message |

---

## User — `/api/user/*`
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/user/profile` | Required | Get profile |
| PUT | `/api/user/profile` | Required | Update profile |
| PUT | `/api/user/settings` | Required | Update settings |

---

## Business Routes

### Billing — `/api/billing/*`
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/billing/create-checkout` | Required | Stripe checkout |
| POST | `/api/billing/webhook` | No | Stripe webhook |
| GET | `/api/billing/invoices` | Required | Invoice history |

### Analytics — `/api/analytics/*`
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/analytics/dashboard` | Required | Dashboard data |
| POST | `/api/analytics/track` | Optional | Track event |

---

## Content Routes

### Community — `/api/community/*`
| Endpoints for posts, groups, comments, likes, membership, moderation |

### Support — `/api/support/*`
| Endpoints for tickets, replies, escalation |

### Marketplace — `/api/marketplace/*`
| Endpoints for tools, plugins, monetization |

### Media — `/api/media/*`
| Endpoints for file upload, processing, S3 |

---

## Health Endpoints (Unauthenticated)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Server health check |
| GET | `/api/health` | API health check |
| GET | `/api/status` | Full system status |
| GET | `/api/canvas/status` | Canvas API status + active providers |

---

## Middleware Stack (Order)

```
1. helmet()                    ← Security headers
2. CORS (ALLOWED_ORIGINS)      ← Cross-origin policy
3. express.json()              ← Body parsing
4. cookieParser()              ← Cookie handling
5. trackingMiddleware          ← Request tracking
6. Per-route rate limiting     ← apiLimiter / authLimiter / agent limiter
7. Route handler               ← Business logic
```

## Total Endpoint Count

| Category | Count |
|----------|-------|
| Canvas (generate/deploy) | 9 |
| Canvas Builder | 19 |
| Canvas Projects | 12 |
| AI Agents | 6 |
| Agent Operations | 14 |
| AI Core | 4 |
| Chat | 5 |
| User | 3 |
| Billing | 3 |
| Analytics | 2 |
| Health | 4 |
| Other (community, support, etc.) | ~20 |
| **Total** | **~100** |
