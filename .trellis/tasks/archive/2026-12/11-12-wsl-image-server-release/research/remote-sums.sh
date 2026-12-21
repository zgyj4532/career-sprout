#!/bin/bash
set -u
TAG=2ebd263b785676685d34fb073499520f21fc36b0
REL=/opt/career-sprout/releases/$TAG
PRIV=/opt/career-sprout/private/$TAG
echo "=== env tag lines ==="
sudo awk -F= '$1=="CAREER_SPROUT_RELEASE_TAG"{print NR":"$2}' "$PRIV/career-sprout.env"
echo "=== published checksum files ==="
sudo cat "$REL/config-archive-$TAG.sha256"
echo "---"
sudo cat "$REL/career-sprout-files-$TAG.sha256"
echo "=== file hashes ==="
sudo sha256sum \
  "$REL/career-sprout-config-$TAG.tar.gz" \
  "$REL/deploy/career-sprout/compose.yml" \
  "$REL/deploy/career-sprout/nginx.conf" \
  "$REL/deploy/career-sprout/mongo-init.sh" \
  "$REL/deploy/career-sprout/mongo.Dockerfile" \
  "$REL/deploy/career-sprout/redis.Dockerfile" \
  "$REL/deploy/career-sprout/redis-entrypoint.sh" \
  "$REL/deploy/career-sprout/career-sprout.env.example" \
  "$REL/deploy/career-sprout/.dockerignore"
