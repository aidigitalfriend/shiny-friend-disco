# 🗄️ Database Schema — Complete Prisma Model Map

> PostgreSQL via Prisma ORM  
> Schema: `backend/prisma/schema.prisma`  
> 47 Models | 20 Enums | ~1,500 lines

---

## Model Overview (47 Tables)

| # | Model | Category | Fields | Key Indexes |
|---|-------|----------|--------|-------------|
| 1 | User | Auth | 30 | email, sessionId, resetToken |
| 2 | UserSecurity | Auth | 14 | userId (unique) |
| 3 | Agent | Core | 20 | agentId, status, tags |
| 4 | AgentSubscription | Core | 12 | userId, agentId, stripeSubId |
| 5 | AgentFile | Core | 12 | agentId, userId |
| 6 | AgentPersonalization | Core | 8 | userId+agentId (unique) |
| 7 | AgentMemory | Core | 9 | agentId+userId (unique) |
| 8 | ChatSession | Chat | 15 | userId+updatedAt, agentId, tags |
| 9 | ChatMessage | Chat | 7 | sessionId+createdAt |
| 10 | ChatFeedback | Chat | 7 | sessionId, userId |
| 11 | ChatSettings | Chat | 8 | userId (unique) |
| 12 | ChatQuickAction | Chat | 8 | category, userId |
| 13 | ChatCanvasFile | Canvas | 9 | sessionId |
| 14 | ChatCanvasHistory | Canvas | 5 | sessionId+createdAt |
| 15 | ChatCanvasProject | Canvas | 7 | sessionId |
| 16 | Transaction | Billing | 21 | userId, transactionId, type, status |
| 17 | Visitor | Analytics | 18 | visitorId, userId |
| 18 | Session | Analytics | 11 | sessionId, visitorId, userId |
| 19 | PageView | Analytics | 8 | visitorId, sessionId, timestamp |
| 20 | AnalyticsEvent | Analytics | 7 | visitorId, eventName, timestamp |
| 21 | ToolUsage | Analytics | 16 | toolName, userId, agentId |
| 22 | UserEvent | Analytics | 14 | userId, eventType, occurredAt |
| 23 | ApiUsage | Analytics | 12 | endpoint, timestamp |
| 24 | ChatAnalyticsInteraction | Analytics | 17 | conversationId, userId, agentId |
| 25 | CommunityPost | Community | 11 | category, createdAt |
| 26 | CommunityComment | Community | 8 | postId, authorId |
| 27 | CommunityLike | Community | 5 | userId+postId, userId+commentId |
| 28 | CommunityGroup | Community | 9 | creatorId |
| 29 | CommunityMembership | Community | 5 | userId+groupId |
| 30 | CommunityEvent | Community | 12 | startDate, creatorId |
| 31 | CommunityContent | Community | 10 | authorId, type, tags |
| 32 | CommunitySuggestion | Community | 7 | status, votes |
| 33 | CommunityModeration | Community | 9 | targetType+targetId, status |
| 34 | CommunityMetrics | Community | 11 | date (unique) |
| 35 | SupportTicket | Support | 13 | userId, status, priority |
| 36 | ContactMessage | Support | 8 | email, isRead |
| 37 | NewsletterSubscriber | Marketing | 11 | email (unique), source, status |
| 38 | JobApplication | Careers | 14 | userId, status, position |
| 39 | Consultation | Careers | 14 | email, status |
| 40 | WebinarRegistration | Events | 10 | webinarId+email (unique) |
| 41 | UserFavorites | User | 6 | userId+itemType+itemId (unique) |
| 42 | LabExperiment | Lab | 16 | experimentId, experimentType, status |
| 43 | Debate | Lab | 10 | debateId, status |
| 44 | CanvasProject | Canvas | 25 | userId, subdomain (unique), status |
| 45 | CanvasBuild | Canvas | 15 | projectId, status |
| 46 | CanvasDeployment | Canvas | 17 | projectId, subdomain, status |
| 47 | CanvasTemplate | Canvas | 14 | category, framework, isPremium |

---

## Enum Types (20)

| Enum | Values | Used By |
|------|--------|---------|
| AuthMethod | password, passwordless | User |
| UserRole | user, admin, moderator | User |
| AgentStatus | active, maintenance, deprecated | Agent |
| SubscriptionPlan | daily, weekly, monthly, yearly | AgentSubscription |
| SubscriptionStatus | active, expired, cancelled | AgentSubscription |
| MessageRole | user, assistant, system | ChatMessage |
| FeedbackType | helpful, not_helpful, incorrect, offensive, other | ChatFeedback |
| TransactionType | purchase, subscription, renewal, upgrade, downgrade, refund, credit, chargeback, failed | Transaction |
| TransactionStatus | pending, processing, completed, failed, refunded, partially_refunded, disputed, cancelled | Transaction |
| DeviceType | mobile, tablet, desktop | Visitor |
| ToolStatus | pending, completed, failed | ToolUsage |
| EventSource | web, mobile, api | UserEvent |
| ChatChannel | web, mobile, api | ChatAnalyticsInteraction |
| ChatStatus | active, closed, archived | ChatAnalyticsInteraction |
| ChatPriority | low, medium, high | ChatAnalyticsInteraction |
| PostCategory | general, agents, ideas, help | CommunityPost |
| MembershipRole | member, moderator, admin | CommunityMembership |
| SuggestionStatus | pending, approved, rejected, implemented | CommunitySuggestion |
| ModerationStatus | pending, reviewed, resolved, dismissed | CommunityModeration |
| TicketPriority | low, medium, high, urgent | SupportTicket |
| TicketStatus | open, in_progress, waiting, resolved, closed | SupportTicket |
| NewsletterSource | newsletter, early_access, footer, popup, blog, other | NewsletterSubscriber |
| NewsletterSubscriberStatus | pending, active, unsubscribed, bounced | NewsletterSubscriber |
| ApplicationStatus | submitted, under_review, interviewed, offered, accepted, rejected, withdrawn | JobApplication |
| ConsultationStatus | requested, scheduled, completed, cancelled, no_show | Consultation |
| ExperimentStatus | pending, processing, completed, failed, cancelled | LabExperiment |
| DebateStatus | active, completed, archived | Debate |
| CanvasFramework | vite_react, nextjs, html, express, fastapi | CanvasProject/Build/Template |
| CanvasProjectStatus | draft, building, deployed, error | CanvasProject |
| CanvasBuildStatus | pending, building, success, failed | CanvasBuild |
| CanvasDeploymentStatus | pending, deploying, live, failed, stopped | CanvasDeployment |

---

## Relationship Map

```
User ──┬── AgentSubscription ──── Agent
       ├── ChatSession ──┬── ChatMessage
       │                 ├── ChatFeedback
       │                 ├── ChatCanvasFile
       │                 ├── ChatCanvasHistory
       │                 └── ChatCanvasProject
       ├── AgentMemory ─────── Agent
       ├── AgentPersonalization ── Agent
       ├── Transaction
       ├── UserFavorites
       ├── CommunityPost ──┬── CommunityComment ── CommunityLike
       │                   └── CommunityLike
       ├── CommunityMembership ── CommunityGroup
       ├── SupportTicket
       ├── JobApplication
       ├── WebinarRegistration
       ├── Visitor
       ├── Session
       ├── PageView
       ├── AnalyticsEvent
       ├── ToolUsage ─────── Agent
       ├── UserEvent
       ├── ApiUsage
       ├── ChatAnalyticsInteraction ── Agent
       ├── ChatSettings
       ├── UserSecurity
       └── CanvasProject ──┬── CanvasBuild
                           ├── CanvasDeployment
                           └── CanvasProject (self-ref: forks)
```

---

## Critical Unique Constraints

| Model | Unique Fields | Purpose |
|-------|--------------|---------|
| User | email | One account per email |
| Agent | agentId | Friendly slug ID |
| CanvasProject | subdomain | Unique deploy subdomain |
| AgentMemory | agentId + userId | One memory per agent-user pair |
| AgentPersonalization | userId + agentId | One personalization per pair |
| CommunityLike | userId + postId | One like per user per post |
| CommunityLike | userId + commentId | One like per user per comment |
| CommunityMembership | userId + groupId | One membership per user per group |
| WebinarRegistration | webinarId + email | One registration per webinar per email |
| UserFavorites | userId + itemType + itemId | No duplicate favorites |

---

## JSON Fields (Flexible Data)

| Model | Field | Default | Stores |
|-------|-------|---------|--------|
| User | socialLinks | `{}` | Twitter, GitHub, LinkedIn URLs |
| User | preferences | `{language, theme, notifications, privacy}` | User settings |
| Agent | aiProvider | `{}` | Provider config |
| ChatSession | settings | `{temperature, maxTokens, mode, provider}` | Chat config |
| ChatSession | stats | `{messageCount, totalTokens, durationMs}` | Usage stats |
| ChatMessage | metadata | `{}` | Provider, model, tokens |
| Transaction | item | `{}` | What was purchased |
| Transaction | paymentMethod | `{}` | Card details |
| AgentMemory | memories | `[]` | Array of memory entries |
| CanvasProject | files | `[]` | Project file tree |
| CanvasProject | pages | `[]` | Route pages |
| CanvasDeployment | envVars | `{}` | Encrypted env vars |
| Debate | agent1/agent2 | `{name, position, avatar, provider, response, votes}` | Debate participant state |

---

## Canvas-Specific Schema (GenCraft Pro)

### CanvasProject (25 fields)
The central model for user-built apps:
- **Identity**: id, userId, name, description, framework
- **Structure**: files (JSON), pages (JSON), routes (JSON), apiRoutes (JSON)
- **i18n**: languages[], defaultLanguage, translations (JSON)
- **Backend**: hasBackend, database (JSON)
- **Deployment**: subdomain (@unique), deploymentUrl, status
- **Build**: lastBuildId, lastBuildStatus, lastBuildAt
- **Social**: thumbnail, tags[], isPublic, viewCount, forkCount, forkedFromId
- **Self-referencing fork**: `forkedFrom` ↔ `forks` (ProjectForks relation)

### CanvasDeployment (17 fields)
Tracks each deployment:
- **Type discrimination**: type = "static" | "container" | "serverless"
- **Container fields**: containerImage, containerPort, healthCheckUrl
- **SSL**: sslEnabled, sslExpiresAt
- **Traffic**: requestCount, bandwidthUsed (BigInt), lastAccessedAt

---

## Database Operations

```bash
# Generate Prisma client after schema changes
npx prisma generate

# Push schema to database (no migration)
npx prisma db push

# Create migration
npx prisma migrate dev --name <migration-name>

# Deploy migrations to production
npx prisma migrate deploy

# Open Prisma Studio (GUI)
npx prisma studio
```
