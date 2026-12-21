#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
echo "=== private names ==="
sudo find /opt/career-sprout/private/$TAG /opt/career-sprout/private/9946f38b2d434f429e968c7bdaaff9f1d49e4df1 -printf '%M %s %f\n' | sort
echo "=== key absent ==="
if sudo find /opt/career-sprout -name 'backup_key' -o -name '*.pem' | grep -q .; then
  echo KEY_PRESENT
  exit 1
fi
echo KEY_ABSENT
echo "=== containers ==="
sudo docker ps --filter name=career-sprout --format '{{.Names}} {{.Image}} {{.Ports}} {{.Status}}'
echo "=== upload leftovers ==="
if [ -d /home/ubuntu/cs-upload-$TAG ] || [ -d /home/ubuntu/cs-backup-$TAG ]; then
  echo LEFTOVER
  exit 1
fi
echo NO_LEFTOVER
