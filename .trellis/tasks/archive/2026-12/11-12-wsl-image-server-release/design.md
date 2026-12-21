# 后续发布设计

本设计是以后每一次职芽校园镜像发布的固定方案。具体 SHA 会变，边界不会变。当前执行的 SHA 是 `2ebd263b785676685d34fb073499520f21fc36b0`。

## 边界

- 来源：已提交的 40 位小写 Git SHA。在 WSL 的 detached worktree 上构建，或复用 OCI revision 已经等于该 SHA 的本地镜像。
- 目标：`zgyjserver`（`124.223.188.111`），站点 `https://crayzamb.cloud/career-sprout`。SSH 只用本机配置里的 `zgyjserver` 别名。
- 运行入口仍是 `backend/src/campusServer.js` 和校园前端。不使用根目录 `docker-compose.yml` 或 `backend/src/index.js`。
- 四个镜像名固定，`pull_policy: never`：
  - `career-sprout-campus-backend:$TAG`
  - `career-sprout-campus-frontend:$TAG`
  - `career-sprout-campus-redis:$TAG`
  - `career-sprout-mongo:$TAG`

## 制品

公开制品和私密制品分开传。

- 镜像包文件名固定为 `career-sprout-images-$TAG.tar`。旧文档里的 `career-sprout-$TAG.tar` 不再使用。
- 配置包文件名固定为 `career-sprout-config-$TAG.tar.gz`，只含 `deploy/career-sprout` 的 Compose、Nginx、初始化脚本、Dockerfile 和 env 示例，以及这些文件的 SHA-256。
- 校验清单固定为 `release-checksums-$TAG.sha256`，覆盖镜像包和配置包。
- 私密目录固定为本地 `~/.config/career-sprout/releases/$TAG/` 和服务器 `/opt/career-sprout/private/$TAG/`。里面是 `career-sprout.env`、四个口令文件、`redis_users.acl` 和私密文件校验清单。权限 600，目录 700。
- 后续发布复制上一正式版的密钥，只改 `CAREER_SPROUT_RELEASE_TAG`，并且该赋值只保留一行。不把数据库口令写进 env。已有数据卷不重新初始化，因此不换口令。
- 前端镜像里的 publishable key 必须与私密 env 中的值一致，且前缀是 `pk_live_`。后端 secret 只在运行时挂载，不进镜像层。核对用哈希相等，不打印原文。

## 服务器布局

- 公开发布树：`/opt/career-sprout/releases/$TAG/`。
- Compose 目录：该树下的 `deploy/career-sprout`，目录权限 700，属主 `ubuntu`（UID 1000）。
- 五个 Compose secret 文件复制进 Compose 目录时用 0444。当前 Docker Compose 会忽略 secret 的 mode，目录 700 用来挡住其他主机用户。
- 五卷名称保持不变：`career-sprout-production-mongo-data`、`career-sprout-production-redis-data`、`career-sprout-production-imports`、`career-sprout-production-logs`、`career-sprout-production-frontend-assets`。
- 容器名、网络 `172.30.0.0/24` 和 `campus_data` 内部网络保持不变，这样 `compose up -d` 是替换同一项目，不是另起一套。
- 前端容器启动脚本把 `/usr/share/nginx/html/career-sprout/assets` 以不覆盖方式复制到 `/var/cache/career-sprout/assets`。Nginx 先找镜像内资源，找不到再找保留卷。因此升级和回滚都不删除该卷。

## 切换与回滚

1. 新制品先传到新目录并校验，旧容器继续服务。
2. 校验通过后，只用备份账号对 Redis 做 `SAVE`，再停止职芽四个容器，对五卷打一个静止包，并用新的随机密钥做 AES-256-CBC/PBKDF2 加密。加密包留在本地和服务器，密钥只留在本地新版私密目录。
3. `docker load` 后用新目录的 Compose `up -d`。健康检查通过才算切换完成。
4. 健康检查失败时，用上一版目录和上一版 tag 重新 `up -d`。不删除卷，不改 Nginx。
5. 主机 Nginx 已有 `/career-sprout` 时只做只读核对。第一跳必须是 `proxy_set_header X-Forwarded-For $remote_addr`，上游是 `127.0.0.1:18082`。不符合则停止发布并报告，不在本任务里改写其他 location。

## 容量

目标机物理内存约 1.7 GiB，允许使用已经存在的 swap，但容器上限仍是后端 768/1536 MiB、Mongo 512/768 MiB、Redis 128/192 MiB、前端 64/96 MiB。不新增 swap。发布前确认根分区扣除镜像包、解包和备份后仍有余量；余量不足就停止，不清理无关镜像。
