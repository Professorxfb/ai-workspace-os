# 🚀 AI Workspace OS — Deployment Guide

> From `git clone` to globally-available, monitored, auto-scaling production. **Read this once, ship today.**

This guide covers every supported deployment path: **Vercel** (default), **Netlify**, **Railway**, **Fly.io**, **Docker** (any VPS), and **fully self-hosted Kubernetes**. Pick the section that matches your infra; the prerequisites and env vars are shared.

---

## 📋 Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Environment variables (master list)](#2-environment-variables-master-list)
3. [Provision Supabase](#3-provision-supabase)
4. [Provision Upstash Redis (optional but recommended)](#4-provision-upstash-redis-optional-but-recommended)
5. [Local development](#5-local-development)
6. [Deploy to Vercel (recommended)](#6-deploy-to-vercel-recommended)
7. [Deploy to Netlify](#7-deploy-to-netlify)
8. [Deploy to Railway](#8-deploy-to-railway)
9. [Deploy to Fly.io](#9-deploy-to-flyio)
10. [Deploy with Docker](#10-deploy-with-docker)
11. [Self-host on a VPS or Kubernetes](#11-self-host-on-a-vps-or-kubernetes)
12. [Custom domain + SSL](#12-custom-domain--ssl)
13. [Post-deployment verification checklist](#13-post-deployment-verification-checklist)
14. [CI/CD pipelines](#14-cicd-pipelines)
15. [Observability & logging](#15-observability--logging)
16. [Backup & disaster recovery](#16-backup--disaster-recovery)
17. [Rollback procedure](#17-rollback-procedure)
18. [Troubleshooting runbook](#18-troubleshooting-runbook)
19. [Cost estimates](#19-cost-estimates)
20. [Security hardening](#20-security-hardening)

---

## 1. Prerequisites

- **Node.js 20.x or 22.x** (`nvm install 20`)
- **npm 10+** (ships with Node 20)
- **Git** (for CI/CD and platform integrations)
- A **Supabase** project ([supabase.com](https://supabase.com))
- (Optional) **Upstash** Redis for distributed rate-limit
- (Optional) **Tavily** or **SerpAPI** for best web search
- (Optional) **GitHub** token to lift GitHub API rate-limit
- (Optional) **Sentry** for error tracking
- (Optional) Custom domain (Vercel/Netlify handle SSL free)

> **Minimum stack to run:** Supabase + TokenRouter key + `ENCRYPTION_KEY` + `NEXT_PUBLIC_APP_URL`. Everything else is opt-in.

---

## 2. Environment variables (master list)

| Variable | Required | Example | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | `https://abc.supabase.co` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | `eyJ…` | Public anon key (browser-safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | `eyJ…` | **Server-only**. Bypasses RLS for admin jobs |
| `TOKENROUTER_API_KEY` | ✅ | `sk-orZ4mYqibvsxKf9fsT4XZozwOeg4hnbBp8mqFp8LFhZeKxCM` | Default AI provider key |
| `TOKENROUTER_BASE_URL` | ✅ | `https://api.tokenrouter.com/v1` | Default: TokenRouter OpenAI-compatible |
| `TOKENROUTER_DEFAULT_MODEL` | ✅ | `MiniMax-M3` | Default chat model |
| `ENCRYPTION_KEY` | ✅ | *(64-char hex)* | AES-256-GCM key for at-rest encryption of user keys |
| `NEXT_PUBLIC_APP_URL` | ✅ | `https://app.example.com` | Public app origin (used for OAuth redirects, emails) |
| `UPSTASH_REDIS_REST_URL` | ⚠️ | `https://…upstash.io` | Required for multi-instance rate-limit |
| `UPSTASH_REDIS_REST_TOKEN` | ⚠️ | `AX…` | Same |
| `TAVILY_API_KEY` | ❌ | `tvly-…` | Best-quality web search |
| `SERPAPI_KEY` | ❌ | `…` | Web search fallback |
| `GITHUB_TOKEN` | ❌ | `ghp_…` | 5000 → 5000/hr GitHub API |
| `OPENAI_API_KEY` | ❌ | `sk-…` | OpenAI direct (DALL·E, Whisper) |
| `ANTHROPIC_API_KEY` | ❌ | `sk-ant-…` | Direct Claude access |
| `GEMINI_API_KEY` | ❌ | `AI…` | Direct Gemini access (vision) |
| `ELEVENLABS_API_KEY` | ❌ | `…` | Premium TTS voices |
| `SENTRY_DSN` | ❌ | `https://…@sentry.io/…` | Error tracking |
| `POSTHOG_KEY` | ❌ | `phc_…` | Product analytics |
| `LOG_LEVEL` | ❌ | `info` | `debug` \| `info` \| `warn` \| `error` |
| `NODE_ENV` | (auto) | `production` | Set by platform |

⚠️ = strongly recommended · ❌ = optional

### Generate secrets

```bash
# 64-char hex for ENCRYPTION_KEY (32 bytes)
openssl rand -hex 32

# Random session secret
openssl rand -base64 32

# Validate the format
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Never commit `.env.local`.** It is git-ignored. Use your platform's secret manager.

---

## 3. Provision Supabase

### 3.1 Create the project
1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**
2. Choose a strong DB password — **save it in a password manager**
3. Pick a region close to your users (e.g., `ap-southeast-1` for BD/IN/SG)
4. Wait ~2 min for provisioning

### 3.2 Apply schema & seed
1. **SQL Editor → New query** → paste entire [`supabase/migrations/0001_init_schema.sql`](./supabase/migrations/0001_init_schema.sql) → **Run**
2. **SQL Editor → New query** → paste entire [`supabase/seed.sql`](./supabase/seed.sql) → **Run**
3. **Database → Extensions** → confirm `vector` is enabled (auto-enabled by migration)

> The migration creates 19 tables, all RLS policies, 6 RPCs (e.g., `match_chunks` for RAG), and triggers. The seed inserts 7 personas, 7 agents, and 8 starter prompts (all `is_public=true`).

### 3.3 Configure Auth
**Authentication → Providers**, enable:
- **Email** — turn on "Confirm email" (recommended) and "Magic link"
- **Google** — paste Client ID + Secret from [console.cloud.google.com](https://console.cloud.google.com/apis/credentials)
  - Authorized redirect URI: `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
- **GitHub** — paste Client ID + Secret from [github.com/settings/developers](https://github.com/settings/developers)
  - Callback: same as above

### 3.4 Configure URLs
**Authentication → URL Configuration**:
- **Site URL**: `https://your-domain.com` (set after you know your domain)
- **Additional redirect URLs** (add all):
  - `http://localhost:3000`
  - `https://*.vercel.app`
  - `https://your-domain.com`
  - `https://www.your-domain.com`

### 3.5 Create Storage buckets
The app uses bucket `user-uploads`. Create it manually:
- **Storage → New bucket** → name: `user-uploads` → Public: **off** → File size limit: `50 MB` → Allowed MIME types: `application/pdf,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp`
- Apply bucket RLS policies from [`supabase/migrations/0002_storage_policies.sql`](./supabase/migrations/0002_storage_policies.sql) (included in this repo)

### 3.6 Copy API keys
**Settings → API**:
- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` → `SUPABASE_SERVICE_ROLE_KEY` *(treat as a root password — server-side only)*

---

## 4. Provision Upstash Redis (optional but recommended)

Without it, the app uses an in-memory rate limiter (works only on a single instance).

1. Go to [console.upstash.com](https://console.upstash.com) → **Create database**
2. Pick the same region as your Vercel deployment
3. Copy:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. The app auto-detects these and switches from in-memory to Upstash.

---

## 5. Local development

```bash
# 1. Clone
git clone <your-repo> ai-workspace-os
cd ai-workspace-os

# 2. Install (npm 10+ recommended)
npm install

# 3. Copy env template
cp .env.example .env.local
# Edit .env.local with values from §2

# 4. (First time) apply migrations
# Option A — Supabase CLI (recommended):
npx supabase login
npx supabase link --project-ref <YOUR_REF>
npx supabase db push
npx supabase db seed   # or run supabase/seed.sql manually in dashboard

# Option B — copy/paste SQL files in the Supabase dashboard SQL editor

# 5. Run dev server
npm run dev
# → http://localhost:3000
```

**Useful scripts** (defined in [`package.json`](./package.json)):

```bash
npm run dev          # start dev server
npm run build        # production build
npm run start        # start production server
npm run lint         # ESLint
npm run type-check   # tsc --noEmit
npm run db:push      # supabase db push
npm run db:reset     # supabase db reset (DESTRUCTIVE)
```

---

## 6. Deploy to Vercel (recommended)

Vercel is the **blazingly-fast default**. Edge network, zero-config, preview deploys per PR.

### 6.1 One-click deploy
Click the deploy button in [`README.md`](./README.md) or run:
```bash
npx vercel
```

### 6.2 GitHub integration (recommended for teams)
1. Push to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) → **Import** the repo
3. **Environment Variables** — paste every var from §2 (use **all 3 environments**: Production, Preview, Development)
4. Click **Deploy** (first build takes ~2 min)
5. Subsequent pushes auto-deploy

### 6.3 Configure the project
Vercel auto-detects:
- **Framework Preset**: Next.js
- **Build Command**: `npm run build`
- **Output**: `.next`
- **Region**: pick the closest to your Supabase region for lower latency

**Recommended settings** (Settings → General):
- Node.js Version: `20.x`
- Build Command: `npm run build`
- Install Command: `npm ci`
- Output Directory: *(leave blank, default)*

### 6.4 Edge config
- **Settings → Functions** → Function Region: match Supabase
- **Settings → Security** → enable "Deployment Protection" for non-prod branches

### 6.5 Custom domain
See [§12](#12-custom-domain--ssl).

---

## 7. Deploy to Netlify

The repo includes [`netlify.toml`](./netlify.toml) for zero-config deploys.

### 7.1 Via Netlify CLI
```bash
npm i -g netlify-cli
netlify login
netlify init          # link project
netlify env:set NEXT_PUBLIC_SUPABASE_URL "https://…"
# … repeat for each variable
netlify deploy --prod
```

### 7.2 Via GitHub
1. [app.netlify.com](https://app.netlify.com) → **Add new site → Import from Git**
2. Select your repo
3. Netlify reads [`netlify.toml`](./netlify.toml) automatically
4. Add env vars in **Site settings → Environment variables**
5. Click **Deploy site**

> **Note**: Netlify's adapter uses Edge Functions for the streaming routes. Cold-start is ~50ms.

---

## 8. Deploy to Railway

Railway = Vercel-like DX with persistent services if you need them.

### 8.1 One-click
Click the Railway deploy badge in [`README.md`](./README.md) or:
1. [railway.app/new](https://railway.app/new) → **Deploy from GitHub repo**
2. Select the repo
3. **Variables** → paste all from §2
4. **Settings** → **Build Command**: `npm run build` · **Start Command**: `npm run start`
5. **Networking** → Generate Domain
6. Set `NEXT_PUBLIC_APP_URL` to the generated Railway URL

### 8.2 Add a Postgres/Redis service
If you want a private network to Supabase:
- **New → Database → PostgreSQL** — Railway will inject `DATABASE_URL`
- **New → Database → Redis** — injects `REDIS_URL`

---

## 9. Deploy to Fly.io

Best when you want full control, multi-region, and very low cost.

### 9.1 Install
```bash
curl -L https://fly.io/install.sh | sh
fly auth signup
```

### 9.2 Launch
```bash
fly launch
# ? App name: ai-workspace-os
# ? Region: sin (closest to BD)
# ? Postgres: No (we use Supabase)
# ? Redis: No
# ? Deploy now: No
```

### 9.3 Set secrets
```bash
fly secrets set \
  NEXT_PUBLIC_SUPABASE_URL=https://…supabase.co \
  NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ… \
  SUPABASE_SERVICE_ROLE_KEY=eyJ… \
  TOKENROUTER_API_KEY=sk-… \
  TOKENROUTER_BASE_URL=https://api.tokenrouter.com/v1 \
  TOKENROUTER_DEFAULT_MODEL=MiniMax-M3 \
  ENCRYPTION_KEY=$(openssl rand -hex 32) \
  NEXT_PUBLIC_APP_URL=https://ai-workspace-os.fly.dev
```

### 9.4 Deploy
```bash
fly deploy
fly open
```

The included [`fly.toml`](./fly.toml) is pre-configured for **Singapore + Frankfurt** regions with auto-scaling.

---

## 10. Deploy with Docker

Run the exact same container in any environment.

### 10.1 Build & run locally
```bash
docker build -t ai-workspace-os .
docker run -p 3000:3000 --env-file .env.local ai-workspace-os
```

### 10.2 docker-compose (recommended for VPS)
The included [`docker-compose.yml`](./docker-compose.yml) bundles:
- `app` (Next.js)
- `caddy` (reverse proxy + auto-SSL)
- `watchtower` (auto-update containers)

```bash
cp .env.example .env
# fill envs
docker compose up -d
# open https://your-domain.com
```

### 10.3 Push to a registry
```bash
docker tag ai-workspace-os ghcr.io/yourname/ai-workspace-os:latest
docker push ghcr.io/yourname/ai-workspace-os:latest
```

### 10.4 Run on any VPS (Hetzner / DigitalOcean / AWS EC2)
```bash
# On the server
git clone <repo>
cd ai-workspace-os
cp .env.example .env
nano .env
docker compose up -d
# Caddy will get a Let's Encrypt cert automatically
```

---

## 11. Self-host on a VPS or Kubernetes

### 11.1 Minimum VPS spec
- **CPU**: 2 vCPU
- **RAM**: 4 GB
- **Disk**: 40 GB SSD
- **OS**: Ubuntu 22.04 LTS / Debian 12

### 11.2 Provision
```bash
# Add non-root user
adduser app
usermod -aG sudo app

# Install Docker
curl -fsSL https://get.docker.com | sh
usermod -aG docker app

# Clone & run
su - app
git clone <repo>
cd ai-workspace-os
cp .env.example .env
nano .env
docker compose up -d
```

### 11.3 Kubernetes
A complete manifest pack is in [`deploy/k8s/`](./deploy/k8s/):

```bash
kubectl apply -f deploy/k8s/namespace.yaml
kubectl apply -f deploy/k8s/secrets.yaml
kubectl apply -f deploy/k8s/deployment.yaml
kubectl apply -f deploy/k8s/service.yaml
kubectl apply -f deploy/k8s/ingress.yaml
```

Includes:
- **HPA** (Horizontal Pod Autoscaler, 2-10 pods, 70% CPU)
- **PDB** (Pod Disruption Budget)
- **NetworkPolicy** (egress-only)
- **Ingress** with cert-manager for auto-TLS

---

## 12. Custom domain + SSL

### 12.1 Vercel
1. **Settings → Domains → Add** → enter your domain
2. Vercel shows DNS records — add them at your registrar
3. SSL is auto-provisioned (Let's Encrypt)
4. Update `NEXT_PUBLIC_APP_URL` to `https://your-domain.com`
5. Update Supabase Auth → URL Configuration (add your domain)

### 12.2 Netlify / Cloudflare
Same pattern — the platform handles SSL. Just update env vars and Supabase URLs.

### 12.3 Self-host
The included Caddy config requests a cert automatically:
```
your-domain.com {
  reverse_proxy app:3000
  encode gzip zstd
}
```

If you're behind Cloudflare:
- Set SSL/TLS to **Full (Strict)**
- Enable "Always Use HTTPS"
- Add an `orange-cloud` DNS record pointing to your server

---

## 13. Post-deployment verification checklist

Run this after every deploy to confirm a healthy install.

```bash
# 1. Health endpoint
curl https://your-domain.com/api/health
# Expected: { "status": "ok", "timestamp": "..." }

# 2. Landing page
curl -I https://your-domain.com
# Expected: 200 OK

# 3. Auth signup (browser)
# → /login → sign up with email → check inbox
```

### Manual smoke tests
- [ ] `/` renders the landing page
- [ ] `/login` shows Google + GitHub + Email options
- [ ] Sign up with email → receive magic link → land on `/chat`
- [ ] Send a message → streamed reply arrives in < 2s
- [ ] Markdown renders (code blocks, tables, lists)
- [ ] Mermaid diagram renders
- [ ] Syntax highlighting works (oneDark theme)
- [ ] Upload a PDF → appears in `/memories` or `/notes`
- [ ] Ask a question with file context → RAG-cited answer
- [ ] `/research` → multi-source report streams
- [ ] `/agents` → run "Code Reviewer" → SSE stream ends with `done`
- [ ] `/image` → DALL·E 3 returns a URL
- [ ] `/settings/api-keys` → save a key → reload page → masked value present
- [ ] ⌘K (or Ctrl+K) opens command palette
- [ ] Voice input (mic button) → Whisper transcript
- [ ] Voice output (speaker button) → TTS plays
- [ ] `/settings` → Usage shows your test interactions
- [ ] Export a conversation to Markdown → file downloads
- [ ] Open Chrome DevTools → Application → Manifest → "Install" works
- [ ] Disable network → reload → offline page appears
- [ ] Footer shows "Mahbubur Rahman" link

---

## 14. CI/CD pipelines

### 14.1 GitHub Actions (included: [`.github/workflows/ci.yml`](./.github/workflows/ci.yml))

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
          TOKENROUTER_API_KEY: ${{ secrets.TOKENROUTER_API_KEY }}
          ENCRYPTION_KEY: ${{ secrets.ENCRYPTION_KEY }}
      - uses: actions/upload-artifact@v4
        with: { name: build, path: .next }
```

### 14.2 Vercel auto-deploy
Connecting the repo to Vercel gives you free preview URLs for every PR.

### 14.3 Docker multi-arch build & push
The included [`.github/workflows/docker.yml`](./.github/workflows/docker.yml) builds for `linux/amd64` and `linux/arm64` and pushes to GitHub Container Registry.

```bash
docker pull ghcr.io/yourname/ai-workspace-os:latest
```

---

## 15. Observability & logging

### 15.1 Built-in (free)
- **Structured logs** to stdout ([`src/lib/logging.ts`](./src/lib/logging.ts)) — JSON in prod
- **`/api/health`** — liveness probe
- **`/settings` → Usage** — per-user analytics

### 15.2 Sentry (recommended)
```bash
# Install
npm i @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```
Set `SENTRY_DSN` and you're done — error tracking, tracing, session replay.

### 15.3 PostHog (product analytics)
```bash
npm i posthog-js posthog-node
```
Set `POSTHOG_KEY` — events are auto-captured.

### 15.4 Platform-native
- **Vercel**: Web Vitals, function logs, edge analytics
- **Netlify**: Functions tab, analytics
- **Fly.io**: `fly logs`
- **Docker**: `docker logs -f ai-workspace-os-app`

---

## 16. Backup & disaster recovery

### 16.1 Database (Supabase)
- Supabase auto-backs up Pro plans daily
- **Manual export**: Supabase Dashboard → Settings → Database → **Backups → Download**
- **Point-in-time recovery**: Pro plan only, 7-day retention
- **Off-site backup** (recommended, run weekly):
  ```bash
  # Install Supabase CLI
  npx supabase db dump -f backup-$(date +%F).sql
  aws s3 cp backup-*.sql s3://my-bucket/db-backups/
  ```

### 16.2 User uploads
Storage is in the `user-uploads` bucket. Mirror to S3/R2 for redundancy:
```bash
# Cron job on your backup server
rclone sync supabase:user-uploads s3:my-bucket/user-uploads
```

### 16.3 Secrets
- Store in **1Password Teams** or **AWS Secrets Manager**
- **Never** commit to git (even encrypted, rotate every 90 days)
- Quarterly **secret rotation** drill

### 16.4 RTO / RPO targets
| Tier | RTO | RPO |
|---|---|---|
| Free | 24h | 24h |
| Pro | 4h | 1h |
| Enterprise | 1h | 5min |

---

## 17. Rollback procedure

### 17.1 Application (Vercel)
1. **Deployments** tab
2. Find a green build from a previous commit
3. ⋯ → **Promote to Production**
4. Done in ~30 seconds

### 17.2 Application (Docker / self-host)
```bash
# Tag current as failed
docker tag ai-workspace-os:latest ai-workspace-os:failed

# Roll back to previous
docker tag ai-workspace-os:previous ai-workspace-os:latest
docker compose up -d
```

### 17.3 Database
- Supabase creates a backup before every migration
- **Dashboard → Database → Backups → Restore** (Pro only)
- Or restore from your off-site `.sql` dump:
  ```bash
  psql "$DATABASE_URL" < backup-2026-06-13.sql
  ```

### 17.4 Emergency kill-switch
- Set `TOKENROUTER_API_KEY=""` in env → all AI calls fail gracefully with a 503
- Set a feature flag in the admin panel to disable signup / chat

---

## 18. Troubleshooting runbook

### ❌ "Build failed: Cannot find module 'react'"
**Cause**: `node_modules` not installed.
**Fix**: `rm -rf node_modules package-lock.json && npm install`

### ❌ "Invalid API key" from TokenRouter
**Cause**: missing or malformed `TOKENROUTER_API_KEY`.
**Fix**:
```bash
vercel env ls                                       # list
vercel env rm TOKENROUTER_API_KEY production        # remove
vercel env add TOKENROUTER_API_KEY production       # re-add
vercel --prod                                       # redeploy
```

### ❌ Auth redirect loops
**Cause**: site URL mismatch.
**Fix**: In Supabase → Authentication → URL Configuration, add **all** your domains (including `www.`).

### ❌ "permission denied for table conversations"
**Cause**: RLS is enabled but policy is missing for the role.
**Fix**: Re-run [`supabase/migrations/0001_init_schema.sql`](./supabase/migrations/0001_init_schema.sql) in SQL editor.

### ❌ RAG returns nothing
**Cause**: `pgvector` extension not enabled, or embeddings were never generated.
**Fix**:
```sql
-- Verify
SELECT extname, extversion FROM pg_extension WHERE extname='vector';
-- Re-create
CREATE EXTENSION IF NOT EXISTS vector;
```
Then re-upload a document — embeddings regenerate on insert.

### ❌ Streaming cuts off after 30s
**Cause**: Vercel Hobby function timeout.
**Fix**: Upgrade to Vercel Pro (5 min) or split long generations into chunks.

### ❌ "Module not found" in production
**Cause**: `output: 'standalone'` not set or `node_modules` not pruned.
**Fix**: The included [`next.config.mjs`](./next.config.mjs) handles this. If you customized, ensure:
```js
output: 'standalone'
```
And in Dockerfile: `COPY --from=builder /app/.next/standalone .`

### ❌ Image generation returns 429
**Cause**: DALL·E 3 rate limit.
**Fix**: Add a back-off in [`src/app/api/image/generate/route.ts`](./src/app/api/image/generate/route.ts) (already implemented with 3 retries) and consider switching to a different provider for high-volume users.

### ❌ PWA install button missing
**Cause**: site not served over HTTPS **and** no `manifest.json` with proper icons.
**Fix**: Confirm `/manifest.json` returns 200 and `/icon-192.png` + `/icon-512.png` exist.

### ❌ High memory usage
**Cause**: too many concurrent streaming connections or large RAG results.
**Fix**: Add `export const maxDuration = 60` to long routes and consider `output: 'edge'` for `/api/health`.

### 📞 Still stuck?
- Open a GitHub issue with the `bug` template
- Email or DM via the footer
- Check [`SECURITY.md`](./SECURITY.md) for vulnerability disclosure

---

## 19. Cost estimates

Assumes ~1,000 MAU, 50 messages/day per active user, 70% on TokenRouter `MiniMax-M3`.

| Item | Provider | Plan | Cost/mo |
|---|---|---|---|
| Next.js hosting | Vercel | Pro | **$20** |
| Database + Auth + Storage (50 GB) | Supabase | Pro | **$25** |
| AI inference (TokenRouter) | TokenRouter | Pay-as-you-go | **~$15-50** |
| Redis rate-limit | Upstash | Pay-as-you-go | **$0-5** |
| Email (magic links) | Supabase | included | **$0** |
| Domain | Namecheap / Cloudflare | annual | **~$1/mo** |
| Error tracking (optional) | Sentry | Free | **$0** |
| Analytics (optional) | PostHog | Cloud Free | **$0** |
| **Total (MVP)** | | | **~$60-100/mo** |

At **10k MAU**, expect **~$600-1,200/mo** (mostly AI inference — easy to add a margin in pricing).
At **100k MAU**, see [`SCALING.md`](./SCALING.md) for the enterprise cost playbook.

---

## 20. Security hardening

Beyond what the code ships with:

- [ ] Enable **Supabase** connection-pooling (PgBouncer) for serverless
- [ ] Enable **Vercel** Deployment Protection on preview URLs
- [ ] Set up **Sentry** with PII scrubbing
- [ ] Add a **CSP header** (already in [`next.config.mjs`](./next.config.mjs))
- [ ] Enable **Supabase Auth** rate limit (default: 30/hour — lower for prod)
- [ ] Add **Cloudflare** in front (DDoS protection + WAF)
- [ ] Rotate `ENCRYPTION_KEY` quarterly (write a migration that re-encrypts)
- [ ] Enable **2FA** for your Supabase & Vercel accounts
- [ ] Set up **GitHub branch protection** (require PR review + status checks)
- [ ] Run `npm audit` weekly; `npm audit fix` in a PR
- [ ] Subscribe to deps updates with **Dependabot** (included in repo)
- [ ] Quarterly **pen-test** the public API
- [ ] Annual **third-party security audit** (when revenue > $1M ARR)

See [`SECURITY.md`](./SECURITY.md) for the full threat model.

---

## 🎉 You're live

Once the smoke-test checklist passes, share the URL with your first users and watch the metrics roll in.

**Built with ♥ by [Mahbubur Rahman](https://facebook.com/mrlfb)** — open an issue if anything is unclear.
