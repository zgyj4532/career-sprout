#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
REL=/opt/career-sprout/releases/$TAG
DIR=$REL/deploy/career-sprout
sudo docker load -i "$REL/career-sprout-images-$TAG.tar"
sudo docker compose --env-file "$DIR/career-sprout.env" -f "$DIR/compose.yml" up -d
deadline=$((SECONDS + 180))
while [ "$SECONDS" -lt "$deadline" ]; do
  statuses="$(sudo docker inspect --format '{{.Name}} {{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' career-sprout-production-frontend career-sprout-production-backend career-sprout-production-mongo career-sprout-production-redis)"
  printf '%s\n' "$statuses"
  if printf '%s\n' "$statuses" | grep -q unhealthy; then
    echo UNHEALTHY
    exit 1
  fi
  if ! printf '%s\n' "$statuses" | grep -vq ' healthy$'; then
    echo ALL_HEALTHY
    sudo docker ps --filter name=career-sprout --format '{{.Names}} {{.Image}} {{.Ports}} {{.Status}}'
    echo "=== ports ==="
    sudo ss -lnt | awk 'NR==1 || /:18082|:5002|:27017|:6379/'
    exit 0
  fi
  sleep 5
done
echo HEALTH_TIMEOUT
exit 1
