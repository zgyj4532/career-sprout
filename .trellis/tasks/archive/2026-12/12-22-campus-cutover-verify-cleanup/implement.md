# 执行计划（Implementation Plan）

## 阶段 1：权限全面硬化、提交 `$NEW_TAG` 与本地 `umask 077` 门禁验证

1. 修改 `backend/Dockerfile.campus`：
   - 第 17 行：`COPY --chown=node:node --chmod=0644 package.json package-lock.json .npmrc ./`
   - 第 20–22 行：`COPY --chown=node:node src ./src` 后接 `RUN chmod -R u=rwX,go=rX /app/src && mkdir -p /var/log/career-sprout /home/node/.career-sprout/imports && chown -R node:node /var/log/career-sprout /home/node/.career-sprout`
2. 修改 `frontend/retain-career-sprout-assets.sh`：
   - 增加 `umask 022`、`chmod 0755 /var/cache` 与 `chmod -R a+rX /var/cache/career-sprout`（严禁递归修改 `/var/cache/nginx`）。
3. 修改 `frontend/Dockerfile.campus`：
   - 第 25 行：`RUN chmod 0755 /docker-entrypoint.d/30-verify-clerk-publishable-key.sh /docker-entrypoint.d/50-retain-career-sprout-assets.sh && chmod -R a+rX /usr/share/nginx/html/career-sprout /etc/nginx/conf.d/default.conf /etc/career-sprout`
4. 更新 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 构建脚本顶层 `umask 022` 与远端解包宿主机挂载文件（`nginx.conf` `0644`、`mongo-init.sh` `0755`）权限规范。
5. 核对 `git status --porcelain` 与 `git diff --cached` 精确仅含上述 4 个预期变更文件后提交，产出不可变 40 位 Git SHA `$NEW_TAG`。
6. **WSL 构建与严格权限门禁（避免管道吞没 `find` 错误码）**：
   - 在 detached worktree 校验 `test "$(git rev-parse HEAD)" = "$NEW_TAG"` 且 `git status --porcelain` 为空（确保构建快照与提交树 100% 一致）；断言 `git diff --quiet 80d89d116c443c723e6ec99943938bee2736dc02 "$NEW_TAG" -- deploy/career-sprout/mongo.Dockerfile deploy/career-sprout/redis.Dockerfile deploy/career-sprout/redis-entrypoint.sh`。
   - 在 `umask 077` detached worktree 下构建 `backend:$NEW_TAG` 与 `frontend:$NEW_TAG`（证明 Dockerfile 自身完全免疫 `umask 077`）；从 `80d89d116c443c723e6ec99943938bee2736dc02` 为 `mongo`、`redis` 打标 `:$NEW_TAG`。
   - **Backend `uid=1000` 门禁（显式捕获 `find` 退出码 + 完整 `campusServer.js` 启动模块图加载验证）**：
     ```sh
     docker run --rm --entrypoint sh "career-sprout-campus-backend:$NEW_TAG" -c \
       'set -eu; test "$(id -u)" = "1000"; test -r /app/package.json; test -r /app/.npmrc; bad="$(find /app \( -type d -not -perm -005 -o -type f -not -perm -004 \))"; test -z "$bad"; node -e "const fs=require(\"node:fs\"); JSON.parse(fs.readFileSync(\"/app/package.json\",\"utf8\")); import(\"./src/campusServer.js\").then(m=>{if(typeof m.startCampusServer!==\"function\")process.exit(1);process.exit(0)})"'
     ```
   - **Frontend `uid=101` 与真实临时卷模拟历史 `0700`/`0600` 资产门禁**：
     ```sh
     TMP_VOL="cs-asset-perm-test-$$"
     docker volume create "$TMP_VOL"
     trap 'docker volume rm -f "$TMP_VOL" >/dev/null 2>&1 || true' EXIT
     docker run --rm -v "$TMP_VOL:/var/cache" --entrypoint sh "career-sprout-campus-frontend:$NEW_TAG" -c \
       'set -eu; mkdir -p /var/cache/nginx /var/cache/career-sprout/assets/sub; chmod 0700 /var/cache/career-sprout /var/cache/career-sprout/assets /var/cache/career-sprout/assets/sub; touch /var/cache/career-sprout/assets/legacy.js; chmod 0600 /var/cache/career-sprout/assets/legacy.js; chown nginx:nginx /var/cache/nginx; /docker-entrypoint.d/50-retain-career-sprout-assets.sh; bad="$(find /usr/share/nginx/html/career-sprout /etc/career-sprout /var/cache/career-sprout \( -type d -not -perm -005 -o -type f -not -perm -004 \))"; test -z "$bad"; su -s /bin/sh nginx -c "test \"\$(id -u)\" = \"101\" && test -r /usr/share/nginx/html/career-sprout/speed.png && test -r /var/cache/career-sprout/assets/legacy.js && touch /var/cache/nginx/probe"'
     docker volume rm -f "$TMP_VOL"
     ```
   - 验证 `verify-clerk-publishable-key.sh` 在 key 匹配时通过、缺失或不匹配时非零拒绝且零密钥回显。

## 阶段 2：窗口 A 加锁与空间预检、制品传输、无写偏斜备份及 `zgyjserver` 切流

1. 在 WSL 生成 `~/.config/career-sprout/releases/$NEW_TAG/` 六个 `0600` 私密原件（仅更新单行 `CAREER_SPROUT_RELEASE_TAG=$NEW_TAG`）+ `career-sprout-private-files-$NEW_TAG.sha256`；生成 `/home/ll/career-sprout-artifacts/$NEW_TAG/` 下的 `career-sprout-delta-images-$NEW_TAG.tar`、`career-sprout-config-$NEW_TAG.tar.gz` 与 `release-checksums-$NEW_TAG.sha256`。
2. **传输前远端加锁与初始精确字节空间预检（运维窗口 A 起点，早于一切远端变更）**：
   - 在 `zgyjserver` 获取窗口 A 原子目录锁 `mkdir /tmp/career-sprout-deploy.lock`（写入 owner/PID，持续持有至阶段 2 第 7 步冒烟与恢复核验结束或回滚完成时释放）；
   - 执行传输前精确字节空间预检：核验根分区 `AvailBytes >= (DeltaTarBytes + UnpackedConfigBytes + EstimatedDockerLoadBytes + Estimated5VolBackupBytes + 3 * 1024^3)`，且 `openssl`、`tar`、`sha256sum` 齐备。
3. 传输制品至 `zgyjserver:/opt/career-sprout/releases/$NEW_TAG/` 与 `/opt/career-sprout/private/$NEW_TAG/`；在 `umask 022` 下校验 `release-checksums`、解压配置包、校验 `career-sprout-files` 与 `career-sprout-private-files`。
4. 配置 `$RELEASE_DIR`（目录 `0700`，`compose.yml` 与 `nginx.conf` `0644`，`mongo-init.sh` `0755`，`career-sprout.env` `0600`，5 个 secret `0444`）；执行 `sudo docker load -i career-sprout-delta-images-$NEW_TAG.tar`，并将 `mongo:80d89d11...`、`redis:80d89d11...` 打标为 `:$NEW_TAG`。
5. **停机前零停机复检（两项独立镜像门禁）**：
   - 复核加载后当前剩余空间 `AvailBytes >= (Estimated5VolBackupBytes + 3 * 1024^3)`；
   - `sudo docker volume inspect` 确认 5 个生产持久卷全部存在，且与当前运行 `2ebd263b` 容器实际 `Mounts` 一一对应；
   - 核对 `private/$NEW_TAG/` 5 个数据库/Redis 密钥 SHA-256 与线上活跃 `2ebd263b.../deploy/career-sprout/` 完全一致；
   - **独立镜像门禁 A（`$NEW_TAG` 新版四镜像）**：分别记录 WSL 与远端各自 `Id`，核验本地与远端四张 `:$NEW_TAG` 镜像的 `Architecture`、`RootFS.Layers`、`Config.{User,Entrypoint,Cmd,Labels}` 100% 跨引擎等价；
   - **独立镜像门禁 B（`2ebd263b` 回滚四镜像）**：单独对照 `2ebd263b` 自身已知旧版基线核验远端 4 张 `2ebd263b` 回滚镜像的 `Id`、`Architecture`、`RootFS.Layers` 与 `Config.Labels` 完整在库（不与 `$NEW_TAG` 比较相等）；
   - 显式携带 `--env-file` 对 `$NEW_TAG` 与 `2ebd263b` 双端运行 `sudo docker compose --env-file ... config --quiet` 通过。
6. **无写偏斜静止加密备份与切流（启用带 `ROLLING_BACK` 防重入与 `180s` 超时保护的 `rollback_to_2ebd263b` 闭环）**：
   - ① `sudo docker stop -t 60 career-sprout-production-frontend career-sprout-production-backend` 并确认优雅退出；
   - ② `sudo docker exec career-sprout-production-redis sh -c 'REDISCLI_AUTH="$(cat /run/career-sprout-secrets/redis_backup_password)" redis-cli --user backup SAVE'` 并断言返回 `OK`；
   - ③ `sudo docker stop -t 60 career-sprout-production-redis career-sprout-production-mongo` 并确认四容器全部正常 `exited`；
   - ④ 打包五卷并通过非命令行参数传入随机 `backup_key`（仅存本地 WSL `0600`），以 `set -euo pipefail` 加密写入临时文件 `.tmp` 后原子 `mv` 至 `/opt/career-sprout/backups/career-sprout-backup-$NEW_TAG.tar.gz.enc`，在启动新版前完成密文非空与 SHA-256 校验；
   - ⑤ 执行 `sudo docker compose --env-file "$RELEASE_DIR/career-sprout.env" -f "$RELEASE_DIR/compose.yml" up -d`；
   - ⑥ 分阶段轮询最长 `180s`（若任一容器 `unhealthy`、`exited`、`dead` 或 `RestartCount > 0` 立即执行 `rollback_to_2ebd263b`，在 `180s` 有限窗口内核验 `2ebd263b` 四容器恢复 `healthy` + 公网 GET `200`；若回滚亦超时则保留 `docker compose logs` 现场并输出人工介入告警）。
7. **公网 `GET` 实体冒烟、五卷隔离恢复完整性验证与释放窗口 A 部署锁**：
   - 核验宿主机仅暴露 `127.0.0.1:18082`；
   - 用 `curl` `GET` 校验 `/career-sprout` (308)、`/career-sprout/` (200 HTML)、`/career-sprout/login` (200 HTML)、新版哈希 JS 与 CSS (200 正确 MIME)、`2ebd263b` 旧版保留哈希 JS **与 CSS** 资源 (200 正确 MIME)、`/career-sprout/speed.png` (200 `image/png`)、`/career-sprout/api/health` (200 JSON) 与未登录 `/career-sprout/api/user-profiles/me` (401)；
   - 将加密备份拉回本地 WSL 校验 SHA-256、用 `backup_key` 解密校验五卷成员齐全，并在 WSL 隔离临时容器/五卷恢复环境下验证 Mongo `ping` + 业务集合/索引可读、Redis `PONG` + 持久化加载正常及 `imports`/`logs`/`frontend-assets` 目录恢复完整，随后按精确名称移除临时恢复容器与临时卷，并释放远端窗口 A 原子锁 `/tmp/career-sprout-deploy.lock`（若隔离恢复验证失败且新版线上服务已正常，则不触发容器回滚、严禁拿旧快照覆盖已恢复写入的生产卷，但窗口 A 不得标记为完全通过、严禁进入阶段 5 清理，保留全部备份/日志/归档及 `2ebd263b` 回滚镜像并告警修复）。

## 阶段 3：Kaze 双账号业务闭环、教师端与离开保护验收

1. 读取 Kaze `browser_docs` 并调用 `browser_tabs` 检查当前标签页；核验线上 `/career-sprout/api/campus/teachers` 正常可用。
2. 按「账号 A -> 退出会话 -> 账号 B」顺序登录 `2956918266@qq.com` 与 `crayzamb@gmail.com`：
   - 验证双账号学生端核心流程、1440px/390px Tone UI v12 渲染零溢出与跨账号资源隔离；
   - 验证教师端 `/career-sprout/teacher` 复用校园外壳与导航（第 5 项），以及教师建班/邀请链接 -> 学生一次确认加入并授权荐才定向简历 -> 教师查看学情/匹配/导出及撤回边界（第 2 项）；
   - 在编辑页制造脏状态并点击跨 `pathname` 导航（如 `/career-sprout/profile` -> `/career-sprout/jd`），捕获原生 `window.confirm` 实测 `dismiss()` 留页保草稿与 `accept()` 放行跳转。
3. 执行 `browser_tabs { action: "finish" }`，将脱敏实证归档至 `research/kaze-acceptance-report.md`。

## 阶段 4：Neon + Claude + OMP GPT 并行线上盲测

1. 在 Kaze 验收完成后并行启动三通道独立盲测（每通道限制 `/api/*` 请求 `<= 50` 次，规避 `300/15min` 同 IP 限流假阳性）：
   - `Gemini Neon (High)`：全站路由、静态资源/favicon/保留 chunk、Tone UI v12 DOM 契约与多视口响应式盲测；
   - `Gemini Carbon (High)` (Claude)：API 鉴权边界、安全响应头、错误码信封 `requestId` 与非法输入探测；
   - `omp -p --no-session --model gpt`：独立黑盒功能与边界巡检。
2. 交叉核验三方报告写入 `research/blind-test-report.md`。若发现任何涉及镜像内容的 P0/P1 代码回归，必须提交产生全新不可变 Git SHA 并重新走阶段 1–3 发布与验收门禁，严禁原地热改容器或覆写既有 tag。

## 阶段 5：`zgyjserver` 历史镜像与发布缓存安全清理及收尾

1. **清理前原子锁（运维窗口 B）与强制保护核验**：
   - 获取窗口 B `/tmp/career-sprout-deploy.lock` 原子目录锁（写入 owner/PID 并 `EXIT` 自动释放，覆盖阶段 5 全程）；
   - 在本地 WSL `/home/ll/career-sprout-artifacts/` 下对 `2ebd263b`、`80d89d11`（覆盖复用的 `mongo`/`redis` 持久化镜像归档）与 `$NEW_TAG` 三套 `release-checksums-*.sha256` 全部执行 `sha256sum -c` 校验通过；
   - 在 `zgyjserver` 采集 `df -B1 /`、`du -sb /opt/career-sprout/*`、`sudo docker system df -v` 基线；
   - 断言 `$NEW_TAG` × 4 与 `2ebd263b` × 4 共 8 个保护镜像 tag 及对应 `Id` 在库、`2ebd263b` `docker compose --env-file ... config --quiet` 通过，且待删 `realpath` 与运行容器 `Mounts`、保留双版本 `releases/{$NEW_TAG,2ebd263b...}` 及 `private/{$NEW_TAG,2ebd263b...}`、持久卷、备份目录零交集。
2. 按精确完整 `repository:tag`（不带 `-f`）执行 `sudo docker rmi` 移除 `9946f38b...` (4 张)、5 张历史前端补丁镜像及 `80d89d11...` (4 个旧 tag)。
3. 将退役 `private/{9946f38b...,80d89d11...}` 内的历史加密备份文件迁移至 `/opt/career-sprout/backups/` 并执行 `sha256sum -c` 验证无误后，显式删除 `/opt/career-sprout/releases/{9946f38b...,e1c6293a...,6e88dc88...,5d6baac7...,e5687916...,81b7d14c...,80d89d11...}` 与退役 `private/{9946f38b...,80d89d11...}`；在异机副本校验通过后删除远端 `2ebd263b` 与 `$NEW_TAG` 目录内已入库的 `.tar` 缓存包并写入 `OFFHOST_ARCHIVE_NOTE.txt`。
4. **清理后零漂移复验与收尾**：采集清理后 `df -B1 /` 与 `sudo docker system df -v`；核验 5 个生产卷身份与挂载未变、8 个保护镜像 tag 与 Image ID 零漂移、保留双版本（`$NEW_TAG` 与 `2ebd263b`）`career-sprout-files-*.sha256` 与 `career-sprout-private-files-*.sha256` 校验全绿且私密目录 `0700` / 文件 `0600` 权限未变、四容器 `healthy`、`2ebd263b` `compose config --quiet` 通过、公网 GET 冒烟全绿；更新 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 当前运行 SHA 记录并按 Trellis Phase 3 完成规范复盘与提交。

## 回滚点

- **停机前任意预检或构建失败**：`2ebd263b` 未停机，线上零影响。
- **停机后备份、启动、180s 健康检查或公网 GET 冒烟失败**：单次非递归执行 `rollback_to_2ebd263b`（带显式 `--env-file` 与 `180s` 有限超时保护），强制验证 `2ebd263b` 四容器恢复 `healthy` 且 `/career-sprout/api/health` 返回 `200`；生产数据卷保持原状（另有经本地解密与五卷隔离恢复校验的加密备份独立兜底）。
- **新版已上线但异机五卷隔离恢复验证失败**：保持线上已健康的 `$NEW_TAG` 继续服务（不触发二次停机容器回滚，**严禁将旧数据快照覆写已恢复写入的生产数据卷**），但窗口 A 标记为备份验收未闭环、保留全部备份/日志/归档与 `2ebd263b` 回滚镜像，**强制阻断进入阶段 5 服务器清理**。
- **清理后回滚保障**：`zgyjserver` 始终保留 `2ebd263b` 已入库四镜像与完整 Compose/私密目录支持即时回滚；同时本地 WSL `/home/ll/career-sprout-artifacts/` 持久保留经 `sha256sum -c` 校验的三套异机归档（`2ebd263b` 完整四镜像回滚包、`80d89d11` 复用的 `mongo`/`redis` 镜像来源包、`$NEW_TAG` 新版 `backend`/`frontend` 增量更新包）。
