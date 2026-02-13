# 🖼️ Image Generation — Full Audit & Re-engineering Plan

> Created: June 2025  
> Goal: Eliminate the broken Stability AI → base64 chain, use what we already have (DALL-E 3 → URL → S3)

---

## 1. WHAT EXISTS NOW (Current State)

### Image Generation Entry Points (5 total — 3 are duplicates/broken)

| # | File | Provider | Returns | Used By | Status |
|---|------|----------|---------|---------|--------|
| 1 | `backend/lib/agent-tools-service.js` → `generateImage()` (line 2045) | **Stability AI** (via frontend proxy) | base64 → tries S3 | AI Agent chat (`generate_image` tool) | ❌ BROKEN — circular dependency, base64 explosion |
| 2 | `frontend/app/api/lab/image-generation/route.ts` (154 lines) | **Stability AI** SDXL v1 | base64 data URL | Agent tool #1 above + Lab Image Playground page | ❌ BROKEN — returns 500KB+ base64 strings |
| 3 | `backend/services/media-service.js` → `generateImage()` (line 100) | **OpenAI DALL-E 3** | URL → downloads → S3 → returns S3 URL | `/api/media/generate-image` route | ✅ PERFECT — exactly what we need |
| 4 | `backend/lib/multimodal-ai-service.js` → `generateImageOpenAI()` (line 763) | **OpenAI DALL-E 3** | base64 (b64_json) | Class method, not used by agent tools | ⚠️ Works but uses base64 unnecessarily |
| 5 | `frontend/app/api/agents/multimodal/route.ts` → `handleImageGeneration()` (line 163) | **OpenAI DALL-E 3** | URL (`response_format: 'url'`) | Frontend multimodal endpoint | ✅ GOOD — returns URL, but lives in frontend |

### The Broken Chain (Current Agent Image Flow)

```
User: "generate an image of a sunset"
  → AI model calls generate_image tool
    → frontend/chat-stream/route.ts dispatches to backend
      → backend/agent-tools-service.js generateImage()
        → fetch(FRONTEND_URL + '/api/lab/image-generation')  ← WRONG: Backend calls Frontend!
          → frontend/route.ts calls Stability AI SDXL v1
          → Stability AI returns: { artifacts: [{ base64: "500KB+ string" }] }
          → Frontend builds: "data:image/png;base64,{500KB+}"
        ← Returns 500KB+ base64 string to backend
        → Backend tries to decode base64 → upload to S3
        → If S3 works: returns S3 URL ✅
        → If S3 fails: returns warning (no image shown) ❌
      ← Tool result sent back to AI model
    → AI model sees image URL (or warning) in tool result
  → Response streamed to user
```

**Problems with this chain:**
1. **Circular dependency** — Backend calls Frontend to do work. Backend should be self-sufficient.
2. **Stability AI SDXL v1** — Old model, only returns base64 in JSON mode. No URL option.
3. **500KB+ base64 transfer** — Moves through 3 network hops (Stability→Frontend→Backend→S3).
4. **Fragile S3 step** — If S3 upload fails, no image is shown at all.
5. **Frontend has STABILITY_API_KEY** — API keys should live in backend only.
6. **OPENAI_API_KEY already in backend** — DALL-E 3 returns URLs directly. Zero base64 needed.

### Other Stability AI Usage

| File | Purpose | Status |
|------|---------|--------|
| `frontend/app/api/lab/neural-art/route.ts` | Image-to-image style transfer (van Gogh, Picasso, etc.) | ⚠️ Separate feature (lab), keep for now — not in agent flow |
| `frontend/app/api/lab/image-generation/route.ts` | Text-to-image for Lab Playground page | ❌ Should be migrated to DALL-E 3 |

### What We Already Have That Works

| Resource | Location | Details |
|----------|----------|---------|
| DALL-E 3 integration (URL-based!) | `backend/services/media-service.js` line 100 | Calls `openai.images.generate()`, downloads URL → S3 → returns S3 URL. **EXACTLY what agent needs.** |
| S3 upload utility | `backend/services/media-service.js` line 22 (`uploadImageToS3`) | Takes buffer + filename → S3 URL. Already proven. |
| Agent S3 upload | `backend/lib/agent-tools-service.js` line 1652 (`createFile`) | Hybrid storage: binary files → S3 automatically. |
| Media API route | `backend/routes/media-routes.js` line 44 | `POST /api/media/generate-image` — exposes DALL-E 3 with S3 storage. Already mounted! |
| OPENAI_API_KEY | `backend/.env` line 41 | Active, working. Used by media-service already. |
| S3 bucket | `onelastai-bucket` in `ap-southeast-1` | Working, images already stored there. |

---

## 2. WHAT WE NEED (Target State)

### The Correct Chain (New Agent Image Flow)

```
User: "generate an image of a sunset"
  → AI model calls generate_image tool
    → frontend/chat-stream/route.ts dispatches to backend
      → backend/agent-tools-service.js generateImage()
        → OpenAI DALL-E 3 API (response_format: 'url')
        ← Returns temporary URL (valid ~1 hour)
        → Download image from URL → Buffer
        → Upload Buffer to S3 via createFile()
        ← Returns permanent S3 URL
      ← Tool result: { success: true, url: "https://s3.../image.png", downloadUrl: "..." }
    → AI model sees S3 URL, includes in response as ![image](url)
  → Response streamed to user with clickable image
```

**Advantages:**
1. **No base64 at any step** — URL-based from start to finish.
2. **No frontend dependency** — Backend directly calls OpenAI API.
3. **Permanent S3 URLs** — DALL-E 3 URLs expire; S3 URLs don't.
4. **Style mapping** — DALL-E 3's `style: 'vivid' | 'natural'` + prompt engineering replaces Stability's 8 styles.
5. **Better quality** — DALL-E 3 produces superior images and auto-enhances prompts.
6. **Cheaper** — Stability AI bills per credit; DALL-E 3 at $0.04/image (standard) is cost-effective.

---

## 3. EXISTING vs NEEDED (Remove / Keep / Add)

### ❌ REMOVE (Useless)

| What | File | Why Remove |
|------|------|-----------|
| `FRONTEND_URL` dependency | `agent-tools-service.js` line 2040 | Backend shouldn't call frontend |
| `fetch(FRONTEND_URL + '/api/lab/image-generation')` | `agent-tools-service.js` line 2054 | The entire Stability AI proxy call |
| Base64 decode + S3 upload logic | `agent-tools-service.js` lines 2069-2120 | No base64 to decode anymore |
| `STABILITY_API_KEY` usage in agent flow | — | Not needed for agent image gen |

### ✅ KEEP (Already Good)

| What | File | Why Keep |
|------|------|---------|
| Tool definition `generate_image` | `agent-tools-service.js` line 393 | Interface to AI model stays the same |
| Tool result formatter | `agent-tools-service.js` line 5383 | Already handles URL-based results |
| `createFile()` S3 upload | `agent-tools-service.js` line 1652 | Works for binary storage |
| Chat-stream call limits | `chat-stream/route.ts` line 799 | `generate_image: 3` limit is good |
| Chat-stream base64 stripping | `chat-stream/route.ts` | Safety net (won't trigger but good to keep) |
| Frontend `extractMediaImages()` | `UniversalAgentChat.tsx` line 202 | Extracts S3 URLs for rendering |
| `media-service.js` DALL-E 3 | `backend/services/media-service.js` | Reference implementation, already works |
| Lab Image Playground page | `frontend/app/lab/image-playground/page.tsx` | Separate feature, update later |
| Lab Neural Art (Stability AI) | `frontend/app/api/lab/neural-art/route.ts` | Image-to-image is a different feature |
| `multimodal-ai-service.js` | `backend/lib/multimodal-ai-service.js` | Used by other features, not agent tools |

### ➕ ADD (Needed)

| What | Where | Details |
|------|-------|---------|
| Direct DALL-E 3 call | `agent-tools-service.js` `generateImage()` | `openai.images.generate({ response_format: 'url' })` |
| URL download → S3 pipeline | `agent-tools-service.js` `generateImage()` | `fetch(url) → buffer → createFile()` |
| DALL-E 3 style mapping | `agent-tools-service.js` `generateImage()` | Map 8 styles to DALL-E 3 prompt modifiers + `style: 'vivid'/'natural'` |
| DALL-E 3 size mapping | `agent-tools-service.js` `generateImage()` | Map width×height to DALL-E 3 sizes: `1024x1024`, `1792x1024`, `1024x1792` |
| Update tool definition | `agent-tools-service.js` line 393 | Update sizes to DALL-E 3 supported sizes |
| Update frontend tool def | `chat-stream/tool-definitions.ts` line 444 | Match new sizes |

---

## 4. DALL-E 3 Style Mapping

Current Stability AI styles → DALL-E 3 equivalents (via prompt engineering):

| Stability Style | DALL-E 3 `style` | Prompt Modifier |
|----------------|-------------------|-----------------|
| `realistic` | `natural` | *(none — DALL-E 3 is realistic by default)* |
| `artistic` | `vivid` | `artistic painting, creative expression, vibrant colors` |
| `anime` | `vivid` | `anime style, manga art, Japanese animation, cel-shaded` |
| `oil-painting` | `natural` | `oil painting, classical art, textured brushstrokes, rich colors` |
| `watercolor` | `vivid` | `watercolor painting, soft colors, flowing edges, delicate` |
| `digital-art` | `vivid` | `digital art, modern illustration, clean lines, vibrant` |
| `3d-render` | `vivid` | `3D render, octane render, detailed lighting, photorealistic CGI` |
| `pixel-art` | `vivid` | `pixel art, retro 8-bit style, nostalgic gaming aesthetic` |

## 5. DALL-E 3 Size Mapping

| Current (width×height) | DALL-E 3 Size | Notes |
|------------------------|---------------|-------|
| 1024×1024 | `1024x1024` | Square (default) |
| 1792×1024 | `1792x1024` | Landscape |
| 1024×1792 | `1024x1792` | Portrait |
| Other combos | → Nearest match | Map to closest supported size |

---

## 6. IMPLEMENTATION PLAN

### Step 1: Rewrite `generateImage()` in `agent-tools-service.js`
- Remove FRONTEND_URL fetch to Stability AI
- Add direct OpenAI DALL-E 3 call with `response_format: 'url'`
- Add style prompt mapping
- Add size mapping to DALL-E 3 supported dimensions
- Download URL → buffer → `createFile()` → S3 URL
- Return clean result with S3 URL

### Step 2: Update tool definitions
- Update `agent-tools-service.js` tool definition (sizes, description)
- Update `chat-stream/tool-definitions.ts` (sizes, description)

### Step 3: Update Lab Image Playground
- Change `frontend/app/lab/image-playground/page.tsx` to call backend API instead of Stability AI
- OR keep separate for now (lower priority)

### Step 4: Verify & deploy
- Test locally
- Commit, push, deploy to production
