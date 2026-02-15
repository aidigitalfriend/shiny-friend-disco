# Agent Chat System — Current Setup & Issues

## 1. REQUEST FLOW (How a message goes from user → AI → response)

```
User types message
        ↓
Frontend: UniversalAgentChat.tsx → sendMessageWithText()
        ↓
POST /api/agent/chat-stream (SSE stream)
        ↓
Backend: agent-chat-stream.js
   1. Loads STRICT_AGENT_PROMPT for agent (e.g. "ben-sega")
   2. Builds system prompt + conversation history
   3. Starts PROVIDER CASCADE:
      anthropic → openai → mistral → xai → groq → cerebras
   4. First working provider streams tokens back via SSE
        ↓
Frontend receives SSE events:
   - { token: "..." }        → appends to message content
   - { event: "tool_call" }  → shows "🔧 Using tool_name..."
   - { event: "tool_result" } → shows "✅ completed" / "❌ failed"
   - { done: true }          → marks streaming complete
        ↓
Message renders via ReactMarkdown
```

---

## 2. PROVIDER CASCADE SETUP

| Provider   | Models                                        | Max Tokens | Tools? |
|-----------|-----------------------------------------------|-----------|--------|
| Anthropic | claude-sonnet-4, claude-3.5-sonnet, claude-3.5-haiku | 8,192     | ✅ Yes  |
| OpenAI    | gpt-4o, gpt-4o-mini, gpt-4-turbo              | 16,384    | ✅ Yes  |
| Mistral   | mistral-large, mistral-small, codestral       | 16,384    | ✅ Yes  |
| xAI       | grok-2-latest, grok-3-mini-fast               | 32,768    | ✅ Yes  |
| Groq      | llama-3.3-70b, llama-3.1-8b                   | 8,192     | ✅ Yes  |
| Cerebras  | llama-3.3-70b, llama3.1-8b                    | 8,192     | ✅ Yes  |
| **TOTAL** |                                               | **90,112** | **All** |

**How cascade works:** Tries Anthropic first. If it hits token limit (response truncated), the NEXT provider picks up and continues. If a provider errors, skip to next. Only fails if ALL providers fail.

---

## 3. TOOL CALLING FLOW

Only Anthropic and OpenAI support tool calling. The backend has 50+ tools.

```
AI decides to call a tool (e.g. create_file, web_search, generate_image)
        ↓
Backend: agent-chat-stream.js tool loop (MAX 3 rounds)
   1. Sends SSE: { event: "tool_call", tool_name, tool_args }
   2. Calls executeToolCall() → HTTP POST to localhost:3005/api/agents/tools/execute
   3. agent-tools-service.js executes the actual tool
   4. Sends SSE: { event: "tool_result", tool_name, success, summary }
   5. Feeds result back to AI → AI may call another tool or write final response
        ↓
Frontend: Appends tool indicators to message content
   - "🔧 **Using web_search...**"
   - "✅ **web_search** completed"
```

**Per-tool limits per response:**
- generate_image: max 3
- generate_video: max 2
- create_file: max 3
- read_file: max 3
- list_files: max 3

---

## 4. SYSTEM PROMPT (What the AI sees)

The AI receives:
1. **Agent personality prompt** — from `agent-strict-prompts.js` (e.g. Ben Sega's retro gaming personality)
2. **Tool behavior rules** — appended automatically:
   - "Write code DIRECTLY in chat using markdown code blocks, NOT create_file"
   - "Only use create_file when user explicitly says save/download file"
   - Image generation rules (max 2, no base64, no URLs in text)
   - No roleplay actions (*gasps*, *throws hands*)
3. **50+ tool definitions** — in Anthropic format, AI decides when to use them

---

## 5. FRONTEND MESSAGE RENDERING (Current)

```
Message bubble (max-w-[80%], rounded-2xl)
  └─ <ReactMarkdown>
       ├─ If streaming: shows FULL content (text + code blocks inline)
       └─ If done: shows TEXT ONLY (code blocks extracted out)

CollapsibleCodePanel (below bubble)
  └─ Only appears after streaming finishes
  └─ Each code block: language label, line count, copy button, expand/collapse
```

---

## 6. KNOWN ISSUES (Current)

### ISSUE A: maxTokens = 4000 — RESPONSE GETS CUT OFF
**Location:** Frontend sends `settings.maxTokens = 4000` in the POST body.
**File:** `UniversalAgentChat.tsx` → `sendMessageWithText()` → POST body
**Problem:** 4000 tokens ≈ 3000 words. A full HTML game is 500+ lines = 8000+ tokens. The response gets truncated mid-code. The cascade then tries to continue with next provider but context is lost.
**Backend:** `agent-chat-stream.js` line ~264: uses `requestedMaxTokens` from body settings.
**Default:** Comes from `ChatSettingsPanel.tsx` → `settings.maxTokens` default.

### ISSUE B: Code block regex — Edge case with truncated responses
**Location:** `extractCodeBlocks()` in UniversalAgentChat.tsx line 224
**Regex:** `` /```(\w*)\n([\s\S]*?)```/g ``
**Problem:** If AI response is cut off mid-code-block (no closing ``` found), the regex won't match. The code stays in the chat bubble because it's not a complete code block. This is directly caused by Issue A (maxTokens too low).

### ISSUE C: Old errors still in logs (FIXED in code, not yet visible in new logs)
- `modify_file` crash: `previousVersions.push()` — field doesn't exist in Prisma schema → **FIXED** (removed)
- `read_file` crash: `lastAccessedAt` update → **FIXED** (removed)
- Cascade URL bug: API key passed as URL for non-Anthropic providers → **FIXED** (added `providerConfig.apiUrl`)

---

## 7. FILE STRUCTURE

```
backend/routes/agent-chat-stream.js     — SSE streaming endpoint (1143 lines)
backend/lib/agent-strict-prompts.js     — Agent personality prompts (721 lines)
backend/lib/tool-definitions.js         — 50+ tool definitions + executeToolCall (1666 lines)
backend/lib/agent-tools-service.js      — Tool execution logic (5720 lines)
backend/routes/agent-memory-routes.js   — /api/agents/tools/execute endpoint
backend/routes/api-router.js            — Mounts chat-stream at /agent/chat-stream

frontend/components/universal-chat/
  UniversalAgentChat.tsx                — Main chat component (3634 lines)
  EnhancedChatLayout.tsx                — Layout wrapper with sidebar
  ChatRightPanel.tsx                    — Right toolbar (Canvas, theme, settings)
  ChatSettingsPanel.tsx                 — Agent settings (provider, model, maxTokens, temperature)
  canvas-build/                         — Separate Canvas IDE (NOT connected to agent chat)
```

---

## 8. DEPLOY PROCESS

```bash
# Local: commit + push
git add -A && git commit -m "message" && git push origin main

# Production: pull + build + restart
ssh ubuntu@47.130.228.100
cd /home/ubuntu/shiny-friend-disco
git reset --hard origin/main && git pull origin main

# Backend changes:
pm2 restart shiny-backend

# Frontend changes (MUST build first — runs npm start = production mode):
cd frontend && npm run build && cd .. && pm2 restart shiny-frontend
```

**CRITICAL:** Frontend runs `npm start` (production mode). `pm2 restart` alone does NOT rebuild. Must run `npm run build` in `/frontend` before restart.

---

## 9. RECOMMENDED FIXES

### Fix 1: Increase maxTokens default
**File:** `frontend/components/universal-chat/ChatSettingsPanel.tsx`
**Change:** Default `maxTokens` from 4000 → 8192 (or higher)
**Impact:** AI can finish writing full code without getting cut off

### Fix 2: Handle unclosed code blocks in extractCodeBlocks
**File:** `frontend/components/universal-chat/UniversalAgentChat.tsx`
**Change:** Add regex for unclosed blocks: `` /```(\w*)\n([\s\S]*)$/ `` as fallback
**Impact:** Even if response is truncated, partial code still goes to panel

### Fix 3: Verify frontend build includes latest changes
**Always:** Run `npm run build` in frontend dir before `pm2 restart shiny-frontend`
