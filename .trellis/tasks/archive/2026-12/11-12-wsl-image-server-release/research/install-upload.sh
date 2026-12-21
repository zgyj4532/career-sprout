#!/bin/bash
# Run on zgyjserver after /home/ubuntu/cs-upload-$TAG exists.
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
SRC=/home/ubuntu/cs-upload-$TAG
REL=/opt/career-sprout/releases/$TAG
PRIV=/opt/career-sprout/private/$TAG
test -f "$SRC/public/release-checksums-$TAG.sha256"
(
  cd "$SRC/public"
  sha256sum -c "release-checksums-$TAG.sha256"
)
sudo install -d -m 755 "$REL"
sudo install -m 644 \
  "$SRC/public/career-sprout-images-$TAG.tar" \
  "$SRC/public/career-sprout-config-$TAG.tar.gz" \
  "$SRC/public/career-sprout-files-$TAG.sha256" \
  "$SRC/public/release-checksums-$TAG.sha256" \
  "$REL/"
(
  cd "$REL"
  sudo sha256sum -c "release-checksums-$TAG.sha256"
  sudo tar -xzf "career-sprout-config-$TAG.tar.gz"
  sudo sha256sum -c "career-sprout-files-$TAG.sha256"
)
sudo install -d -m 700 "$PRIV"
sudo test -f /opt/career-sprout/private/9946f38b2d434f429e968c7bdaaff9f1d49e4df1/career-sprout-backup-9946f38b2d434f429e968c7bdaaff9f1d49e4df1.tar.gz.enc
sudo rm -f \
  "$PRIV/career-sprout-backup-9946f38b2d434f429e968c7bdaaff9f1d49e4df1.tar.gz.enc" \
  "$PRIV/career-sprout-backup-9946f38b2d434f429e968c7bdaaff9f1d49e4df1.tar.gz.enc.sha256" \
  "$PRIV/career-sprout-backup-9946f38b2d434f429e968c7bdaaff9f1d49e4df1.tar.gz.enc.metadata" \
  "$PRIV/career-sprout-private-files-9946f38b2d434f429e968c7bdaaff9f1d49e4df1.sha256"
for secret in career-sprout.env mongo_root_password mongo_app_password redis_password redis_backup_password redis_users.acl "career-sprout-private-files-$TAG.sha256"; do
  sudo install -m 600 "$SRC/private/$secret" "$PRIV/$secret"
done
sudo chown -R ubuntu:ubuntu "$PRIV"
(
  cd "$PRIV"
  sha256sum -c "career-sprout-private-files-$TAG.sha256"
)
tags="$(awk -F= '$1=="CAREER_SPROUT_RELEASE_TAG"{print $2}' "$PRIV/career-sprout.env")"
test "$tags" = "$TAG"
echo "TAG_LINES_OK"
find "$PRIV" -printf '%M %s %f\n' | sort
rm -rf "$SRC"
echo "INSTALL_OK"
