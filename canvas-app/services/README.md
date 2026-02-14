# Canvas-App API Client Architecture

## Overview
`canvasApi` provides a thin HTTP wrapper layer for canvas-app to call backend endpoints. Canvas-app is a **browser SPA** that **cannot import backend/services directly**—it MUST use HTTP to communicate with the backend.

## Architectural Pattern

```
Canvas-App (Browser)
    ↓ (HTTP API calls)
canvasApi wrapper (src/services/canvasApi.ts)
    ↓ (maps to)
Backend API Routes (/api/canvas/*)
    ↓ (orchestrate)
Backend Services (buildService, videoEditorService, etc.)
    ↓ (use)
Backend Libraries (prisma, cache, validation, etc.)
```

## API Categories

### Build API (`canvasBuildAPI`)
```typescript
import canvasApi from '../services/canvasApi';

// Start a build
const result = await canvasApi.build.startBuild('project-123', {
  framework: 'react',
  buildCommand: 'npm run build',
  outputDir: 'dist',
});
// Returns: { id, status, logs }

// Check build status
const status = await canvasApi.build.getBuildStatus(buildId);

// Cancel build
await canvasApi.build.cancelBuild(buildId);
```

**Backend Implementation:**
- Route: `/api/canvas/build` (POST, GET, DELETE)
- Service: `backend/services/buildService.js`
- Orchestrates: Project bundling, npm build, output compilation

### Terminal API (`canvasTerminalAPI`)
```typescript
// Execute a command in sandbox
const result = await canvasApi.terminal.executeCommand('npm run dev');
// Returns: { output, exitCode, duration, source }

// Connect to sandbox session
await canvasApi.terminal.connectSandbox('sandbox-id-123');

// Disconnect from sandbox
await canvasApi.terminal.disconnectSandbox('sandbox-id-123');
```

**Backend Implementation:**
- Route: `/api/canvas/terminal/execute` (POST)
- Service: `backend/services/terminalService.js`
- Executes: Commands in isolated sandbox environments

### Video Editor API (`canvasVideoAPI`)
```typescript
// Upload video file
const result = await canvasApi.video.uploadVideo(file);
// Returns: { url, duration, format, size }

// Get video metadata
const meta = await canvasApi.video.getMetadata(videoUrl);
// Returns: { duration, width, height, fps, codecs }

// AI plan from natural language
const plan = await canvasApi.video.planVideo('project-123', 'add captions and slow motion');
// Returns: { steps: [{ tool, action, params }], interpretation }

// Execute a video tool
const result = await canvasApi.video.executeVideoTool({
  tool: 'ffmpeg',
  action: 'add_captions',
  params: { videoFile: '...', subtitle: '...' }
});
// Returns: { url, format, size }

// Export final video
const exported = await canvasApi.video.exportVideo('project-123', 'mp4');
```

**Backend Implementation:**
- Route: `/api/canvas/video/*` (POST)
- Service: `backend/services/videoEditorService.js`
- Supports: Upload, metadata, planning, execution, export

### Editor API (`canvasEditorAPI`)
```typescript
// Save project state
await canvasApi.editor.saveProject({
  files: [...],
  settings: {...},
  metadata: {...}
});

// Load project
const project = await canvasApi.editor.loadProject('project-123');

// List all projects
const projects = await canvasApi.editor.listProjects();
```

**Backend Implementation:**
- Route: `/api/canvas/editor/*` (POST, GET)
- Service: `backend/services/canvasFileManager.js`
- Stores: Project files, settings, history

### Agent/Orchestrator API (`canvasAgentAPI`)
```typescript
// Stream AI agent responses
const response = await canvasApi.agent.agentStream(
  'project-123',
  'Generate a React component for...',
  'claude' // provider
);

// Handle SSE stream
const reader = response.body.getReader();
const decoder = new TextDecoder();
let result = '';
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  result += decoder.decode(value);
}

// Execute a tool from agent
const toolResult = await canvasApi.agent.executeTool({
  tool: 'codeGenerationAgent',
  params: {...}
});
```

**Backend Implementation:**
- Route: `/api/canvas/agent-stream` (POST)
- Service: `backend/services/orchestrator.js`
- Uses: All specialized agents, canvas tools, etc.

## Usage in Canvas-App Hooks

### `hooks/useBuild.ts`
```typescript
import canvasApi from '../services/canvasApi';

const triggerBuild = async (projectId) => {
  const result = await canvasApi.build.startBuild(projectId, {...});
  
  // Poll for completion
  while (true) {
    const status = await canvasApi.build.getBuildStatus(result.id);
    if (status.status === 'success' || status.status === 'error') break;
  }
};
```

### `hooks/useTerminal.ts`
```typescript
const executeCommand = async (terminalId, command) => {
  const result = await canvasApi.terminal.executeCommand(command);
  store.addOutput(terminalId, result.output);
};
```

### `hooks/useVideoEditor.ts`
```typescript
const uploadVideo = async (file) => {
  const result = await canvasApi.video.uploadVideo(file);
  store.setProject({ sourceFile: result.url });
};

const planEdit = async (prompt) => {
  const plan = await canvasApi.video.planVideo(projectId, prompt);
  store.setPlan(plan);
};

const executePlan = async () => {
  for (const step of store.activePlan.steps) {
    const result = await canvasApi.video.executeVideoTool(step);
  }
};
```

## Adding New Canvas APIs

1. **Create backend route** in `backend/routes/canvas-routes.js`:
   ```javascript
   router.post('/canvas/new-feature', requireAuth, async (req, res) => {
     const result = await newFeatureService.execute(req.body);
     res.json({ success: true, data: result });
   });
   ```

2. **Add API wrapper** in `canvas-app/services/canvasApi.ts`:
   ```typescript
   export const canvasNewFeatureAPI = {
     async executeFeature(params) {
       const response = await fetch('/api/canvas/new-feature', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(params),
       });
       return response.json();
     },
   };
   ```

3. **Update default export**:
   ```typescript
   export default {
     // ... existing
     newFeature: canvasNewFeatureAPI,
   };
   ```

4. **Use in canvas-app hooks/components**:
   ```typescript
   import canvasApi from '../services/canvasApi';
   
   const result = await canvasApi.newFeature.executeFeature({...});
   ```

## Key Principles

1. **Browser SPA Limitation**: Canvas-app runs in the browser and cannot import Node.js backend services directly
2. **HTTP Communication**: All backend access goes through API endpoints
3. **Thin Wrapper**: canvasApi is just a HTTP fetch wrapper, not business logic
4. **Backwards Compatible**: Adds methods without breaking existing ones
5. **Consistent Naming**: API method names match hook names and service functions
6. **Error Handling**: Hooks/components handle fetch errors, API wrapper just passes through

## Architecture Diagram

```
              Backend Tier
    ┌──────────────────────────┐
    │ Express Server (3005)    │
    │  - CORS middleware       │
    │  - Rate limiting         │
    │  - Auth validation       │
    └────────┬─────────────────┘
             │
    ┌────────▼─────────────┐
    │   API Routes         │
    │ /api/canvas/*        │
    └────────┬─────────────┘
             │
    ┌────────▼──────────────────┐
    │  Backend Services (40+)   │
    │  - buildService           │
    │  - videoEditorService     │
    │  - orchestrator           │
    │  - agents                 │
    │  - ...                    │
    └────────┬──────────────────┘
             │
    ┌────────▼──────────────────┐
    │  Backend Libraries        │
    │  - Prisma ORM             │
    │  - Cache/Redis            │
    │  - AI providers           │
    │  - Validation             │
    └──────────────────────────┘

              Canvas-App Tier (Port 3001)
    ┌──────────────────────────┐
    │ React SPA (Browser)      │
    │  - hooks/* (use canvasApi)
    │  - components/*          │
    │  - stores/*              │
    └────────┬─────────────────┘
             │
    ┌────────▼────────────────────────┐
    │ canvasApi (HTTP Wrapper)        │
    │ src/services/canvasApi.ts       │
    │  - canvasBuildAPI               │
    │  - canvasTerminalAPI            │
    │  - canvasVideoAPI               │
    │  - canvasEditorAPI              │
    │  - canvasAgentAPI               │
    └────────┬────────────────────────┘
             │
             └──────► HTTP Requests
                     to /api/canvas/*
```

## Error Handling

Hooks should wrap canvasApi calls in try-catch:

```typescript
try {
  const result = await canvasApi.build.startBuild(projectId, config);
  // Handle success
} catch (error) {
  console.error('Build API error:', error);
  // Show error UI
}
```

## Performance

- Use polling with exponential backoff for long operations (builds, video processing)
- Cache metadata/results in Zustand stores to avoid repeated API calls
- Stream responses (SSE) for real-time agent output

## Authentication

All API calls automatically include:
- Session cookies (set by backend auth middleware)
- CORS headers (configured in backend/server-simple.js)
- Content-Type headers

Authentication is validated server-side via `requireAuth` middleware on protected routes.
