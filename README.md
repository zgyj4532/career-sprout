<div align="center">
  <img src="frontend/public/favicon.svg" width="84" height="84" alt="职芽 · CareerSprout" />
  <h1>职芽 · CareerSprout</h1>
  <p><strong>从现在开始，让每一次练习长成未来。</strong></p>
  <p>面向大学生（尤其是零实习经验的大一大二新手）的傻瓜化、反幻觉 AI 职业成长工作台</p>
  <p>
    <a href="#核心工作区">核心功能</a> ·
    <a href="#本地快速启动">快速启动</a> ·
    <a href="#工程架构与可靠性设计">架构亮点</a> ·
    <a href="#质量门禁与日志排障">验证与排障</a> ·
    <a href="docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md">Docker 部署</a> ·
    <a href="LICENSE">MIT License</a>
  </p>
</div>

---

## 为什么做「职芽」？

市面上大多数 AI 简历与面试工具默认你“已经有丰富的实习经历和满屏行业黑话”。大一、大二同学第一次打开时，往往对着空白输入框发呆，或者被 AI 凭空捏造的“虚假大厂战绩”坑害。

**职芽（CareerSprout）** 围绕三个产品底线重新设计了校园求职起步体验：

1. **懒鬼友好 · 零材料也能直接开始**：没有简历也没关系——点开「聊聊你感兴趣的事」，像平时聊天一样说说上过的一门课、参加过的一次社团活动，系统自动帮你提炼出档案草稿，全程不打分、不制造考试焦虑。
2. **严格反幻觉 · 只顺句子绝不瞎编**：无论是简历润色、扫描版 PDF / 截图识别，还是面试复盘总结，服务端均强制执行原文事实核验（Grounding）。AI 给出的永远只是“待核对建议”，确认采纳前绝不覆盖你的原稿。
3. **傻瓜化防呆 · 出错也能一眼看懂**：多标签页并发防覆盖、断网重试幂等防重、已有简历导入默认独立新建不冲掉旧稿；任何报错均以大白话三段式呈现——**「发生了什么 → 放心，刚写的字没丢 → 下一步点哪里」**。

---

## 核心工作区

| 工作区 | 路由 | 解决什么问题 | 防呆与安全机制 |
| :--- | :--- | :--- | :--- |
| **🌱 兴趣破冰交流** | `/discovery` | 没简历、没方向时随口聊聊课程、社团或兴趣想法，自动整理个人资料摘要 | 全程**不评分**、随时可停；提取结果附原文出处，未确认绝不写入档案 |
| **📒 了解自己** | `/profile` | 统一管理基本资料、教育经历、可实习时间、课程/项目经历与技能自评 | 区分「设想 / 正在做 / 已完成」（设想不混入简历事实）；未自评技能保持“未知”不当零分 |
| **🧭 找个方向** | `/jd` | 上传最多 5 张招聘海报/聊天截图自动识别，或手动整理岗位并与自身技能比对差距 | 截图导入默认存为私有草稿；公开岗位仅展示招聘信息，绝不暴露个人档案 |
| **📄 做简历** | `/resume` | 编辑、导入（文字/扫描版 PDF、DOCX、图片）、语音口述补充、AI 润色与单页 A4 导出 | 内置**「大一大二零实习入门范例」**与**「高密度 Builder 技术范例」**双模板；8 种润色模式逐句核对；超长 PDF 自动生成压缩对照稿而不改原简历 |
| **🎙️ 练面试与档案** | `/interview`<br>`/history` | 基于已保存简历与目标岗位模拟问答，支持语音转写校对与逐题改进建议 | 语音先转写进编辑框核对后再提交；**按实际作答项计分**（未测项绝不扣分），练完一键直达简历优化 |
| **🏫 班级与授权荐才** | `/profile?view=materials`<br>`/teacher` | 学生自主加入班级辅导、按教师单独开启或撤回材料查看与定向简历推荐权限 | 教师端需服务端白名单 + 已验证邮箱双重校验；学生随时一键撤回授权 |

---

## 工程架构与可靠性设计

- **纯净轻量前端（Botanical Editorial Studio）**：
  - 基于 **React 19 + Vite 7 + React Router 7**，通过 `VITE_APP_PROFILE=campus-local` 在构建配置期实现模块图硬隔离，纯原生 CSS 变量驱动，零 Tailwind / 零停用上游重依赖混入。
  - 路由级 `React.lazy` 按需拆包，桌面 `1440px` 与手机 `390px` 面板式工作流自适应，`.eb-sheet` A4 简历纸面保持独立浅色印刷级排版隔离。
- **2C2G 低内存高可靠后端（`768MB` 容器预算）**：
  - 基于 **Node.js 24 + Express + MongoDB 8.0 + Redis 7.4 + Clerk**。
  - 针对小内存服务器深度优化：`/api/health` 单例 Redis 连接复用与并行探测、首页与列表 `?summary=1` 轻量投影（首屏载荷缩减 95%+）、导入列表剥离大文本与批量台账查询（零 N+1）、操作台账完成后自动裁剪冗余快照并按 7 天窗口节流清理。
  - 扫描版 PDF 采用「离线 SSRF 隔离无头 Chromium 渲染 → 立即释放重任务锁 → 云端 `qwen3.5-ocr` 逐页持久化检查点」，中断后点继续只处理剩余页，不重复计费。
  - 单机独立 MongoDB 下通过 `operationId` 租约、`saveReceipts` / `confirmationReceipts` 幂等凭据、乐观锁 `revision` 与 `CampusResumeTombstone` 墓碑机制保证并发安全与删除防复活。
- **双层日志 Gzip 压缩防爆盘与秒级排障**：
  - 应用层结构化诊断日志（`backend/src/utils/diagnostics.js`）采用内存计数 + 异步缓冲刷盘，分段轮转自动使用 `zlib` 压缩为 `.jsonl.*.gz`，严格执行文件数（默认 `10`）与总磁盘容量（默认 `20 MiB`）双封顶淘汰，且**零个人原文 / 零密钥 PII 落盘**。
  - 错误与慢请求自动记录 `code`、`errorClass`、`stage`、`hint`、`rssMb`、`heapUsedMb`，配合学生报错卡上的 8 位求助短码与 `npm run logs:triage` 实现秒级定位；Docker Compose 全容器同步启用 `json-file` `compress: "true"` 容量上限。

---

## 本地快速启动

推荐在 **Ubuntu 24.04 (WSL2 / Linux)** + **Node.js 24.14.1** + **Docker** 环境下运行（切勿跨系统混用 Windows 与 Linux 的 `node_modules`）：

```bash
# 1. 切换 Node 版本并执行环境自检
source "$HOME/.nvm/nvm.sh"
nvm use
npm run doctor

# 2. 初始化本地环境变量与依赖（首次运行）
npm run setup:local

# 3. 启动本地隔离的 MongoDB (127.0.0.1:27018) 与 Redis (127.0.0.1:6380)
npm run infra:up

# 4. 一键启动校园后端 API (5002) 与 Vite 前端 (5173)
npm run dev:local
```

启动后在浏览器访问：**`http://127.0.0.1:5173/`**（健康检查：`http://127.0.0.1:5002/api/health`）。

- 停止当前前后端开发进程：`Ctrl + C`
- 停止本地数据库与缓存容器（保留数据卷）：`npm run infra:down`
- **认证模式说明**：正式环境使用 **Clerk**（前端配置公开 `VITE_CLERK_PUBLISHABLE_KEY`，后端配置私密 `CLERK_SECRET_KEY` 并关闭开发旁路）。未配置 Clerk 时，本地开发默认启用仅限本机回环地址（`127.0.0.1`）的开发体验身份，严禁在公网或生产环境开启旁路。

---

## 质量门禁与日志排障

在 WSL / Node 24 下请**串行**执行以下验证命令（避免低内存环境下构建、全量测试与无头浏览器并发抢占内存）：

```bash
# 后端校园端全量契约、安全隔离、状态机与日志压缩回归（20 个套件）
npm run test:campus --prefix backend

# 前端校园端组件、路由、并发恢复与防呆交互单测（37 个测试文件）
npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism

# 前端代码规范检查与 384MB 低内存生产构建验证
npm run lint --prefix frontend
VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend

# 维护者日志一键排障（直接跨活跃 .jsonl 与历史 .gz 压缩归档检索）
npm run logs:triage -- --limit 10
npm run logs:triage -- --request <8位求助短码或完整RequestID>
npm run logs:triage -- --code REVISION_CONFLICT
```

---

## 文档索引

- [WSL 本地环境配置、端口、模型密钥与排障指南](docs/LOCAL_WSL.md)
- [生产环境 Docker Compose 容器化部署与回滚手册](docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md)
- [服务器私密环境变量配置说明](docs/SERVER_CONFIG.md)
- [产品核心链路与人工验收清单](docs/MANUAL_ACCEPTANCE.md)
- [上游停用模块隔离与保留策略说明](docs/PRUNING_LOG.md)

---

## 上游致谢与开源许可

本项目 Fork 自 [anurag3407/career-pilot](https://github.com/anurag3407/career-pilot)（基线提交 `0f0be2c1`），在此基础上针对中国高校学生求职起步场景重构了独立的校园端前后端架构、视觉系统、反幻觉材料导入状态机与低内存容器部署体系（当前维护仓库：[zgyj4532/career-sprout](https://github.com/zgyj4532/career-sprout)）。未启用的上游模块（支付、社区、爬虫等）均在路由与构建入口层严格关闭隔离。

本项目遵循 [MIT License](LICENSE) 开源许可。
