# 生产切流、五卷隔离恢复与 `zgyjserver` 空间清理执行实录

## 1. 不可变版本链与镜像构成

- **线上正式生效 SHA**：`28a8351404747b591d03ce6d046a2a06e5e94320`
  - `career-sprout-campus-frontend:28a8351404747b591d03ce6d046a2a06e5e94320` -> `sha256:221d21e1cb9df952a0753e869f315aec1ad689e7363ab48330168dea055fec38`（修复 `umask 077` `speed.png` `0600 -> 403` + Alpine BusyBox `retain-career-sprout-assets.sh` 逐项保留 47 个新旧哈希资源）
  - `career-sprout-campus-backend:28a8351404747b591d03ce6d046a2a06e5e94320` -> `sha256:21599580ec0292b207fe96ce95c6202d40668539c9b24ab151d597547d5cc9b9`（复用 `49e6cd8ecc809c1d1d9af52acb4cdc99c59339d1` 层，修复 `/app/{package.json,package-lock.json,.npmrc}` `0600 root:root` 权限故障，`UID=1000` 全模块图加载通过）
  - `career-sprout-campus-redis:28a8351404747b591d03ce6d046a2a06e5e94320` -> `sha256:ba8cbd0f048c6d6e68aa32f309e8dcca959d9d5e282878a38ec82b5e1971ade8`（复用 `80d89d116c443c723e6ec99943938bee2736dc02`）
  - `career-sprout-mongo:28a8351404747b591d03ce6d046a2a06e5e94320` -> `sha256:eae00835d11afbb02e8ebe3d5acc90b60cb4b879e3c407bcd9f4f150f24f01c1`（复用 `80d89d116c443c723e6ec99943938bee2736dc02`）
- **热备回滚保留 SHA**：`2ebd263b785676685d34fb073499520f21fc36b0`（4 张镜像、Compose 配置与私密目录全部在库，随时支持一键回滚）。

## 2. 静止加密备份与异机五卷隔离恢复实证

- 停流顺序：`stop frontend & backend (-t 60)` -> `REDISCLI_AUTH` 备份账号 `SAVE` (`OK`) -> `stop redis & mongo (-t 60)` -> 五卷 AES-256-CBC/PBKDF2 加密归档 `/opt/career-sprout/backups/career-sprout-backup-49e6cd8ecc809c1d1d9af52acb4cdc99c59339d1.tar.gz.enc`（`251 MiB`，`SHA-256: OK`）。
- 异机 WSL 隔离恢复测试：
  - 解密密钥仅存 WSL `~/.config/career-sprout/releases/{49e6cd8e...,28a83514...}/backup_key`（`0600`）；
  - 五个命名卷全部恢复至临时 Docker 卷：`MONGO_RESTORE_OK ping=1 collections=25`，`REDIS_RESTORE_OK ping=PONG dbsize=0`，`DIRS_OK=1`；测试完毕后临时容器与临时卷已按精确名称销毁。

## 3. `zgyjserver` 空间清理前后精确字节对比

- **清理前（阶段 5 执行前瞬时值）**：
  - `/dev/vda2` 已用：`32,234,418,176` bytes（`df -h`: 总量 `50G`，已用 `31G`，可用 `17G`，使用率 `64%`；任务启动初始基线为已用 `29G` / 可用 `19G` / `62%`）
  - Docker Images：`20` 张（总计 `5.753 GB`）
- **清理后**：
  - `/dev/vda2` 已用：`25,078,472,704` bytes（`df -h`: 总量 `50G`，已用 `24G`，可用 `24G`，使用率 **`50%`**）
  - **清理动作直接释放空间**：**`7,155,945,472` bytes（`7.16 GB` / `6.66 GiB`）**（精准命中原盘点预估的 `6.4 ~ 7.35 GB` 区间！）
  - **相对任务开始前净增可用空间**：可用空间由 `19G`（`62%`）净增至 **`24G`（`50%`）**（在新增保留一份 `251 MiB` 五卷静止加密备份及新版镜像层的同时净释放超 `5 GiB`）。
  - Docker Images：精确仅剩 **`8` 张保护标签**（`28a83514...` × 4 + `2ebd263b...` × 4，Image ID 100% 零漂移）。
  - `/opt/career-sprout/backups/`：完整保存 `9946f38b` (455K)、`80d89d11` (260M)、`49e6cd8e` (251M) 三份历史五卷加密备份（均通过 `sha256sum -c`）。
  - 5 个生产持久化 Docker Volume：零受影响，四容器 `healthy`，内部健康探针 `{"status":"OK"}`。
