# ⚙️ Tech Stack — Complete Technology Map

> Every technology, framework, library, and service used across the platform

---

## Platform Overview

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | Next.js (App Router) | 15+ |
| Backend | Express.js | 4.x |
| Canvas IDE | React + Vite | React 19, Vite 6 |
| Database | PostgreSQL | 16 |
| ORM | Prisma | 6.x |
| Cache | Redis | 7.x (Redis Cloud) |
| Process Manager | PM2 | 5.x |
| Reverse Proxy | NGINX | Latest |
| Hosting | AWS EC2 | Ubuntu |
| SSL | Let's Encrypt / Certbot | Auto-renew |

---

## Frontend Stack (`frontend/`)

### Core
| Package | Purpose |
|---------|---------|
| Next.js 15 | React framework with App Router |
| React 19 | UI library |
| TypeScript | Type safety |
| Tailwind CSS | Utility-first styling |

### UI Components
| Package | Purpose |
|---------|---------|
| Radix UI | Accessible primitives (Avatar, Badge, Tooltip, etc.) |
| Lucide React | Icon library |
| Framer Motion | Animations |
| GSAP | Advanced animations (hero section) |
| React Markdown | Markdown rendering |
| React Syntax Highlighter | Code highlighting |
| Recharts | Charts/visualizations |

### Forms & Validation
| Package | Purpose |
|---------|---------|
| React Hook Form | Form management |
| Zod | Schema validation |
| @hookform/resolvers | Zod ↔ React Hook Form |

### State & Data
| Package | Purpose |
|---------|---------|
| React Context | Global state (themes, auth, analytics) |
| SWR / fetch | Data fetching |
| js-cookie | Cookie management |

### Media & Files
| Package | Purpose |
|---------|---------|
| @react-pdf/renderer | PDF generation |
| react-dropzone | File drag & drop |
| html2canvas | Screenshot capture |

### Auth
| Package | Purpose |
|---------|---------|
| bcryptjs | Password hashing |
| jsonwebtoken | JWT tokens |
| speakeasy | 2FA TOTP |
| qrcode | 2FA QR codes |

### Testing
| Package | Purpose |
|---------|---------|
| Playwright | E2E testing |
| ESLint | Code linting |

---

## Backend Stack (`backend/`)

### Core
| Package | Purpose |
|---------|---------|
| Express.js | HTTP/REST framework |
| Socket.io | Real-time WebSocket |
| Prisma | ORM for PostgreSQL |
| dotenv | Environment variables |

### Security
| Package | Purpose |
|---------|---------|
| helmet | Security headers |
| cors | Cross-origin policy |
| express-rate-limit | Rate limiting |
| cookie-parser | Cookie handling |
| express-validator | Input validation |

### AI SDKs
| Package | Purpose |
|---------|---------|
| openai | OpenAI GPT-4o, TTS, vision, embeddings |
| @anthropic-ai/sdk | Claude 3.5 Sonnet / Opus |
| @google/generative-ai | Gemini 1.5 Pro/Flash |
| groq-sdk | Groq (Llama 3.3) |
| @cerebras/cerebras_cloud_sdk | Cerebras fast inference |
| @mistralai/mistralai | Codestral / Mistral Large |

### Payments
| Package | Purpose |
|---------|---------|
| stripe | Stripe payments & subscriptions |

### Storage & Media
| Package | Purpose |
|---------|---------|
| @aws-sdk/client-s3 | AWS S3 file storage |
| @aws-sdk/client-secrets-manager | AWS Secrets Manager |
| sharp | Image processing |
| fluent-ffmpeg | Video/audio processing |

### Email
| Package | Purpose |
|---------|---------|
| nodemailer | SMTP email sending |

### AI Pipeline
| Package | Purpose |
|---------|---------|
| langchain | LangChain chains & prompts |
| @pinecone-database/pinecone | Vector database for RAG |

### Scheduling
| Package | Purpose |
|---------|---------|
| node-cron | Scheduled tasks (subscription expiry) |

---

## Canvas App Stack (`canvas-app/`)

### Core
| Package | Purpose |
|---------|---------|
| React 19 | UI library |
| Vite 6 | Build tool |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| Zustand | State management |

### Editor
| Package | Purpose |
|---------|---------|
| @monaco-editor/react | VS Code editor in browser |
| @codesandbox/sandpack-react | Live code preview |

### UI
| Package | Purpose |
|---------|---------|
| Lucide React | Icons |
| React Hot Toast | Toast notifications |

---

## External Services

### AI Providers (7)
| Provider | Models | Use Case |
|----------|--------|---------|
| OpenAI | GPT-4o, GPT-4o-mini, GPT-4-turbo | Primary chat, TTS, embeddings, vision |
| Anthropic | Claude 3.5 Sonnet, Claude 3 Opus | Canvas code gen, complex reasoning |
| Google Gemini | Gemini 1.5 Pro/Flash | Multimodal, long context |
| Groq | Llama 3.3 70B, Mixtral 8x7B | Fast inference |
| Cerebras | Cerebras models | Ultra-fast inference |
| Mistral | Codestral, Mistral Large | Code generation |
| xAI | Grok 3, Grok 3 Mini | Alternative reasoning |

### Cloud Services
| Service | Provider | Purpose |
|---------|----------|---------|
| PostgreSQL | Neon / AWS RDS | Primary database |
| Redis | Redis Cloud | Caching + rate limits |
| S3 | AWS | File/media storage |
| Secrets Manager | AWS | Secret rotation |
| EC2 | AWS | Application hosting |
| ElevenLabs | ElevenLabs | Advanced TTS |
| Pinecone | Pinecone | Vector DB for RAG |
| RunwayML | Runway | Video generation |
| Stripe | Stripe | Payments |
| SMTP | Namecheap Private Email | Transactional email |

---

## Development Tools

| Tool | Purpose |
|------|---------|
| VS Code | Primary IDE |
| Git | Version control |
| GitHub | Repository hosting |
| PM2 | Production process management |
| NGINX | Reverse proxy + static serving |
| Certbot | SSL certificate management |
| Prisma Studio | Database GUI |
| Postman / curl | API testing |
| Playwright | E2E testing |

---

## File Size Summary

| App | Files | Lines (est.) |
|-----|-------|-------------|
| Frontend | 220+ | ~50,000 |
| Backend | 80+ | ~25,000 |
| Canvas App | 40+ | ~10,000 |
| Prisma Schema | 1 | 1,502 |
| **Total** | **340+** | **~86,000** |
