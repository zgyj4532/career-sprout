# 技术设计：镜像与资产卷权限硬化、带回滚闭环的增量切流、多端验收与安全空间清理

## 1. 权限缺陷根因与全链路防御设计

### 1.1 构建期与运行时三条权限链路全覆盖

经双通道架构评审交叉核实，必须同时覆盖 **镜像内文件系统**、**前端跨版本资产持久卷** 与 **宿主机 Compose bind mounts** 三条路径：

1. **后端镜像 (`backend/Dockerfile.campus`) — 零远程 syntax 依赖的便携硬化**：
   - 第 17 行使用所有 Docker/BuildKit 版本原生支持的八进制模式：
     ```dockerfile
     COPY --chown=node:node --chmod=0644 package.json package-lock.json .npmrc ./
     ```
   - 第 20–22 行不使用依赖 `# syntax=docker/dockerfile:1.14` 的符号 `--chmod=a+rX`（避免国内网络拉取前端解析器超时），直接在相邻 `RUN` 层内规范权限：
     ```dockerfile
     COPY --chown=node:node src ./src
     RUN chmod -R u=rwX,go=rX /app/src \
         && mkdir -p /var/log/career-sprout /home/node/.career-sprout/imports \
         && chown -R node:node /var/log/career-sprout /home/node/.career-sprout
     ```
   - 保持第 1–15 行（USTC 镜像安装 `chromium`、`ffmpeg`、`fonts-noto-cjk`）100% 命中本地层缓存。

2. **前端镜像 (`frontend/Dockerfile.campus`) 与保留资产脚本 (`frontend/retain-career-sprout-assets.sh`)**：
   - `frontend/retain-career-sprout-assets.sh` 在容器启动时以 `root` 向挂载于 `/var/cache` 的持久卷 `career-sprout-production-frontend-assets`（`compose.yml:67`）追加拷贝哈希资源。由于 `/var/cache/nginx/{client_temp,proxy_temp,...}` 同在该卷下且必须保持 `nginx` (`uid=101`) 可写（支撑 10m PDF/截图上传与教师端 ZIP 缓冲），脚本必须限定 `chmod` 作用域：
     ```sh
     #!/bin/sh
     set -eu
     umask 022
     mkdir -p /var/cache/career-sprout/assets
     cp -nR /usr/share/nginx/html/career-sprout/assets/. /var/cache/career-sprout/assets/
     chmod 0755 /var/cache
     chmod -R a+rX /var/cache/career-sprout
     ```
   - `frontend/Dockerfile.campus` Stage 2 第 25 行覆盖 `/etc/career-sprout` 父目录及全部静态资产目录：
     ```dockerfile
     RUN chmod 0755 /docker-entrypoint.d/30-verify-clerk-publishable-key.sh /docker-entrypoint.d/50-retain-career-sprout-assets.sh \
         && chmod -R a+rX /usr/share/nginx/html/career-sprout /etc/nginx/conf.d/default.conf /etc/career-sprout
     ```

3. **构建脚本与远端宿主机 Bind Mount 规范 (`docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md`)**：
   - 构建脚本顶层显式执行 `umask 022`（仅在生成 `career-sprout-private-files-$TAG.sha256` 的子 shell 内保留 `umask 077`）。
   - 远端解包 `career-sprout-config-$TAG.tar.gz` 并完成 `sha256sum -c` 后，显式规范宿主机挂载文件权限：
     ```sh
     chmod 700 "$RELEASE_DIR"
     chmod 0644 "$RELEASE_DIR/compose.yml" "$RELEASE_DIR/nginx.conf"
     chmod 0755 "$RELEASE_DIR/mongo-init.sh"
     ```

### 1.2 `umask 077` 实测门禁与真实 UID 权限验收矩阵

为证明 Dockerfile 本身已彻底免疫 `umask 077`（而非仅靠宿主机 `umask 022` 掩盖），本地构建验证须在 `umask 077` worktree 下实测通过以下门禁：
- **Backend (`uid=1000`)**：`id -u` 为 `1000`，`test -r /app/package.json && test -r /app/.npmrc`，`/app` 全树不存在非 `-perm -005` 的目录或非 `-perm -004` 的文件，且 node 能正常加载 `package.json` 与 `src/campusServer.js` 模块图。
- **Frontend (`uid=101`)**：`/usr/share/nginx/html/career-sprout` 与 `/etc/career-sprout` 全树零目录缺 `005`、零文件缺 `004`；挂载模拟旧权限持久卷运行启动脚本后，以 `su -s /bin/sh nginx` (`uid=101`) 实测可读 `index.html`、`speed.png`、新版 `assets/*`、旧版保留 `/var/cache/career-sprout/assets/*`，且可在 `/var/cache/nginx` 创建临时文件。

---

## 2. 不可变增量发布、数据兼容性与停机回滚闭环设计

### 2.1 两阶段提交与四镜像完整身份校验

- **消除自指 SHA 悖论**：
  - 提交 1（产出 `$NEW_TAG`）：仅包含 `backend/Dockerfile.campus`、`frontend/Dockerfile.campus`、`frontend/retain-career-sprout-assets.sh` 及 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 构建/解包 `umask 022` 流程更新。
  - 提交 2（全部上线验收与清理完成后）：在 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 记录 `$NEW_TAG` 上线实况。
- **四镜像完整身份门禁**：
  - 断言 `git diff --quiet 80d89d116c443c723e6ec99943938bee2736dc02 "$NEW_TAG" -- deploy/career-sprout/mongo.Dockerfile deploy/career-sprout/redis.Dockerfile deploy/career-sprout/redis-entrypoint.sh`。
  - 记录双端各自 `Id`（注意 WSL Docker 29 containerd store 为 manifest digest，远端 `overlay2` 为 config digest），并以 `Architecture` (`amd64`)、`RootFS.Layers`、`Config.{User,Entrypoint,Cmd,Labels}`（`backend`/`frontend` 的 `org.opencontainers.image.revision` 为 `$NEW_TAG`，`mongo`/`redis` 为 `80d89d116c443c723e6ec99943938bee2736dc02`）完全相等作为跨引擎镜像身份等价门禁；同时核验远端 `2ebd263b` 四张回滚镜像 `Id` 与层哈希完整在库。
- **数据降级兼容性**：`2ebd263b..$NEW_TAG` 无集合结构破坏或索引不兼容改动，Mongo 8.0 与 Redis ACL 格式完全一致。**应用版本回滚与数据卷快照恢复严格解耦**：容器回滚只切回 `2ebd263b` 镜像与配置，绝不自动覆写生产数据卷。

### 2.2 停机前预检、无写偏斜静止备份与 `180s` 自动回滚闭环

1. **传输前锁获取与两阶段零停机预检（任一不过即中止，线上零影响）**：
   - **传输前（首次远端状态变更前）**：获取运维窗口 A 原子目录锁 `mkdir /tmp/career-sprout-deploy.lock`（写入 owner/PID 元数据并注册 `EXIT` 自动释放：窗口 A 自远端目录创建/制品传输前开始，持续覆盖解包、镜像加载、备份、切流/回滚与公网冒烟全过程；窗口 B 覆盖阶段 5 保护校验+清理+复验全过程），并执行传输前精确字节空间预检 `AvailBytes >= (DeltaTarBytes + UnpackedConfigBytes + EstimatedDockerLoadBytes + Estimated5VolBackupBytes + 3 * 1024^3)` 及 `openssl`、`tar`、`sha256sum` 工具齐备检查。
   - **停机前（传输、解包与镜像加载完成后）**：复核当前剩余空间 `AvailBytes >= (Estimated5VolBackupBytes + 3 * 1024^3)`；`sudo docker volume inspect` 确认 5 个固定生产卷全部已存在且与当前运行 `2ebd263b` 容器实际 `Mounts` 一一对应（防止缺失时被 Compose 静默创建空卷）。
   - 核对 `/opt/career-sprout/private/$NEW_TAG/` 仅含 6 个 `0600` 私密原件 + `sha256` 清单，且其中 5 个 DB/Redis 密钥文件与当前运行目录 `/opt/career-sprout/releases/2ebd263b.../deploy/career-sprout/` 的 SHA-256 100% 相等（口令零漂移）。
   - **执行两项相互独立的镜像身份门禁**：
     - 门禁 A（`$NEW_TAG` 新版四镜像）：分别记录 WSL 与远端各自 `Id`，核验跨存储引擎等价字段（`Architecture`、`RootFS.Layers`、`Config.{User,Entrypoint,Cmd,Labels}`）在本地与远端之间 100% 相等；
     - 门禁 B（`2ebd263b` 回滚四镜像）：单独对照 `2ebd263b` 自身已知旧版基线核验远端 4 张回滚镜像的 `Id`、`Architecture`、`RootFS.Layers`、`Config.Labels` 与完整性（不与 `$NEW_TAG` 比较相等）。
   - 显式携带 `--env-file` 对 `$NEW_TAG` 与 `2ebd263b` 均执行 `sudo docker compose --env-file <dir>/career-sprout.env -f <dir>/compose.yml config --quiet` 通过。
2. **无写偏斜静止加密备份与启动前完整性门禁**：
   - ① 先执行 `sudo docker stop -t 60 career-sprout-production-frontend career-sprout-production-backend` 切断外部写入，核验容器优雅停止（非运行态）；
   - ② 通过环境变量执行 `sudo docker exec career-sprout-production-redis sh -c 'REDISCLI_AUTH="$(cat /run/career-sprout-secrets/redis_backup_password)" redis-cli --user backup SAVE'` 并断言输出精确包含 `OK`；
   - ③ 执行 `sudo docker stop -t 60 career-sprout-production-redis career-sprout-production-mongo`，确认四容器全部处于 `exited` 且 Mongo/Redis 正常落盘关闭；
   - ④ 打包五卷并通过标准输入/保护文件描述符将本地生成的 32 字节随机密钥传入 `openssl enc -aes-256-cbc -pbkdf2`（使用 `set -euo pipefail` + 临时文件 `.tmp` 原子 `mv` 至 `/opt/career-sprout/backups/career-sprout-backup-$NEW_TAG.tar.gz.enc`），在新版本 `up -d` 启动前完成密文非空与 SHA-256 完整性落盘校验（`backup_key` 仅存本地 WSL `~/.config/career-sprout/releases/$NEW_TAG/backup_key` `0600`）；
   - ⑤ 拉回本地 WSL 校验 SHA-256、用 `backup_key` 实测解密并列出全部五卷归档成员，并在 WSL 隔离临时容器/五卷挂载下验证 Mongo `ping` + 集合计数/索引可读、Redis `PONG` + 键空间加载正常及静态/导入/日志卷目录结构完整。**隔离恢复验证失败处置边界**：若此时新版 `$NEW_TAG` 已通过健康检查与公网冒烟并恢复生产服务，为避免二次停机且严守「应用回滚与数据恢复解耦」原则，**不自动触发容器回滚、更严禁将旧数据快照覆写已恢复写入的生产数据卷**；但必须立即将阶段 2 标记为「备份可恢复性未达标（BLOCKED）」、保留全部现有备份/日志/归档及 `2ebd263b` 回滚镜像、**严禁进入阶段 5 服务器清理**，直至排查修复并重新获得通过隔离恢复验证的有效备份。
3. **带有限超时与防递归保护的切流回滚状态机**：
   - 从停止旧容器起启用单次触发保护标志 `ROLLING_BACK=0` 的故障回滚函数 `rollback_to_2ebd263b`（禁止递归重入）：一旦备份、Compose `up -d`、健康检查或公网冒烟任一步失败，立即置 `ROLLING_BACK=1` 并执行：
     ```sh
     OLD_DIR="/opt/career-sprout/releases/2ebd263b785676685d34fb073499520f21fc36b0/deploy/career-sprout"
     sudo docker compose --env-file "$OLD_DIR/career-sprout.env" -f "$OLD_DIR/compose.yml" up -d
     ```
     在有限超时 `180s` 内轮询确认 `2ebd263b` 四容器全部恢复 `healthy` 且公网 `GET /career-sprout/api/health` 返回 `200`；若 `180s` 内回滚本身仍未就绪，立即终止自动操作、保留现场容器日志 (`docker compose logs --tail=100`) 并输出最高优先级人工介入告警（绝不无限阻塞或触碰数据卷）。
   - **分阶段 `180s` 健康检查**：每 3 秒检查一次容器状态；若任一容器出现 `Health.Status == "unhealthy"`、`State.Status` 为 `exited`/`dead` 或 `RestartCount > 0` 则**立即触发回滚**；若处于 `starting` 则最长允许 `180s` 全部达到 `healthy`。
   - **公网 `GET` 实体冒烟验证**：用 `GET` 校验 `/career-sprout` (308)、`/career-sprout/` (200 HTML)、`/career-sprout/login` (200 HTML)、当前版哈希 JS 与 CSS (200 且 `Content-Type` 为 `javascript`/`css` 而非 HTML fallback)、`2ebd263b` 旧版保留哈希 JS **与 CSS** 资源 (200 且 MIME 正确，证明 `retain-career-sprout-assets.sh` 跨版本完整生效)、`/career-sprout/speed.png` (200 `image/png`)、`/career-sprout/api/health` (200 JSON) 与未登录 `/career-sprout/api/user-profiles/me` (401 JSON)。

---

## 3. 多端闭环验收与三模型盲测执行设计

### 3.1 Kaze 双账号、教师端与离开保护验收规范

1. **前置教师目录健康核查**：核对服务端 `CAMPUS_TEACHER_UIDS` 格式与接口 `/career-sprout/api/campus/teachers` 状态，确保无失效测试 UID 引发 `503 TEACHER_DIRECTORY_UNAVAILABLE`。
2. **顺序会话切换防串号**：因同一真实浏览器 Profile 下标签页共享 Clerk Cookie，按「登录账号 A 完成对应角色动作 -> 退出会话 -> 登录账号 B 完成对应角色动作（必要时再切回核验双向结果）」顺序执行 `2956918266@qq.com` 与 `crayzamb@gmail.com` 双账号闭环与私有资源隔离测试。
3. **第 2、5 项教师端闭环**：验证 `/career-sprout/teacher` 复用 `CampusApp.jsx` 校园外壳与 1440px/390px 布局（第 5 项）；完成教师建班/邀请链接 -> 学生查看说明一次确认加入并授权荐才导出定向简历 -> 教师查看班级学情/辅导建议/定向简历匹配 -> 授权撤回边界核验（第 2 项）。
4. **跨 `pathname` 原生确认框离开保护测试**：在 `/career-sprout/profile` 或 `/career-sprout/resume` 制造未保存修改，点击导航跳转至不同 `pathname`（如 `/career-sprout/jd`，避开 `UnsavedWorkProvider` 豁免的同页 `?view=` 切换），通过 `page.once('dialog', ...)` 依次验证 `dismiss()` 留页保草稿与 `accept()` 正常跳转。

### 3.2 三模型并行盲测与速率限制保护

- 在 Kaze 验收完成后并行启动 **Neon** (`Gemini Neon (High)`)、**Claude** (`Gemini Carbon (High)`) 与 **OMP GPT** (`omp -p --no-session --model gpt`)。
- **限流预算控制**：后端对单客户端 IP 限制 `/api/` `15 分钟 300 次`。每个盲测通道 Prompt 明确约束 `/api/*` 请求上限 `<= 50` 次、禁止并发循环压测，总请求量控制在 `< 150` 次安全水位内。

---

## 4. `zgyjserver` 空间清理保护集合与字节统计设计

### 4.1 强制前置保护门禁（任一失败禁止执行删除）

1. **异机持久化归档三版本全校验**：在本地 WSL `/home/ll/career-sprout-artifacts/` 下对 `2ebd263b`（回滚全量四镜像归档）、`80d89d11`（包含本次复用的 `mongo`/`redis` 完整镜像归档）与 `$NEW_TAG`（新增量 `backend`/`frontend` 归档）三套 `release-checksums-*.sha256` 全部执行 `sha256sum -c` 通过（否则不删除远端对应的 `.tar` 归档）。
2. **保护集合在库与回滚配置校验**：
   - 远端 `sudo docker image inspect` 确认 8 个保护标签（`$NEW_TAG` × 4 + `2ebd263b` × 4）全部存在；
   - 确认 `$NEW_TAG` 的 `mongo` / `redis` 指向预期复用 Image ID；
   - 对保留目录 `2ebd263b.../deploy/career-sprout` 再次运行 `sudo docker compose --env-file ... config --quiet` 通过；
   - 核对待删目录真实路径（`realpath`）与当前运行容器 `Mounts`、两个保留版本的 `releases/{$NEW_TAG,2ebd263b...}` 与 `private/{$NEW_TAG,2ebd263b...}`、`/opt/career-sprout/backups/`、`/opt/career-sprout/nginx-backups/` 及 5 个 Docker Volume 零交集。

### 4.2 显式清理清单与统计口径

- **Docker 镜像清理**：仅对以下 13 个退役 `repository:tag` 执行**不带 `-f`** 的 `sudo docker rmi`（对于与 `$NEW_TAG` 共享 Image ID 的 `mongo:80d89d11...` 和 `redis:80d89d11...`，Docker 仅安全移除旧 tag 引用而不触碰底层镜像层）：
  - `career-sprout-campus-{backend,frontend,redis}:9946f38b2d434f429e968c7bdaaff9f1d49e4df1`、`career-sprout-mongo:9946f38b2d434f429e968c7bdaaff9f1d49e4df1`
  - `career-sprout-campus-frontend:{81b7d14cacaaf90c5e10a90ff26b539ff8dd620a-linux,e56879168be649d1374b20d4db65c84c8c957af3-linux,5d6baac7285303e7343676579c29f3b612a342cb-linux,6e88dc88e61a71d3d363247b9d3d0f4dd9ee9fc3,e1c6293adbc495720998eaf95e18ccc734f12e5d}`
  - `career-sprout-campus-{backend,frontend,redis}:80d89d116c443c723e6ec99943938bee2736dc02`、`career-sprout-mongo:80d89d116c443c723e6ec99943938bee2736dc02`
- **发布目录与已入库 `.tar` 缓存清理**：
  - 将两个退役私密目录 `private/9946f38b...`（含 455K 初始备份）与 `private/80d89d11...`（含 260M 备份）内的加密备份归档、元数据与 `.sha256` 全部迁移至 `/opt/career-sprout/backups/` 并逐一 `sha256sum -c` 校验通过后，显式删除 `/opt/career-sprout/releases/` 下 7 个退役目录（`9946f38b...`、`e1c6293a...`、`6e88dc88...`、`5d6baac7...`、`e5687916...`、`81b7d14c...`、`80d89d11...`）及退役 `private/{9946f38b...,80d89d11...}`（完整保留 `private/{$NEW_TAG,2ebd263b...}`）。
  - 在 WSL 异机副本校验通过的前提下，删除已加载入库的 `/opt/career-sprout/releases/2ebd263b.../career-sprout-images-2ebd263b...tar` 与 `/opt/career-sprout/releases/$NEW_TAG/career-sprout-delta-images-$NEW_TAG.tar`，并在对应目录写入 `OFFHOST_ARCHIVE_NOTE.txt` 说明完整镜像归档保存在异机 WSL `/home/ll/career-sprout-artifacts/`，现场配置完整性以 `career-sprout-files-$TAG.sha256` 校验。
- **字节级度量口径**：统一采集清理前后 `df -B1 /`、`du -sb /opt/career-sprout/*` 与 `sudo docker system df -v`，分别报告「清理动作直接释放字节数」与「相对切流前基线的净可用空间增长」（受 `overlay2` 共享层去重影响预计在 `4.5 ~ 7.35 GB` 区间，严禁为凑数扩大删除范围）。
