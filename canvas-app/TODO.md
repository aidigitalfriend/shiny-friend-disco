# 🎯 Canvas App - Implementation TODOs

> Track all tasks for building the full-stack AI app builder with multi-page, i18n, and deployment features.

---

## 📊 Progress Overview

| Phase | Status | Progress |
|-------|--------|----------|
| Phase 1: Multi-File System | ✅ Complete | 100% |
| Phase 2: Multi-Page Generation | ⏳ Pending | 0% |
| Phase 3: i18n System | ⏳ Pending | 0% |
| Phase 4: Build Pipeline | 🔄 Started | 30% |
| Phase 5: Deployment | 🔄 Started | 30% |
| Phase 6: Backend Generation | ⏳ Pending | 0% |

---

## ✅ Phase 1: Core Multi-File System - COMPLETE

### 1.1 Data Structures & Types
- [x] Create `types/project.ts` with all TypeScript interfaces
- [x] Create `types/file.ts` for file-related types
- [x] Create `types/generation.ts` for AI generation types
- [x] Create `index.ts` to export all types

### 1.2 Project State Management
- [x] Create `hooks/useProject.ts` - main project state hook
- [x] Create `hooks/useFiles.ts` - file operations hook
- [x] Create `services/projectService.ts` - API calls for projects
- [x] Add project persistence (API + localStorage fallback)

### 1.3 File Tree Component
- [x] Create `components/FileTree/FileTree.tsx` - main component
- [x] Add file icons based on file type
- [x] Add right-click context menu (rename, delete, new file)
- [ ] Add drag-and-drop for file organization (deferred)

### 1.4 Multi-Tab Editor
- [x] Create `components/Editor/EditorTabs.tsx` - tab bar
- [x] Create `components/Editor/EditorPane.tsx` - single editor
- [x] Add tab close, reorder support
- [x] Add unsaved changes indicator
- [ ] Integrate Monaco Editor for syntax highlighting (use basic editor for now)

### 1.5 File Operations
- [x] Create file CRUD functions in service
- [x] Add file rename functionality
- [x] Add folder creation
- [x] Add file/folder delete with confirmation
- [ ] Add file search (Ctrl+P style) - deferred

### 1.6 Backend Infrastructure
- [x] Create `backend/routes/canvas-builder-routes.js` - Full API
- [x] Mount routes in `api-router.js`
- [x] Add Prisma models (CanvasProject, CanvasBuild, CanvasDeployment, CanvasTemplate)
- [ ] Run `npx prisma db push` when database accessible

### 1.7 Builder Mode Integration
- [x] Create `components/BuilderMode/BuilderMode.tsx` - full layout
- [x] Add sidebar button in `App.tsx`
- [x] Wire up preview functionality

---

## 🟠 Phase 2: Multi-Page Generation

### 2.1 Page Management
- [ ] Create `types/page.ts` - page type definitions
- [ ] Create `hooks/usePages.ts` - page management hook
- [ ] Create `components/PageManager/PageList.tsx` - list of pages
- [ ] Create `components/PageManager/PageEditor.tsx` - edit page settings
- [ ] Add page templates (Home, About, Contact, Products, etc.)

### 2.2 Route Configuration
- [ ] Create `types/routes.ts` - route definitions
- [ ] Create `components/RouteManager/RouteConfig.tsx`
- [ ] Auto-generate routes from pages
- [ ] Add dynamic route support ([id], [slug])
- [ ] Generate navigation component from routes

### 2.3 AI Page Generation
- [ ] Update generation prompt for multi-page context
- [ ] Create "Add Page" AI dialog
- [ ] Generate page with consistent styling
- [ ] Auto-update navigation when adding pages
- [ ] Support page variations (landing, form, list, detail)

### 2.4 Component Library
- [ ] Create shared component detection
- [ ] Extract repeated patterns into components
- [ ] Generate Header/Footer/Nav automatically
- [ ] Support component props customization

---

## 🟡 Phase 3: i18n System

### 3.1 Translation Infrastructure
- [ ] Create `types/i18n.ts` - i18n type definitions
- [ ] Create `hooks/useTranslation.ts` - translation hook
- [ ] Create `services/i18nService.ts` - translation management
- [ ] Create translation file structure in projects

### 3.2 Language UI
- [ ] Create `components/I18n/LanguageSwitcher.tsx`
- [ ] Create `components/I18n/TranslationEditor.tsx`
- [ ] Add language selector in preview panel
- [ ] Show translation coverage percentage
- [ ] Highlight missing translations

### 3.3 AI Translation
- [ ] Create translation extraction from code
- [ ] Create AI translation prompt
- [ ] Support 20+ languages
- [ ] Add translation validation
- [ ] Support pluralization rules

### 3.4 RTL Support
- [ ] Detect RTL languages (Arabic, Hebrew, etc.)
- [ ] Generate RTL CSS when needed
- [ ] Preview in RTL mode
- [ ] Test RTL layout generation

---

## 🟢 Phase 4: Build Pipeline

### 4.1 Build Service (Backend)
- [ ] Create `backend/services/canvas/build-service.js`
- [ ] Set up Docker build environment
- [ ] Create build queue with BullMQ
- [ ] Implement build timeout and resource limits
- [ ] Create build artifact storage (S3)

### 4.2 Build Configuration
- [ ] Generate `package.json` from project config
- [ ] Generate `vite.config.ts` / `next.config.js`
- [ ] Generate `tsconfig.json`
- [ ] Handle dependencies detection
- [ ] Support custom build commands

### 4.3 Build Logs & Status
- [ ] Create `components/Build/BuildStatus.tsx`
- [ ] Create `components/Build/BuildLogs.tsx`
- [ ] Real-time log streaming via WebSocket
- [ ] Build history view
- [ ] Error highlighting and suggestions

### 4.4 Build API Endpoints
- [ ] `POST /api/canvas/build/:id` - trigger build
- [ ] `GET /api/canvas/build/:id/status` - get status
- [ ] `GET /api/canvas/build/:id/logs` - get logs
- [ ] `GET /api/canvas/build/:id/download` - download artifact

---

## 🔵 Phase 5: Deployment System

### 5.1 Subdomain Management
- [ ] Create subdomain validation service
- [ ] Create `components/Deploy/SubdomainPicker.tsx`
- [ ] Check subdomain availability API
- [ ] Reserve subdomain on project create
- [ ] Handle subdomain conflicts

### 5.2 Deployment Infrastructure
- [ ] Set up wildcard DNS for `*.apps.onelastai.co`
- [ ] Configure NGINX for subdomain routing
- [ ] Set up container orchestration (Docker Swarm/K8s)
- [ ] Implement SSL automation (Let's Encrypt)
- [ ] Create deployment queue

### 5.3 Deployment Service (Backend)
- [ ] Create `backend/services/canvas/deploy-service.js`
- [ ] Static site deployment (S3 + CloudFront)
- [ ] Container deployment for full-stack
- [ ] Health check implementation
- [ ] Rollback functionality

### 5.4 Deployment UI
- [ ] Create `components/Deploy/DeployPanel.tsx`
- [ ] Create `components/Deploy/DeploymentStatus.tsx`
- [ ] Create `components/Deploy/DeploymentHistory.tsx`
- [ ] Add deployment preview URL
- [ ] Add "Visit Site" button

### 5.5 Deployment API Endpoints
- [ ] `GET /api/canvas/subdomains/check` - check availability
- [ ] `POST /api/canvas/deploy/:id` - deploy project
- [ ] `GET /api/canvas/deploy/:id/status` - deployment status
- [ ] `DELETE /api/canvas/deploy/:id` - undeploy

---

## 🟣 Phase 6: Backend Generation

### 6.1 API Route Generation
- [ ] Create `types/api.ts` - API route types
- [ ] Create API route templates (CRUD)
- [ ] AI generates API from description
- [ ] Support authentication middleware
- [ ] Generate API documentation

### 6.2 Database Schema Generation
- [ ] Create `components/Backend/SchemaEditor.tsx`
- [ ] AI generates Prisma schema
- [ ] Visual schema editor
- [ ] Support relationships
- [ ] Generate migrations

### 6.3 Full-Stack Templates
- [ ] Next.js + API routes template
- [ ] Express + React template
- [ ] FastAPI + React template
- [ ] Add database seeders
- [ ] Environment variable management

### 6.4 Backend Preview
- [ ] API testing interface
- [ ] Request/Response viewer
- [ ] Mock data generation
- [ ] Database viewer in preview

---

## 🛠️ Technical Infrastructure

### Backend API Routes (New)
- [ ] Create `backend/routes/canvas-builder-routes.js`
- [ ] Add to `api-router.js`
- [ ] Implement all CRUD endpoints
- [ ] Add rate limiting
- [ ] Add authentication middleware

### Database Schema Updates
- [ ] Add `CanvasProject` model to Prisma
- [ ] Add `CanvasBuild` model to Prisma
- [ ] Run `prisma db push`
- [ ] Create indexes for performance

### Frontend Integration
- [ ] Update `canvas-app/App.tsx` with new components
- [ ] Create new layout for builder mode
- [ ] Add keyboard shortcuts
- [ ] Add undo/redo support
- [ ] Mobile responsive adjustments

---

## 🧪 Testing & QA

### Unit Tests
- [ ] Test project CRUD operations
- [ ] Test file operations
- [ ] Test generation service
- [ ] Test build service
- [ ] Test deploy service

### Integration Tests
- [ ] Test full generation flow
- [ ] Test build pipeline
- [ ] Test deployment flow
- [ ] Test i18n generation

### E2E Tests
- [ ] Create project and generate
- [ ] Add multiple pages
- [ ] Add translations
- [ ] Build and deploy
- [ ] Visit deployed site

---

## 📅 Timeline

| Week | Focus | Deliverables |
|------|-------|--------------|
| Week 1 | Multi-File System | File tree, tabs, editor |
| Week 2 | Multi-Page | Page management, routes |
| Week 3 | i18n | Translation system, AI translate |
| Week 4 | Build Pipeline | Build service, logs |
| Week 5 | Deployment | Subdomain, deploy |
| Week 6 | Backend | API generation, full-stack |

---

## 🚀 Quick Start Commands

```bash
# Development
cd canvas-app
npm install
npm run dev

# Backend (for API)
cd backend
npm run dev:watch

# Test build locally
npm run build
npm run preview
```

---

*Last Updated: February 2026*
