# 🔐 Security

> AI Workspace OS is built security-first. Below is a complete audit checklist.

---

## Authentication

- ✅ **Supabase Auth** with HttpOnly cookies via `@supabase/ssr`
- ✅ Email (magic link) + Google + GitHub OAuth
- ✅ Password reset flow
- ✅ Session refresh on every request via Next.js middleware
- ✅ CSRF protection on state-changing endpoints
- ✅ Auth required for all `/workspace/*`, `/settings/*`, `/api/*` (except `/api/health`)

## Authorization

- ✅ **Row-Level Security (RLS)** enabled on **all 19 tables**
- ✅ Every RLS policy checks `auth.uid() = user_id`
- ✅ No service-role key exposed to client
- ✅ Storage buckets use signed URLs (private by default)
- ✅ Folder/conversation sharing via separate `shared_with` table (planned)

## Data Protection

- ✅ **AES-256-GCM** encryption for user API keys (12-byte IV, 16-byte auth tag)
- ✅ Encryption key (`ENCRYPTION_KEY`) never sent to client
- ✅ Encrypted key format: `{encrypted, iv, tag}` stored as base64
- ✅ API keys decrypted **only** server-side
- ✅ Database backups encrypted at rest by Supabase
- ✅ TLS 1.3 in transit (Vercel default)

## Input Validation

- ✅ **Zod** schemas on every API route
- ✅ File upload: type whitelist, size limit (25MB default)
- ✅ Prompt size limits (2000 chars in composer, 20k in agents)
- ✅ SQL injection: Supabase client uses parameterized queries

## Rate Limiting

- ✅ **Upstash Redis** sliding window
- ✅ Per-user + per-route limits
- ✅ Fallback in-memory limiter for dev
- ✅ Limits: chat 60/min, agent 20/min, research 8/min, memory 30/min

## Security Headers

- ✅ `X-Frame-Options: DENY` (clickjacking)
- ✅ `X-Content-Type-Options: nosniff` (MIME sniffing)
- ✅ `Referrer-Policy: strict-origin-when-cross-origin`
- ✅ `Strict-Transport-Security` (HSTS) via Vercel
- ✅ Content-Security-Policy (recommended; configure per your domains)

## Dependency Security

- ✅ `npm audit` in CI
- ✅ Dependabot enabled
- ✅ Lockfile committed
- ✅ Minimal dependency surface
- ✅ All client dependencies explicitly listed

## Secrets Management

- ✅ All secrets in environment variables
- ✅ `.env*` in `.gitignore`
- ✅ Vercel env vars encrypted at rest
- ✅ No secrets in client bundle (verified via `next build` analysis)
- ✅ `.env.example` committed (no real values)

## Audit & Monitoring

- ✅ `activity_log` table for sensitive operations
- ✅ `usage_logs` for cost/billing tracking
- ✅ Per-request logging
- ✅ Optional Sentry integration
- ✅ Supabase audit logs accessible to project owners

## GDPR Compliance

- ✅ Data export: `/api/export` returns full conversation history
- ✅ Data deletion: `DELETE /api/conversations/[id]` cascades
- ✅ Account deletion: TODO (planned for v1.1)
- ✅ No third-party tracking without consent
- ✅ Privacy policy page (add your own)
- ✅ Cookie consent banner (add your own)

## AI-Specific Concerns

### Prompt Injection
- ✅ System prompts separated from user content
- ✅ RAG context marked as "reference only"
- ✅ Web search results marked as untrusted
- ✅ Personas never executed as code

### Data Leakage to AI Providers
- ✅ Per-user API keys (your data is not shared across users)
- ✅ You choose which provider sees your data
- ✅ Optional local-only mode (no API key = uses default)

### Cost Overruns
- ✅ Per-user usage tracking
- ✅ Daily token limits (configurable)
- ✅ Hard stops if budget exceeded
- ✅ Settings dashboard shows running cost

---

## Reporting Vulnerabilities

If you find a security issue, please email **security@mrlfb.com** (or DM [Mahbubur Rahman](https://facebook.com/mrlfb)). Do not open a public issue.

We aim to acknowledge within 24h and patch within 7 days for critical issues.

---

## Future Hardening (Roadmap)

- [ ] End-to-end encryption for messages (E2EE mode)
- [ ] Hardware key / WebAuthn
- [ ] IP allowlist per user
- [ ] DLP scanning on uploads
- [ ] SOC 2 Type II certification
- [ ] HIPAA-eligible deployment
