#!/usr/bin/env bash
set -euo pipefail

: "${POSTGRES_USER:?set POSTGRES_USER}"
: "${POSTGRES_DB:?set POSTGRES_DB}"
PG_EXEC=${PG_EXEC-docker compose exec -T postgres}
backup=${1:?usage: restore.sh <backup.dump> <dictionary.dump>}
dictionary=${2:?usage: restore.sh <backup.dump> <dictionary.dump>}
target=${TARGET_DB:-${POSTGRES_DB}_restore}
script_dir=$(cd "$(dirname "$0")" && pwd)

psql_on() {
  local database=$1
  shift
  $PG_EXEC psql -U "$POSTGRES_USER" -d "$database" -v ON_ERROR_STOP=1 "$@"
}

live_log=$(mktemp)
trap 'rm -f "$live_log"' EXIT
if psql_on "$POSTGRES_DB" -Atc "SELECT user_id FROM deletion_log" >"$live_log" 2>/dev/null; then
  echo "Live deletion log: $(wc -l <"$live_log" | tr -d ' ') user(s)"
else
  : >"$live_log"
  echo "Live database not readable; using the backup's deletion log only" >&2
fi

psql_on postgres -c "CREATE DATABASE \"$target\""
$PG_EXEC pg_restore -U "$POSTGRES_USER" -d "$target" --no-owner --exit-on-error <"$backup"
"$script_dir/load-dictionary.sh" "$dictionary" "$target"

{
  echo "CREATE TEMP TABLE live_log (user_id uuid PRIMARY KEY);"
  echo "COPY live_log (user_id) FROM STDIN;"
  cat "$live_log"
  echo "\\."
  echo "INSERT INTO deletion_log (user_id) SELECT user_id FROM live_log ON CONFLICT DO NOTHING;"
  echo "WITH gone AS (DELETE FROM users WHERE id IN (SELECT user_id FROM deletion_log) RETURNING id)"
  echo "SELECT count(*) AS deleted_again FROM gone;"
} | psql_on "$target" -q

cat <<STEPS
Restored into database "$target" with the deletion log re-applied.
To switch over:
  docker compose stop web api worker
  docker compose exec -T postgres psql -U $POSTGRES_USER -d postgres \\
    -c 'ALTER DATABASE "$POSTGRES_DB" RENAME TO "${POSTGRES_DB}_old"' \\
    -c 'ALTER DATABASE "$target" RENAME TO "$POSTGRES_DB"'
  docker compose up -d
Drop "${POSTGRES_DB}_old" once the app works.
STEPS
