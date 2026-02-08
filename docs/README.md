# 📁 One Last AI — Project Documentation

> **AI Digital Friend Zone** | digitalfriend.zone  
> Mission: Youth handshake with AI as friends, co-workers, equals.  
> "Money for" not "For money" ✌️

## Documentation Structure

```
docs/
├── README.md                          ← You are here
├── architecture/
│   ├── PROJECT-TREE.md                ← Complete file/folder map of entire project
│   ├── SYSTEM-ARCHITECTURE.md         ← How frontend, backend, canvas-app connect
│   └── TECH-STACK.md                  ← All technologies, versions, dependencies
├── backend/
│   ├── API-MAP.md                     ← Every API endpoint with method, auth, rate limit
│   ├── DATABASE-SCHEMA.md             ← Full Prisma schema documentation
│   ├── SERVICES.md                    ← Backend services breakdown
│   └── AGENTS.md                      ← 19 AI agents, prompts, temperatures
├── frontend/
│   ├── PAGES-MAP.md                   ← Every Next.js page/route
│   ├── COMPONENTS.md                  ← Component tree and relationships
│   └── UNIVERSAL-CHAT.md              ← Chat system architecture
├── canvas-app/
│   ├── CANVAS-ARCHITECTURE.md         ← GenCraft Pro full architecture
│   ├── DEPLOYMENT-FLOW.md             ← How user apps get deployed (static + Docker)
│   └── SUBDOMAIN-SYSTEM.md            ← Wildcard DNS, NGINX, user subdomains
├── infrastructure/
│   ├── SERVER-SETUP.md                ← Production server configuration
│   ├── NGINX-CONFIG.md                ← NGINX routing, SSL, wildcard subdomains
│   ├── PM2-PROCESSES.md               ← All PM2 managed processes
│   └── SCALING-PLAN.md                ← Static → Docker → CDN scaling path
└── changelog/
    └── COMPLETED-WORK.md              ← Record of all completed features & commits
```

## Quick Links

| Doc | What It Covers |
|-----|---------------|
| [Project Tree](architecture/PROJECT-TREE.md) | Every file and folder in the monorepo (340+ files) |
| [System Architecture](architecture/SYSTEM-ARCHITECTURE.md) | How the 4 apps connect, request flows, data flows |
| [Tech Stack](architecture/TECH-STACK.md) | All technologies, versions, 7 AI providers, external services |
| [API Map](backend/API-MAP.md) | ~100 backend API endpoints with method, auth, rate limit |
| [Database Schema](backend/DATABASE-SCHEMA.md) | 47 Prisma models, 20+ enums, relationship map |
| [Agents](backend/AGENTS.md) | All 19 AI agents — personalities, voices, temperatures |
| [Services](backend/SERVICES.md) | Backend services, middleware, AI provider routing |
| [Pages Map](frontend/PAGES-MAP.md) | ~170 Next.js routes across 15 sections |
| [Components](frontend/COMPONENTS.md) | 74 React components with hierarchy |
| [Canvas Architecture](canvas-app/CANVAS-ARCHITECTURE.md) | GenCraft Pro IDE — 16 services, 5 AI models |
| [Deployment Flow](canvas-app/DEPLOYMENT-FLOW.md) | User app deploy pipeline (static + Docker) |
| [Server Setup](infrastructure/SERVER-SETUP.md) | EC2, NGINX, PM2, ports, DNS, SSL, scaling |
| [Completed Work](changelog/COMPLETED-WORK.md) | Everything we've built + what's next |

## Stats

| Metric | Count |
|--------|-------|
| Total Files | 340+ |
| Estimated Lines | ~86,000 |
| API Endpoints | ~100 |
| Database Models | 47 |
| Frontend Routes | ~170 |
| React Components | 74 |
| AI Agents | 19 |
| AI Providers | 7 |
| Developer Tools | 27 |
| Lab Experiments | 12 |
| Deploy Platforms | 5 |

---

**GrandPA United** | UAE · UK · USA  
One Last AI · Maula AI · Hopez AI  
