#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────
#  AI Workspace OS — single-shot deploy script
#  Detects platform from env / CLI flag and dispatches.
# ───────────────────────────────────────────────────────────────────
set -euo pipefail

PLATFORM="${1:-${PLATFORM:-vercel}}"
TAG="${TAG:-$(git rev-parse --short HEAD 2>/dev/null || echo latest)}"
APP="${APP_NAME:-ai-workspace-os}"

log()  { printf "\033[1;34m▶\033[0m %s\n" "$*"; }
ok()   { printf "\033[1;32m✓\033[0m %s\n" "$*"; }
warn() { printf "\033[1;33m!\033[0m %s\n" "$*"; }
err()  { printf "\033[1;31m✗\033[0m %s\n" "$*" >&2; exit 1; }

need() { command -v "$1" >/dev/null 2>&1 || err "Missing dependency: $1"; }

require_env() {
  local var="$1"
  [[ -n "${!var:-}" ]] || err "Required env var $var is not set"
}

deploy_vercel() {
  need vercel
  log "Deploying to Vercel (tag=$TAG)…"
  vercel link --yes >/dev/null
  vercel deploy --prebuilt --archive=tgz --yes
  vercel alias "$(vercel ls --json | jq -r '.[0].url')" "${VERCEL_ALIAS:-}" 2>/dev/null || true
  ok "Vercel deploy complete: https://${VERCEL_ALIAS:-$(vercel ls --json | jq -r '.[0].url')}"
}

deploy_netlify() {
  need netlify
  log "Deploying to Netlify (tag=$TAG)…"
  netlify deploy --prod --message "deploy:$TAG"
  ok "Netlify deploy complete"
}

deploy_railway() {
  need railway
  log "Deploying to Railway (tag=$TAG)…"
  railway up --detach
  ok "Railway deploy complete"
}

deploy_fly() {
  need fly
  log "Deploying to Fly.io (tag=$TAG)…"
  fly deploy --image "ai-workspace-os:$TAG" --strategy rolling
  ok "Fly.io deploy complete"
}

deploy_docker() {
  need docker
  log "Building & pushing Docker image (tag=$TAG)…"
  REGISTRY="${DOCKER_REGISTRY:-ghcr.io/yourname}"
  docker build \
    --build-arg NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-https://placeholder.supabase.co}" \
    --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="${NEXT_PUBLIC_SUPABASE_ANON_KEY:-placeholder}" \
    --build-arg NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-https://placeholder.example.com}" \
    -t "$REGISTRY/$APP:$TAG" \
    -t "$REGISTRY/$APP:latest" .
  docker push "$REGISTRY/$APP:$TAG"
  docker push "$REGISTRY/$APP:latest"
  ok "Image pushed to $REGISTRY/$APP:$TAG"
}

deploy_k8s() {
  need kubectl
  log "Applying K8s manifests to ${K8S_CONTEXT:-default} context…"
  kubectl --context "${K8S_CONTEXT:-}" apply -k deploy/k8s/
  kubectl --context "${K8S_CONTEXT:-}" -n aiwos rollout status deploy/aiwos-app
  ok "K8s deploy complete"
}

main() {
  log "Pre-flight checks"
  need git
  [[ -f .env.local || -f .env ]] || warn "No .env/.env.local found. Continuing anyway."

  case "$PLATFORM" in
    vercel)   deploy_vercel ;;
    netlify)  deploy_netlify ;;
    railway)  deploy_railway ;;
    fly)      deploy_fly ;;
    docker)   deploy_docker ;;
    k8s|kubernetes) deploy_k8s ;;
    *) err "Unknown platform: $PLATFORM. Use: vercel|netlify|railway|fly|docker|k8s" ;;
  esac

  ok "All done! ✨"
}

main "$@"
