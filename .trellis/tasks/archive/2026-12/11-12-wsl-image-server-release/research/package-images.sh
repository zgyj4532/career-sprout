#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
WT=/tmp/career-sprout-build-${TAG}
ART=$HOME/career-sprout-artifacts/${TAG}
head="$(git -C "$WT" rev-parse HEAD)"
test "$head" = "$TAG"
install -d -m 755 "$ART"
cd "$WT"
sha256sum deploy/career-sprout/.dockerignore deploy/career-sprout/compose.yml \
  deploy/career-sprout/nginx.conf deploy/career-sprout/mongo-init.sh \
  deploy/career-sprout/mongo.Dockerfile deploy/career-sprout/redis.Dockerfile \
  deploy/career-sprout/redis-entrypoint.sh deploy/career-sprout/career-sprout.env.example \
  > "$ART/career-sprout-files-$TAG.sha256"
cp "$ART/career-sprout-files-$TAG.sha256" "$WT/career-sprout-files-$TAG.sha256"
tar -czf "$ART/career-sprout-config-$TAG.tar.gz" \
  "career-sprout-files-$TAG.sha256" \
  deploy/career-sprout/.dockerignore \
  deploy/career-sprout/compose.yml \
  deploy/career-sprout/nginx.conf \
  deploy/career-sprout/mongo-init.sh \
  deploy/career-sprout/mongo.Dockerfile \
  deploy/career-sprout/redis.Dockerfile \
  deploy/career-sprout/redis-entrypoint.sh \
  deploy/career-sprout/career-sprout.env.example
rm -f "$WT/career-sprout-files-$TAG.sha256"
echo "CONFIG_PACKED"
sha256sum "$ART/career-sprout-config-$TAG.tar.gz"
echo "SAVING_IMAGES"
docker save -o "$ART/career-sprout-images-$TAG.tar" \
  "career-sprout-campus-backend:$TAG" \
  "career-sprout-campus-frontend:$TAG" \
  "career-sprout-campus-redis:$TAG" \
  "career-sprout-mongo:$TAG"
(
  cd "$ART"
  sha256sum "career-sprout-images-$TAG.tar" "career-sprout-config-$TAG.tar.gz" \
    > "release-checksums-$TAG.sha256"
)
ls -lh "$ART"
echo "PACKAGE_DONE"
