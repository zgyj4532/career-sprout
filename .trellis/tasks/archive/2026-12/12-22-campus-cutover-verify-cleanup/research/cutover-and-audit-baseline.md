# 生产切流前现场审计与四镜像权限核查记录

## 1. 现场运行状态（`zgyjserver`）

- **磁盘与系统状态**：根分区 `/dev/vda2` 总量 `50G`，已用 `29G`，剩余 `19G`（`62%`）；Docker Images 共 17 张（活跃 4 张），总计 `5.411GB`（可回收约 `5.348GB`）。
- **当前线上运行容器（`Up 8 hours (healthy)`）**：已自动无损回滚至 `2ebd263b785676685d34fb073499520f21fc36b0`，4 个容器均 `healthy`，公网 `https://crayzamb.cloud/career-sprout/` 与 `/career-sprout/speed.png` 均返回 `200 OK`。
- **已就位的 `80d89d116c443c723e6ec99943938bee2736dc02` 制品与静止备份**：
  - `zgyjserver` 已加载 `80d89d11...` 四张镜像：`backend` (`b1ae7244c762`, 1.47GB)、`frontend` (`00fff80dc953`, 104MB)、`mongo` (`eae00835d11a`, 951MB)、`redis` (`ba8cbd0f048c`, 39.1MB)。
  - `/opt/career-sprout/private/80d89d11...` 与本地 WSL `~/.config/career-sprout/releases/80d89d11...` 均已保存完整的 6 个私密配置文件（含 `CAMPUS_TEACHER_UIDS`、`DEEPSEEK_API_KEY`、`DASHSCOPE_API_KEY`、`CLERK_SECRET_KEY`、`CLERK_PUBLISHABLE_KEY` 等键名）及 260MB 五卷静止加密备份（`backup_key` 仅存于本地 WSL，模式 `0600`）。

## 2. 四镜像 `umask 077` 权限全面审计结果

对 WSL 本地 `80d89d116c443c723e6ec99943938bee2736dc02` 四张镜像逐一执行非 root 可读性扫描：

1. **`career-sprout-campus-backend:80d89d11...`（复现故障）**：
   - `backend/Dockerfile.campus:17` 的 `COPY package.json package-lock.json .npmrc ./` 未指定 `--chown` / `--chmod`，在 `umask 077` 构建 worktree 下生成：
     - `-rw------- 1 root root 4515 /app/package.json`
     - `-rw------- 1 root root 283143 /app/package-lock.json`
     - `-rw------- 1 root root 22 /app/.npmrc`
   - 容器以 `USER node` (`uid=1000`) 执行 `node src/productionSecrets.js` -> ESM 解析 `/app/package.json` 时触发 `Cannot read package config /app/package.json: permission denied`。
   - `/app/node_modules`（`0755`/`0644`）与 `/app/src`（`COPY --chown=node:node src ./src`）对 `node` 用户均正常可读。

2. **`career-sprout-campus-frontend:80d89d11...`（新发现同类隐患）**：
   - Vite 构建产出的 `index.html` 与 `assets/*.{js,css}` 为 `0644`（可读）；
   - **但 `frontend/public/` 原样复制进 `dist/` 的静态资源**及 `COPY nginx.conf` 继承了 worktree `umask 077` 的 `-rw------- 1 root root`（`0600`）：
     - `/usr/share/nginx/html/career-sprout/speed.png`（`1,422,681` bytes，`0600 root:root`）——而构建产物 `/usr/share/nginx/html/career-sprout/index.html:5` 显式引用 `<link rel="icon" type="image/png" href="/career-sprout/speed.png" />`！
     - `/usr/share/nginx/html/career-sprout/{user.svg,pwa-192x192.jpg,pwa-512x512.jpg,job-tracker-sw.js,_redirects,template-previews/*}` 均为 `0600 root:root`。
     - `/etc/nginx/conf.d/default.conf` 为 `0600 root:root`（生产 Compose 用外部卷覆盖挂载，但独立运行镜像时 worker 不可读）。
   - `nginx:1.28-alpine` 的 worker 进程以 `nginx` (`uid=101`) 运行，访问 `0600 root:root` 的 `/career-sprout/speed.png` 会因 `EACCES` 直接返回 **`403 Forbidden`**（当前线上 `2ebd263b` 返回 `200 OK`），会在浏览器控制台及后续三模型盲测中产生真实 `403` 资源错误。

3. **`career-sprout-campus-redis:80d89d11...`（正常）**：
   - `/usr/local/bin/career-sprout-redis-entrypoint.sh` 为 `-rwxr-xr-x` (`0755`)，且容器以 root wrapper 启动后降权，无权限缺陷。

4. **`career-sprout-mongo:80d89d11...`（正常）**：
   - 基于官方 `mongo:8.0` 仅附加 OCI revision label，无构建上下文文件复制权限问题。

## 3. 代码锚点（验收第 2、5 项与教师端）

- **未保存离开原生确认框保护**：`frontend/src/campus/components/UnsavedWorkProvider.jsx:17-22` 使用 `useBlocker(shouldBlock)` + `window.confirm('此页还有未保存的内容。离开会放弃这些编辑，是否继续？')`；此外 `ImportPanel.jsx:121`、`JobImageImport.jsx:70`、`ClassMembership.jsx:27`、`ResumeTemplateShowcase.jsx:76` 均采用原生 `window.confirm`。
- **教师端与双账号授权闭环**：`frontend/src/campus/pages/TeacherPage.jsx`、`components/TeacherClasses.jsx`、`components/ClassMembership.jsx`、`components/SharingControls.jsx`（对应历史任务 `10-29-teacher-portal-acceptance/prd.md` 第 2 项班级邀请确认加入并授权荐才、第 5 项教师端复用 `CampusApp.jsx` 校园外壳与移动布局）。

## 4. `zgyjserver` 空间清理精确盘点（6.4 ~ 7.35 GB）

保留 **当前新上线版本 `$NEW_TAG` + 上一稳定回滚版本 `2ebd263b`**（绝不动 5 个持久化数据卷，不使用 `docker system prune` 或 `down -v`）：

- **旧发布目录（`/opt/career-sprout/releases/`）**：
  - 6 个历史退役目录：`9946f38b` (946M) + `e1c6293a` (323M) + `6e88dc88` (322M) + `5d6baac7` (322M) + `e5687916` (322M) + `81b7d14c` (322M) = **2,557 MB (~2.50 GiB)**
  - 未切流成功的 `80d89d11` 发布目录：**932 MB (~0.91 GiB)**
  - （可选附加项）已 `docker load` 入库的 `2ebd263b` / `$NEW_TAG` 目录内 `career-sprout-images-*.tar` 离线归档包（保留 `deploy/career-sprout/`、`config.tar.gz` 与 `checksums` 供秒级回滚）：约 **950 MB ~ 1.05 GB**
- **旧 Docker 镜像（显式 `docker rmi`）**：
  - `9946f38b` 四张镜像（backend 1.47GB、mongo 943MB、frontend 123MB、redis 39.1MB）
  - 5 张历史前端补丁镜像（`81b7d14c-linux`、`e5687916-linux`、`5d6baac7-linux`、`6e88dc88`、`e1c6293a`，各 123MB）
  - 退役的 `80d89d11` 标签（其中损坏的 backend `b1ae7244c762` 1.47GB 与旧 frontend `00fff80dc953` 104MB 释放独立层；mongo/redis 底层镜像 ID 由 `$NEW_TAG` 继续引用不重传）
  - 扣除与 `2ebd263b` / `$NEW_TAG` 共享基础层后，预计 Docker 镜像层净释放约 **3.0 ~ 3.2 GB**。
- **合计预计释放**：**约 6.4 GB（保留回滚版 `.tar` 包）~ 7.35 GB（一并清理已入库 `.tar` 缓存包）**。
