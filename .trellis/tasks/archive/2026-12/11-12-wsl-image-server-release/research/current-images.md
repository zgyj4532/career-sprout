# 2026-11-12 本地镜像与私密配置

检查环境是 Windows 上的 WSL `Ubuntu-24.04`。没有打印密钥正文。

## 镜像

四张镜像都已存在，标签和 `org.opencontainers.image.revision` 都是 `2ebd263b785676685d34fb073499520f21fc36b0`：

| 镜像 | 镜像 ID | Created | 约略大小 |
| --- | --- | --- | --- |
| career-sprout-campus-backend | 987f1ef42bb9 | 2026-11-12 15:27 +08 | 2.18 GB |
| career-sprout-campus-frontend | 3a0ae924f305 | 2026-11-12 15:30 +08 | 213 MB |
| career-sprout-campus-redis | 39efba8832b6 | 2026-11-06 18:38 +08 | 57.3 MB |
| career-sprout-mongo | 26f43faaee23 | 2026-11-11 23:31 Z | 1.29 GB |

Redis 与 Mongo 的 Created 早于这次提交，是构建缓存留下的层时间；它们的 revision label 已经是本次 SHA，且 Redis 镜像 ID 与 11 月 6 日正式版 `ee976c167d3e` 不同。前端 publishable key label 前缀是 `pk_live`。

尚未发现 `career-sprout-images-2ebd263*.tar`。构建 worktree 仍在 `/tmp/career-sprout-build-2ebd263b785676685d34fb073499520f21fc36b0`，Git 标记为 prunable。

## 源提交

`2ebd263b785676685d34fb073499520f21fc36b0` 是 2026-11-12 15:23 +08 的 `Merge pull request #8`。当前分支 `feat/campus-workspace-layout` 的 `d1dfa753` 是它的祖先，`backend/`、`frontend/`、`deploy/career-sprout/` 相对该合并提交没有差异。

## 私密目录

`~/.config/career-sprout/releases/` 里已有 `0daec0e6…`、`16bab7a7…`、`9946f38b…`。三份 env 都含 `CLERK_SECRET_KEY` 前缀 `sk_live` 和 `CLERK_PUBLISHABLE_KEY` 前缀 `pk_live`。没有 `2ebd263…` 目录。

`16bab7a7` 与 `9946f38b` 的 env 里，`CAREER_SPROUT_RELEASE_TAG` 这个键出现了两次。新目录必须只留一行。正式口令沿用 `9946f38b`，因为那是当前线上版本，卷已经用这套口令初始化。

上一版加密备份约 465680 字节，说明当时五卷很小。本次仍要在切换前重新做静止备份，不能拿 11 月 6 日的空站备份代替。

## 文档差异

`docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 的打包命令写出 `career-sprout-$TAG.tar`，加载命令却读 `career-sprout-images-$TAG.tar`。本任务固定使用后者。
