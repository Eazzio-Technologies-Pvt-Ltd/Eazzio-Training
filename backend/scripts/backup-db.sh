#!/usr/bin/env bash
set -euo pipefail

# Automated PostgreSQL backup with gzip compression and retention pruning.
# Usage: DATABASE_URL="postgresql://..." ./scripts/backup-db.sh
# Optional: BACKUP_DIR (default: ./backups), RETENTION_DAYS (default: 14)

: "${DATABASE_URL:?DATABASE_URL is required}"
BACKUP_DIR="${BACKUP_DIR:-$(dirname "$0")/../backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/eazzio_training_${STAMP}.sql.gz"

echo "[backup] Starting pg_dump -> $OUT"
pg_dump "$DATABASE_URL" | gzip > "$OUT"
echo "[backup] Done ($(du -h "$OUT" | cut -f1))"

find "$BACKUP_DIR" -name 'eazzio_training_*.sql.gz' -mtime +"$RETENTION_DAYS" -delete
echo "[backup] Pruned backups older than ${RETENTION_DAYS} days"
