# Backend Lib - Shared Utilities

## Overview
`backend/lib/` contains shared utilities used by both **Express API routes** and **Canvas IDE**.

## Export File
`backend/lib/index.js` exports all public utilities for external consumption.

## Canvas-App Usage

Canvas-app can import shared utilities from `backend/lib`:

```javascript
// Validation
import { validateInput, sanitizeString } from '../../backend/lib/index.js';

// Database
import { prisma } from '../../backend/lib/index.js';

// Authentication
import { requireAuth, optionalAuth } from '../../backend/lib/index.js';

// Canvas tools  
import { canvasToolDefinitions, canvasToolExecutor } from '../../backend/lib/index.js';

// Analytics
import { analyticsTracker, trackingMiddleware } from '../../backend/lib/index.js';

// Processing (images, video, archives)
import { imageProcessingService, videoProcessingService } from '../../backend/lib/index.js';
```

## Active Lib Files (14 total)

| File | Purpose | Used By |
|------|---------|---------|
| `prisma.js` | PostgreSQL ORM client | Routes, Canvas |
| `auth-middleware.js` | Session validation | Routes, Canvas |
| `cache.js` | Redis cache & rate limiters | Routes |
| `validation-utils.js` | Input validation | Routes, Canvas |
| `validation.js` | Mongoose-style validators | Routes |
| `analytics-tracker.js` | Event tracking | Routes |
| `tracking-middleware.js` | Request tracking | Routes |
| `canvas-tool-definitions.js` | 35+ canvas tools | Canvas, Routes |
| `canvas-tool-executor.js` | Canvas tool exec engine | Routes |
| `tool-definitions.js` | 19+ universal tools | Routes |
| `agent-tools-service.js` | Tool execution dispatch | Routes |
| `agent-memory-service.js` | Agent memory CRUD | Routes |
| `ai-canvas-provider.js` | AI client (OpenAI, Claude, etc) | Canvas, Routes |
| `db.js` | Database query helpers | Routes |

## Architecture

```
backend/
├── lib/
│   ├── index.js (exports all)
│   ├── prisma.js (database)
│   ├── cache.js (redis)
│   ├── auth-middleware.js (authentication)
│   └── ... (utilities)
│
├── routes/
│   └── *.js (uses lib utilities via middleware)
│
└── services/
    ├── buildService.js
    ├── terminalService.js
    ├── editorBridge.js
    └── videoEditorService.js (used by canvas-app)

canvas-app/
├── hooks/
│   ├── useBuild.ts → imports buildService
│   ├── useEditor.ts → imports editorBridge
│   ├── useTerminal.ts → imports terminalService
│   └── useVideoEditor.ts → imports videoEditorService
└── stores/
    └── videoEditorStore.ts
```

## Backend/Services vs Backend/Lib

| Aspect | Services | Lib |
|--------|----------|-----|
| **Purpose** | Business logic for specific domains | Shared utilities & infrastructure |
| **Size** | Larger (100-900 lines) | Smaller (50-500 lines) |
| **Used By** | Canvas + Routes | Routes only (+ Canvas via index.js) |
| **Examples** | buildService, videoEditorService | prisma, cache, validators |

## Dead Code Note

`backend/lib/index.js` contains adapter class definitions (~1500 lines) for:
- CommunityPost, CommunityComment, CommunityLike, CommunityGroup, CommunityMembership, CommunityEvent, CommunityModeration, CommunityMetrics
- LabExperiment

These are exported but **not imported anywhere**. They were removed from individual model files but the adapter classes remain in index.js for future reference. Consider removing in a dedicated cleanup pass.

## How to Add New Shared Utilities

1. Create file in `backend/lib/newUtility.js`
2. Export from `backend/lib/index.js`
3. Import in routes or canvas-app:
   ```javascript
   import { newUtility } from '../../backend/lib/index.js';
   ```
