#!/bin/bash
set -u
echo "=== compose labels ==="
for name in career-sprout-production-frontend career-sprout-production-backend career-sprout-production-mongo career-sprout-production-redis; do
  sudo docker inspect --format '{{.Name}} image={{.Config.Image}} workdir={{index .Config.Labels "com.docker.compose.project.working_dir"}} config={{index .Config.Labels "com.docker.compose.project.config_files"}} project={{index .Config.Labels "com.docker.compose.project"}}' "$name"
done
echo "=== release dirs ==="
sudo find /opt/career-sprout -maxdepth 3 \( -type d -o -type f -name '*.tar' -o -type f -name '*.sha256' -o -type f -name 'compose.yml' \) -printf '%y %p\n' | sort
echo "=== career images ==="
sudo docker images --format '{{.Repository}}:{{.Tag}} {{.ID}}' | grep '^career-sprout' || true
