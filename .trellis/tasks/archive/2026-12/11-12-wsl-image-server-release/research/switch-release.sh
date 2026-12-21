#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
ROOT=/mnt/e/github/career-sprout/.trellis/tasks/11-12-wsl-image-server-release/research
PRIV=/home/ll/.config/career-sprout/releases/$TAG
OUT="$PRIV/career-sprout-backup-$TAG.tar.gz.enc"
META="$PRIV/career-sprout-backup-$TAG.tar.gz.enc.metadata"
SUM="$PRIV/career-sprout-backup-$TAG.tar.gz.enc.sha256"
KEY="$PRIV/backup_key"
install -d -m 700 /tmp/cs-ssh
if [ ! -f /tmp/cs-ssh/zgyjserver.pem ]; then
  install -m 600 /mnt/c/Users/ll/.ssh/zgyjserver.pem /tmp/cs-ssh/zgyjserver.pem
fi
SSH=(ssh -i /tmp/cs-ssh/zgyjserver.pem -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=/mnt/c/Users/ll/.ssh/known_hosts ubuntu@124.223.188.111)
SCP=(scp -i /tmp/cs-ssh/zgyjserver.pem -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=/mnt/c/Users/ll/.ssh/known_hosts)
restart_previous() {
  echo RESTARTING_PREVIOUS
  "${SSH[@]}" bash -s < "$ROOT/restart-previous.sh" || true
}
umask 077
if [ ! -s "$KEY" ]; then
  openssl rand -hex 32 | tr -d '\n' > "$KEY"
  chmod 600 "$KEY"
fi
if ! "${SSH[@]}" bash -s < "$ROOT/quiesce.sh"; then
  echo QUIESCE_FAILED
  restart_previous
  exit 1
fi
if ! "${SSH[@]}" "sudo tar -C /var/lib/docker/volumes -cf - career-sprout-production-mongo-data/_data career-sprout-production-redis-data/_data career-sprout-production-imports/_data career-sprout-production-logs/_data career-sprout-production-frontend-assets/_data" | gzip -c | openssl enc -aes-256-cbc -pbkdf2 -pass "file:$KEY" -out "$OUT"; then
  echo BACKUP_STREAM_FAILED
  restart_previous
  exit 1
fi
listed="$(openssl enc -d -aes-256-cbc -pbkdf2 -pass "file:$KEY" -in "$OUT" | gzip -dc | tar -t | awk -F/ '{print $1}' | sort -u)"
printf '%s\n' "$listed"
for name in career-sprout-production-mongo-data career-sprout-production-redis-data career-sprout-production-imports career-sprout-production-logs career-sprout-production-frontend-assets; do
  printf '%s\n' "$listed" | grep -qx "$name"
done
echo BACKUP_LIST_OK
(
  cd "$PRIV"
  sha256sum "career-sprout-backup-$TAG.tar.gz.enc" > "career-sprout-backup-$TAG.tar.gz.enc.sha256"
)
cat > "$META" <<EOF
source_sha=$TAG
created_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)
volumes=career-sprout-production-mongo-data,career-sprout-production-redis-data,career-sprout-production-imports,career-sprout-production-logs,career-sprout-production-frontend-assets
cipher=aes-256-cbc-pbkdf2
payload=gzip-tar
key_location=local-private-dir-only
EOF
chmod 600 "$OUT" "$SUM" "$META" "$KEY"
"${SSH[@]}" "install -d -m 700 /home/ubuntu/cs-backup-$TAG"
"${SCP[@]}" "$OUT" "$SUM" "$META" "ubuntu@124.223.188.111:/home/ubuntu/cs-backup-$TAG/"
"${SSH[@]}" "sudo install -m 600 /home/ubuntu/cs-backup-$TAG/career-sprout-backup-$TAG.tar.gz.enc /home/ubuntu/cs-backup-$TAG/career-sprout-backup-$TAG.tar.gz.enc.sha256 /home/ubuntu/cs-backup-$TAG/career-sprout-backup-$TAG.tar.gz.enc.metadata /opt/career-sprout/private/$TAG/ && sudo chown ubuntu:ubuntu /opt/career-sprout/private/$TAG/career-sprout-backup-$TAG.tar.gz.enc /opt/career-sprout/private/$TAG/career-sprout-backup-$TAG.tar.gz.enc.sha256 /opt/career-sprout/private/$TAG/career-sprout-backup-$TAG.tar.gz.enc.metadata && rm -rf /home/ubuntu/cs-backup-$TAG && cd /opt/career-sprout/private/$TAG && sha256sum -c career-sprout-backup-$TAG.tar.gz.enc.sha256"
echo BACKUP_STORED
if ! "${SSH[@]}" bash -s < "$ROOT/activate.sh"; then
  echo ACTIVATE_FAILED
  "${SSH[@]}" bash -s < "$ROOT/rollback-compose.sh" || restart_previous
  exit 1
fi
echo SWITCH_OK
code_of() {
  curl -sS -o /dev/null -w '%{http_code}' --max-time 30 "$1" || echo ERR
}
echo "HTTP $(code_of https://crayzamb.cloud/career-sprout) https://crayzamb.cloud/career-sprout"
echo "HTTP $(code_of https://crayzamb.cloud/career-sprout/) https://crayzamb.cloud/career-sprout/"
echo "HTTP $(code_of https://crayzamb.cloud/career-sprout/login) https://crayzamb.cloud/career-sprout/login"
echo "HTTP $(code_of https://crayzamb.cloud/career-sprout/register) https://crayzamb.cloud/career-sprout/register"
html="$(curl -fsS --max-time 30 https://crayzamb.cloud/career-sprout/)"
asset="$(printf '%s' "$html" | grep -oE '/career-sprout/assets/[^" ]+\.(js|css)' | head -1)"
test -n "$asset"
echo "HTTP $(code_of "https://crayzamb.cloud$asset") https://crayzamb.cloud$asset"
echo "HTTP $(code_of https://crayzamb.cloud/career-sprout/api/health) https://crayzamb.cloud/career-sprout/api/health"
echo "HTTP $(code_of https://crayzamb.cloud/career-sprout/api/user-profiles/me) https://crayzamb.cloud/career-sprout/api/user-profiles/me"
echo PUBLIC_CHECK_DONE
