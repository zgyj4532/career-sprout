/**
 * Fully anonymized Campus Full-Stack & AI Builder showcase resume model,
 * 6-layer editorial writing guide, and one-click Markdown skeleton.
 *
 * Privacy invariant: Contains ZERO personal emails, real developer handles,
 * or private client/organization project identifiers.
 */

export const EDITORIAL_WRITING_GUIDE = [
  {
    layer: '第一层 · 三栏复合名片',
    rule: '姓名旁放「技术标识胶囊 + 城市/到岗胶囊」，用 A · B · C 三段式定位语点出跨界稀缺性，右侧附可验证的开源主页二维码。',
  },
  {
    layer: '第二层 · 3 句定位摘要框',
    rule: '① 一句话定义全栈/领域身份 → ② 用行内 `code` 锚定最具含金量的代表工程 → ③ 给出端到端交付的真实量化结果。',
  },
  {
    layer: '第三层 · 四宫格核心战绩条',
    rule: '将整页最硬的 4 组数字（PR 合入率、性能缩减比例、测试覆盖、准确率）前置，用「主数字 + 一行口径说明」3 秒抓住面试官视线。',
  },
  {
    layer: '第四层 · 中英双语左竖线分栏',
    rule: '左侧深蓝竖条配中文模块名，右侧大写宽字距英文副标题，视觉分区清晰克制。',
  },
  {
    layer: '第五层 · 单行条目头 + 黄金四要素句式',
    rule: '条目头严格单行（项目名 | 技术本质 + 语义胶囊 + 等宽日期）；每条正文遵循「· 四字加粗锚点：动作 + `真实类名/协议` + 边界治理 + 加粗量化证据」。',
  },
  {
    layer: '第六层 · 方法论总括 + 2×2 技术栈矩阵',
    rule: '先用 1~2 条总结工程方法论或开源贡献，再以虚线分隔出 2×2 四象限技术栈，比纵向堆砌节省一半篇幅。',
  },
]

export const EDITORIAL_SHOWCASE_MODEL = {
  header: {
    name: '林知行',
    handle: 'linzhixing-dev',
    badge: 'UTC+8 · 可实习 / 杭州·上海',
    tagline: 'AI 智能体全栈工程 · 跨语言微服务 (Rust / Python / TS / Java) · 端侧嵌入式系统 (ESP32)',
    metaLines: [
      [
        { label: 'GitHub', value: 'github.com/campus-builder', href: 'https://github.com/example-campus-builder', mono: true },
        { label: 'Email', value: 'linzhixing@campus.edu.cn', href: 'mailto:linzhixing@campus.edu.cn', mono: true },
        { label: '专业', value: '计算机科学 · 2027 届', mono: false },
      ],
      [
        { label: '代表工程', value: 'agent-hub (180★) · campus-workbench · polyglot-doc-audit', mono: true },
      ],
    ],
    avatarInitials: '知行',
    qr: {
      url: 'https://github.com/example-campus-builder',
      title: '开源工程作品集',
      subtitle: '120+ PRs · 26 仓库',
      label: 'github.com/example',
    },
  },
  summary:
    '兼具 **AI 智能体系统工程**、**高可靠跨语言后端交付**与**端侧嵌入式软硬协同**的高校全栈 Builder。在校期间跨 **26 个工程仓库**累计合入 **120+ 项 PR（合入率 92%）**；核心参与开源多工具智能体运行时 `agent-hub`（**180★**）跨平台会话恢复；独立架构 **2C2G 低内存**校园 AI 职业辅导工作台、四语言 `gRPC` 文档审查引擎及空频域融合 `ONNX` 图像推理服务。',
  metrics: [
    { value: '120+ PRs', desc: '92% 生产合入率 · 跨 26 个仓库', tone: 'blue' },
    { value: '480+ 项单测', desc: '前后端契约与隔离回归全绿', tone: 'teal' },
    { value: '180★ & 4 语言', desc: '开源核心贡献 · Rust / Py / TS', tone: 'amber' },
    { value: '-38.5% & 93.1%', desc: '首屏包体缩减 · 空频视觉鉴别率', tone: 'dark' },
  ],
  sections: [
    {
      id: 'projects',
      title: 'AI 智能体与核心系统工程',
      enTitle: 'AI AGENTS & CORE ENGINEERING SYSTEMS',
      entries: [
        {
          title: 'AgentHub Desktop & EdgeKey',
          subtitle: '跨工具 AI 会话桌面端与端侧快捷硬件',
          pills: [
            { text: '核心贡献 · 180★', tone: 'blue' },
            { text: '240 单测 · P1 电路勘误', tone: 'teal' },
          ],
          date: '2026.06 – 至今',
          bullets: [
            '**跨平台桌面运行时 (Rust + Tauri)：**设计并合入 Windows 工作区状态迁移、ACL 权限清理及受管 Observer 钩子 `30s` 超时围栏；实现 `win32` 下 `64KB` 上限的 CLI `.cmd` 包装器安全解析与 `node.exe` 运行时寻址，消除多终端会话恢复阻塞。',
            '**端侧固件与硬件定型 (ESP-IDF 5.5)：**接入 OLED 睡眠/语音/BLE 状态机显示与 FreeRTOS 任务栈水位诊断（通过 **240 项 Ceedling** 自动化测试）；输出双圆板 BOM 与 Three.js 三维爆炸图，修正锂电保护与 `1.8V` I²S 电平转换 **2 处 P1 封装引脚缺陷**。',
          ],
        },
        {
          title: 'CampusSprout 职业成长工作台',
          subtitle: '面向高校的低内存 AI 简历与语音面试系统',
          pills: [
            { text: '独立全栈 · 12 PR 合入', tone: 'blue' },
            { text: '首屏 JS -38.5% · 480 项测试', tone: 'amber' },
          ],
          date: '2026.09 – 2026.11',
          bullets: [
            '**低内存模型路由与反幻觉润色：**面向 **2C2G（768MB 容器限制）**构建分级模型适配器（低延迟主调 + 事实核验回退，默认关闭思考链并锁定原生 `json_object`），接入零容器内存增量的云端两阶段 OCR 与 7 场景逐字核验简历润色。',
            '**首屏拆包优化与可恢复保存：**实施模块顶层 `React.lazy` 按需拆包与动态效果降级，**首页初始 JS 缩减 38.5%**（`625KB → 384KB`）；实现带 `operationId` 租约的幂等保存恢复与乐观锁 `revision` 防冲突，通过 **480+ 项**前后端自动化测试。',
          ],
        },
        {
          title: 'StoryCompanion 陪伴式创作智能体',
          subtitle: 'Web 书房与企业 IM 长连接双端协同系统',
          pills: [
            { text: '主力研发 · 18 PRs', tone: 'blue' },
            { text: '三平面记忆 · Serializable 事务', tone: 'teal' },
          ],
          date: '2026.07 – 2026.11',
          bullets: [
            '**三平面记忆隔离与事务定稿：**在对话服务中切分 `user_statements` / `persona_state` / `story_facts` 三平面硬隔离与人称映射契约，根治长轮次指代混淆；基于 PostgreSQL `Serializable` 事务与 `pg_advisory_xact_lock` 实现幂等主线定稿及 `SIGTERM` 租约优雅释放。',
          ],
        },
        {
          title: 'Polyglot-Auditor 多引擎文档审查平台',
          subtitle: '跨语言四服务 gRPC 智能格式与文献核验系统',
          pills: [
            { text: '核心架构 · Rust + Drools + Py + Go', tone: 'blue' },
          ],
          date: '2026.02 – 2026.05',
          bullets: [
            '**四语言 gRPC 微服务编排：**以 `gRPC` 贯通 **Rust**（`DocxParser` 内存映射解析与排版树批注回写）→ **Java**（`Drools 8` 规则热加载）→ **Python**（FastAPI + `ChromaDB` 本地向量召回 + 大模型语义核验）→ **Go** 网关编排及 Docker Compose 健康检查链路。',
          ],
        },
        {
          title: 'FreqScreen-Detector 图像来源鉴别服务',
          subtitle: '空频域融合图像三分类与 ONNX 推理容器',
          pills: [
            { text: '独立研发 · LwF 蒸馏 · 93.1% 准确率', tone: 'teal' },
          ],
          date: '2026.04 – 2026.08',
          bullets: [
            '**EfficientNet-B0 + FFT + Haar-DWT 三分类：**融合空间外观与频域摩尔纹特征鉴别自然照片、截图与拍屏；建立 SHA-256 去重管线与冻结评测指纹，通过生产权重热启动 + **LwF 知识蒸馏**双种子实验达 **93.1% 测试准确率**，交付 FastAPI + `ONNX Runtime` 推理镜像。',
          ],
        },
      ],
    },
    {
      id: 'experience',
      title: '团队工程实习与校园技术生态经历',
      enTitle: 'INTERNSHIP, DELIVERY & CAMPUS LEADERSHIP',
      entries: [
        {
          title: '星云数智科技 (实习)',
          subtitle: '后端与全栈研发实习生 · 交易台账与多端交付',
          pills: [
            { text: '36 项生产 PR 合入 · 120 项契约测试', tone: 'teal' },
          ],
          date: '2026.01 – 2026.08',
          bullets: [
            '**高精度权益台账与支付闭环：**负责 `DECIMAL(20,8)` 净值与 4 位金额双口径台账迁移、行锁幂等日/月结批处理及整单退货积分回滚；落地 `120s` 窗口下单兼容幂等键与商户收款码事务后异步回填，**120 项前后端契约回归测试**全部通过。',
            '**品牌官网重构与多端验收：**基于 React + TypeScript + Vite 重构企业官网，完成双档 WebP 图像压缩（体积 **-85%**）与 Docker 网关一键回滚脚本，覆盖 `320px–1440px` 全视口零溢出自动化验收。',
          ],
        },
        {
          title: '高校开源与 AI 工程社团',
          subtitle: '技术负责人 · 课程工作坊与端侧硬件实训',
          pills: [
            { text: '主讲 6 场工作坊 · 离线交互课件', tone: 'blue' },
          ],
          date: '2025.09 – 2026.06',
          bullets: [
            '**实战课件研发与代码评审：**设计并主讲 Prompt 工程、契约驱动开发与嵌入式 `ESP32-S3` 双 OTA 固件实训课程，产出可离线单文件播放的交互式 HTML 课件，带领社团成员完成 **30+ 项**开源仓库 Issue 修复与 PR 合入。',
          ],
        },
      ],
    },
    {
      id: 'stack',
      title: '工程方法论、软硬协同与核心技术栈',
      enTitle: 'ENGINEERING METHODOLOGY, EDUCATION & CORE STACK',
      bullets: [
        '**契约驱动与可验证交付：**日常研发坚持「需求边界先行 → 架构契约文档 → 隔离故障注入单测 → 真实浏览器与回滚脚本验收」闭环，在台账精度迁移、多角色 RBAC 鉴权与低内存容器部署中保持零线上数据事故。',
        '**教育背景与基础素养：**计算机科学与技术本科（2023.09 – 2027.06），扎实掌握数据结构与算法、操作系统、计算机网络与数据库事务隔离机制；具备流畅的英文技术文档撰写与开源社区协作能力（CET-6）。',
      ],
      stackGrid: [
        {
          label: '后端与跨语言系统',
          items: 'Python (FastAPI / PyTorch / ONNX)、Rust (Tauri / Tokio / gRPC)、Node.js (Express)、Java (Spring Boot / Drools)、PostgreSQL / MySQL / MongoDB / Redis',
        },
        {
          label: '前端与多端交互',
          items: 'TypeScript、React 19、Vue 3、Vite、微信小程序 + 云函数、Three.js / Draco 3D、响应式与离线单文件交互引擎',
        },
        {
          label: 'AI 智能体与视觉算法',
          items: 'LLM 分级路由 (DeepSeek / Qwen)、多平面记忆隔离、ChromaDB 本地 RAG、云端 OCR 流水线、EfficientNet + FFT/DWT + LwF 蒸馏',
        },
        {
          label: '端侧硬件与工程效能',
          items: 'ESP32-S3 / C3 (ESP-IDF 5.5 / FreeRTOS / BLE / I²S / DMA)、原理图引脚审校与 BOM 定型、Windows ConPTY TUI、Docker / Nginx / GitHub Actions',
        },
      ],
    },
  ],
}

export const EDITORIAL_MARKDOWN_SKELETON = `# 你的姓名 | github-id | UTC+8 · 可实习 / 目标城市
一句话三段式定位（例：AI 应用与全栈工程 · 高可靠后端架构 (Python / Node.js) · 开源工具链）
- 联系：GitHub: github.com/your-id | Email: you@campus.edu.cn | 院校：XX大学 · 专业 · 202X届
- 代表工程：repo-one (★Star数) · repo-two · repo-three
- 二维码：https://github.com/your-id | 开源作品集 | 代表项目与代码

> 兼具 **核心方向A**、**核心方向B** 与 **工程落地能力** 的开发者。围绕代表项目 \`repo-name\` 解决过什么核心技术问题，累计交付 **关键量化成果**（只写有据可查的真实经历与指标）。

- [指标] 核心数字1 | 一句话口径说明 | blue
- [指标] 核心数字2 | 一句话口径说明 | teal
- [指标] 核心数字3 | 一句话口径说明 | amber
- [指标] 核心数字4 | 一句话口径说明 | dark

## 核心项目与系统工程 | CORE PROJECTS & ENGINEERING SYSTEMS

### 项目名称一 | 一句话技术本质定义 | [blue:你的角色 · 核心标签] [teal:测试数或关键指标] | 2026.06 – 至今
- **架构设计与核心机制：**采用 \`关键模块/协议/算法\` 解决具体瓶颈问题，补充边界条件处理，达成 **真实量化结果**。
- **性能优化与工程验证：**围绕具体负载或资源限制实施优化，前后对比 **优化前 → 优化后**，并通过 **N 项**测试或线上验证。

### 项目名称二 | 一句话技术本质定义 | [blue:独立开发 · 全栈交付] [amber:性能或业务突破] | 2026.02 – 2026.05
- **端到端交付闭环：**说明你独立负责的模块边界、使用的 \`核心技术组件\` 以及最终可验证的交付产物。

## 实习、科研与校园经历 | EXPERIENCE & CAMPUS LEADERSHIP

### 公司/实验室/社团名称 | 岗位或角色名称 | [teal:关键交付成果标签] | 2025.09 – 2026.01
- **核心职责与产出：**聚焦你实际解决的工程/业务问题，用 \`技术名词\` 和 **真实数字** 替代空泛形容词。

## 教育背景、工程素养与核心技术栈 | EDUCATION, METHODOLOGY & CORE STACK

- **教育背景：**XX大学 · 专业名称 · 本科/硕士（2023.09 – 2027.06），主修课程或真实获奖情况。
- **工程实践：**你的测试习惯、代码审查、文档沉淀或开源协作方式。
- [技术栈] 后端与数据：Python / Node.js / Java、MySQL / PostgreSQL / Redis
- [技术栈] 前端与多端：TypeScript、React / Vue、Vite、响应式与可访问性设计
- [技术栈] AI 与算法应用：大模型接口工程、Prompt 与结构化输出校验、RAG / OCR 流水线
- [技术栈] 工程化与工具：Git / GitHub Actions CI、Docker、Linux / WSL 调试与自动化测试
`
