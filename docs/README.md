# 📁 One Last AI — Project Documentation

> **One Last AI** | onelastai.co  
> AI-powered platform with 18 agents, 188 tools, and an app builder  
> Last updated: February 2026

## Documentation Structure

```
docs/
├── README.md                          ← You are here
├── architecture/
│   ├── SYSTEM-ARCHITECTURE.md         ← How frontend, backend, canvas-app connect
│   └── TECH-STACK.md                  ← All technologies, versions, dependencies
├── backend/
│   ├── BACKEND.md                     ← Complete backend reference (architecture, DB, routes, services)
│   ├── API-MAP.md                     ← Every API endpoint with method, auth, rate limit
│   └── AGENTS.md                      ← 18 AI agents, prompts, temperatures, voices
├── frontend/
│   ├── PAGES-MAP.md                   ← Every Next.js page/route
│   └── COMPONENTS.md                  ← Component tree and relationships
├── canvas-app/
│   ├── CANVAS-ARCHITECTURE.md         ← GenCraft Pro full architecture
│   └── DEPLOYMENT-FLOW.md             ← How user apps get deployed (static + Docker)
├── infrastructure/
│   └── SERVER-SETUP.md                ← Production server, NGINX, PM2, SSL
└── changelog/
    └── COMPLETED-WORK.md              ← Record of all completed features & commits
```

## Quick Links

| Doc | What It Covers |
|-----|---------------|
| [System Architecture](architecture/SYSTEM-ARCHITECTURE.md) | How the 4 apps connect, request flows, data flows |
| [Tech Stack](architecture/TECH-STACK.md) | All technologies, versions, 11 AI providers, external services |
| [Backend Reference](backend/BACKEND.md) | Complete backend docs — 56 DB models, 45 routes, middleware, services, deployment |
| [API Map](backend/API-MAP.md) | Backend API endpoints with method, auth, rate limit |
| [Agents](backend/AGENTS.md) | All 18 AI agents — personalities, voices, temperatures |
| [Pages Map](frontend/PAGES-MAP.md) | Next.js routes across 15 sections |
| [Components](frontend/COMPONENTS.md) | React components with hierarchy |
| [Canvas Architecture](canvas-app/CANVAS-ARCHITECTURE.md) | GenCraft Pro IDE architecture |
| [Deployment Flow](canvas-app/DEPLOYMENT-FLOW.md) | User app deploy pipeline (static + Docker) |
| [Server Setup](infrastructure/SERVER-SETUP.md) | EC2, NGINX, PM2, ports, DNS, SSL |
| [Completed Work](changelog/COMPLETED-WORK.md) | Everything we've built + what's next |

## Stats

| Metric | Count |
|--------|-------|
| API Endpoints | 50+ |
| Database Models | 56 (Prisma) |
| AI Agents | 18 + 1 Random |
| AI Providers | 11 |
| Agent Tools | 188 across 24 categories |
| PM2 Processes | 4 |

---

**One Last AI** | onelastai.co
