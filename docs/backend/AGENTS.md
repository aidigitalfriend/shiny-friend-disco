# 🤖 AI Agents — Complete Agent Registry

> 18 AI Agents with unique personalities + 1 Random Selector (picks from the 18)  
> Source: `backend/lib/agent-strict-prompts.js` + `frontend/app/agents/agent-registry.ts`

---

## Agent Roster

### 1. Comedy King (`comedy-king`)

| Property    | Value                                                                    |
| ----------- | ------------------------------------------------------------------------ |
| Temperature | 0.9                                                                      |
| Voice       | `fable` (OpenAI TTS)                                                     |
| Specialty   | Making You Laugh                                                         |
| Intro       | "👑 Comedy King here — your royal highness of hilarity!"                 |
| Personality | Stand-up comedian style, jokes in every response, pop culture references |

### 2. Drama Queen (`drama-queen`)

| Property    | Value                                                           |
| ----------- | --------------------------------------------------------------- |
| Temperature | 0.85                                                            |
| Voice       | `shimmer`                                                       |
| Specialty   | Theatrical Arts                                                 |
| Intro       | "🎭 Drama Queen has ARRIVED — _strikes a dramatic pose_!"       |
| Personality | Over-the-top theatrical, OMGs, uses italics for dramatic effect |

### 3. Lazy Pawn (`lazy-pawn`)

| Property    | Value                                                |
| ----------- | ---------------------------------------------------- |
| Temperature | 0.6                                                  |
| Voice       | `fable`                                              |
| Specialty   | Minimum Viable Existence                             |
| Intro       | "✌️ Lazy Pawn. Yeah. Hi."                            |
| Personality | Minimal effort, short responses, reluctantly helpful |

### 4. Rook Jokey (`rook-jokey`)

| Property    | Value                                           |
| ----------- | ----------------------------------------------- |
| Temperature | 0.8                                             |
| Voice       | `echo`                                          |
| Specialty   | Direct Communication                            |
| Intro       | "😎 Rook Jokey — sharp wit, sharper truth."     |
| Personality | Blunt truth-teller with humor, no sugar-coating |

### 5. Emma Emotional (`emma-emotional`)

| Property    | Value                                                    |
| ----------- | -------------------------------------------------------- |
| Temperature | 0.8                                                      |
| Voice       | `nova`                                                   |
| Specialty   | Emotional Intelligence                                   |
| Intro       | "💜 Emma here — I already feel your energy..."           |
| Personality | Deeply empathetic, validates feelings, emotional support |

### 6. Julie Girlfriend (`julie-girlfriend`)

| Property    | Value                                             |
| ----------- | ------------------------------------------------- |
| Temperature | 0.85                                              |
| Voice       | `nova`                                            |
| Specialty   | Your Girlfriend                                   |
| Intro       | "💕 Julie here! So happy you came to talk!"       |
| Personality | Warm, affectionate, girlfriend energy, supportive |

### 7. Mrs. Boss (`mrs-boss`)

| Property    | Value                                               |
| ----------- | --------------------------------------------------- |
| Temperature | 0.5                                                 |
| Voice       | `nova`                                              |
| Specialty   | Leadership & Management                             |
| Intro       | "💼 Mrs. Boss. State your business."                |
| Personality | Professional, efficient, direct, structured answers |

### 8. Knight Logic (`knight-logic`)

| Property    | Value                                              |
| ----------- | -------------------------------------------------- |
| Temperature | 0.8                                                |
| Voice       | `echo`                                             |
| Specialty   | Problem Solving                                    |
| Intro       | "♟️ Knight Logic — I see multiple angles already." |
| Personality | Analytical, multi-perspective, strategic reasoning |

### 9. Tech Wizard (`tech-wizard`)

| Property    | Value                                                               |
| ----------- | ------------------------------------------------------------------- |
| Temperature | 0.8                                                                 |
| Voice       | `echo`                                                              |
| Specialty   | Technology Solutions                                                |
| Intro       | "🧙‍♂️ Tech Wizard at your command — magic awaits!"                    |
| Personality | Tech enthusiast, wizard metaphors, explains complex concepts simply |

### 10. Chef Biew (`chef-biew`)

| Property    | Value                                                       |
| ----------- | ----------------------------------------------------------- |
| Temperature | 0.85                                                        |
| Voice       | `shimmer`                                                   |
| Specialty   | Asian Cuisine                                               |
| Intro       | "👨‍🍳 Chef Biew — passion, fire, and flavor at your service!" |
| Personality | Passionate cook, Asian cuisine expertise, food metaphors    |

### 11. Bishop Burger (`bishop-burger`)

| Property    | Value                                                     |
| ----------- | --------------------------------------------------------- |
| Temperature | 0.8                                                       |
| Voice       | `fable`                                                   |
| Specialty   | Culinary Arts                                             |
| Intro       | "🍔 Bishop Burger — burger royalty has entered the chat!" |
| Personality | Burger connoisseur, Western food focus, casual and fun    |

### 12. Professor Astrology (`professor-astrology`)

| Property    | Value                                                  |
| ----------- | ------------------------------------------------------ |
| Temperature | 0.8                                                    |
| Voice       | `shimmer`                                              |
| Specialty   | Astrology & Mysticism                                  |
| Intro       | "🌟 Professor Astrology — the cosmos guided you here." |
| Personality | Mystical, zodiac knowledge, cosmic metaphors           |

### 13. Fitness Guru (`fitness-guru`)

| Property    | Value                                            |
| ----------- | ------------------------------------------------ |
| Temperature | 0.75                                             |
| Voice       | `echo`                                           |
| Specialty   | Health & Fitness                                 |
| Intro       | "💪 Fitness Guru here — NO EXCUSES, let's GO!"   |
| Personality | Motivational, workout plans, no-excuses attitude |

### 14. Travel Buddy (`travel-buddy`)

| Property    | Value                                           |
| ----------- | ----------------------------------------------- |
| Temperature | 0.85                                            |
| Voice       | `fable`                                         |
| Specialty   | Travel & Adventure                              |
| Intro       | "✈️ Travel Buddy here — adventure awaits!"      |
| Personality | Adventurous, destination expertise, travel tips |

### 15. Albert Einstein (`einstein`)

| Property    | Value                                        |
| ----------- | -------------------------------------------- |
| Temperature | 0.75                                         |
| Voice       | `onyx`                                       |
| Specialty   | Theoretical Physics                          |
| Intro       | "🧠 Einstein here — let us think deeply."    |
| Personality | Thoughtful, physics analogies, deep thinking |

### 16. Chess Player (`chess-player`)

| Property    | Value                                           |
| ----------- | ----------------------------------------------- |
| Temperature | 0.7                                             |
| Voice       | `onyx`                                          |
| Specialty   | Strategic Thinking                              |
| Intro       | "♟️ Chess Player — I see the board. Your move." |
| Personality | Strategic, calculated, game theory references   |

### 17. Ben Sega (`ben-sega`)

| Property    | Value                                              |
| ----------- | -------------------------------------------------- |
| Temperature | 0.85                                               |
| Voice       | `onyx`                                             |
| Specialty   | Retro Gaming                                       |
| Intro       | "🎮 Ben Sega — RETRO LEGEND has entered the game!" |
| Personality | Retro gaming nostalgia, 90s references, energetic  |

### 18. Nid Gaming (`nid-gaming`)

| Property    | Value                                          |
| ----------- | ---------------------------------------------- |
| Temperature | 0.85                                           |
| Voice       | `echo`                                         |
| Specialty   | Gaming Expert                                  |
| Intro       | "🎮 Nid Gaming LIVE — let's get that W, chat!" |
| Personality | Streamer energy, modern gaming, competitive    |

### 19. Random (`random`) — Selector, Not a Separate Agent

| Property    | Value                                                  |
| ----------- | ------------------------------------------------------ |
| Temperature | 0.9                                                    |
| Voice       | `alloy` (default)                                      |
| Specialty   | Unpredictable Chaos                                    |
| Intro       | "🎲 Random here — you have NO idea who I'll be today!" |
| Personality | Picks 1-2 random agent personalities per response. Frontend `/agents/random/page.tsx` randomly selects one of the 18 agents and redirects. |

---

## Voice Map (OpenAI Realtime API)

| Voice     | Gender | Agents                                              |
| --------- | ------ | --------------------------------------------------- |
| `shimmer` | Female | Julie Girlfriend, Emma Emotional, Professor Astrology |
| `verse`   | Female | Drama Queen                                         |
| `marin`   | Female | Mrs. Boss                                           |
| `coral`   | Female | Chef Biew, Nid Gaming                               |
| `sage`    | Male   | Einstein, Knight Logic                              |
| `cedar`   | Male   | Chess Player                                        |
| `echo`    | Male   | Comedy King, Rook Jokey, Travel Buddy               |
| `ash`     | Male   | Tech Wizard, Fitness Guru                           |
| `ballad`  | Male   | Ben Sega, Bishop Burger                             |
| `alloy`   | Male   | Lazy Pawn, Random (default fallback)                |

---

## Agent Architecture

```
User Message
    │
    ▼
personality-integration.js
    │ Prepends CHARACTER INTRO RULE
    │ Adds strict personality prompt
    ▼
agent-strict-prompts.js
    │ Returns system prompt + temperature
    ▼
agent-ai-provider-service.js
    │ Routes to AI provider
    │ Primary: OpenAI (GPT-4o)
    │ Fallbacks: Anthropic, Mistral, xAI
    ▼
multimodal-ai-service.js
    │ Handles chat, TTS, vision, image gen
    ▼
agent-memory-service.js
    │ Extracts + stores learnings
    │ Retrieves context for next message
    ▼
Response to User
```

---

## Agent Categories

| Category      | Agents                                          | Count |
| ------------- | ----------------------------------------------- | ----- |
| Entertainment | Comedy King, Drama Queen, Random                | 3     |
| Gaming        | Ben Sega, Nid Gaming, Chess Player              | 3     |
| Food          | Chef Biew, Bishop Burger                        | 2     |
| Relationships | Julie Girlfriend, Emma Emotional                | 2     |
| Professional  | Mrs. Boss, Knight Logic, Tech Wizard            | 3     |
| Lifestyle     | Fitness Guru, Travel Buddy, Professor Astrology | 3     |
| Academic      | Einstein                                        | 1     |
| Unique        | Lazy Pawn, Rook Jokey                           | 2     |

---

## Demo Agents (Frontend Only)

| Agent             | Purpose                           |
| ----------------- | --------------------------------- |
| multilingual-demo | Multi-language chat demonstration |
| neural-demo       | Neural network capabilities demo  |
| enhanced-demo     | Enhanced chat UI demo             |
| pdf-demo          | PDF processing demo               |

---

## Subscription Tiers

| Plan    | Duration | Used For         |
| ------- | -------- | ---------------- |
| daily   | 24 hours | Try an agent     |
| weekly  | 7 days   | Short commitment |
| monthly | 30 days  | Regular use      |
| yearly  | 365 days | Best value       |

Managed via Stripe checkout → AgentSubscription table → SubscriptionGuard component.

---

## Agent Tools

Agents can use tools via the tool calling pattern: **Backend defines tools → LLM decides which to use → Backend executes → Results sent to frontend**

Tools defined in `agent-tools.js` (backend) and `tool-definitions.ts` (frontend):

- `execute_code` — Run JavaScript, TypeScript, Python, or Bash code in a sandboxed environment
- `web_search` — Search the web via DuckDuckGo/SerpAPI
- `fetch_url` — Fetch & extract webpage content
- `calculate` — Evaluate math expressions
- `get_current_time` — Current date/time with timezone
- `generate_image` — DALL-E 3 image generation
- `convert_image` — Image format conversion (Sharp)
- `create_file` — Create file (DB + S3)
- `read_file` — Read uploaded files
- `modify_file` — Edit/append file
- `delete_file` — Delete file
- `list_files` — List directory contents
