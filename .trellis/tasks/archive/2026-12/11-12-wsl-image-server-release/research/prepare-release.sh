#!/bin/bash
set -euo pipefail
TAG=2ebd263b785676685d34fb073499520f21fc36b0
PREV=9946f38b2d434f429e968c7bdaaff9f1d49e4df1
SRC="$HOME/.config/career-sprout/releases/$PREV"
DST="$HOME/.config/career-sprout/releases/$TAG"
images=(
  career-sprout-campus-backend
  career-sprout-campus-frontend
  career-sprout-campus-redis
  career-sprout-mongo
)
for image in "${images[@]}"; do
  rev="$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "${image}:${TAG}")"
  if [ "$rev" != "$TAG" ]; then
    echo "REVISION_MISMATCH ${image}"
    exit 1
  fi
  echo "REVISION_OK ${image}"
done
prefix="$(docker image inspect --format '{{ index .Config.Labels "org.career-sprout.clerk-publishable-key" }}' "career-sprout-campus-frontend:${TAG}" | cut -c1-7)"
echo "FRONTEND_KEY_PREFIX ${prefix}"
if [ "$prefix" != "pk_live" ]; then
  echo "FRONTEND_KEY_NOT_LIVE"
  exit 1
fi
install -d -m 700 "$DST"
for secret in mongo_root_password mongo_app_password redis_password redis_backup_password redis_users.acl; do
  install -m 600 "$SRC/$secret" "$DST/$secret"
done
python3 - "$SRC/career-sprout.env" "$DST/career-sprout.env" "$TAG" <<'PY'
import sys
src, dst, tag = sys.argv[1:]
lines = []
seen = False
for raw in open(src, encoding="utf-8").read().splitlines():
    if raw.startswith("CAREER_SPROUT_RELEASE_TAG="):
        if not seen:
            lines.append(f"CAREER_SPROUT_RELEASE_TAG={tag}")
            seen = True
        continue
    lines.append(raw)
if not seen:
    lines.insert(0, f"CAREER_SPROUT_RELEASE_TAG={tag}")
open(dst, "w", encoding="utf-8").write("\n".join(lines) + "\n")
PY
chmod 600 "$DST/career-sprout.env"
python3 - "$DST/career-sprout.env" "$TAG" <<'PY'
import hashlib, subprocess, sys
env_path, tag = sys.argv[1:]
vals = {}
for raw in open(env_path, encoding="utf-8").read().splitlines():
    if not raw or raw.startswith("#") or "=" not in raw:
        continue
    key, value = raw.split("=", 1)
    vals.setdefault(key, []).append(value)
errors = []
if vals.get("CAREER_SPROUT_RELEASE_TAG") != [tag]:
    errors.append("TAG_LINE")
if not vals.get("CLERK_PUBLISHABLE_KEY", [""])[0].startswith("pk_live_"):
    errors.append("PK_PREFIX")
if not vals.get("CLERK_SECRET_KEY", [""])[0].startswith("sk_live_"):
    errors.append("SK_PREFIX")
if vals.get("FRONTEND_URL") != ["https://crayzamb.cloud/career-sprout"]:
    errors.append("FRONTEND_URL")
label = subprocess.check_output([
    "docker", "image", "inspect",
    "--format", '{{ index .Config.Labels "org.career-sprout.clerk-publishable-key" }}',
    f"career-sprout-campus-frontend:{tag}",
], text=True).strip()
pub = vals.get("CLERK_PUBLISHABLE_KEY", [""])[0]
same = hashlib.sha256(label.encode()).hexdigest() == hashlib.sha256(pub.encode()).hexdigest() and bool(label)
print("KEY_MATCH" if same else "KEY_MISMATCH")
print("ENV_ERRORS" if errors else "ENV_OK", ",".join(errors))
if errors or not same:
    sys.exit(1)
PY
(
  cd "$DST"
  sha256sum career-sprout.env mongo_root_password mongo_app_password \
    redis_password redis_backup_password redis_users.acl \
    > "career-sprout-private-files-$TAG.sha256"
)
chmod 600 "$DST/career-sprout-private-files-$TAG.sha256"
echo "PRIVATE_READY"
find "$DST" -printf '%M %f\n' | sort
echo "DISK"
df -h "$HOME" /tmp /mnt/e | awk 'NR==1 || NR>1'
