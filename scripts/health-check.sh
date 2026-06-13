#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────
#  AI Workspace OS — post-deploy smoke test
# ───────────────────────────────────────────────────────────────────
set -euo pipefail

URL="${URL:-${1:-http://localhost:3000}}"
COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"' EXIT

log()  { printf "\033[1;34m▶\033[0m %s\n" "$*"; }
ok()   { printf "\033[1;32m✓\033[0m %s\n" "$*"; }
fail() { printf "\033[1;31m✗\033[0m %s\n" "$*" >&2; exit 1; }

log "Health check: $URL"

# 1) Health endpoint
status=$(curl -s -o /dev/null -w "%{http_code}" "$URL/api/health" || echo "000")
[[ "$status" == "200" ]] || fail "Health endpoint returned $status"
ok "Health: 200 OK"

# 2) Landing page
status=$(curl -s -o /dev/null -w "%{http_code}" "$URL/" || echo "000")
[[ "$status" == "200" ]] || fail "Landing page returned $status"
ok "Landing: 200 OK"

# 3) Manifest
status=$(curl -s -o /dev/null -w "%{http_code}" "$URL/manifest.json" || echo "000")
[[ "$status" == "200" ]] || fail "Manifest returned $status"
ok "PWA manifest: 200 OK"

# 4) Service worker
status=$(curl -s -o /dev/null -w "%{http_code}" "$URL/sw.js" || echo "000")
[[ "$status" == "200" ]] || fail "Service worker returned $status"
ok "Service worker: 200 OK"

# 5) Security headers
headers=$(curl -sI "$URL/" || true)
echo "$headers" | grep -qi "strict-transport-security" && ok "HSTS present" || echo "  (no HSTS — OK on http)"
echo "$headers" | grep -qi "x-frame-options" && ok "X-Frame-Options present" || fail "X-Frame-Options missing"
echo "$headers" | grep -qi "x-content-type-options" && ok "X-Content-Type-Options present" || fail "X-Content-Type-Options missing"

# 6) Auth check (no 500s)
status=$(curl -s -o /dev/null -w "%{http_code}" "$URL/login" || echo "000")
[[ "$status" == "200" ]] || fail "Login page returned $status"
ok "Login page: 200 OK"

ok "All smoke tests passed ✓"
