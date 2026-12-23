#!/usr/bin/env bash
set -euo pipefail

prefix=${1:?usage: deploy.sh <image prefix> <tag>}
tag=${2:?usage: deploy.sh <image prefix> <tag>}
env_file=${ENV_FILE:-.env}
health_wait=${HEALTH_WAIT_SECONDS:-180}

set_image() {
  local name=$1 value=$2
  if grep -q "^$name=" "$env_file"; then
    sed -i "s|^$name=.*|$name=$value|" "$env_file"
  else
    printf '%s=%s\n' "$name" "$value" >>"$env_file"
  fi
}

previous=$(grep '^API_IMAGE=' "$env_file" | cut -d= -f2- || true)

set_image API_IMAGE "$prefix-api:$tag"
set_image WEB_IMAGE "$prefix-web:$tag"
set_image NLP_IMAGE "$prefix-nlp:$tag"
set_image MIGRATE_IMAGE "$prefix-migrate:$tag"

docker compose pull --quiet
docker compose run --rm migrate
docker compose up -d --remove-orphans

deadline=$((SECONDS + health_wait))
until [[ "$(docker compose ps --format '{{.Health}}' api worker web | sort -u)" == "healthy" ]]; do
  if ((SECONDS > deadline)); then
    echo "Not healthy after ${health_wait}s; previous API image: ${previous:-none}" >&2
    docker compose ps >&2
    exit 1
  fi
  sleep 5
done

docker image prune -af --filter "until=168h" >/dev/null
echo "Deployed $tag"
