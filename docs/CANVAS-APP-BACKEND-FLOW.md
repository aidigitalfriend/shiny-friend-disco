# Canvas-App → Backend/Lib Usage Map (Current Implementation)

## How Canvas-App Actually Uses Backend/Lib Today

### Route 1: Build Pipeline
```
Canvas-App
  ↓ canvasApi.build.startBuild()
  ↓ Calls: POST /api/canvas/build
  ↓ Backend Route: canvas-routes.js
  ↓ Uses Service: buildService.js
  ↓ Uses Lib: 
     • cache.js (rate limiting)
     • validation-utils.js (input validation)
     • prisma.js (save build history)
  ↓ Returns: { status, id, logs }
  ↓ Canvas-App receives data & updates UI
```

**Canvas-App Code:**
```typescript
// hooks/useBuild.ts
const result = await canvasApi.build.startBuild(projectId, {
  framework: 'react',
  buildCommand: 'npm run build'
});
```

**Backend Flow:**
```javascript
// routes/canvas-routes.js (exists in routes/)
router.post('/canvas/build', requireAuth, rateLimiter, async (req, res) => {
  // validateInput() from validation-utils.js
  const { projectId, config } = req.body;
  
  // Call buildService which uses:
  // - cache.js for build state
  // - prisma.js for persistence
  const result = await buildService.startBuild(projectId, config);
  
  res.json(result);
});
```

---

### Route 2: Terminal Execution
```
Canvas-App
  ↓ canvasApi.terminal.executeCommand('npm run dev')
  ↓ Calls: POST /api/canvas/terminal/execute
  ↓ Backend Route: canvas-routes.js
  ↓ Uses Service: terminalService.js
  ↓ Uses Lib:
     • cache.js (session state)
     • validation-utils.js (command validation)
  ↓ Returns: { output, exitCode, duration }
  ↓ Canvas-App displays in terminal UI
```

**Canvas-App Code:**
```typescript
// hooks/useTerminal.ts
const result = await canvasApi.terminal.executeCommand('npm run dev');
store.addOutput(terminalId, result.output);
```

**Backend Flow:**
```javascript
router.post('/canvas/terminal/execute', requireAuth, async (req, res) => {
  const { command } = req.body;
  
  // terminalService execution
  // Uses cache.js for session management
  const result = await terminalService.execute(command);
  
  res.json(result);
});
```

---

### Route 3: Video Processing
```
Canvas-App
  ↓ canvasApi.video.uploadVideo(file)
  ↓ Calls: POST /api/canvas/video/upload
  ↓ Backend Route: canvas-routes.js
  ↓ Uses Service: videoEditorService.js
  ↓ Uses Lib:
     • image-processing-service.js (thumbnail)
     • video-processing-service.js (encoding)
     • prisma.js (save metadata)
     • cache.js (cache video info)
  ↓ Returns: { url, duration, format }
  ↓ Canvas-App stores in videoEditorStore
```

**Canvas-App Code:**
```typescript
// hooks/useVideoEditor.ts
const result = await canvasApi.video.uploadVideo(file);
store.setProject({ sourceFile: result.url });
```

**Backend Flow:**
```javascript
router.post('/canvas/video/upload', requireAuth, upload.single('video'), async (req, res) => {
  // videoEditorService handles upload
  // Which uses:
  // - video-processing-service.js for encoding
  // - image-processing-service.js for thumbnails
  // - prisma.js to save project metadata
  // - cache.js to cache video info
  
  const result = await videoEditorService.uploadVideo(req.file);
  res.json(result);
});
```

---

### Route 4: Project Editor Save
```
Canvas-App
  ↓ canvasApi.editor.saveProject(projectData)
  ↓ Calls: POST /api/canvas/editor/save
  ↓ Backend Route: canvas-routes.js
  ↓ Uses Lib:
     • prisma.js (save to DB)
     • validation-utils.js (validate project schema)
     • cache.js (invalidate project cache)
  ↓ Returns: { success, projectId }
  ↓ Canvas-App confirms save in UI
```

**Canvas-App Code:**
```typescript
// hooks/useEditor.ts
await canvasApi.editor.saveProject({
  files: store.openedTabs,
  settings: store.editorSettings
});
```

**Backend Flow:**
```javascript
router.post('/canvas/editor/save', requireAuth, async (req, res) => {
  const { files, settings } = req.body;
  
  // Validate with validation-utils.js
  validate(files, PROJECT_SCHEMA);
  
  // Save with prisma.js
  const project = await prisma.canvasProject.upsert({
    where: { id: req.body.projectId },
    create: { ...req.body, userId: req.userId },
    update: { ...req.body },
  });
  
  // Invalidate cache
  cache.delete(`project:${project.id}`);
  
  res.json({ success: true, projectId: project.id });
});
```

---

### Route 5: AI Agent Stream
```
Canvas-App
  ↓ canvasApi.agent.agentStream(prompt) → SSE stream
  ↓ Calls: POST /api/canvas/agent-stream
  ↓ Backend Route: canvas-routes.js
  ↓ Uses Service: orchestrator.js
  ↓ Uses Lib:
     • agent-tools-service.js (tools registry)
     • agent-memory-service.js (conversation memory)
     • agent-intelligence-service.js (reasoning)
     • agent-strict-prompts.js (system prompts)
     • ai-canvas-provider.js (LLM calls)
     • canvas-tool-definitions.js (tool schemas)
     • cache.js (cache tool definitions)
  ↓ Returns: SSE stream of agent responses
  ↓ Canvas-App streams chunks to chat UI
```

**Canvas-App Code:**
```typescript
// Similar to routes/studio-routes.js universal-chat
const response = await canvasApi.agent.agentStream(
  projectId,
  'Generate a React component for...',
  'claude'
);

const reader = response.body.getReader();
// Stream events to chat UI
```

**Backend Flow:**
```javascript
router.post('/canvas/agent-stream', requireAuth, async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  
  // orchestrator coordinates everything:
  // - agentToolsService loads tools
  // - agentMemoryService retrieves context
  // - agentIntelligenceService reasons
  // - aiCanvasProvider calls Claude/GPT
  
  const stream = await orchestrator.generateStream({
    prompt: req.body.prompt,
    projectContext: req.body.projectId,
    tools: canvasToolDefinitions, // from lib
  });
  
  for await (const chunk of stream) {
    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  }
  res.end();
});
```

---

## Backend/Lib File → Usage Matrix

| Backend/Lib File | Build | Terminal | Video | Editor | Agent | Status |
|---|---|---|---|---|---|---|
| **prisma.js** | ✅ | ❌ | ✅ | ✅ | ❌ | Active |
| **cache.js** | ✅ | ✅ | ✅ | ✅ | ✅ | Active |
| **validation-utils.js** | ✅ | ✅ | ✅ | ✅ | ❌ | Active |
| **auth-middleware.js** | ✅ | ✅ | ✅ | ✅ | ✅ | Active (ALL routes) |
| **tracking-middleware.js** | ✅ | ✅ | ✅ | ✅ | ✅ | Active (ALL routes) |
| **canvas-tool-definitions.js** | ❌ | ❌ | ❌ | ❌ | ✅ | Active (agents only) |
| **canvas-tool-executor.js** | ❌ | ❌ | ❌ | ❌ | ✅ | Active (agents only) |
| **image-processing-service.js** | ❌ | ❌ | ✅ | ❌ | ❌ | Active (video processing) |
| **video-processing-service.js** | ❌ | ❌ | ✅ | ❌ | ❌ | Active (video processing) |
| **agent-tools-service.js** | ❌ | ❌ | ❌ | ❌ | ✅ | Active (AI orchestration) |
| **agent-memory-service.js** | ❌ | ❌ | ❌ | ❌ | ✅ | Active (AI context) |
| **agent-intelligence-service.js** | ❌ | ❌ | ❌ | ❌ | ✅ | Active (AI reasoning) |
| **ai-canvas-provider.js** | ❌ | ❌ | ❌ | ❌ | ✅ | Active (LLM calls) |
| archive-processing-service.js | ❌ | ❌ | ❌ | ❌ | ❌ | Unused |
| analytics-tracker.js | ✅ | ✅ | ✅ | ✅ | ✅ | Active (event tracking) |
| stripe.js | ❌ | ❌ | ❌ | ❌ | ❌ | (Billing routes) |
| Others | ❌ | ❌ | ❌ | ❌ | ❌ | Various |

**Legend**: ✅ = Used | ❌ = Not used in this route | (Note: All routes use auth-middleware & tracking)

---

## Summary: Canvas-App Access Pattern

### ✅ Current Implementation (CORRECT)

```
Canvas-App Hook
    ↓
canvasApi.wrapper (HTTP fetch)
    ↓
/api/canvas/* Route
    ↓ (Express middleware)
    ├─ requireAuth (auth-middleware.js)
    ├─ rateLimiters (cache.js)
    ├─ trackingMiddleware (tracking-middleware.js)
    ↓
Backend Service (buildService, videoEditorService, etc)
    ↓
Uses Backend/Lib (prisma, cache, validation, agents, AI)
    ↓
Returns JSON to Canvas-App
```

### 🔴 What NOT to do

```
❌ DON'T: Canvas-App directly imports backend/lib
import { prisma } from '../../backend/lib';  // WRONG!
import agent from '../../backend/lib/agent-tools'; // WRONG!

❌ This fails because:
   - Browser can't run Node.js code
   - No module resolution in browser context
   - Missing dependencies (Prisma client needs env vars, etc)
```

---

## Adding New Canvas Features

To add new functionality that uses backend/lib:

### Step 1: Create Backend Route
```javascript
// backend/routes/canvas-routes.js
router.post('/canvas/my-feature', requireAuth, async (req, res) => {
  // Use backend/lib here
  const result = await prisma.canvasProject.find(...);
  const validated = validateInput(req.body);
  const cached = cache.get(`key:${id}`);
  
  res.json(result);
});
```

### Step 2: Add canvasApi Wrapper
```typescript
// canvas-app/services/canvasApi.ts
export const canvasMyFeatureAPI = {
  async doSomething(params) {
    const response = await fetch('/api/canvas/my-feature', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return response.json();
  },
};
```

### Step 3: Use in Canvas Hook/Component
```typescript
// canvas-app/hooks/useMyFeature.ts
import canvasApi from '../services/canvasApi';

const doSomething = async (params) => {
  const result = await canvasApi.myFeature.doSomething(params);
  // Update UI with result
};
```

**Result**: Canvas-App now has access to backend/lib functionality via proper HTTP boundary! ✅
