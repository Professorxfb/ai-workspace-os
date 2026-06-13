# 📈 Scaling to 10k+ MAU

> What changes when AI Workspace OS graduates from personal project to public beta.

---

## Current Bottlenecks (MVP)

| Bottleneck | Current | Limit |
|---|---|---|
| Supabase | Free tier (500MB DB, 1GB storage) | ~100 power users |
| Vercel | Hobby (100GB bandwidth) | ~1k MAU |
| TokenRouter | Per-token cost | Linear with usage |
| In-memory rate limit | Single instance | Wrong across regions |
| No queue | Blocking calls | Slow UX under load |

---

## Stage 1: 100 → 1k MAU (Week 1-2)

### Database
- Upgrade Supabase to Pro ($25/mo) — 8GB DB, 100GB storage, daily backups
- Add connection pooling (Supabase Pooler) — 1000+ concurrent connections
- Index audit: ensure every `WHERE` and `ORDER BY` is indexed
- Add `EXPLAIN ANALYZE` monitoring for slow queries

### Caching
- **Upstash Redis** (already integrated) — cache identical prompts for 60s
- Cache user profile + default model (5 min TTL)
- Cache model registry (1 hour TTL)
- Stale-while-revalidate for non-critical reads

### Background jobs
- Move heavy work to a queue:
  - Document ingestion (chunking + embedding)
  - Research reports (multi-step)
  - Image generation
  - Email/notification sending
- **Inngest** or **Trigger.dev** (both work great with Next.js)

### Observability
- **Sentry** for error tracking
- **PostHog** for product analytics
- **Vercel Analytics** + **Speed Insights** for Web Vitals
- **Logflare** for centralized logs

### Cost
- Estimated: $50-200/mo
  - Supabase Pro: $25
  - Vercel Pro: $20
  - Upstash: $10
  - TokenRouter usage: variable
  - Email (Resend): $20

---

## Stage 2: 1k → 10k MAU (Month 1-3)

### Database
- Supabase Pro → Team ($599/mo) — point-in-time recovery, read replicas
- Or self-host: Neon / PlanetScale / RDS Postgres
- Add read replica for analytics queries (separate from OLTP)
- Partition `usage_logs` and `activity_log` by month
- Move old conversations to cold storage (S3)

### Compute
- Vercel Pro → Enterprise (custom pricing, dedicated support)
- Move heavy AI calls to dedicated workers (Vercel Functions → Render / Fly.io)
- Add **streaming aggregation**: buffer tokens in Redis, flush every 100ms

### Search
- Add **Meilisearch** or **Typesense** for full-text search
- Or stick with `tsvector` in Postgres (free, slower at scale)
- Hybrid: pgvector + full-text for RAG

### Queue
- **Inngest** with multi-region workers
- Backpressure: max 10 concurrent research per user
- Priority lanes: chat > agent > research > ingestion

### Rate limiting
- Per-tier limits (free / pro / enterprise)
- Cost-aware: estimate cost, reject if monthly budget exceeded
- Quota UI: show users their usage in real-time

### Cost
- Estimated: $500-2k/mo
  - Supabase Team: $599
  - Vercel: $250
  - Upstash: $50
  - Workers (Render): $200
  - AI: $1-2k (variable)
  - Sentry: $26
  - Email: $50

### Monetization
- Free tier: 100 messages/day
- Pro ($12/mo): 1k messages/day, all models
- Team ($30/user/mo): shared workspaces, admin
- Enterprise: SSO, SLA, custom

---

## Stage 3: 10k → 100k MAU (Month 3-12)

### Multi-region
- Database: **Read replicas** in EU + APAC
- Compute: **Vercel Edge** for static, **Fly.io** for dynamic (multi-region)
- AI providers: **multi-region** keys with failover

### Streaming at scale
- **Redis Streams** for chat
- **WebSockets** via Pusher / Ably / Soketi
- **Edge pub/sub** via Vercel KV

### RAG at scale
- Dedicated vector DB: **Qdrant** or **Weaviate** (better than pgvector at >10M vectors)
- Pre-compute embeddings at upload time (not on query)
- Hybrid search: BM25 + dense

### Cost optimization
- **Prompt caching** (Anthropic feature) — 90% cost reduction for system prompts
- **Response caching** (semantic) — 50% cost reduction for FAQs
- **Smaller models for simple tasks** (Haiku for short answers)
- **Token budget enforcement** per user per month

### Security at scale
- **Pen test** (annual)
- **SOC 2 Type I** → Type II
- **DLP scanning** on uploads
- **Abuse detection** (rate + content)
- **Bug bounty** program

### Team
- 1 SRE
- 1 Backend engineer
- 1 Frontend engineer
- 1 Designer
- 1 PM

---

## Specific Playbooks

### Database is slow
1. Check `pg_stat_statements` for slow queries
2. Add index (or composite)
3. If still slow: add materialized view
4. If still slow: move to read replica
5. If still slow: cache in Redis

### AI costs spike
1. Check `/admin/usage` dashboard
2. Identify top spammers
3. Implement per-user daily cap
4. Add aggressive caching
5. Migrate to cheaper models for common tasks

### Streaming broken
1. Check Vercel function timeout (60s hobby, 300s pro)
2. Move long streams to background workers + polling
3. Or use Server-Sent Events with reconnect

### Auth storm (brute force)
1. Rate limit `/api/auth/*` aggressively
2. Add CAPTCHA after 5 failed attempts
3. Use Supabase rate limit (built-in)

---

## What NOT to do

- ❌ Sharding Postgres before 100k users (premature)
- ❌ Building a custom queue (use Inngest/Trigger.dev)
- ❌ Self-hosting LLMs (until you're $10M ARR)
- ❌ Kubernetes before 50k users (Vercel handles it)
- ❌ Microservices (stay monolith until 100 engineers)

---

## KPIs to Watch

| KPI | Target |
|---|---|
| P50 latency (chat) | < 2s to first token |
| P99 latency (chat) | < 8s to first token |
| Uptime | 99.9% |
| DAU/MAU | > 35% |
| Free → Pro conversion | > 4% |
| Monthly churn | < 5% |
| NPS | > 40 |
| Cost per MAU | < $0.50 |

---

## When to Hire

| Hire | When |
|---|---|
| SRE | At 5k MAU (need 24/7) |
| Designer | At 1k MAU (need polish) |
| Mobile dev | At 10k MAU (need iOS/Android) |
| Sales | At $100k ARR (need enterprise) |
| ML engineer | At 50k MAU (need custom models) |

Until then, the founder does everything.
