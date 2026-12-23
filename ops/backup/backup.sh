#!/usr/bin/env bash
set -euo pipefail

: "${POSTGRES_USER:?set POSTGRES_USER}"
: "${POSTGRES_DB:?set POSTGRES_DB}"
BACKUP_DIR=${BACKUP_DIR:-/var/backups/app}
BACKUP_REMOTE=${BACKUP_REMOTE:-}
KEEP_LOCAL_DAYS=${KEEP_LOCAL_DAYS:-7}
KEEP_REMOTE_DAYS=${KEEP_REMOTE_DAYS:-29}
PG_EXEC=${PG_EXEC-docker compose exec -T postgres}

if (( KEEP_REMOTE_DAYS > 30 || KEEP_LOCAL_DAYS > 30 )); then
  echo "Backups must expire within 30 days (privacy note)" >&2
  exit 1
fi

REBUILDABLE_TABLES=(dictionary_entries dictionary_forms lemma_frequencies thesaurus_terms)

umask 077
mkdir -p "$BACKUP_DIR"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
file="$BACKUP_DIR/db-$stamp.dump"

exclude=()
for table in "${REBUILDABLE_TABLES[@]}"; do
  exclude+=("--exclude-table-data=$table")
done

$PG_EXEC pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc "${exclude[@]}" >"$file.partial"
$PG_EXEC pg_restore --list <"$file.partial" >/dev/null
mv "$file.partial" "$file"

find "$BACKUP_DIR" -name 'db-*.dump' -type f -mtime "+$KEEP_LOCAL_DAYS" -delete

if [[ -n "$BACKUP_REMOTE" ]]; then
  rclone copy "$file" "$BACKUP_REMOTE"
  rclone delete --min-age "${KEEP_REMOTE_DAYS}d" --include 'db-*.dump' "$BACKUP_REMOTE"
fi

echo "Backup written: $file ($(du -h "$file" | cut -f1))"
