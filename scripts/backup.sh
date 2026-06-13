#!/usr/bin/env bash
# ───────────────────────────────────────────────────────────────────
#  AI Workspace OS — daily backup
#  - Dumps Supabase DB (use `supabase db dump` or psql here)
#  - Mirrors user-uploads bucket to S3/R2 via rclone
#  - Keeps 14 days of backups locally
# ───────────────────────────────────────────────────────────────────
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DATE="$(date -u +%F)"
LOG_PREFIX="[backup $TIMESTAMP]"

mkdir -p "$BACKUP_DIR/$DATE"

log()  { echo "$LOG_PREFIX $*"; }
err()  { echo "$LOG_PREFIX ERROR: $*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || err "Missing dependency: $1"; }

# ─── 1) Database dump ─────────────────────────────────────────────
if [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  need psql
  log "Dumping database to $BACKUP_DIR/$DATE/db.sql"
  pg_dump "$SUPABASE_DB_URL" \
    --no-owner --no-acl --clean --if-exists \
    --format=plain \
    | gzip > "$BACKUP_DIR/$DATE/db.sql.gz"
else
  echo "$LOG_PREFIX SKIP: SUPABASE_DB_URL not set"
fi

# ─── 2) Storage mirror ────────────────────────────────────────────
if command -v rclone >/dev/null 2>&1 && [[ -n "${RCLONE_REMOTE:-}" ]]; then
  log "Mirroring storage bucket to $RCLONE_REMOTE"
  rclone sync "$RCLONE_REMOTE" "$BACKUP_DIR/$DATE/storage" \
    --transfers=4 --checkers=8 --log-level=ERROR
else
  echo "$LOG_PREFIX SKIP: rclone or RCLONE_REMOTE not configured"
fi

# ─── 3) Push to off-site ─────────────────────────────────────────
if [[ -n "${S3_BUCKET:-}" ]]; then
  need aws
  log "Uploading to s3://$S3_BUCKET/ai-workspace-os/$DATE/"
  aws s3 sync "$BACKUP_DIR/$DATE" "s3://$S3_BUCKET/ai-workspace-os/$DATE/" \
    --storage-class STANDARD_IA
fi

# ─── 4) Retention ─────────────────────────────────────────────────
log "Pruning backups older than $RETENTION_DAYS days"
find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -mtime +"$RETENTION_DAYS" -exec rm -rf {} +

log "Backup complete → $BACKUP_DIR/$DATE"
