# CareerSprout campus Docker package

This package runs only `backend/src/campusServer.js` and the configuration-time campus frontend. It does not use the root `docker-compose.yml`, `backend/src/index.js`, legacy Dockerfiles, or local development Compose project. It does not alter local volumes or other Docker workloads.

The live release is `28a8351404747b591d03ce6d046a2a06e5e94320` at `https://crayzamb.cloud/career-sprout` on `zgyjserver` (hot rollback retained at `2ebd263b785676685d34fb073499520f21fc36b0`). Later releases follow `.trellis/tasks/archive/2026-12/11-12-wsl-image-server-release` (`design.md` and `implement.md`).

## Runtime security and routing

- Backend startup requires `APP_PROFILE=campus-local`, `NODE_ENV=production`, `DEPLOYMENT_MODE=container`, `HOST=0.0.0.0`, explicit `DEV_BYPASS_AUTH=false`, matching live Clerk keys, and exact HTTPS frontend URL. MongoDB and Redis URLs are assembled at backend process startup from mounted secret files; startup validation rejects missing credentials and any service host except Compose `mongo`/`redis`. `DB_AUTO_INDEX=true` creates model indexes before Mongo readiness passes.
- Mongo uses an authenticated root bootstrap account and a separate `career_sprout` database user limited to `readWrite` on that database. A Mongo entrypoint shell initializer reads the app password file and passes it only through a child-process environment to `mongosh`; neither secret is placed in mongosh arguments or logs. Redis ACL authentication is enabled; a root startup wrapper copies bind-mounted secret files into a 1 MiB tmpfs, sets Redis ownership/mode, then hands off to the Redis entrypoint. Passwords are not in committed env templates, Compose interpolations/commands, image build arguments, or application logs. A secret file's presence/format does not prove the credential works.
- Frontend receives only the public Clerk publishable key as a build argument. The production campus UI enables both sign-in and public sign-up; configure the production Clerk instance to allow both. Real Clerk session and two-account isolation tests may be recorded as `NOT_RUN` at the user's direction and are not release gates. Production authentication still requires matching real `pk_live_` and `sk_live_` keys: the publishable key is embedded in the frontend build, while the matching `sk_live_` secret remains runtime-only on the backend. Test-format keys must never be used in a production build or runtime.
- Backend port 5002 and both data services are unpublished. Only frontend Nginx binds `127.0.0.1:18082`. Compose gives frontend a fixed private address and Express trusts forwarded identity only from that exact address. Frontend Nginx forwards the supplied X-Forwarded-For value without appending its own untrusted source. The first trusted host Nginx MUST overwrite `X-Forwarded-For` with `$remote_addr`; never use `$proxy_add_x_forwarded_for` here. If that trusted host-Nginx contract cannot be enforced, keep the app route closed; do not enable general proxy trust. This boundary gives rate limiting the real client address only when every stated proxy setting is in force.
- API URL stays `/career-sprout/api/...` at the host and frontend proxy maps it to backend `/api/...`. SPA deep routes fall back to HTML; hashed assets are immutable and HTML revalidates.
- One backend process is required because some resource admission is process-local. Five uniquely named volumes persist MongoDB, Redis, imports (default `~/.career-sprout/imports`), logs (`CAMPUS_LOG_DIR`), and retained hashed frontend assets. The assets volume is append-only across releases so lazy-loaded chunks from open pages remain available; do not delete it during rollback. Stop/down preserve volumes; `down -v`, volume prune, and broad cleanup are prohibited.
- Limits are backend 768 MiB RAM/1536 MiB RAM+swap, Mongo 512/768 MiB, Redis 128/192 MiB, frontend 64/96 MiB; these cap at 1472 MiB aggregate RAM and 2592 MiB RAM+swap and are not reservations. Existing swap is not RAM. No extra swap is configured. Capacity under workload is an external release gate.

## Private configuration and service secrets

In a private build/deployment workspace, copy `deploy/career-sprout/career-sprout.env.example` to `career-sprout.env`, set its Clerk credentials and full source SHA tag, and restrict private files to mode 600. Beside it, create four independent high-entropy secret files: `mongo_root_password`, `mongo_app_password`, `redis_password`, and `redis_backup_password`; create `redis_users.acl` with two lines, replacing each placeholder with the matching Redis password:


```text
user default on >PASSWORD ~api-cache:v1:* ~ai_rl:* +ping +info +get +set +unlink +del +scan +incr +ttl +expire +decr +quit +client|setinfo
user backup on >BACKUP_PASSWORD +ping +save +client|setinfo
```
Create/select the production instance in the Clerk Dashboard, enable the intended sign-in and sign-up methods under **User & authentication**, and retrieve that instance's production `pk_live_` Publishable Key and `sk_live_` Secret Key from **API Keys**. Place the publishable key only in the private build configuration and the secret key only in the private backend runtime configuration. Until both matching live keys are configured, production sign-in and registration cannot function; test-format keys are not substitutes.

The four password values should be independent 64-character lowercase hex strings (`openssl rand -hex 32`), written directly to their mode-600 files without displaying/logging them. Build the Redis ACL file using shell variables read from the two Redis password files, then unset them; never put the values in terminal history. Keep all six private files mode 600 locally. On the target, keep the release directory and private files owned by `ubuntu` (UID 1000): the backend `node` user has UID 1000 and must read its mounted app password; the Mongo initializer reads its credentials as root, and the Redis root wrapper copies its secrets into tmpfs before dropping privileges. Secret files are ignored by Git and must never be sent in the image archive. Compose mounts them only at runtime. The backup account grants only `PING`, `SAVE`, and `CLIENT SETINFO`; use it only for the documented backup. Mongo's first initialization creates the limited application account; do not remove or replace persistent data to make initialization rerun. Rotating credentials on an already initialized volume requires an explicit authenticated rotation operation, not editing secret files alone.

The private env file is used for Clerk server-side secret and public key. Compose services and secret paths are declared explicitly; Compose-expanded configuration must never be recorded, shared, or used as a public artifact because it may expose environment values. The backend secret-key env value remains runtime-only and is not a Vite variable/build arg. Build contexts exclude env files, PEM, Git, data, dependency/cache/test artifacts.
The frontend image receives only the public Clerk publishable key. No DB or Clerk private key goes through frontend build args/assets.
## Off-host immutable image delivery

Build frontend/backend on a trusted off-host Linux Docker workstation, not on the 1.7-GiB target. The release source MUST already be committed; build from a detached worktree of the exact full source commit so image contents cannot diverge from their SHA tag. `PRIVATE_CONFIG` must name a protected directory containing the release's private `career-sprout.env`; do not display or share its values.

```sh
umask 022
TAG=$(git rev-parse HEAD)
case "$TAG" in (*[!0-9a-f]*|'') echo 'Expected a full lowercase Git SHA' >&2; exit 1;; esac
[ "${#TAG}" -eq 40 ]
BUILD_DIR=$(mktemp -d)
ARTIFACT_DIR=$(mktemp -d)
git worktree add --detach "$BUILD_DIR" "$TAG"
cd "$BUILD_DIR"
set -a
. "$PRIVATE_CONFIG/career-sprout.env"
set +a
unset CLERK_SECRET_KEY
: "${CAREER_SPROUT_RELEASE_TAG:?Set the source SHA in the protected env file}"
test "$CAREER_SPROUT_RELEASE_TAG" = "$TAG"
: "${CLERK_PUBLISHABLE_KEY:?Production Clerk publishable key is required}"
docker build --label "org.opencontainers.image.revision=$TAG" -f backend/Dockerfile.campus -t "career-sprout-campus-backend:$TAG" backend
docker build --label "org.opencontainers.image.revision=$TAG" -f frontend/Dockerfile.campus --build-arg VITE_CLERK_PUBLISHABLE_KEY="$CLERK_PUBLISHABLE_KEY" -t "career-sprout-campus-frontend:$TAG" frontend
test "$(docker image inspect --format '{{ index .Config.Labels "org.career-sprout.clerk-publishable-key" }}' "career-sprout-campus-frontend:$TAG")" = "$CLERK_PUBLISHABLE_KEY"
docker build --label "org.opencontainers.image.revision=$TAG" -f deploy/career-sprout/redis.Dockerfile -t "career-sprout-campus-redis:$TAG" deploy/career-sprout
docker pull mongo:8.0
docker build -f deploy/career-sprout/mongo.Dockerfile --build-arg MONGO_BASE=mongo:8.0 --build-arg SOURCE_REVISION="$TAG" -t "career-sprout-mongo:$TAG" deploy/career-sprout
for image in "career-sprout-campus-backend:$TAG" "career-sprout-campus-frontend:$TAG" "career-sprout-campus-redis:$TAG" "career-sprout-mongo:$TAG"; do
  test "$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$image")" = "$TAG"
done
docker save -o "$ARTIFACT_DIR/career-sprout-images-$TAG.tar" \
  "career-sprout-campus-backend:$TAG" "career-sprout-campus-frontend:$TAG" \
  "career-sprout-campus-redis:$TAG" "career-sprout-mongo:$TAG"
sha256sum deploy/career-sprout/.dockerignore deploy/career-sprout/compose.yml \
  deploy/career-sprout/nginx.conf deploy/career-sprout/mongo-init.sh \
  deploy/career-sprout/mongo.Dockerfile deploy/career-sprout/redis.Dockerfile \
  deploy/career-sprout/redis-entrypoint.sh deploy/career-sprout/career-sprout.env.example \
  > "$ARTIFACT_DIR/career-sprout-files-$TAG.sha256"
(
  cd "$PRIVATE_CONFIG"
  umask 077
  sha256sum career-sprout.env mongo_root_password mongo_app_password \
    redis_password redis_backup_password redis_users.acl \
    > "career-sprout-private-files-$TAG.sha256"
)
cp "$ARTIFACT_DIR/career-sprout-files-$TAG.sha256" "career-sprout-files-$TAG.sha256"
tar -czf "$ARTIFACT_DIR/career-sprout-config-$TAG.tar.gz" \
  "career-sprout-files-$TAG.sha256" deploy/career-sprout/.dockerignore \
  deploy/career-sprout/compose.yml deploy/career-sprout/nginx.conf \
  deploy/career-sprout/mongo-init.sh deploy/career-sprout/mongo.Dockerfile \
  deploy/career-sprout/redis.Dockerfile deploy/career-sprout/redis-entrypoint.sh \
  deploy/career-sprout/career-sprout.env.example
rm -f "career-sprout-files-$TAG.sha256"
(cd "$ARTIFACT_DIR" && sha256sum "career-sprout-images-$TAG.tar" "career-sprout-config-$TAG.tar.gz" > "release-checksums-$TAG.sha256")
printf 'Release artifacts: %s\n' "$ARTIFACT_DIR"
```

Never build on the target or rebuild under an existing tag. The image archive name is `career-sprout-images-$TAG.tar`. Transfer that archive, `career-sprout-config-$TAG.tar.gz`, and `release-checksums-$TAG.sha256` separately from env/secrets and `career-sprout-private-files-$TAG.sha256`. Verify `release-checksums-$TAG.sha256` before extraction, then verify `career-sprout-files-$TAG.sha256`. Keep private originals and their manifest under `/opt/career-sprout/private/$TAG/`, mode 600 and directory mode 700. Copy `career-sprout.env` and its five runtime secret files into the protected Compose directory as described below. Retain prior releases and assets; Compose has no `build:` sections. Never treat an uncommitted tree as a release.

## Subsequent authorized release procedure

Current release `28a8351404747b591d03ce6d046a2a06e5e94320` is live at `https://crayzamb.cloud/career-sprout/` on `zgyjserver` (`2ebd263b785676685d34fb073499520f21fc36b0` is retained as the immediate hot-rollback release). The initial release was `9946f38b2d434f429e968c7bdaaff9f1d49e4df1`; its frontend was later overridden by `81b7d14cacaaf90c5e10a90ff26b539ff8dd620a-linux`. Repeat every later release from `.trellis/tasks/archive/2026-12/11-12-wsl-image-server-release`: stage public bundles under `/opt/career-sprout/releases/$TAG/` and private originals under `/opt/career-sprout/private/$TAG/`. Before replacing containers, make a new quiescent encrypted backup of the five volumes and keep its key only in the local private directory. Verify manifests before loading or starting:

```sh
umask 022
RELEASE_ROOT="/opt/career-sprout/releases/$TAG"
RELEASE_DIR="$RELEASE_ROOT/deploy/career-sprout"
PRIVATE_DIR="/opt/career-sprout/private/$TAG"
cd "$RELEASE_ROOT"
sha256sum -c "release-checksums-$TAG.sha256"
tar -xzf "career-sprout-config-$TAG.tar.gz"
sha256sum -c "career-sprout-files-$TAG.sha256"
cd "$PRIVATE_DIR"
sha256sum -c "career-sprout-private-files-$TAG.sha256"
cd "$RELEASE_DIR"
chmod 700 "$RELEASE_DIR"
chmod 0644 "$RELEASE_DIR/compose.yml" "$RELEASE_DIR/nginx.conf"
chmod 0755 "$RELEASE_DIR/mongo-init.sh"
install -m 600 "$PRIVATE_DIR/career-sprout.env" "$RELEASE_DIR/career-sprout.env"
for secret in mongo_root_password mongo_app_password redis_password redis_backup_password redis_users.acl; do
  install -m 0444 "$PRIVATE_DIR/$secret" "$RELEASE_DIR/$secret"
done
sudo docker load -i "$RELEASE_ROOT/career-sprout-images-$TAG.tar"
sudo docker compose --env-file "$RELEASE_DIR/career-sprout.env" \
  -f "$RELEASE_DIR/compose.yml" config --quiet
sudo docker compose --env-file "$RELEASE_DIR/career-sprout.env" \
  -f "$RELEASE_DIR/compose.yml" up -d
sudo docker compose --env-file "$RELEASE_DIR/career-sprout.env" \
  -f "$RELEASE_DIR/compose.yml" ps
```

Keep the release tree owned by `ubuntu` (UID 1000) and its Compose directory mode 700. Keep `career-sprout.env` and the six private source files mode 600 in `/opt/career-sprout/private/$TAG/`. On this Docker Compose implementation, file-backed secrets are bind mounts and requested `uid`/`gid`/`mode` are ignored; copy the five service secret files into the mode-700 Compose directory as mode 0444 so Mongo and Redis entrypoints can read them, while the directory prevents host users from traversing them. The backend app password is also readable by UID 1000. Never expose the expanded Compose config. Docker requires `sudo`; keep backend, Mongo, and Redis un-published, and verify images/checksums before changing host Nginx.

## Host Nginx HTTPS route

Only an authorized owner of the existing TLS virtual host may add this route. Preserve TLS and all existing routes. Crucially, overwrite any attacker-supplied forwarding chain at the first trusted proxy:

```nginx
location = /career-sprout {
    return 308 /career-sprout/;
}
location ^~ /career-sprout/ {
    proxy_pass http://127.0.0.1:18082;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    client_max_body_size 10m;
    proxy_read_timeout 300s;
}
```

Do not expose backend, Mongo, or Redis. For this release, HTTPS root redirect, app root, login/register deep routes, hashed JS/CSS assets, API health, and protected-route 401 were verified. Clerk session/callback behavior was not exercised.

The path-scoped route is installed in `/etc/nginx/sites-available/crayzamb.cloud`; existing TLS and other locations remain intact. The first trusted Nginx hop overwrites client-supplied `X-Forwarded-For` with `$remote_addr`; the private frontend proxy forwards that trusted value unchanged, and Express trusts only the frontend container's fixed address. The pre-release vhost backup is `/opt/career-sprout/nginx-backups/crayzamb.cloud.pre-9946f38b2d434f429e968c7bdaaff9f1d49e4df1.conf`.

## Production persistence, backup/restore, and rollback

The initial production release made an encrypted off-host backup before opening the public route. The encrypted copy and decryption key are separate: the archive is retained locally and on the server, while the random key remains in the protected local private directory only.

Never use `down -v`. The uniquely named volumes persist Mongo data, Redis AOF/snapshot data, imports, logs, and retained frontend assets. Each release keeps its own immutable Compose/Nginx/init files and private env beside the release directory. Roll back by running Compose from the prior versioned release directory with that release's env/image tag; stable external volume names preserve data. Do not roll back database contents with application code.

Before enabling the route, frontend and backend ingress was closed; authenticated Redis `SAVE` ran as the backup-only user without placing credentials in arguments; all four CareerSprout data services were stopped; then all five volumes were captured as one quiescent tar archive. The archive records source SHA, timestamp, volume list, and SHA-256; AES-256-CBC/PBKDF2 encryption used a random key kept off-host. The local encrypted copy passed checksum verification and decrypted successfully. All five volumes were restored into fresh isolated WSL Docker volumes; restored Mongo answered `ping` and restored Redis answered `PONG`. The temporary restore containers/volumes were removed by exact name. This initial snapshot predates public traffic and contains no Clerk sessions or user-submitted data.

## Verification boundary

- Backend targeted regressions passed 16/16, using `MONGOMS_SYSTEM_BINARY` with system MongoDB 8.0.34. `MongoMemoryServer` requested MongoDB 8.2.6 and emitted a version warning; the targeted tests nevertheless passed. Frontend campus tests passed 74/74, including the signup UI regression.
- Default npm registry requests inside Docker were variable; full frontend `npm ci` and build succeeded using that unchanged registry. The backend install initially failed `ERESOLVE` because its Dockerfile omitted the repository `.npmrc` (`legacy-peer-deps=true`); `backend/Dockerfile.campus` now copies it before `npm ci`, with lockfile and dependencies unchanged. Frontend Dockerfile also skips Puppeteer's redundant browser download (Chromium is supplied by backend) and uses a base-path Nginx config on port 8080.
- Full local frontend image built as `career-sprout-frontend:diagnostic-nondeployable-20261106b`, using a dummy `pk_live_`. It is diagnostic-only, not deployable, and must not be transferred. A bounded loopback HTTP smoke returned 200 for `/career-sprout/`, `/career-sprout/auth`, and a hashed JavaScript asset. Redis image built locally as `career-sprout-redis:local-diag-20261106`.
- Backend image now builds as `career-sprout-backend:local-sjtu-mirror-20261106`, manifest digest `sha256:89fb7b8839ad13a0c89479074e65fa0cbe32237f38083ecce00548354779ac55`, size 573,421,093 bytes. The measured SJTU HTTP source completed apt update/install for 266 packages (~329 MB) in about 83 seconds; APT signature verification remained enabled. The first HTTPS attempt failed because `node:24-bookworm-slim` lacks system CA certificates. The canonical Dockerfile now points Debian Bookworm main/updates and security to SJTU's separate mirror paths. A runtime check confirmed the `node` user, `/app/src/campusServer.js`, Chromium, FFmpeg, and no `.env*` files in `/app`. npm reported 33 dependency advisories (4 moderate, 28 high, 1 critical); no dependency changes were made.
- Mirror probe: same 9,376,124-byte `libicu72` package took 385 ms from SJTU (~24.4 MB/s), 412 ms BFSU, 812 ms USTC, 702 ms LZU, 5.865 s TUNA, and 5.769 s NJU; `deb.debian.org` package fetch timed out at 30s. Bookworm, updates, and security InRelease metadata returned 200 from the tested mirror endpoints. Earlier direct/proxy apt attempts against `deb.debian.org` timed out (900s / 1500s); these were source-network throughput failures, not apt deadlock. Mirror speed is network-location dependent; remeasure if building from another region.
- **Deployed 2026-11-06:** `9946f38b2d434f429e968c7bdaaff9f1d49e4df1` on `zgyjserver`; four pinned image tags, separate Mongo/Redis/backend/frontend containers and volumes. The only host change was the `/career-sprout` location in the existing TLS vhost. Its prior contents were backed up; Nginx config test and reload succeeded.
- **Release verification:** remote image archive, public config manifest, and private-file manifest passed SHA-256 verification. Local and server image rootfs-layer hashes match for all four images. App containers report healthy; host `127.0.0.1:18082` is the only published app port. HTTPS `/career-sprout` returns 308, `/career-sprout/`, `/login`, `/register`, JS/CSS assets, and `/api/health` return 200; protected `/api/user-profiles/me` returns 401. Browser displayed the production sign-in and sign-up forms; no account was created.
- **Image-build boundary:** a fresh final-SHA frontend `npm ci` failed after the public npm registry transfer stalled (273,555 of 7,112,377 response bytes in 12 seconds); the `npmmirror` probe also timed out. The four images were reused from their successful `16bab7a7cdc2f7ff9f7fe3d50b09e264450a2ad8` build because the source diff to the deployed commit changes only Compose/Mongo-init and documentation/task files, not the image build inputs. Final-SHA tags are verified to contain identical filesystem layers; OCI revision labels truthfully remain `16bab7a7cdc2f7ff9f7fe3d50b09e264450a2ad8`. Do not describe these as freshly rebuilt from the deployed SHA.
- **Authentication boundary:** public sign-in/sign-up routes render and registration is not gated. Live Clerk session, email delivery/code completion, and account creation remain `NOT_RUN` by the user's instruction. No real auth success is claimed.
- **Backup/restore:** the initial five-volume encrypted backup is stored off-host; its key remains local. All five volumes restored into isolated local Docker volumes; Mongo and Redis startup checks passed. This snapshot was taken before exposing the site publicly.
- **Deployed 2026-11-12:** `2ebd263b785676685d34fb073499520f21fc36b0` replaced the running release on `zgyjserver`. Four image tags, the config archive, and the private-file manifest passed SHA-256 checks. A new quiescent five-volume backup was encrypted before the switch; its key remains only in the local private directory, and the ciphertext passed checksum and archive-member checks. Containers are healthy. Host publishing is still only `127.0.0.1:18082`. HTTPS `/career-sprout` returns 308; `/career-sprout/`, `/login`, `/register`, the hashed JS asset, and `/api/health` return 200; protected `/api/user-profiles/me` returns 401. Nginx was not changed. Real Clerk sessions remain `NOT_RUN`. Rollback is the `9946f38b2d434f429e968c7bdaaff9f1d49e4df1` Compose file plus `81b7d14cacaaf90c5e10a90ff26b539ff8dd620a/frontend.override.yml`, without deleting volumes.
- **Deployed 2026-12-22:** `28a8351404747b591d03ce6d046a2a06e5e94320` replaced `2ebd263b785676685d34fb073499520f21fc36b0` on `zgyjserver` (delivering Tone UI v12.0, USTC Debian APT mirrors, `umask 077`-immune non-root permissions in `backend/Dockerfile.campus` and `frontend/Dockerfile.campus`, and per-entry BusyBox-compatible asset retention in `frontend/retain-career-sprout-assets.sh`). `frontend` carries OCI revision `28a8351404747b591d03ce6d046a2a06e5e94320`; `backend` reuses verified layers from `49e6cd8ecc809c1d1d9af52acb4cdc99c59339d1`; `mongo` and `redis` reuse verified layers from `80d89d116c443c723e6ec99943938bee2736dc02` (preserving truthful OCI revision labels). Before cutover, frontend and backend were stopped to drain writes, authenticated Redis `SAVE` returned `OK`, and a quiescent 251 MiB five-volume encrypted backup was captured to `/opt/career-sprout/backups/` (random key stored mode 0600 locally in WSL only) and verified via isolated five-volume WSL restore (Mongo `ping=1` across 25 collections, Redis `PONG`). All four production containers are healthy (`127.0.0.1:18082` only); HTTPS GET checks passed for `/career-sprout` (308), `/career-sprout/`, `/login`, current and retained `2ebd263b` JS/CSS bundles, `/career-sprout/speed.png` (`200 image/png`), `/api/health` (`200`), and unauthenticated `/api/user-profiles/me` (`401`). Live two-account Clerk sessions, cross-account 404 private-draft isolation and 403 teacher-role boundary, zero-text-layer scanned PDF import (`qwen3.5-ocr` + `VISION_UNVERIFIED` review + overwrite-safe refresh persistence), two-question formal Chinese interview grounded in imported materials (`available-v1` normalized scoring with unassessed dimensions kept `null`/unassessed), DeepSeek AI polish, headless Chromium Chinese PDF export (`USER node`), full Teacher Portal workflow (shell parity, class invite one-step join/consent, class analytics, bidirectional teacher guidance & student feedback, automatic AI target-resume generation, `92,578`-byte `PK\x03\x04` batch ZIP export, immediate revocation upon class exit with student guidance-history retention and non-expansion of independent grants), and native `window.confirm` dialogs (unsaved leave-guard cancel/accept, resume delete cancel/accept with historical-interview preservation, and class-exit revocation confirm) were all verified end-to-end in a real browser; offline novice student trials and physical mobile handset runs remain `NOT_RUN` by project-owner decision. Retired images and already-loaded `.tar` caches were explicitly removed (freeing 7,155,945,472 bytes / 7.16 GB on `/`, reducing usage from 64% to 50%), leaving exact 8 image tags (`28a8351404747b591d03ce6d046a2a06e5e94320` × 4 active + `2ebd263b785676685d34fb073499520f21fc36b0` × 4 hot rollback) and off-host verified archives in WSL `/home/ll/career-sprout-artifacts/`.
