#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

NEW_TAG="${1:?usage: deploy.sh <tag> <registry prefix> <ghcr user>}"
REGISTRY="${2:?}"
GHCR_USER="${3:?}"
read -r GHCR_TOKEN   # token arrives on stdin from CI

DC=(docker compose --env-file .env --env-file .deploy.env)
touch .deploy.env
PREV_TAG="$(sed -n 's/^IMAGE_TAG=//p' .deploy.env | head -n1)"

echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT

wait_healthy() {
  local cid status
  for _ in $(seq 1 24); do
    cid="$("${DC[@]}" ps -q app-frontend)"
    status="$(docker inspect --format '{{.State.Health.Status}}' "$cid" 2>/dev/null || true)"
    [ "$status" = "healthy" ] && return 0
    sleep 5
  done
  return 1
}

up() {
  printf 'REGISTRY=%s\nIMAGE_TAG=%s\n' "$REGISTRY" "$1" > .deploy.env
  "${DC[@]}" up -d --no-build || return 1
  wait_healthy
}

# Pull the new image (the old container keeps serving meanwhile)
env REGISTRY="$REGISTRY" IMAGE_TAG="$NEW_TAG" "${DC[@]}" pull app-frontend

# Start the new version or roll back
if up "$NEW_TAG"; then
  echo "Deployed $NEW_TAG"
  docker image prune -f >/dev/null
  exit 0
fi

echo "Deploy failed" >&2
if [ -n "$PREV_TAG" ]; then
  echo "Rolling back to $PREV_TAG" >&2
  up "$PREV_TAG" || echo "Rollback also failed" >&2
fi
exit 1