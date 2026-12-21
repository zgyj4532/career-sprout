#!/bin/bash
set -euo pipefail
install -d -m 700 /tmp/cs-ssh
if [ ! -f /tmp/cs-ssh/zgyjserver.pem ]; then
  install -m 600 /mnt/c/Users/ll/.ssh/zgyjserver.pem /tmp/cs-ssh/zgyjserver.pem
fi
exec ssh -i /tmp/cs-ssh/zgyjserver.pem -o BatchMode=yes -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=accept-new \
  -o UserKnownHostsFile=/mnt/c/Users/ll/.ssh/known_hosts \
  ubuntu@124.223.188.111 bash -s
