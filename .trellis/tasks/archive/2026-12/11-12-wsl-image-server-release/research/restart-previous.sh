#!/bin/bash
set -euo pipefail
sudo docker start career-sprout-production-mongo career-sprout-production-redis
sudo docker start career-sprout-production-backend career-sprout-production-frontend
sudo docker ps -a --filter name=career-sprout --format '{{.Names}} {{.Status}}'
echo RESTARTED_PREVIOUS
