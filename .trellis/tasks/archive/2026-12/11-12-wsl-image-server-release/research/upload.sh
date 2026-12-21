#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
ART=/home/ll/career-sprout-artifacts/$TAG
PRIV=/home/ll/.config/career-sprout/releases/$TAG
install -d -m 700 /tmp/cs-ssh
install -m 600 /mnt/c/Users/ll/.ssh/zgyjserver.pem /tmp/cs-ssh/zgyjserver.pem
KEY=/tmp/cs-ssh/zgyjserver.pem
SSH_OPTS=(-i "$KEY" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=/mnt/c/Users/ll/.ssh/known_hosts)
HOST=ubuntu@124.223.188.111
ssh "${SSH_OPTS[@]}" "$HOST" "install -d -m 700 /home/ubuntu/cs-upload-$TAG/public /home/ubuntu/cs-upload-$TAG/private"
scp "${SSH_OPTS[@]}" \
  "$ART/career-sprout-images-$TAG.tar" \
  "$ART/career-sprout-config-$TAG.tar.gz" \
  "$ART/career-sprout-files-$TAG.sha256" \
  "$ART/release-checksums-$TAG.sha256" \
  "$HOST:/home/ubuntu/cs-upload-$TAG/public/"
scp "${SSH_OPTS[@]}" \
  "$PRIV/career-sprout.env" \
  "$PRIV/mongo_root_password" \
  "$PRIV/mongo_app_password" \
  "$PRIV/redis_password" \
  "$PRIV/redis_backup_password" \
  "$PRIV/redis_users.acl" \
  "$PRIV/career-sprout-private-files-$TAG.sha256" \
  "$HOST:/home/ubuntu/cs-upload-$TAG/private/"
ssh "${SSH_OPTS[@]}" "$HOST" "find /home/ubuntu/cs-upload-$TAG -printf '%M %s %p\n'"
echo UPLOAD_DONE
