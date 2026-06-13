# 🧠 AI Workspace OS

> **Your personal AI Operating System.** Chat, research, code, create, and remember — all in one place.

AI Workspace OS combines the best of **ChatGPT**, **Claude**, **Gemini**, **Cursor**, **Perplexity**, **Manus AI**, and **Notion AI** into a single unified, production-grade workspace. It supports every major LLM provider, runs entirely on your own data, and ships with a full knowledge base, memory system, agent framework, and research engine.

**Author:** [Mahbubur Rahman](https://facebook.com/mrlfb) · Licensed under MIT

---

## ⚡ Features

### 💬 Core Chat
- Streaming responses with Server-Sent Events
- Multi-model: **MiniMax M3** (default), Claude 3.5, GPT-4o, Gemini 2.0, DeepSeek, Qwen, Llama, Mistral
- Smart model routing — auto-selects the best model for the task
- Markdown with GFM, math (KaTeX), syntax highlighting (oneDark), Mermaid diagrams
- Edit, regenerate, copy, like/dislike, voice read-aloud
- Drag-and-drop file uploads, paste images, screenshot-to-text
- PDF, DOCX, TXT, MD, code, image analysis (vision)
- Stop generation, abort mid-stream
- Conversation folders, search, pin, favorite, share
- Export to Markdown, HTML, JSON, plain text

### 🧠 Knowledge & Memory
- **RAG knowledge base** with `pgvector` (1536-dim embeddings)
- Ingest PDFs, DOCX, text, URLs, YouTube transcripts, GitHub repos
- Per-collection retrieval with hybrid search
- Long-term **memory system** with categories (preference, fact, instruction, context, skill)
- Auto-injected into every chat

### 🤖 AI Agents
- Built-in agents: Research, Coding, SEO, Content, Blog, YouTube, Marketing
- Each agent has its own system prompt, output format, and guardrails
- Run agents with streaming, save runs to history
- Create custom agents with full prompt engineering

### 🔍 Research
- Deep Research mode: web search → fetch sources → synthesize report
- Quick / Standard / Deep depth
- Citation tracking with numbered references
- Saved reports library

### 🎨 Tools
- **Web** summarizer/extract/rewrite
- **YouTube** transcript + summary + chapters + key points + blog + Twitter thread
- **GitHub** repo overview + structure + README rewrite + issue suggestions + code review + tech stack
- **Image** generation via DALL-E 3
- **Voice** input (Whisper) and TTS playback

### 👤 Personas
- Distinct AI personalities (Senior Engineer, Patient Teacher, Startup Advisor, etc.)
- Custom personas with tone, expertise, and system prompt

### 📚 Prompt Library
- Reusable prompts with `{{variables}}`
- 8 starter prompts included
- Run prompts directly in chat

### 📝 Workspace
- Notes (Note / Document / Snippet / List / Journal)
- Bookmarks across messages, conversations, notes
- Search everything
- Word count, pin, favorite, folder

### 🛠️ Productivity
- ⌘K Command Palette (8 quick actions)
- Voice input via Web Speech API
- Theme: light / dark / system
- PWA: installable, offline-capable
- Keyboard shortcuts

### 🔐 Security
- Supabase Auth (Google, GitHub, Email)
- Row-Level Security on every table
- AES-256-GCM encryption for user API keys
- Encrypted keys never sent to browser
- Rate limiting via Upstash Redis
- CSRF, X-Frame-Options, X-Content-Type-Options headers
- GDPR-compliant data export & deletion

### 📊 Analytics
- Real-time usage dashboard (tokens, cost, requests)
- By-day, by-model, by-provider breakdowns
- Last 30 days view

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS, Shadcn UI, Framer Motion |
| AI | TokenRouter (OpenAI-compatible), OpenRouter, Gemini |
| Database | Supabase PostgreSQL + `pgvector` |
| Auth | Supabase Auth (Google, GitHub, Email) |
| Storage | Supabase Storage |
| Hosting | Vercel Edge + Serverless |
| Rate Limit | Upstash Redis (with in-memory fallback) |
| Markdown | react-markdown + remark-gfm + rehype-katex + KaTeX |
| Code | react-syntax-highlighter (oneDark) |
| Diagrams | Mermaid |
| Voice | Web Speech API + Whisper + TTS |
| PDF/DOCX | pdf-parse, mammoth |
| Search | pgvector cosine similarity |
| PWA | Service Worker + Web Manifest |

---

## 📦 Quick Start

### 1. Clone & install
```bash
git clone <your-repo>
cd ai-workspace-os
npm install
```

### 2. Configure environment
```bash
cp .env.example .env.local
```
Fill in:
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `TOKENROUTER_API_KEY` (already pre-filled with the default)
- `ENCRYPTION_KEY` (64-char hex)
- `TAVILY_API_KEY` (optional, for web search)
- `GITHUB_TOKEN` (optional, raises rate limit)

### 3. Run database migrations
- Open [Supabase](https://supabase.com) → SQL editor
- Paste contents of [`supabase/migrations/0001_init_schema.sql`](./supabase/migrations/0001_init_schema.sql)
- Then paste [`supabase/seed.sql`](./supabase/seed.sql) for built-in personas & agents

### 4. Start dev server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

### 5. Deploy to Vercel
```bash
vercel
```
Add all `.env.local` values to the Vercel dashboard.

---

## 📂 Project Structure

```
ai-workspace-os/
├── public/                     # Static assets, PWA manifest, SW
├── supabase/
│   ├── migrations/             # SQL schema
│   └── seed.sql                # Seed data
├── src/
│   ├── app/
│   │   ├── (auth)/             # login, signup, forgot-password
│   │   ├── (workspace)/        # protected routes
│   │   │   ├── chat/           # chat UI
│   │   │   ├── agents/         # agents gallery
│   │   │   ├── research/       # deep research
│   │   │   ├── knowledge/      # RAG knowledge base
│   │   │   ├── memories/       # memory manager
│   │   │   ├── prompts/        # prompt library
│   │   │   ├── personas/       # persona manager
│   │   │   ├── notes/          # notes editor
│   │   │   ├── bookmarks/      # saved items
│   │   │   ├── tools/          # web/yt/gh tools
│   │   │   ├── image/          # image generation
│   │   │   ├── artifacts/      # code/HTML artifacts
│   │   │   └── settings/       # profile, API keys
│   │   ├── api/                # REST endpoints
│   │   │   ├── chat/stream/    # SSE chat
│   │   │   ├── conversations/  # CRUD
│   │   │   ├── folders/        # CRUD
│   │   │   ├── files/          # upload, parse
│   │   │   ├── knowledge/      # RAG ingest
│   │   │   ├── memories/       # CRUD
│   │   │   ├── prompts/        # CRUD
│   │   │   ├── personas/       # CRUD
│   │   │   ├── agents/         # GET, run
│   │   │   ├── research/       # deep research SSE
│   │   │   ├── tools/          # url, youtube, github
│   │   │   ├── image/          # generate
│   │   │   ├── voice/          # tts, transcribe
│   │   │   ├── export/         # conversation export
│   │   │   ├── notes/          # CRUD
│   │   │   ├── bookmarks/      # CRUD
│   │   │   ├── keys/           # API key management
│   │   │   └── analytics/      # usage stats
│   │   ├── auth/callback/      # OAuth handler
│   │   ├── layout.tsx          # root layout (footer w/ Mahbubur Rahman)
│   │   └── page.tsx            # landing
│   ├── components/
│   │   ├── ui/                 # shadcn primitives
│   │   ├── chat/               # message, composer, markdown, artifact
│   │   ├── workspace/          # shell, sidebar, topbar
│   │   ├── command-palette.tsx # ⌘K
│   │   ├── site-footer.tsx     # Mahbubur Rahman credit
│   │   └── theme-provider.tsx  # next-themes
│   ├── lib/
│   │   ├── ai/                 # provider, router, crypto, models
│   │   ├── supabase/           # SSR clients
│   │   ├── auth.ts             # requireUser, getProfile
│   │   ├── rate-limit.ts       # Upstash + fallback
│   │   ├── web-search.ts       # Tavily/SerpAPI/DDG
│   │   ├── rag.ts              # chunk → embed → retrieve
│   │   ├── file-parsers.ts     # PDF, DOCX, image
│   │   ├── storage.ts          # Supabase Storage helpers
│   │   ├── api-keys.ts         # encryption helper
│   │   └── utils.ts            # cn, formatters
│   └── middleware.ts           # session refresh + headers
├── README.md
├── ARCHITECTURE.md
├── DEPLOYMENT.md
├── SECURITY.md
├── ROADMAP.md
├── MVP.md
├── SCALING.md
└── PRODUCTION.md
```

---

## 🔌 Adding a new AI provider

1. Add the model to [`src/lib/ai/models.ts`](./src/lib/ai/models.ts)
2. If it's not OpenAI-compatible, add a new branch in [`src/lib/ai/provider.ts`](./src/lib/ai/provider.ts)
3. Add the provider to the encryption enum in [`src/app/api/keys/route.ts`](./src/app/api/keys/route.ts)

The smart router ([`src/lib/ai/router.ts`](./src/lib/ai/router.ts)) will automatically pick your model for matching tasks.

---

## 📜 License

MIT — see [LICENSE](./LICENSE)

---

## 🙏 Credits

Built by **[Mahbubur Rahman](https://facebook.com/mrlfb)** with:
- [Next.js](https://nextjs.org) · [Supabase](https://supabase.com) · [Vercel](https://vercel.com)
- [Shadcn UI](https://ui.shadcn.com) · [Tailwind CSS](https://tailwindcss.com)
- [TokenRouter](https://tokenrouter.com) · [OpenRouter](https://openrouter.ai) · [Google Gemini](https://ai.google.dev)
- [Mermaid](https://mermaid.js.org) · [KaTeX](https://katex.org) · [Lucide](https://lucide.dev)
