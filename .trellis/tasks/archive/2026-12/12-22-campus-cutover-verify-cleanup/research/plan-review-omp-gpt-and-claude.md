# OMP GPT 与 Claude 双通道方案独立评审汇总及收敛记录

## 1. 评审概览

- **OMP GPT 通道**（`omp -p --model gpt --thinking high`）：首轮结论 `CHANGES_REQUESTED`，提出 P1 必改项 8 条、P2 加固项 4 条。
- **Claude 通道**（`Gemini Carbon (High)` 独立 `research` 子代理 `c0e40d2c-3862-442f-a12c-1591980b14ba`）：首轮结论 `CHANGES_REQUESTED`，提出 P1 必改项 5 条、P2 运行加固项 3 条。

两通道独立交叉命中了完全一致的核心风险点，并形成了互补加固矩阵。

## 2. 核心发现与 100% 收敛落点

| 编号 | 评审检出问题（来源） | 修订落点（`prd.md` / `design.md` / `implement.md`） |
|---|---|---|
| M1 | `frontend/retain-career-sprout-assets.sh` 复制历史哈希资源至持久卷 `/var/cache` 时未设 `umask 022` 与 `chmod`，且不得递归触碰同卷的 `/var/cache/nginx` 临时写目录（OMP GPT P1-01 + Claude P1-1） | 纳入 `$NEW_TAG` 提交：在 `retain-career-sprout-assets.sh` 顶部加 `umask 022`，并在 `cp -nR` 后执行 `chmod 0755 /var/cache && chmod -R a+rX /var/cache/career-sprout`；`frontend/Dockerfile.campus:25` 覆盖父目录 `/etc/career-sprout`。 |
| M2 | `backend/Dockerfile.campus` 使用符号 `COPY --chmod=a+rX` 依赖 BuildKit `1.14+` 前端，且本地门禁仅查 `-004` 漏检目录遍历 `-005` 及真实 UID 访问（OMP GPT P1-02 + Claude P1-2） | 第 17 行保持八进制 `--chown=node:node --chmod=0644`，第 21 行 `RUN` 内合并便携式 `chmod -R u=rwX,go=rX /app/src`；在 `umask 077` worktree 下实测构建，并以真实 `uid=1000(node)` 与 `uid=101(nginx)` 校验文件 `-004`、目录 `-005` 与新旧保留资产读取。 |
| M3 | 构建脚本子 shell `umask 022` 作用域过窄；远端解压 `config.tar.gz` 后宿主机 bind mount `./nginx.conf` 与 `./mongo-init.sh` 可能受远端 `umask` 影响产生 `0600` 穿透（OMP GPT P2-01 + Claude P1-3） | 构建与远端解包脚本顶层统一设 `umask 022`（仅私密生成子 shell 设 `umask 077`）；远端解包校验后显式 `chmod 0644 compose.yml nginx.conf`、`chmod 0755 mongo-init.sh`。 |
| M4 | 提交 `$NEW_TAG` 前无法将自身 SHA 写入部署文档；增量复用 `mongo`/`redis` 时 OCI revision 断言需区分 `$NEW_TAG` 与 `80d89d11...`；需校验口令零漂移与 `2ebd263b -> $NEW_TAG` 数据降级兼容性（OMP GPT P1-05 + Claude P1-4） | 拆分为两次提交（阶段 1 代码/脚本硬化产 `$NEW_TAG`；阶段 5 上线后更新文档当前运行 SHA）；切流前核验 5 个持久卷已存在、5 个 DB/Redis 密钥 SHA-256 与线上 `2ebd263b` 零漂移、执行两项独立镜像身份门禁（`$NEW_TAG` 双端分别记录 `Id` 并校验跨引擎 `Architecture`/`RootFS.Layers`/`Config` 等价；`2ebd263b` 单独对照自身旧版基线核验完整性，不与新版比较相等），且确认 `2ebd263b..$NEW_TAG` 零破坏性 Schema 迁移，双向兼容。 |
| M5 | 静止备份“先 `SAVE` 后停前端/后端”存在写偏斜；加密备份混入 `private/$NEW_TAG/` 污染私密目录；缺少本地解密与五卷归档成员可恢复性校验（OMP GPT P1-06 + Claude P1-4） | 严格按「① 停 `frontend` + `backend` 排空写入 -> ② `REDISCLI_AUTH` 环境变量执行备份账号 `SAVE` -> ③ 停 `redis` + `mongo` -> ④ 打包加密五卷至独立 `/opt/career-sprout/backups/` -> ⑤ 拉回本地 WSL 用 `backup_key` 解密校验五卷归档成员并在隔离临时卷验证可恢复性」执行；明确应用容器回滚与数据快照恢复分离。 |
| M6 | 停机后故障回滚闭环不完整、缺少显式 `--env-file`、`90s` 超时低于串行 `start_period` 易误触发回滚、公网冒烟仅用 `HEAD`（OMP GPT P1-03/04/P2-04 + Claude P1-4） | 停机前先对 `$NEW_TAG` 与 `2ebd263b` 双端执行 `docker compose --env-file ... config --quiet` 预检；停机后任一步失败统一进入 `rollback_to_2ebd263b` 并核验回滚后四容器 `healthy` 与 GET 冒烟；健康轮询设为「遇 `unhealthy`/`exited`/`dead`/`RestartCount>0` 立即回滚，`starting` 最长等待 `180s`」；公网核验使用 `GET` 校验实体内容、`Content-Type`、JSON 健康响应及新旧哈希资源。 |
| M7 | 清理前需核验 WSL 异机三套归档（`2ebd263b` + `80d89d11` + `$NEW_TAG`）完好、保护集合与删除集合零交集、严禁 `docker rmi -f`/按 Image ID 删除，并统一以字节口径实测释放量而非硬凑数字（OMP GPT P1-07/08/P2-03 + Claude P1-5） | 删除远端 `.tar` 前先在 WSL 校验 `2ebd263b`（完整回滚镜像）、`80d89d11`（`mongo`/`redis` 复用来源）与 `$NEW_TAG`（`backend`/`frontend` 增量包）三套 `release-checksums-*.sha256` 全部通过；远端断言 8 个保留镜像 tag 在库且 `2ebd263b` `compose config --quiet` 通过；仅对退役完整 `repo:tag` 执行无 `-f` 的 `docker rmi`；用 `df -B1 /` 与 `docker system df -v` 如实记录清理字节增量（预期约 4.5 ~ 7.35 GB，绝不超范围删除）。 |
| M8 | Kaze 同浏览器双账号 Cookie 覆盖、离开保护仅拦截跨 `pathname` 跳转、三模型并行盲测共用出口 IP 可能触碰 `300次/15分钟` 限流（Claude P2-1/2/3） | Kaze 双账号按「账号 A -> 登出/切换 -> 账号 B」顺序执行，先核验 `CAMPUS_TEACHER_UIDS` 有效性；离开保护通过跨 `pathname`（如 `/career-sprout/profile` -> `/career-sprout/jd`）触发；三模型盲测在 Kaze 验收后执行且限制单通道 `/api/*` 请求 `<= 50` 次。 |


## 3. 第二轮细化门禁与跨文档一致性逐项收敛（14 + 6 项全闭环）

- **14 项细化门禁逐项映射**：
  1. Git 暂存区、提交树与 detached worktree 快照一致性 -> `implement.md` 阶段 1 第 5–6 步。
  2. 显式捕获 `find` 退出码（禁止 `| wc -l` 吞错）并加载完整 `src/campusServer.js` 模块图 -> `implement.md` 阶段 1 第 6 步。
  3. 真实 Docker 临时卷模拟历史 `0700` 目录与 `0600` 文件并显式校验 `nginx` `uid=101` -> `implement.md` 阶段 1 第 6 步。
  4. 运维窗口 A（阶段 2 第 2–7 步全程）与窗口 B（阶段 5 全程）原子目录锁 `/tmp/career-sprout-deploy.lock` + `EXIT` 自动释放 -> `design.md` 2.2 / `implement.md` 阶段 2 第 2–7 步 & 阶段 5。
  5. 生产五卷与活跃容器 `Mounts` 对应、双项独立镜像门禁、工具齐备与两阶段精确字节空间公式（传输前 `AvailBytes >= DeltaTarBytes + UnpackedConfigBytes + EstimatedDockerLoadBytes + Estimated5VolBackupBytes + 3 GiB`，停机前二次复核 `AvailBytes >= Estimated5VolBackupBytes + 3 GiB`）-> `design.md` 2.2 / `implement.md` 阶段 2 第 2、5 步。
  6. 优雅停机 `-t 60`、Redis `SAVE` 返回 `OK` 断言、Mongo/Redis `exited` 确认 -> `design.md` 2.2 / `implement.md` 阶段 2 第 6 步。
  7. 密钥非命令行传递、`.tmp` 原子落盘并在新版启动前完成密文非空与 SHA-256 校验 -> `design.md` 2.2 / `implement.md` 阶段 2 第 6 步。
  8. `ROLLING_BACK` 防递归重入 + `180s` 有限回滚超时与日志留存告警 -> `design.md` 2.2 / `implement.md` 阶段 2 第 6 步及回滚点。
  9. 旧版 `2ebd263b` 保留哈希 JS **与 CSS** 双资源 GET + MIME 校验 -> `design.md` 2.2 / `implement.md` 阶段 2 第 7 步。
  10. 隔离五卷恢复核验 Mongo `ping` + 业务集合/索引、Redis `PONG` + 持久化加载及 `imports`/`logs`/`frontend-assets` 目录完整，以及失败时不覆写生产卷、阻断阶段 5 清理的处置边界 -> `design.md` 2.2 / `implement.md` 阶段 2 第 7 步及回滚点。
  11. 盲测 P0/P1 若涉及镜像内容必须产生新不可变 SHA 重走阶段 1–3 门禁 -> `implement.md` 阶段 4 第 2 步。
  12. 退役 `private/{9946f38b...,80d89d11...}` 两个目录的历史加密备份均先迁移至 `/opt/career-sprout/backups/` 并逐一 `sha256sum -c` 通过后再删除退役目录（严格保留 `private/{$NEW_TAG,2ebd263b...}`）-> `prd.md` R4 / `design.md` 4.2 / `implement.md` 阶段 5 第 3 步。
  13. WSL 异机持久化目录同时通过 `2ebd263b`、`80d89d11`（覆盖复用 `mongo`/`redis`）与 `$NEW_TAG` 三套 `release-checksums-*.sha256` 校验 -> `prd.md` R4 / `design.md` 4.1 / `implement.md` 阶段 5 第 1 步。
  14. 清理后复验 5 卷身份与挂载、8 个保护镜像 tag 与 `Id`、保留双版本公私 `sha256` 清单及 `0700`/`0600` 权限零漂移 -> `implement.md` 阶段 5 第 4 步。


## 4. 终审签批状态（双通道 `APPROVED`）

- **Claude 通道**（`Gemini Carbon (High)` 子代理 `c0e40d2c-3862-442f-a12c-1591980b14ba`）：**`APPROVED`**（2026-12-21T18:49:12Z）
- **OMP GPT 通道**（`omp -p --model gpt` 任务 `task-157`）：**`APPROVED`**（2026-12-21T18:56:06Z，`blocking_issues_in_review_scope: 0`）
