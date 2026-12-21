#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
PREV=9946f38b2d434f429e968c7bdaaff9f1d49e4df1
FRONT=81b7d14cacaaf90c5e10a90ff26b539ff8dd620a
REL=/opt/career-sprout/releases/$TAG/deploy/career-sprout
PRIV=/opt/career-sprout/private/$TAG
OLD=/opt/career-sprout/releases/$PREV/deploy/career-sprout
OVR=/opt/career-sprout/releases/$FRONT/frontend.override.yml
sudo install -d -o ubuntu -g ubuntu -m 700 "$REL"
sudo install -o ubuntu -g ubuntu -m 600 "$PRIV/career-sprout.env" "$REL/career-sprout.env"
for secret in mongo_root_password mongo_app_password redis_password redis_backup_password redis_users.acl; do
  sudo install -o ubuntu -g ubuntu -m 0444 "$PRIV/$secret" "$REL/$secret"
done
sudo docker compose --env-file "$REL/career-sprout.env" -f "$REL/compose.yml" config --quiet
echo COMPOSE_CONFIG_OK
sudo test -f "$OLD/compose.yml"
sudo test -f "$OLD/career-sprout.env"
sudo test -f "$OVR"
echo ROLLBACK_FILES_OK
sudo docker image inspect "career-sprout-campus-frontend:${FRONT}-linux" "career-sprout-campus-backend:$PREV" "career-sprout-campus-redis:$PREV" "career-sprout-mongo:$PREV" --format '{{.RepoTags}} {{.Id}}'
echo "=== volumes ==="
sudo docker volume inspect career-sprout-production-mongo-data career-sprout-production-redis-data career-sprout-production-imports career-sprout-production-logs career-sprout-production-frontend-assets --format '{{.Name}} {{.Mountpoint}}'
echo "=== volume sizes ==="
sudo du -sh /var/lib/docker/volumes/career-sprout-production-mongo-data /var/lib/docker/volumes/career-sprout-production-redis-data /var/lib/docker/volumes/career-sprout-production-imports /var/lib/docker/volumes/career-sprout-production-logs /var/lib/docker/volumes/career-sprout-production-frontend-assets
echo "=== disk ==="
df -h /
