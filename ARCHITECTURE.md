# 🏛️ AI Workspace OS — Architecture

> A complete blueprint of the system design.

---

## 1. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                          │
│  Next.js 15 App Router · React 19 · Tailwind · Shadcn · Framer  │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────────┐    │
│  │  Chat  │ │  Chat  │ │ Agents │ │ Tools  │ │ Workspace  │    │
│  │  UI    │ │  List  │ │ Gallery│ │ Studio │ │ (Mem etc)  │    │
│  └────────┘ └────────┘ └────────┘ └────────┘ └────────────┘    │
│         ↓ SSE       ↓ fetch       ↓ Server Actions               │
└─────────────────────────┬────────────────────────────────────────┘
                          │ HTTPS / SSE
┌─────────────────────────▼────────────────────────────────────────┐
│                       VERCEL EDGE                                │
│                  (Next.js Middleware)                            │
│  • Supabase session refresh                                      │
│  • Security headers (XFO, XCTO, RP)                              │
│  • Auth gate for /workspace, /settings, /chat                    │
└─────────────────────────┬────────────────────────────────────────┘
                          │
┌─────────────────────────▼────────────────────────────────────────┐
│                VERCEL SERVERLESS FUNCTIONS                       │
│  /api/chat/stream  /api/agents  /api/research  /api/tools/*      │
│  /api/memories     /api/prompts /api/personas  /api/knowledge    │
│  /api/keys         /api/export  /api/voice/*   /api/image/*      │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ AI Provider  │  │   Memory     │  │   RAG Pipeline       │   │
│  │ Abstraction  │  │  Injector    │  │ chunk→embed→retrieve │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘   │
│         │                 │                      │               │
│  ┌──────▼─────────────────▼──────────────────────▼───────────┐   │
│  │            Smart Router (task → model)                    │   │
│  └───────────────────────────────────────────────────────────┘   │
│         │                                                       │
│  ┌──────▼───────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │ TokenRouter  │ │OpenRouter│ │  Gemini  │ │  TTS/STT │        │
│  │  (default)   │ │  Claude/ │ │   API    │ │  Whisper │        │
│  │  MiniMax-M3  │ │  GPT/Dsq │ │          │ │          │        │
│  └──────────────┘ └──────────┘ └──────────┘ └──────────┘        │
└─────────────────────────┬────────────────────────────────────────┘
                          │
┌─────────────────────────▼────────────────────────────────────────┐
│                     SUPABASE (PostgreSQL)                        │
│  • Row-Level Security on all 19 tables                           │
│  • pgvector extension for embeddings (1536-dim)                 │
│  • Storage buckets: attachments, generated-images                │
│  • Auth: Google, GitHub, Email (magic link)                      │
│                                                                  │
│  Tables: profiles · folders · conversations · messages ·         │
│          attachments · prompts · memories · personas ·           │
│          knowledge_bases · documents · chunks · notes ·           │
│          workspace_documents · agents · agent_runs ·             │
│          api_keys · usage_logs · bookmarks · activity_log        │
└──────────────────────────────────────────────────────────────────┘

External:
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Upstash    │  │    Tavily    │  │   GitHub     │
│   Redis      │  │   Web Search │  │   REST API   │
│  Rate Limit  │  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘
```

---

## 2. Data Flow: A Single Chat Message

```
1. User types in composer
   ↓
2. Composer attaches files (PDF/DOCX/image) via Supabase Storage
   ↓
3. Frontend POSTs to /api/chat/stream
   { messages: [...], model: 'MiniMax-M3' | 'auto', attachments: [...],
     useWebSearch: bool, useRAG: bool, useMemory: bool }
   ↓
4. Middleware validates session
   ↓
5. Route handler:
   a) Smart-router picks model (or respects manual override)
   b) Loads user memories (if enabled) → prepends as system context
   c) Loads RAG context (if enabled + collectionId) → prepends
   d) Optionally runs web search → prepends results
   e) Adds user message to `messages` table
   f) Streams from AI provider
   g) Writes tokens to SSE stream
   h) On finish, saves assistant message + usage_log
   ↓
6. Browser streams tokens into MessageBubble
   ↓
7. Code blocks auto-extracted to Artifacts (HTML/React/Mermaid)
```

---

## 3. Database Schema (19 tables)

| Table | Purpose |
|---|---|
| `profiles` | User profile, preferences, default model |
| `folders` | Conversation organization |
| `conversations` | Chat threads |
| `messages` | Chat messages (user + assistant) |
| `attachments` | File refs to Storage |
| `prompts` | Reusable prompt templates |
| `memories` | Long-term facts injected into chats |
| `personas` | AI personalities |
| `knowledge_bases` | RAG collections |
| `documents` | Files inside collections |
| `chunks` | Vector chunks (1536-dim, pgvector) |
| `notes` | User notes (5 types) |
| `workspace_documents` | Generic file refs |
| `agents` | AI agent definitions |
| `agent_runs` | Agent run history |
| `api_keys` | Encrypted user provider keys |
| `usage_logs` | Token + cost tracking |
| `bookmarks` | Saved items |
| `activity_log` | Audit trail |

Plus:
- `handle_new_user()` trigger creates a profile on signup
- `touch_updated_at()` trigger updates `updated_at` on row update
- `match_chunks()` RPC for vector similarity search
- RLS policies on every table (`user_id = auth.uid()`)

---

## 4. AI Provider Abstraction

```typescript
// src/lib/ai/provider.ts
export async function* streamChat(opts: {
  model: string;            // e.g. 'MiniMax-M3' or 'openai/gpt-4o'
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  tools?: Tool[];
  signal?: AbortSignal;
}): AsyncGenerator<StreamChunk>;

// StreamChunk = { type: 'content' | 'usage' | 'finish' | 'error' | 'tool_call', ... }
```

All providers (TokenRouter, OpenRouter, Gemini direct) speak **OpenAI-compatible streaming**, so the same `streamChat()` works for everything. Provider-specific code is isolated in a single switch.

### Smart Router

```typescript
// src/lib/ai/router.ts
TASK_TO_PREFERRED = {
  coding: 'MiniMax-M3',
  reasoning: 'anthropic/claude-3.5-sonnet',
  research: 'anthropic/claude-3.5-sonnet',
  writing: 'anthropic/claude-3.5-sonnet',
  vision: 'google/gemini-2.0-flash',
  speed: 'google/gemini-2.0-flash',
  // ...
};
```

If user has not pinned a model, the router picks based on detected task + `hasImages` + `preferSpeed`/`preferCost`.

---

## 5. RAG Pipeline

```
1. User uploads PDF/DOCX/TXT/URL
   ↓
2. /api/knowledge/ingest parses to text
   ↓
3. /api/knowledge/ingest chunks via js-tiktoken
   (800 tokens, 200 overlap)
   ↓
4. embedMany() → 1536-dim vectors via OpenAI-compatible embedding API
   ↓
5. INSERT into chunks (kb_id, content, embedding vector(1536), metadata)
   ↓
On chat:
1. retrieveContext({ kbId, query, topK=8 })
   ↓
2. embed(query)
   ↓
3. SELECT * FROM match_chunks(kb_id, query_embedding, 8, 0.7)
   → top-8 chunks above similarity threshold
   ↓
4. Inject into system prompt as "## Relevant context from your knowledge base"
```

---

## 6. Security Layers

| Layer | Mechanism |
|---|---|
| Auth | Supabase Auth + cookie sessions (SSR) |
| Authorization | Row-Level Security on every table |
| API Keys | AES-256-GCM at rest, only decrypted server-side |
| Rate Limit | Upstash Redis sliding window (per route + per user) |
| Headers | XFO, XCTO, Referrer-Policy via middleware |
| Input | Zod validation on every API route |
| Files | Type + size validation, Supabase Storage signed URLs |
| CORS | Restricted to app origin |
| Secrets | All in env vars, never in client bundle |
| Audit | `activity_log` table for sensitive actions |

---

## 7. Streaming Protocol (SSE)

Each event is a `data: {json}\n\n` line:

```json
{"type":"content","delta":"Hello"}
{"type":"content","delta":" world"}
{"type":"usage","usage":{"inputTokens":12,"outputTokens":2,"cost":0.0001}}
{"type":"tool_call","tool":"web_search","args":{"q":"..."}}
{"type":"finish"}
{"type":"error","error":"rate limit"}
```

The browser EventSource (or `ReadableStream` reader) appends `delta` to the message bubble in real time.

---

## 8. Performance & Caching

- **Edge middleware** for session refresh (0ms added latency)
- **Server Components** for static content (zero JS shipped)
- **Streaming RSC** for above-the-fold
- **Lazy load** Mermaid, syntax highlighter (dynamic imports)
- **Upstash Redis** for rate limit + chat cache (60s TTL on identical prompts)
- **Static asset CDN** via Vercel
- **Image opt** via `next/image`

Target: **TTFB < 200ms**, **TTI < 1.5s**, **LCP < 2.5s** (4G).

---

## 9. Observability

- `usage_logs` table tracks every model call
- `/settings` → Usage tab shows real-time stats
- Hooks for Sentry/PostHog (env-based, no-op if not set)
- Structured logging via `src/lib/logging.ts`
- Vercel Analytics + Speed Insights pre-wired

---

## 10. Roadmap (see ROADMAP.md)

- **MVP** (this repo): all features functional
- **Scale** (10k MAU): Redis cache, queue, observability
- **Production** (100k+ MAU): multi-region, enterprise SSO, billing
