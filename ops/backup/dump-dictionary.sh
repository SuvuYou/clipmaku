#!/usr/bin/env bash
set -euo pipefail

: "${POSTGRES_USER:?set POSTGRES_USER}"
: "${POSTGRES_DB:?set POSTGRES_DB}"
PG_EXEC=${PG_EXEC-docker compose exec -T postgres}
out=${1:-dictionary.dump}

$PG_EXEC pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --data-only \
  -t dictionary_entries -t dictionary_forms -t lemma_frequencies -t thesaurus_terms \
  >"$out.partial"
$PG_EXEC pg_restore --list <"$out.partial" >/dev/null
mv "$out.partial" "$out"
echo "Dictionary data written: $out ($(du -h "$out" | cut -f1))"
