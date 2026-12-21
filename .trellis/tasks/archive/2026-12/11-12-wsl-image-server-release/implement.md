# 执行计划

当前 SHA：`2ebd263b785676685d34fb073499520f21fc36b0`。上一正式版：`9946f38b2d434f429e968c7bdaaff9f1d49e4df1`。构建 worktree：`/tmp/career-sprout-build-2ebd263b785676685d34fb073499520f21fc36b0`。

以后发布替换 SHA 和上一版目录，步骤顺序不变。

## 清单

1. 核对四张本地镜像的仓库名、标签和 `org.opencontainers.image.revision`。前端 label 只取 `pk_live` / `pk_test` 前缀。revision 或前缀不对就停止，不传输。
2. 从 `~/.config/career-sprout/releases/9946f38b2d434f429e968c7bdaaff9f1d49e4df1` 复制六个私密文件到新 SHA 目录。重写 env 时只保留一行新 tag，其余键原样复制。目录 700，文件 600。生成新的私密文件 SHA-256。不打印文件内容。
3. 用哈希比较前端镜像 label 和 env 里的 publishable key，只记录是否一致。
4. 在 WSL 只读检查 `zgyjserver`：主机名、磁盘余量、内存/swap、18082 监听、职芽容器和五卷、Nginx `/career-sprout` 片段是否仍覆盖 `X-Forwarded-For`。磁盘不够装下镜像包和备份就停止。
5. 从该 SHA 的 worktree 生成配置包和 `career-sprout-images-$TAG.tar`。镜像包只含上述四张镜像。计算 `release-checksums-$TAG.sha256`。
6. 先传公开包到 `/opt/career-sprout/releases/$TAG/`，再经 SCP 传私密目录到 `/opt/career-sprout/private/$TAG/`。远端校验两类清单。校验失败不 load、不启动。
7. 静止备份：Redis 备份账号 `SAVE`（口令不出现在进程参数），停止四个职芽容器，打包五卷并加密。校验加密包。失败则用旧目录把容器拉起，不继续切换。
8. `sudo docker load` 新镜像。在新 Compose 目录放入 0444 的五个 secret 和 600 的 env。`docker compose config --quiet` 后 `up -d`。等待四个容器 healthy。
9. 本机和公网核对：308、页面 200、深链 200、哈希资源 200、`/api/health` 200、受保护资料接口 401。确认 5002 和数据库端口没有发布到主机。
10. 把结果写回本任务，并让 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 的后续发布步骤改指本任务，镜像包文件名统一为 `career-sprout-images-$TAG.tar`。不 commit、不 push。

## 验证命令

- 本地：`docker image inspect` 的 revision 与 SHA 相等；`sha256sum -c`。
- 服务器：`sha256sum -c`、`docker compose ps`、容器 health、`ss` 只看到 `127.0.0.1:18082`。
- 公网：`curl -sI` 检查上面六个 URL 的状态码。不创建账号。

## 回滚点

- 传输或校验失败：旧容器保持运行。
- 备份失败：用 `docker start` 拉起停止前的四个容器，保留卷。
- 新版本健康检查或公网核对失败：在 `9946f38b2d434f429e968c7bdaaff9f1d49e4df1` 的 Compose 目录上同时使用该目录的 `compose.yml` 和 `81b7d14cacaaf90c5e10a90ff26b539ff8dd620a/frontend.override.yml` 重新 `up -d`。这个 override 把前端固定为当前线上镜像 `career-sprout-campus-frontend:81b7d14cacaaf90c5e10a90ff26b539ff8dd620a-linux`；后端、Mongo、Redis 回到 `9946f38b2d434f429e968c7bdaaff9f1d49e4df1`。不删除五卷，不改 Nginx。
- 禁止 `docker compose down -v` 和 `docker system prune`。

## 2026-11-12 执行结果

- 镜像包 `852e6e38ab3280672c0fecba302e27806708cf7d6f34a9e84bde3568f392be53`，配置包 `244dc21917de2f04da8bb68f79f3129ac454d1caec77c7f1e9d694f8eceb35d7`。服务器对 `release-checksums`、配置文件和私密文件三次 `sha256sum -c` 都通过。
- 切换前 Redis 备份账号 `SAVE` 两次，口令不在进程参数里。五卷加密包约 76MB，本地解密后能列出五个卷名；服务器重算校验通过。`backup_key` 只在本地私密目录，权限 600，服务器上没有这份密钥。
- 四个新容器 healthy。前端发布端口只有 `127.0.0.1:18082`。公网结果：308、200、200、200、哈希 JS 200、`/api/health` 200、受保护资料 401。
- Nginx 未改。真实 Clerk 会话仍是 `NOT_RUN`。未提交、未推送。

## 执行中核对到的现场

- 2026-11-12 切换前，后端 / Mongo / Redis 是 `9946f38b2d434f429e968c7bdaaff9f1d49e4df1`，前端由上述 override 单独换成 `81b7d14…-linux`。四个容器都 healthy，只有 `127.0.0.1:18082` 在监听。Nginx 已覆盖 `X-Forwarded-For $remote_addr`。根分区剩 23G，内存 1.7Gi，已有 9.9Gi swap。
- 服务器上已有本次配置树，八个配置文件的 SHA-256 与本次 worktree 一致。配置包压缩哈希不同，以本地新包 `244dc21917de2f04da8bb68f79f3129ac454d1caec77c7f1e9d694f8eceb35d7` 为准。镜像包尚未加载。
- 服务器 `private/2ebd263…` 里曾混入上一版备份副本，且 env 有两行 tag。正式切换前改成只含本次六个私密文件和一行 tag。上一版原件仍留在 `private/9946f38…`。
