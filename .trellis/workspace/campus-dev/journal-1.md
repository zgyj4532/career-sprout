# Journal - campus-dev (Part 1)

> AI development session journal
> Started: 2026-10-15

---



## Session 1: Campus phase1 local baseline
<!-- trellis-session: v=2 fp=0dfbc7e6c54c8d48 -->

**Date**: 2026-10-15
**Task**: Campus phase1 local baseline
**Branch**: `feat/campus-phase1-wsl`

### Summary

Implemented loopback campus profile, Chinese entry, and local scripts. Backend tests 405 passed. AI/Clerk/ASR remain blocked. Not committed.

### Git Commits

| Hash | Message |
|------|---------|
| `0f0be2c176b3dd08ba8a574b75a6c9003ce86c61` | chore(release): 1.276.0 [skip ci] |

### Status

[OK] **Completed**


## Session 2: Phase 1.1 stabilize
<!-- trellis-session: v=2 fp=00e08d80ff2a7329 -->

**Date**: 2026-10-15
**Task**: Phase 1.1 stabilize
**Branch**: `feat/campus-phase1-wsl`

### Summary

Fixed template scan timeout, added isolation tests and locatable API errors. AI, voice, and Clerk remain blocked. No commit.

### Git Commits

(No commits - planning session)

### Status

[OK] **Completed**


## Session 3: 职芽 CareerSprout 完整改造与低内存验证
<!-- trellis-session: v=2 fp=c4743e8caab33ddc -->

**Date**: 2026-10-18
**Task**: 职芽 CareerSprout 完整改造与低内存验证
**Branch**: `feat/campus-phase1-wsl`

### Summary

已实施成长档案、岗位、口述简历、明确录音与转写确认、Resend预留、关联日志、授权荐才与品牌彩蛋；GitHub改名完成，本地目录被当前会话锁定。

### Main Changes

- 保留用户修改、上游署名与数据卷；无自动提交或推送。

### Git Commits

(No commits - planning session)

### Testing

- [OK] 后端声明套件428通过，校园专项35通过；前端27个测试文件分批通过，单次全套600秒超时如实记录；前端lint和384MiB校园构建通过。
- [OK] 真实模型/ASR/API/浏览器录音状态/中文PDF/隔离授权ZIP已验证；正式Clerk和真人设备未冒充通过。

### Status

[OK] **Completed**

### Next Steps

- 关闭占用career-pilot目录的当前omp会话，运行E:/github/rename-careersprout.ps1后从新路径验证启动；真实账号、邮件及真机另验。


## Session 4: Existing task continuation and novice workflow safety
<!-- trellis-session: v=2 fp=5f4f903570863a6b -->

**Date**: 2026-10-20
**Task**: Existing task continuation and novice workflow safety
**Branch**: `feat/career-sprout-experience-polish`

### Summary

Completed reachable import, screenshot jobs, resume safety and novice recovery work; actual source/model/API/browser/PDF checks recorded. No new task or commit. Human acceptance remains open.

### Main Changes

- Preserved existing work; corrected directory blocker; populated frontend specs; durable imports and revision/deletion safety.

### Git Commits

(No commits - planning session)

### Testing

- [OK] Campus backend79 passed; latest backend+schema153 passed; frontend61 passed plus final20 focused; campus build and scoped lint passed.
- [OK] Thirty real source files parsed; final captured-response replay30 reviewable with explicit issues, not30perfect resumes; three fresh final format model calls succeeded.
- [OK] Actual isolated API/browser import save retry, private job screenshot return, profile roundtrip, guarded restore, other-resume delete, Chinese PDF and interview context passed; synthetic data cleaned.

### Status

[OK] **Completed**

### Next Steps

- 3-5 novice students, formal Clerk accounts and physical-device acceptance remain; no archive or push.


## Session 5: DeepSeek 迁移、百炼云端 OCR 与 7 场景简历润色升级
<!-- trellis-session: v=2 fp=5cbbc7a946e02046 -->

**Date**: 2026-11-24
**Task**: DeepSeek 迁移、百炼云端 OCR 与 7 场景简历润色升级
**Branch**: `feat/deepseek-ocr-polish-upgrade`

### Summary

完成大模型迁移至 DeepSeek 官方接口、接入零容器内存增量的百炼 qwen3.5-ocr 两阶段图片识别流水线、升级简历 AI 润色 7 大场景并修复历史无版本号简历与默认思考链超时问题（PR #9）。

### Main Changes

- 新增 DeepSeekAdapter（默认关闭思考链并支持 json_object）与 Qwen ASR 解耦路由
- 新增百炼 qwen3.5-ocr 云端两阶段 OCR 适配 2C2G（768m）内存限制
- 简历 AI 润色新增 7 大实用场景与临时粘贴 JD，保留反幻觉逐字核验
- 修复旧版无 revision 简历的版本冲突、PDF 浏览器探测与本地限流问题

### Git Commits

| Hash | Message |
|------|---------|
| `c5a74e5254a57c47093792d82f2d8d9f99b0889e` | feat: 切换大模型至 DeepSeek、接入百炼云端 OCR 并升级 7 场景简历润色 |

### Testing

- [OK] 后端校园单测/集成测试、前端 33 文件 264 用例、data/Resume 真实简历集及本地免登录全链路实测通过

### Status

[OK] **Completed**


## Session 6: 精简超50%废弃上游代码并集成高密度 Builder 单页 A4 技术简历模板
<!-- trellis-session: v=2 fp=5a8e4119cc2809da -->

**Date**: 2026-12-09
**Task**: 精简超50%废弃上游代码并集成高密度 Builder 单页 A4 技术简历模板
**Branch**: `feat/editorial-builder-resume-prune`

### Summary

按档位A物理移除5大停用上游子系统（净削减59.09%纯源码/50.24%全仓受管文本行），同时构建零依赖高密度 Builder 单页 A4 技术简历共享层并双端接入校园版 /resume 与上游模板画廊。

### Main Changes

- 清理 Portfolio/Standalone、Payments/Webhook、Fellowship/Community/Firebase、ProjectVisualizer、ResumeRoast 共 1,326 个废弃文件及入口引用，保留全部可借鉴简历与 AI 求职模块
- 新增 frontend/src/shared/resume-editorial/ 共享排版层（纯前端 SVG QR、完全脱敏林知行范例、防伪造/防 XSS 解析器、960x1357 A4 样式表与同源隐藏 iframe 单页打印隔离器）
- 接入校园版 /resume 模板与范例标签页（支持范例/实时简历切换、脏草稿保护骨架套用、ResizeObserver 缩放与单页 A4 PDF 打印）及上游模板画廊 EditorialBuilder，并同步更新前端规范

### Git Commits

| Hash | Message |
|------|---------|
| `0ef01ae9` | chore: 物理清理废弃作品集、支付与社区等无用模块（削减超50%代码） |
| `8f472441` | feat(resume): 新增高密度 Builder 单页 A4 技术简历模板与校园版范例预览 |

### Testing

- [OK] 前后端 ESLint 0 错误；384MiB 堆上限构建通过且零敏感字符串泄露；Vitest 6/6 套件 91/91 用例全绿；Playwright Chromium 360/390/768/1440 零溢出且隐藏 iframe 导出严格 1 页 A4 PDF

### Status

[OK] **Completed**

### Next Steps

- 推送 feat/editorial-builder-resume-prune 至 fork 远端并向 zgyj4532/career-sprout:main 创建 PR


## Session 7: 扫描版与混合型 PDF 简历离线渲染及百炼 OCR 逐页可恢复识别
<!-- trellis-session: v=2 fp=8eb0de163e2c48e9 -->

**Date**: 2026-12-12
**Task**: 扫描版与混合型 PDF 简历离线渲染及百炼 OCR 逐页可恢复识别
**Branch**: `feat/scanned-pdf-resume-import`

### Summary

跟进 GitHub Issue #1 剩余唯一代码缺口：基于内置无头 Chromium + 离线 pdf.js 实现单份最多 5 页、单页 ≤4MP 的扫描与混合 PDF 沙箱渲染，衔接百炼 qwen3.5-ocr 逐页断点恢复与 DeepSeek 对齐整理，并修复内置 pdf.js 共享 Buffer 偏移报错与解析失败配额释放问题。

### Main Changes

- 新增 backend/src/campus/pdfPageRenderer.js（断网拦截离线渲染、heavyWork 单并发门禁提前释放）及跨平台浏览器路径探测
- 扩展 importLimits.js / importDocument.js / imports.js 支持纯扫描与混合页眉图片 PDF（≤5 页上限、逐页落盘恢复、VISION_UNVERIFIED 核对），修复 pdf.js Uint8Array 归一化与解析失败配额释放
- 同步前端 ImportPanel / ImportConfirm / api.js 文案与错误码指引，并沉淀跨层规范至 verification.md

### Git Commits

| Hash | Message |
|------|---------|
| `aece1323` | feat(import): 支持扫描版与混合型 PDF 简历离线渲染及百炼 OCR 逐页可恢复识别 |

### Testing

- [OK] 后端 scannedPdfImport 4/4 通过，校园回归 131/132 通过（仅 1 项 PR #8 既有差异），前后端 ESLint 0 错误
- [OK] WSL 前端导入安全套件 23/23 通过，384MiB 堆上限构建通过，Chromium 1440px/390px 零溢出，真实扫描 PDF + 百炼 qwen3.5-ocr + DeepSeek 入库全链路实测通过（RSS 186MiB）

### Status

[OK] **Completed**

### Next Steps

- 待 PR 合并后按 11-12-wsl-image-server-release 流程发布新版四镜像至 zgyjserver，并安排真人/真机与生产正式账号闭环验收


## Session 8: Tone UI v12 校园界面重构收口与生产发布准备
<!-- trellis-session: v=2 fp=dd42b765527e0f46 -->

**Date**: 2026-12-21
**Task**: Tone UI v12 校园界面重构收口与生产发布准备
**Branch**: `feat/tone-ui-campus-release-closeout`

### Summary

完成 Tone UI v12.0 校园视觉体系重构与历史 Trellis 任务归档，对齐 campusIsolation 关闭旁路失败关闭断言，并同步镜像发布文档准备生产部署。

### Git Commits

| Hash | Message |
|------|---------|
| `cd93062f` | chore(release): 收口 Tone UI v12 视觉重构、归档历史任务并对齐隔离测试断言 |

### Status

[OK] **Completed**


## Session 9: 后端与前端容器权限硬化、28a83514 生产切流验收及服务器空间清理
<!-- trellis-session: v=2 fp=b87af402e941ad17 -->

**Date**: 2026-12-22
**Task**: 后端与前端容器权限硬化、28a83514 生产切流验收及服务器空间清理
**Branch**: `fix/dockerfile-umask-permissions`

### Summary

修复 umask 077 下前后端校园镜像 0600 权限与 Alpine BusyBox cp -nR 保留资产跳过缺陷，完成五卷静止加密备份及隔离恢复验证并切流上线 28a83514，执行 Kaze 教师端/离开保护实测与 Neon+Claude+OMP GPT 三模型并行盲测，显式清理 zgyjserver 退役镜像与缓存释放 7.16GB 空间。

### Git Commits

| Hash | Message |
|------|---------|
| `49e6cd8e` | fix(deploy): 硬化前后端校园镜像与资产保留脚本在 umask 077 下的非 root 读取权限 |
| `28a83514` | fix(deploy): 修复 Alpine BusyBox cp -nR 在目标目录已存在时跳过静态资产保留的问题 |
| `8ed97ac2` | docs(deploy): 记录 28a83514 生产切流与清理实况并沉淀容器权限及 BusyBox 保留资产规范 |

### Status

[OK] **Completed**


## Session 10: 双账号与教师端全深度验收、扫描版 PDF 生产闭环及 Issue #1 如实结项关闭
<!-- trellis-session: v=2 fp=5f45e00a3aae22f3 -->

**Date**: 2026-12-22
**Task**: 双账号与教师端全深度验收、扫描版 PDF 生产闭环及 Issue #1 如实结项关闭
**Branch**: `main`

### Summary

在 28a83514 生产环境完成 Kaze 双正式账号隔离、教师端班级邀请/辅导互评/AI 定向简历批量 ZIP 导出/退班即时撤回授权全链路实测，补齐零文字层扫描版 PDF 导入（qwen3.5-ocr + VISION_UNVERIFIED）至 2 题正式面试 available-v1 归一化评分反馈及原生 window.confirm（离开保护/简历删除/退班撤回）闭环证据，按诚实验收规范更新并关闭 GitHub Issue #1。

### Main Changes

- 完成教师与学生双正式 Clerk 账号跨账号 404/403 隔离及教师端班级入班授权、师生辅导互评、自动 AI 定向简历、92,578 字节 PK ZIP 导出与退班即时撤回全深度实证归档
- 在线上实测零文字层扫描版 PDF 离线渲染 + 百炼 qwen3.5-ocr + VISION_UNVERIFIED 核对持久化、2 题正式中文面试 available-v1 缺失维度归一化出分及简历删除原生确认框（取消保留 + 确认删除 + 历史面试保留）
- 沉淀真实浏览器原生确认框异步拦截与诚实验收边界规范至 verification.md，如实标注线下新手试用与物理真机为 NOT_RUN 后关闭 GitHub Issue #1

### Git Commits

| Hash | Message |
|------|---------|
| `cd0c5fdf` | docs(acceptance): 补完 Kaze 双账号线上业务闭环、跨账号隔离与教师端匹配实测记录 |
| `75786a1a` | docs(acceptance): 补齐教师端班级入班、辅导互评、批量 ZIP 导出与退班撤回全链路实证 |
| `dda604c1` | docs(acceptance): 补齐线上扫描版 PDF 导入、2 题正式面试反馈与简历删除确认框实证 |

### Testing

- [OK] 线上生产环境（28a83514）双正式账号、教师端全子项、扫描版 PDF 至正式面试出分及三类原生 window.confirm 100% 实测通过

### Status

[OK] **Completed**


## Session 11: 职芽编辑室全站视觉、品牌SVG、定制日历与交互重构
<!-- trellis-session: v=2 fp=81c465456bc44c93 -->

**Date**: 2026-12-22
**Task**: 职芽编辑室全站视觉、品牌SVG、定制日历与交互重构
**Branch**: `feat/botanical-editorial-ui-redesign`

### Summary

重构校园端全站职芽编辑室视觉令牌与层叠样式，重绘标签页SVG图标、嫩芽徽章与页头插画，实现定制日历、拖拽上传区、兴趣交流弹窗与档案保存栏，清理index.html阻塞外链并完成25视图Chrome几何零违规自检

### Git Commits

| Hash | Message |
|------|---------|
| `36fda206` | feat(campus): 重构职芽编辑室全站视觉、品牌SVG、定制日历与弹窗上传交互 |
| `1a6de759` | docs(spec): 沉淀职芽编辑室样式层权重、无障碍分组与定制控件规范 |

### Status

[OK] **Completed**


## Session 12: 五智能体大一大二盲测、全栈傻瓜化防呆体验重构与后端降内存/Gzip日志压缩
<!-- trellis-session: v=2 fp=76f084362b660943 -->

**Date**: 2026-12-23
**Task**: 五智能体大一大二盲测、全栈傻瓜化防呆体验重构与后端降内存/Gzip日志压缩
**Branch**: `feat/novice-blindtest-ux-perf-logs`

### Summary

调用5种跨家族智能体完成大一大二零经验盲测，落地多简历独立新建确认状态机、三段式白话报错、零实习范例、API降内存投影及Gzip日志轮转压缩，并发起 PR #16

### Main Changes

- 五智能体（agy:gemini、agy:claude-opus、omp:gpt、omp:deepseek、omp:grok）独立盲测与共识修复归档
- 确认状态机新增 createNew 独立新建通道与过期账本自愈，新增三段式大白话报错字典 errorGuide.js 与大一大二零实习入门简历模板
- 后端 /api/health 单例连接池化（-74.5%延迟）、?summary=1 轻量投影（首页载荷 -95.2%）、去 N+1 查询与保存台账瘦身
- diagnostics.js 升级缓冲写入与 .gz 自动轮转压缩封顶，新增 npm run logs:triage 排障 CLI 及 Compose 容器日志压缩上限

### Git Commits

| Hash | Message |
|------|---------|
| `3fbd0736` | feat(backend): 升级日志gzip压缩排障、API降内存投影与多简历导入确认状态机 |
| `2f7a69c7` | feat(campus): 基于五智能体大一大二盲测重构全站傻瓜化防呆与三段式白话报错 |
| `17278169` | docs(trellis): 沉淀五智能体盲测报告、性能对比与跨层代码规范 |

### Testing

- [OK] 后端 test:campus 20套件/135项全绿；前端校园单测 37文件/380项全绿；campus-local 384MB生产构建与Chrome 1440px/390px双视口验收通过

### Status

[OK] **Completed**

### Next Steps

- 审阅并合并 PR #16 (zgyj4532/career-sprout#16)，按需在线上更新容器镜像与 compose.yml 日志上限配置
