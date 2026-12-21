# 发布 WSL 校园镜像到服务器

## Goal

把已经在 WSL 构建好的校园四镜像发布到 `zgyjserver`，使 `https://crayzamb.cloud/career-sprout` 运行源提交 `2ebd263b785676685d34fb073499520f21fc36b0`。本任务同时是以后每一次后续发布必须遵循的方案；以后不再另起一套传输或启动路径。

## Requirements

- 本次只发布已经存在、且 OCI revision 等于 `2ebd263b785676685d34fb073499520f21fc36b0` 的四张镜像：`career-sprout-campus-backend`、`career-sprout-campus-frontend`、`career-sprout-campus-redis`、`career-sprout-mongo`。前端公钥必须是正式 `pk_live_`。诊断镜像、假 key 镜像和标签不一致的镜像不得传输。
- 构建发生在 WSL，不在目标机编译。本次镜像已经构建完成，标签和前端公钥核对通过后直接打包；核对失败才按同一提交重新构建，不得换标签掩盖。
- 目标只使用 SSH 配置里的 `zgyjserver`。只变更职芽自己的发布目录、镜像、容器、网络和既有五卷；不改其他项目、不新增 swap、不执行 `down -v`、`docker system prune` 或未点名的删除。
- 私密配置沿用上一正式版 `9946f38b2d434f429e968c7bdaaff9f1d49e4df1` 的 Clerk 正式密钥和数据库/缓存口令，只把 release tag 改成新 SHA。不轮换已初始化卷的口令，不在聊天、镜像包、命令行参数或日志中显示密钥值。
- 切换容器前，对正在运行的五卷做一次静止加密备份。密钥只留在本地私密目录。备份失败则不切换。
- 上一版发布目录和镜像保留，作为回滚目标。数据卷跨版本保留；前端启动时继续把带哈希的静态资源追加进保留卷，不删除旧资源。
- 主机 Nginx 只核对既有 `/career-sprout` 反代是否仍把 `X-Forwarded-For` 覆盖为 `$remote_addr` 并转到 `127.0.0.1:18082`。已经符合则不改配置、不 reload。
- 真实 Clerk 登录、邮箱验证码和双账号隔离仍记为 `NOT_RUN`，不作为本次发布门槛，也不关闭公开注册。
- 不提交、不推送，除非用户另行要求。

## Acceptance Criteria

- [x] 服务器上四张镜像的标签都是 `2ebd263b785676685d34fb073499520f21fc36b0`，镜像包和配置包的 SHA-256 在传输后校验通过，私密文件不在镜像包内。
- [x] 只重启职芽自己的四个容器；五卷仍是原卷名，Mongo/Redis/后端不映射到主机端口，前端只监听 `127.0.0.1:18082`。
- [x] 切换前的五卷加密备份在本地和服务器各有一份，解密密钥只在本地；备份校验通过。
- [x] `https://crayzamb.cloud/career-sprout` 返回 308，`/career-sprout/`、登录/注册深链、哈希静态资源和 `/career-sprout/api/health` 返回 200，受保护的 `/career-sprout/api/user-profiles/me` 返回 401。
- [x] 上一版 `9946f38b2d434f429e968c7bdaaff9f1d49e4df1` 的发布目录仍在，可按原目录切回，且不删除数据卷。
- [x] 本任务的 `design.md` 与 `implement.md` 写明以后每次后续发布都要重复的步骤；`docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 只指向该步骤，不再保留另一套互相矛盾的归档文件名。

## Out of Scope

- 在服务器上构建镜像，或改用 Docker Hub / 其他仓库拉取职芽应用镜像。
- 轮换 Mongo/Redis 口令、重建数据卷、开放注册审批或改 Clerk 实例。
- 修改无关站点、TLS 证书或其他 Docker 项目。
- 用本地开发旁路或测试 key 代替正式登录。
