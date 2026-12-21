#!/bin/bash
set -euo pipefail
ART=/home/ll/career-sprout-artifacts/2ebd263b785676685d34fb073499520f21fc36b0
TAG=2ebd263b785676685d34fb073499520f21fc36b0
echo "=== files sha ==="
cat "$ART/career-sprout-files-$TAG.sha256"
echo "=== release checksums ==="
cat "$ART/release-checksums-$TAG.sha256"
echo "=== manifest tags ==="
tar -xOf "$ART/career-sprout-images-$TAG.tar" manifest.json | python3 -c 'import json,sys; data=json.load(sys.stdin); [print(",".join(item.get("RepoTags") or [])) for item in data]'
