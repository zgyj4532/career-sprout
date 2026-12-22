# 修复后端镜像权限并完成生产切流、多端闭环验收与服务器清理

## Goal

彻底消除 WSL `umask 077` 构建与持久化前端资产保留脚本下的容器非 root 进程 `0600`/`0700` 权限隐患，复用构建缓存产出不可变新版本镜像并安全切流至 `zgyjserver`（`https://crayzamb.cloud/career-sprout`），随后完成 Kaze 浏览器双账号业务闭环、教师端验证与原生确认框离开保护测试（第 2、5 项），执行 Neon + Claude + OMP GPT 三模型并行线上盲测，并在保护当前版与 `2ebd263b` 热备回滚能力的前提下按清单清理 `zgyjserver` 退役镜像与发布缓存。

## Confirmed Baseline Facts

- **当前线上与自动回滚基线**：`zgyjserver`（`/dev/vda2` 50G，已用 29G / 可用 19G）当前运行 `2ebd263b785676685d34fb073499520f21fc36b0` 四容器（全部 `healthy`）；本地 WSL `/home/ll/career-sprout-artifacts/2ebd263b785676685d34fb073499520f21fc36b0/` 已存有完整的异机镜像归档包与 `release-checksums` 清单。上一轮尝试拉起 `80d89d116c443c723e6ec99943938bee2736dc02` 时因 `backend` `/app/package.json` 权限为 `0600 root:root` 报 `permission denied`，保护脚本已无损回滚至 `2ebd263b`。
- **四镜像与启动脚本权限全面审计发现（见 `research/cutover-and-audit-baseline.md` 与 `research/plan-review-omp-gpt-and-claude.md`）**：
  1. `backend/Dockerfile.campus:17,20`：`COPY package.json package-lock.json .npmrc ./` 未设属主与权限，在 `umask 077` 构建 worktree 下为 `0600 root:root`，`USER node` (`uid=1000`) 无法读取；`COPY --chown=node:node src ./src` 亦需通过便携式 `RUN chmod -R u=rwX,go=rX /app/src` 统一规范目录遍历位与文件读位。
  2. `frontend/Dockerfile.campus:20-25` 与 `frontend/retain-career-sprout-assets.sh:1-4`：
     - 镜像内从 `frontend/public/` 拷入的 `/usr/share/nginx/html/career-sprout/speed.png`（被 `index.html:5` 引用为全站 favicon）等静态文件在 `umask 077` 下为 `0600 root:root`，会导致 Nginx worker (`uid=101`) 返回 `403 Forbidden`；`/etc/career-sprout` 目录及文件同样需显式赋予 `a+rX`。
     - 启动脚本 `retain-career-sprout-assets.sh` 向挂载于 `/var/cache` 的持久卷 `career-sprout-production-frontend-assets`（`deploy/career-sprout/compose.yml:67`）追加复制历史哈希资源时未设 `umask 022` 与 `chmod`；需在不触碰同卷 `/var/cache/nginx` 写缓冲目录的前提下，对 `/var/cache` 设 `0755` 并对 `/var/cache/career-sprout` 递归设 `a+rX`，同时在远端解压配置包后显式规范宿主机 bind mount `./nginx.conf` (`0644`) 与 `./mongo-init.sh` (`0755`) 权限。
  3. `career-sprout-campus-redis:80d89d11...` 与 `career-sprout-mongo:80d89d11...` 无权限缺陷且已在 `zgyjserver` 入库。
  4. **数据降级兼容性**：`2ebd263b..80d89d11` 仅包含前端 Tone UI v12 视觉重构、Trellis 文档归档、隔离测试断言与 Debian APT 镜像源切换，无破坏性 MongoDB/Redis Schema 变更，支持 `2ebd263b` 与新版本双向无损切换（应用容器回滚不回退业务数据卷）。
- **代码与运行契约锚点**：
  - 不可变发布与未变更镜像打标复用规范见 `.trellis/tasks/archive/2026-12/11-12-wsl-image-server-release/design.md` 与 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md:62-185`。
  - 远端私密 `career-sprout.env` 已配置 `CAMPUS_TEACHER_UIDS`、`CLERK_PUBLISHABLE_KEY`、`CLERK_SECRET_KEY`、`DEEPSEEK_API_KEY`、`DASHSCOPE_API_KEY`；后端 `/api/` 对单客户端 IP 设 `15 分钟 300 次` 速率限制（`backend/src/campusServer.js:73-78`）。
  - 原生离开保护位于 `frontend/src/campus/components/UnsavedWorkProvider.jsx:14-22`（拦截跨 `pathname` 路由跳转并弹出 `window.confirm`）；教师端与班级授权闭环位于 `TeacherPage.jsx`、`TeacherClasses.jsx`、`ClassMembership.jsx`（对应 `10-29-teacher-portal-acceptance/prd.md` 第 2、5 项）。

## Requirements

1. **R1 — 前后端权限全面硬化、增量构建与带预检回滚闭环的生产切流**：
   - 修复 `backend/Dockerfile.campus`（第 17 行 `--chown=node:node --chmod=0644`，第 21 行 `RUN chmod -R u=rwX,go=rX /app/src`）、`frontend/Dockerfile.campus`（`chmod 0755` 启动脚本 + `chmod -R a+rX /usr/share/nginx/html/career-sprout /etc/nginx/conf.d/default.conf /etc/career-sprout`）、`frontend/retain-career-sprout-assets.sh`（`umask 022` + 限定于 `/var/cache/career-sprout` 的 `chmod -R a+rX`，保护 `/var/cache/nginx`）及 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 顶层 `umask 022` 与宿主机挂载权限规范，提交产出新的 40 位 Git SHA `$NEW_TAG`。
   - 在 WSL 中包含一次 `umask 077` 构建权限门禁验证，确保 `backend:$NEW_TAG`（实际 `uid=1000`）与 `frontend:$NEW_TAG`（实际 `uid=101`，含新旧保留资产路径）全部通过目录遍历 (`-005`) 与文件读取 (`-004`) 检查；未变更的 `mongo` 与 `redis` 从已校验 `80d89d116c443c723e6ec99943938bee2736dc02` 复用打标为 `:$NEW_TAG`（保留真实 OCI revision `80d89d11...`）。
   - 在首次变更远端状态（传输制品）前，先在 `zgyjserver` 获取运维窗口 A 原子目录锁 `/tmp/career-sprout-deploy.lock`（持续覆盖至阶段 2 切流/回滚与冒烟结束）并执行传输前精确字节空间预检 `AvailBytes >= (DeltaTarBytes + UnpackedConfigBytes + EstimatedDockerLoadBytes + Estimated5VolBackupBytes + 3 * 1024^3)`；传输加载完成后、停机前再次核验剩余空间 `>= (Estimated5VolBackupBytes + 3 * 1024^3)`、5 个持久卷存在且与运行容器 `Mounts` 对应、5 个 DB/Redis 密钥文件与活跃 `2ebd263b` SHA-256 零漂移、以及两项相互独立的镜像身份门禁（① `$NEW_TAG` 新版四镜像：双端分别记录 `Id`，核验 WSL 与远端的 `Architecture`、`RootFS.Layers`、`Config.{User,Entrypoint,Cmd,Labels}` 跨引擎等价；② `2ebd263b` 回滚四镜像：单独对照 `2ebd263b` 自身已知基线核验 `Id`、`RootFS.Layers` 与标签完整性，不与新版比较相等），并对 `$NEW_TAG` 与 `2ebd263b` 双端执行 `docker compose --env-file ... config --quiet` 通过。
   - 严格按「先停 `frontend` + `backend` 排空写入 -> `REDISCLI_AUTH` 备份账号 `SAVE` -> 停 `redis` + `mongo` -> 打包五卷并 AES-256-CBC/PBKDF2 加密写入独立备份目录 `/opt/career-sprout/backups/`（密钥仅存本地 WSL `0600`）」执行静止备份，并在本地 WSL 解密校验五卷归档成员与隔离恢复能力。
   - 显式传入 `--env-file` 拉起 `$NEW_TAG` 四容器，采用分阶段 `180s` 健康检查窗口（遇 `unhealthy`/`exited`/`dead`/`RestartCount>0` 立即失败；停机后任一步失败自动回滚至 `2ebd263b` 并验证四容器 `healthy` 与公网 GET 冒烟）。切流成功后以 `GET` 实测 HTML、深链、新旧哈希 JS/CSS、`/career-sprout/speed.png`、`/api/health` JSON 与未登录受保护 API `401`。
2. **R2 — Kaze 浏览器双账号业务闭环、教师端验证与离开保护测试**：
   - 切流后核验 `CAMPUS_TEACHER_UIDS` 有效性，使用 Kaze 浏览器按顺序切换会话登录 `2956918266@qq.com` 与 `crayzamb@gmail.com`（不在聊天或日志中明文索取/记录口令或一次性验证码）。
   - 完成双账号学生端核心流程与跨账号私有资源隔离核验；完成教师端验证（第 2 项：创建班级/邀请查看说明、学生一次确认加入并授权荐才生成与导出定向简历、退出撤回该班授权；第 5 项：教师端复用 `CampusApp.jsx` 外壳、导航与 390px 移动布局）。
   - 在编辑页制造未保存脏状态并点击跨 `pathname` 导航，捕获原生 `window.confirm` 验证「取消留页保草稿」与「确定放行跳转」。
3. **R3 — 三模型并行线上盲测（Neon + Claude + OMP GPT）**：
   - 在 Kaze 验收完成后，并行调用 **Neon**（`Gemini Neon (High)`）、**Claude**（`Gemini Carbon (High)`）与 **OMP GPT**（`omp -p --model gpt`）开展独立线上盲测（单通道 `/api/*` 请求限制 `<= 50` 次，避免触发同出口 IP `300/15min` 限流假阳性），交叉核验报告归档至 `research/blind-test-report.md`。
4. **R4 — `zgyjserver` 历史镜像与发布缓存安全清理**：
   - 清理前获取运维窗口 B 原子目录锁 `/tmp/career-sprout-deploy.lock` 并核验：WSL 异机持久归档目录 `/home/ll/career-sprout-artifacts/` 下的 `2ebd263b`、`80d89d11`（覆盖复用的 `mongo`/`redis` 完整镜像包）与 `$NEW_TAG` 三套 `release-checksums-*.sha256` 全部通过 `sha256sum -c` 可恢复性校验；远端 8 个保护镜像标签（`$NEW_TAG` × 4 + `2ebd263b` × 4）、5 个生产持久卷、`/opt/career-sprout/backups/`、`/opt/career-sprout/nginx-backups/`、以及保留双版本（`$NEW_TAG` 与 `2ebd263b`）的 `private/` 与 `deploy/career-sprout/` 完好且与待删集合零交集。
   - 仅按完整 `repository:tag`（严禁 `-f`、严禁按 Image ID、严禁 `prune` 或 `down -v`）移除 `9946f38b...` 四张镜像、5 张历史前端补丁镜像及 `80d89d11...` 四个旧 tag；将退役 `private/{9946f38b...,80d89d11...}` 内的加密备份迁移至 `/opt/career-sprout/backups/` 并完成 `sha256sum -c` 校验后，显式删除 7 个退役 `releases/` 目录、2 个退役 `private/{9946f38b...,80d89d11...}` 目录及 `2ebd263b` / `$NEW_TAG` 发布目录内已入库的 `.tar` 大体积归档包（完整保留 `2ebd263b` 与 `$NEW_TAG` 的 `private/`、解压配置目录、`config.tar.gz` 与文件级 `sha256` 校验单）。
   - 以 `df -B1 /` 与 `docker system df -v` 如实记录清理前后字节变化，复测生产四容器 `healthy`、`2ebd263b` `compose config --quiet` 就绪与公网 GET 冒烟通过，最后在收尾提交中更新 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 的当前运行版本记录。

## Acceptance Criteria

- [ ] `umask 077` 构建门禁下，`backend:$NEW_TAG`（`uid=1000`）与 `frontend:$NEW_TAG`（`uid=101`）对运行时代码、配置、`/career-sprout/speed.png` 及 `/var/cache/career-sprout/assets` 新旧哈希资源均具备完整目录遍历 (`-005`) 与读取 (`-004`) 权限，且 `/var/cache/nginx` 保持可写。
- [ ] 五卷静止加密备份在停流排空后生成于独立备份目录，`backup_key` 仅存本地 WSL (`0600`)，且本地解密、五卷成员校验与隔离卷恢复检查通过。
- [ ] `zgyjserver` 上 `$NEW_TAG` 四容器全部 `healthy`，宿主机仅监听 `127.0.0.1:18082`，公网 `GET` 验证 `/career-sprout` (308)、`/career-sprout/` (200 HTML)、`/career-sprout/login` (200 HTML)、新旧哈希 JS/CSS (200 正确 MIME)、`/career-sprout/speed.png` (200 `image/png`)、`/career-sprout/api/health` (200 JSON) 与未登录 `/career-sprout/api/user-profiles/me` (401) 全部通过。
- [ ] Kaze 浏览器完成 `2956918266@qq.com` 与 `crayzamb@gmail.com` 双账号闭环、教师端第 2/5 项验证及跨路由原生确认框离开保护（取消留页 + 确认离开）实测，脱敏证据归档至 `research/kaze-acceptance-report.md`。
- [ ] Neon + Claude + OMP GPT 三模型并行盲测全部完成并归档至 `research/blind-test-report.md`，无未修复的 P0/P1 线上问题。
- [ ] 清单内退役发布目录、已入库 `.tar` 镜像缓存与退役镜像 tag 100% 显式清理完毕（`docker images` 中 `career-sprout*` 精确仅保留 `$NEW_TAG` × 4 与 `2ebd263b` × 4 共 8 个 tag，WSL 异机回滚包校验完好，5 个持久卷零受影响），`df -B1 /` 实测空间释放数据记录完整（预期约 4.5 ~ 7.35 GB，不超范围删除）。

## Out of Scope

- 修改前后端业务功能逻辑、数据库 Schema、宿主机 Nginx vhost 配置或轮换现有数据库/Redis 密码。
- 执行 `docker system prune`、`docker image prune`、`docker volume prune`、`docker rmi -f` 或 `docker compose down -v`。
