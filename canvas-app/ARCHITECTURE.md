# 🚀 Canvas App - Full-Stack AI Builder Architecture

> **Vision**: Users describe their app → AI Agent builds complete full-stack website with multiple pages, backend, i18n → One-click deploy to `*.apps.onelastai.co`

---

## 📐 System Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────────────┐
│                           CANVAS APP - AI BUILDER                              │
├────────────────────────────────────────────────────────────────────────────────┤
│                                                                                │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐ │
│  │   DESCRIBE   │ → │   GENERATE   │ → │    BUILD     │ → │   DEPLOY     │ │
│  │              │    │              │    │              │    │              │ │
│  │ User prompt  │    │ AI creates   │    │ Compile &    │    │ Host on      │ │
│  │ + templates  │    │ full project │    │ bundle       │    │ subdomain    │ │
│  └──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘ │
│                                                                                │
└────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🏗️ Core Components

### 1. Project Manager

```typescript
interface CanvasProject {
  id: string;
  userId: string;
  name: string;
  description: string;
  
  // Project Structure
  framework: 'nextjs' | 'vite-react' | 'html' | 'express' | 'fastapi';
  files: ProjectFile[];
  
  // Multi-page
  pages: PageDefinition[];
  routes: RouteConfig[];
  
  // i18n
  languages: string[];           // ['en', 'es', 'fr', 'ar']
  defaultLanguage: string;
  translations: Record<string, Record<string, string>>;
  
  // Backend
  hasBackend: boolean;
  apiRoutes: APIRoute[];
  database?: DatabaseConfig;
  
  // Deployment
  deployment?: DeploymentConfig;
  subdomain?: string;            // myapp.apps.onelastai.co
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  status: 'draft' | 'building' | 'deployed' | 'error';
}

interface ProjectFile {
  id: string;
  path: string;                  // 'src/pages/index.tsx'
  content: string;
  language: 'typescript' | 'javascript' | 'css' | 'html' | 'json' | 'python';
  isGenerated: boolean;
}

interface PageDefinition {
  id: string;
  name: string;                  // 'Home', 'About', 'Contact'
  route: string;                 // '/', '/about', '/contact'
  file: string;                  // 'src/pages/index.tsx'
  components: string[];          // Component files used
  hasI18n: boolean;
}
```

### 2. AI Generation Engine

```typescript
interface GenerationRequest {
  projectId: string;
  prompt: string;
  context: {
    existingFiles: ProjectFile[];
    framework: string;
    languages: string[];
  };
  mode: 'create' | 'modify' | 'add-page' | 'add-feature';
}

interface GenerationResponse {
  files: ProjectFile[];          // New/modified files
  pages?: PageDefinition[];      // New pages
  apiRoutes?: APIRoute[];        // New API routes
  translations?: Record<string, Record<string, string>>;
  buildInstructions?: string[];
}
```

### 3. Build Pipeline

```
┌─────────────────────────────────────────────────────────────────┐
│                      BUILD PIPELINE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. PREPARE                                                     │
│     ├── Create temp directory                                   │
│     ├── Write all project files                                 │
│     ├── Generate package.json                                   │
│     └── Generate config files (vite.config, next.config, etc)   │
│                                                                 │
│  2. INSTALL                                                     │
│     └── npm install (sandboxed environment)                     │
│                                                                 │
│  3. BUILD                                                       │
│     ├── Frontend: npm run build                                 │
│     └── Backend: Bundle/transpile                               │
│                                                                 │
│  4. PACKAGE                                                     │
│     ├── Create Docker container OR                              │
│     └── Create static bundle for CDN                            │
│                                                                 │
│  5. DEPLOY                                                      │
│     ├── Push to container registry                              │
│     ├── Deploy to Kubernetes/ECS                                │
│     ├── Configure subdomain DNS                                 │
│     └── Issue SSL certificate                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 4. Deployment Infrastructure

```
┌─────────────────────────────────────────────────────────────────┐
│                    DEPLOYMENT ARCHITECTURE                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  DNS: *.apps.onelastai.co → Load Balancer                      │
│                                                                 │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐        │
│  │   NGINX     │    │  App Pool   │    │  Database   │        │
│  │   Proxy     │ → │  (Docker)   │ → │  (Shared)   │        │
│  │             │    │             │    │             │        │
│  │ Route by    │    │ user-app-1  │    │ PostgreSQL  │        │
│  │ subdomain   │    │ user-app-2  │    │ per-project │        │
│  │             │    │ user-app-N  │    │ isolation   │        │
│  └─────────────┘    └─────────────┘    └─────────────┘        │
│                                                                 │
│  Static Sites: Deploy to S3/CloudFront                         │
│  Full-Stack: Deploy to ECS/Kubernetes                          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📁 Project File Structure (Generated)

### Frontend-Only (Vite React)
```
my-app/
├── package.json
├── vite.config.ts
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── About.tsx
│   │   └── Contact.tsx
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   └── ...
│   ├── locales/
│   │   ├── en.json
│   │   ├── es.json
│   │   └── ar.json
│   └── styles/
│       └── global.css
└── public/
    └── assets/
```

### Full-Stack (Next.js + API)
```
my-app/
├── package.json
├── next.config.js
├── src/
│   ├── pages/
│   │   ├── index.tsx
│   │   ├── about.tsx
│   │   ├── api/
│   │   │   ├── users.ts
│   │   │   └── products.ts
│   │   └── _app.tsx
│   ├── components/
│   ├── lib/
│   │   ├── db.ts
│   │   └── api.ts
│   └── locales/
├── prisma/
│   └── schema.prisma
└── public/
```

---

## 🌍 Multi-Language (i18n) System

```typescript
interface I18nConfig {
  defaultLocale: string;
  locales: string[];
  translations: {
    [locale: string]: {
      [key: string]: string;
    };
  };
}

// Example translations structure
const translations = {
  en: {
    "nav.home": "Home",
    "nav.about": "About Us",
    "hero.title": "Welcome to {appName}",
    "hero.cta": "Get Started"
  },
  es: {
    "nav.home": "Inicio",
    "nav.about": "Sobre Nosotros",
    "hero.title": "Bienvenido a {appName}",
    "hero.cta": "Comenzar"
  },
  ar: {
    "nav.home": "الرئيسية",
    "nav.about": "من نحن",
    "hero.title": "مرحباً بك في {appName}",
    "hero.cta": "ابدأ الآن"
  }
};
```

### AI Translation Generation
```typescript
// AI generates translations automatically
async function generateTranslations(
  content: string,
  sourceLocale: string,
  targetLocales: string[]
): Promise<Record<string, Record<string, string>>> {
  // AI extracts translatable strings
  // AI translates to all target languages
  // Returns structured translation files
}
```

---

## 🔌 API Routes Generation

```typescript
interface APIRoute {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  handler: string;           // Generated code
  auth: boolean;
  description: string;
}

// Example generated API
const apiRoutes: APIRoute[] = [
  {
    method: 'GET',
    path: '/api/products',
    handler: `
      export default async function handler(req, res) {
        const products = await prisma.product.findMany();
        res.json({ success: true, products });
      }
    `,
    auth: false,
    description: 'List all products'
  },
  {
    method: 'POST',
    path: '/api/products',
    handler: `
      export default async function handler(req, res) {
        const product = await prisma.product.create({ data: req.body });
        res.json({ success: true, product });
      }
    `,
    auth: true,
    description: 'Create a product'
  }
];
```

---

## 🖥️ Canvas App UI Components

### 1. Project Explorer (File Tree)
```
┌────────────────────────┐
│ 📁 my-ecommerce-app    │
│ ├── 📁 src             │
│ │   ├── 📁 pages       │
│ │   │   ├── 📄 index   │
│ │   │   ├── 📄 about   │
│ │   │   └── 📄 products│
│ │   ├── 📁 components  │
│ │   └── 📁 locales     │
│ │       ├── 🌍 en.json │
│ │       └── 🌍 es.json │
│ ├── 📄 package.json    │
│ └── 📄 README.md       │
└────────────────────────┘
```

### 2. Multi-Tab Editor
```
┌─────────────────────────────────────────────────────────────┐
│ [index.tsx] [about.tsx] [Header.tsx] [en.json] [+]          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  // Currently editing: index.tsx                            │
│  import Header from '../components/Header';                 │
│  import { useTranslation } from '../hooks/useI18n';         │
│                                                             │
│  export default function Home() {                           │
│    const { t } = useTranslation();                          │
│    return (                                                 │
│      <div>                                                  │
│        <Header />                                           │
│        <h1>{t('hero.title')}</h1>                          │
│      </div>                                                 │
│    );                                                       │
│  }                                                          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 3. Preview Panel
```
┌─────────────────────────────────────────────────────────────┐
│ 🌍 [EN ▼] [ES] [AR]    📱 [Desktop] [Tablet] [Mobile]      │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────────┐ │
│ │                    Live Preview                         │ │
│ │  ┌───────────────────────────────────────────────────┐ │ │
│ │  │  [Home] [About] [Products] [Contact]              │ │ │
│ │  ├───────────────────────────────────────────────────┤ │ │
│ │  │                                                   │ │ │
│ │  │         Welcome to MyStore                        │ │ │
│ │  │                                                   │ │ │
│ │  │    [Shop Now]                                     │ │ │
│ │  │                                                   │ │ │
│ │  └───────────────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 4. Deploy Panel
```
┌─────────────────────────────────────────────────────────────┐
│                    🚀 DEPLOY YOUR APP                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Subdomain: [mystore    ] .apps.onelastai.co               │
│                                                             │
│  ✅ Available!                                              │
│                                                             │
│  Deployment Options:                                        │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ○ Static Site (CDN) - Free                          │   │
│  │ ● Full-Stack (Container) - Premium                  │   │
│  │ ○ Custom Domain - Enterprise                        │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [  Build & Deploy  ]                                       │
│                                                             │
│  Status: Ready to deploy                                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔐 Security Considerations

1. **Sandboxed Build Environment**
   - Docker containers for build isolation
   - No network access during build (except npm registry)
   - Resource limits (CPU, memory, time)

2. **Code Scanning**
   - Scan generated code for malicious patterns
   - Block dangerous APIs (eval, exec, etc.)
   - Rate limit deployments

3. **User Isolation**
   - Each user's apps in separate containers
   - Separate database schemas per project
   - Network isolation between apps

---

## 📊 Database Schema (Backend)

```prisma
// Add to backend/prisma/schema.prisma

model CanvasProject {
  id              String   @id @default(cuid())
  userId          String
  name            String
  description     String?
  framework       String   @default("vite-react")
  
  // Project data stored as JSON
  files           Json     @default("[]")
  pages           Json     @default("[]")
  routes          Json     @default("[]")
  translations    Json     @default("{}")
  
  // Settings
  languages       String[] @default(["en"])
  defaultLanguage String   @default("en")
  hasBackend      Boolean  @default(false)
  
  // Deployment
  subdomain       String?  @unique
  deploymentUrl   String?
  deployedAt      DateTime?
  status          String   @default("draft")
  
  // Build info
  lastBuildId     String?
  lastBuildLog    String?
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  // Relations
  user            User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  builds          CanvasBuild[]
  
  @@index([userId])
  @@index([subdomain])
  @@map("canvas_projects")
}

model CanvasBuild {
  id              String   @id @default(cuid())
  projectId       String
  version         Int
  status          String   @default("pending") // pending, building, success, failed
  logs            String?  @db.Text
  duration        Int?     // seconds
  
  // Build artifacts
  artifactUrl     String?
  containerImage  String?
  
  createdAt       DateTime @default(now())
  completedAt     DateTime?
  
  // Relations
  project         CanvasProject @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@index([projectId])
  @@map("canvas_builds")
}
```

---

## 🛣️ API Endpoints (Backend)

```
POST   /api/canvas/projects              - Create new project
GET    /api/canvas/projects              - List user's projects
GET    /api/canvas/projects/:id          - Get project details
PUT    /api/canvas/projects/:id          - Update project
DELETE /api/canvas/projects/:id          - Delete project

POST   /api/canvas/generate              - AI generate/modify code
POST   /api/canvas/generate/page         - AI generate new page
POST   /api/canvas/generate/translations - AI generate translations
POST   /api/canvas/generate/api          - AI generate API routes

POST   /api/canvas/build/:id             - Trigger build
GET    /api/canvas/build/:id/status      - Get build status
GET    /api/canvas/build/:id/logs        - Get build logs

POST   /api/canvas/deploy/:id            - Deploy project
GET    /api/canvas/deploy/:id/status     - Get deployment status
DELETE /api/canvas/deploy/:id            - Undeploy project

GET    /api/canvas/subdomains/check      - Check subdomain availability
POST   /api/canvas/subdomains/reserve    - Reserve subdomain
```

---

## 🚦 Implementation Phases

### Phase 1: Core Multi-File System (Week 1)
- [ ] Project data structure
- [ ] File tree UI component
- [ ] Multi-tab code editor
- [ ] File CRUD operations

### Phase 2: Multi-Page Generation (Week 2)
- [ ] Page templates
- [ ] Route configuration
- [ ] AI page generation
- [ ] Navigation generation

### Phase 3: i18n System (Week 3)
- [ ] Translation file structure
- [ ] Language switcher UI
- [ ] AI translation generation
- [ ] RTL support

### Phase 4: Build Pipeline (Week 4)
- [ ] Build service setup
- [ ] Sandboxed execution
- [ ] Build logs streaming
- [ ] Artifact storage

### Phase 5: Deployment (Week 5)
- [ ] Subdomain management
- [ ] Container deployment
- [ ] SSL automation
- [ ] Health monitoring

### Phase 6: Backend Generation (Week 6)
- [ ] API route generation
- [ ] Database schema generation
- [ ] Full-stack templates
- [ ] Environment management

---

## 🎯 Success Metrics

- **Generation Speed**: < 10s for single page, < 30s for full app
- **Build Time**: < 60s for static, < 120s for full-stack
- **Deploy Time**: < 30s to live URL
- **Uptime**: 99.9% for deployed apps
- **Supported Languages**: 20+ languages for i18n

---

*Document Version: 1.0*
*Last Updated: February 2026*
