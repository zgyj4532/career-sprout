#!/bin/bash
set -euo pipefail
PREV=9946f38b2d434f429e968c7bdaaff9f1d49e4df1
prev_tags="$(sudo awk -F= '$1=="CAREER_SPROUT_RELEASE_TAG"{print $2}' /opt/career-sprout/private/$PREV/career-sprout.env)"
test -n "$prev_tags"
while IFS= read -r line; do
  test "$line" = "$PREV"
done <<< "$prev_tags"
echo OLD_TAG_OK
sudo docker exec career-sprout-production-redis sh -c 'REDISCLI_AUTH="$(cat /run/career-sprout-secrets/redis_backup_password)" redis-cli --user backup SAVE'
echo SAVE1_OK
sudo docker stop career-sprout-production-frontend career-sprout-production-backend
sudo docker exec career-sprout-production-redis sh -c 'REDISCLI_AUTH="$(cat /run/career-sprout-secrets/redis_backup_password)" redis-cli --user backup SAVE'
echo SAVE2_OK
sudo docker stop career-sprout-production-redis career-sprout-production-mongo
echo STOPPED
sudo docker ps -a --filter name=career-sprout --format '{{.Names}} {{.Status}}'
