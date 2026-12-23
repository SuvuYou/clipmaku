#!/usr/bin/env bash
set -euo pipefail

: "${POSTGRES_USER:?set POSTGRES_USER}"
: "${POSTGRES_DB:?set POSTGRES_DB}"
PG_EXEC=${PG_EXEC-docker compose exec -T postgres}
file=${1:?usage: load-dictionary.sh <dictionary.dump> [database]}
target=${2:-$POSTGRES_DB}

rows=$($PG_EXEC psql -U "$POSTGRES_USER" -d "$target" -Atc "SELECT count(*) FROM dictionary_entries")
if [[ "$rows" != "0" ]]; then
  echo "dictionary_entries in $target already has $rows rows; not loading" >&2
  exit 1
fi

$PG_EXEC pg_restore -U "$POSTGRES_USER" -d "$target" --data-only --exit-on-error <"$file"
$PG_EXEC psql -U "$POSTGRES_USER" -d "$target" -c "ANALYZE dictionary_entries, dictionary_forms, lemma_frequencies, thesaurus_terms"
echo "Dictionary loaded into $target"
