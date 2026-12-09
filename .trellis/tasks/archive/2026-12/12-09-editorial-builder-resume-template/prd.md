# 无用代码大规模清理（≥50%）与高密度 Builder 简历模板集成（父任务总纲）

## Goal

围绕「轻量化代码库 + 标杆级简历体验」完成两项独立可验证的工程交付：
1. **按档位 A 物理清理无用/休眠代码（削减全仓代码 ≥ 50%）**：移除与职芽校园版无关且无借鉴价值的废弃子系统（作品集、支付、社区/Fellowship、Roast、ProjectVisualizer），同时**完整保留**上游可借鉴的简历模板画廊、简历构建器、AI 润色、面试与职业规划模块。
2. **落地高密度「Editorial Builder」单页 A4 技术简历模板**：在清理后的干净基线上，为职芽校园版 `/resume` 提供「完全脱敏标杆样板 + 六层句式拆解 → 一键套用写作骨架 → 当前简历实时渲染预览 → 浏览器隔离打印单页 A4 PDF」闭环，并同步注册至保留的上游 `ResumeTemplates` 画廊。

## Child Task Map & Execution Ordering

| 顺序 | 子任务目录 | 核心交付物 | 依赖与启动规则 |
|:---:|---|---|---|
| 1 | `12-09-prune-unused-upstream-code` | 物理删除档位 A 废弃模块（削减纯源码 ~59% / 全仓受跟踪文本 ≥ 50%），清理注册表悬空引用并通过双端测试与构建 | **首个启动实施的子任务**（无前置依赖） |
| 2 | `12-09-editorial-resume-template-showcase` | 落地零依赖 `EditorialBuilder` 六层单页 A4 模板、校园版 `/resume` 展示/骨架套用/实时预览/隔离打印及上游画廊注册 | **必须在子任务 1 完成验证后再启动**（写在子任务 2 的 `prd.md` / `implement.md` 前置条件中） |

> 父任务本身仅承载总需求集、子任务映射、跨子任务验收标准与最终集成复核，不直接作为 `task.py start` 实施目标。

## Confirmed Key Decisions

- **清理档位（档位 A）**：遵循 `.trellis/spec/project/campus-phase1/scope.md`（“不开发支付、作品集、社区”），物理删除 `Portfolio` 全套子系统、`Payments / Webhook`、`Fellowship / Community`、`ProjectVisualizer` 与 `ResumeRoast`（合计约 `1,315` 个受跟踪文件、`~19.8 万行`纯源码 / `~20.06 万行`受跟踪总文本，分别占原基线的 **59.1%** 与 **50.2%**）；保留上游 `ResumeTemplates`、`ResumeBuilder`、`OrderedSections`、`Enhance`、`SkillGap`、`CoverLetter`、`InterviewPrep`、`RepoAnalyzer` 等可借鉴模块。
- **简历模板交互深度（方案 A）**：校园版 `/resume` 新增 `模板与范例` 视图（展示脱敏样板、套用骨架、实时预览当前简历、同源隐藏 `<iframe>` 单页 A4 打印导出，零后端 `768MB` 内存增量），同步注册至保留的上游 `resumeTemplates.js` 与 `ORDER_AWARE_TEMPLATE_IDS`。
- **隐私脱敏口径（选项 1）**：内置范例使用完全脱敏的虚构大学生全栈 Builder 角色（`林知行 · linzhixing-dev`）；工作区根目录个人文件 `resume-zgyj4532.html` 仅保留在本地，不纳入 Git 提交。

## Out of Scope

- 不删除 `scope.md` 保护的共享上传/解析/导出、Clerk 鉴权、Mongo/Redis 连接、安全中间件、`LICENSE` 及校园/共享回归单测。
- 不删除上游仍具借鉴价值的简历、求职、面试与 AI 辅助模块。
- 不改造后端 `pdfGenerator.js` 的 `sanitizeResumeHtml` 安全剥离契约或 MongoDB `Resume` Schema。

## Cross-Child Acceptance Criteria

- [ ] **XC1（代码削减达标）**：子任务 1+2 全部完成后，相对初始基线（纯源码 `335,583` 行 / 全仓受跟踪文本 `399,345` 行），净削减代码行数稳定 **≥ 50%**（纯源码净削减 ≥ 55%，受跟踪总文本净削减 ≥ 50%）。
- [ ] **XC2（校园版零回归与构建隔离）**：校园版后端 `test:campus`、共享测试、前端校园 Vitest、ESLint 以及 `384MiB` 内存限制构建全部通过，且校园产物不混入上游 `ResumeContext` / `dummy_resume.json`。
- [ ] **XC3（保留上游模块健康）**：移除废弃模块后，保留的上游 `App.jsx`、`backend/src/index.js`、`ResumeTemplates` 画廊无悬空引用，上游保留单测与 Lint 正常通过。
- [ ] **XC4（高密度简历模板闭环）**：校园版 `/resume` 的 `模板与范例` 页签满足未保存草稿保护、脱敏六层标杆展示、骨架套用确认、诚实实时预览、`360px–1440px` 无横向溢出，且隔离打印导出的标杆简历 A4 PDF 严格为 `1` 页；同时 `EditorialBuilder` 在保留的 `ResumeTemplates` 画廊中正常加载并支持 `sectionOrder` 重排。
- [ ] **XC5（隐私红线）**：提交记录与构建产物中不含个人真实邮箱、私有甲方仓库信息及本地文件 `resume-zgyj4532.html`。
