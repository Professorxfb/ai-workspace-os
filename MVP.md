# 🎯 MVP Definition — AI Workspace OS

> What we built for the Minimum Viable Product, and what we deliberately left out.

---

## In Scope (Built)

### Authentication
✅ Email (magic link)  
✅ Google OAuth  
✅ GitHub OAuth  
✅ Password reset  
✅ Session persistence  
✅ Auth-required routes  

### AI Chat
✅ Multi-model support (16+ models)  
✅ Streaming responses (SSE)  
✅ Markdown + GFM + math + code highlighting  
✅ Edit, regenerate, copy, stop  
✅ Drag-drop file upload  
✅ Vision (image input)  
✅ PDF, DOCX, TXT parsing  
✅ Conversation history  
✅ Search conversations  
✅ Pin / favorite / share / delete  
✅ Folders  

### AI Capabilities
✅ Smart model routing (auto-pick by task)  
✅ Long-term memory (5 categories)  
✅ RAG knowledge base (vector search)  
✅ Web search (Tavily/SerpAPI/DDG fallback)  
✅ Deep research (with citations)  
✅ Personas (custom + 5 built-in)  
✅ Prompt library (with `{{vars}}`)  
✅ AI agents (7 built-in + custom)  
✅ Artifacts (HTML, React, Mermaid)  
✅ Image generation (DALL-E 3)  
✅ Voice input (Whisper) + TTS  

### Productivity
✅ Command palette (⌘K)  
✅ Notes (5 types)  
✅ Bookmarks  
✅ Export (MD, HTML, JSON, TXT)  
✅ Theme (light/dark/system)  
✅ Keyboard shortcuts  

### Security
✅ RLS on every table  
✅ AES-256-GCM for API keys  
✅ Rate limiting  
✅ Security headers  
✅ CSRF, XSS protection  
✅ Input validation (Zod)  

### Infrastructure
✅ Vercel hosting  
✅ Supabase DB + Auth + Storage  
✅ PWA support  
✅ Service worker  
✅ SEO (sitemap, robots)  
✅ Health check endpoint  

### Observability
✅ Usage dashboard  
✅ Per-user token + cost tracking  
✅ Activity log  
✅ Error tracking hooks (Sentry)  

---

## Out of Scope (Deferred)

### Account Management
❌ Account deletion flow (use Supabase dashboard)  
❌ Email change  
❌ Username / handle  
❌ Public profile pages  

### Collaboration
❌ Shared conversations  
❌ Team workspaces  
❌ Real-time co-editing  
❌ Comments / threads  

### Mobile
❌ Native iOS / Android app (PWA only)  
❌ Push notifications  

### Advanced AI
❌ Code interpreter (sandboxed Python)  
❌ Image editing (inpainting)  
❌ Voice cloning  
❌ Custom model fine-tuning  
❌ Custom tool builder  

### Enterprise
❌ SSO / SAML  
❌ SCIM provisioning  
❌ Audit logs UI  
❌ Custom data retention  
❌ Region pinning  
❌ White-label  

### Marketplace
❌ Public agent marketplace  
❌ Prompt template marketplace  
❌ Revenue sharing  

### Integrations
❌ Calendar  
❌ Email  
❌ Slack / Discord  
❌ Zapier / Make  
❌ Webhooks (outgoing)  
❌ Browser extension  

---

## Why these cuts?

Every deferred feature either:
- Requires significant additional infrastructure (e.g. real-time collab → CRDT/OT)
- Targets a specific segment we haven't validated yet (e.g. enterprise SSO)
- Adds substantial complexity without clear early-adopter demand (e.g. mobile native apps)

The MVP focuses on the **personal power user** who wants ChatGPT+Claude+Cursor+Perplexity+Notion in one place. Once we hit 1k+ active users with retention > 30%, we'll invest in collaboration.

---

## Timeline to MVP

- **Week 1:** Planning, architecture, schema design
- **Week 2:** Auth, layout, chat
- **Week 3:** RAG, memory, agents, research
- **Week 4:** Polish, docs, security audit, PWA

**Total:** 4 weeks, solo developer.

---

## What "Done" Means for MVP

A user can:
1. Sign up with Google
2. Have a multi-turn streaming chat with any of 16+ models
3. Upload a PDF, ask questions about it (RAG)
4. Save a memory, have it auto-injected next time
5. Run a deep research query, get a cited report
6. Run an agent, save the result
7. Export everything as Markdown
8. Install as PWA, works offline
9. Use ⌘K for quick actions
10. Manage encrypted API keys

…and do all of this **securely**, with **rate limiting**, on **Vercel + Supabase**, for **$0 infrastructure cost** at hobby scale.
