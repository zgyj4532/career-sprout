# Neon + Claude + OMP GPT 三模型并行线上盲测交叉汇总报告

**线上版本**：`28a8351404747b591d03ce6d046a2a06e5e94320`（`https://crayzamb.cloud/career-sprout`）  
**执行时间**：2026-12-22 03:30 ~ 03:41 (UTC+8)

---

## 1. 三通道执行概况与总体裁定

| 通道 | 模型 / 运行载体 | 实测覆盖维度 | P0（本次发布阻断/致命故障） | 本次发布放行结论 |
|---|---|---|---|---|
| **Neon 通道** | `Gemini Neon (High)` (`8badfff2`) + 无头 Chromium Playwright | 8 条路由 × `1440/768/390/360px` 四视口渲染溢出/破图/异常、全量 24 个静态 JS/CSS chunk 与缺失 chunk 404 保护、Tone UI v12 CSS 令牌、`speed.png` | **0** | **通过（零部署回归）** |
| **Claude 通道** | `Gemini Carbon (High)` (`bc27fd39`) + 白盒源码契约交叉核验 | 线上 9 项 GET 路由/资源/API 实测、`DEV_BYPASS_AUTH` 四重熔断、Clerk 验签与无伪造头信任、容器私网与 Secrets 隔离、历史路由白盒安全审计 | **0** | **通过（零部署回归，检出既有代码后续加固项）** |
| **OMP GPT 通道** | `omp -p --model gpt` (`task-309`) + `curl`/`jq` | 308 跳转、SPA 深链逐字节等价、PNG 二进制签名、`--tone-` 令牌与 Google Fonts/Razorpay 零残留、`/api/health` 200 与未登录 `/api/user-profiles/me` & `/api/campus/me` 401 + `X-Request-ID` | **0** | **PASS WITH MINOR ISSUES（P0: 0, P1: 0，非阻塞放行）** |

---

## 2. 三方交叉命中结论与源码真相复核（消除假阳性）

按 `.trellis/spec/guides/index.md` AI 交叉评审复核规范，对三方报告中的高频发现逐一对照仓库源码与宿主机配置核实：

1. **核心切流修复项 100% 验证通过（三方一致确认）**：
   - `backend` 容器启动权限故障彻底消除，`/api/health` 正常返回 `200 {"status":"OK"}`；未登录访问 `/api/user-profiles/me` 与 `/api/campus/me` 严格返回 `401` JSON 信封且 `X-Request-ID` 头与响应体 `requestId` 一致，`DEV_BYPASS_AUTH` 零泄漏。
   - `frontend` `umask 077` 权限缺陷与 BusyBox `cp -nR` 保留资产缺陷均已修复：`/career-sprout/speed.png` 返回 `200 image/png`（PNG 魔数校验正确），当前版全部 24 个哈希 JS/CSS chunk 与 `2ebd263b` 旧版保留哈希 JS/CSS 全部返回 `200` 且 MIME 正确；缺失 `/assets/nonexistent-*.js` 正确返回 `404`（不回退为 SPA HTML）。
   - Tone UI v12 视觉重构在 `1440px / 768px / 390px / 360px` 全 8 条路由下 `overflowX = 0`、零破图、零 `pageerror`，`--tone-bg: #f7f7f5` 与 `--tone-accent: #1a7e64` 生效，且零 Google Fonts / Razorpay 外链请求。

2. **三方共同发现的宿主机配置与性能优化项（非本次镜像回归，归入后续迭代 Backlog）**：
   - **宿主机外层 Nginx 追加 `Cache-Control: no-cache` + 未开 JS/CSS gzip（OMP GPT P2-01 / Neon P1-1 & P2-1 / Claude P1-3）**：容器内 `nginx.conf` 已正确下发 `public, max-age=31536000, immutable`，但宿主机 TLS 反代层统一追加了 `Cache-Control: no-cache`（因本任务明确约定**不修改宿主机 `/etc/nginx/sites-available/crayzamb.cloud`**，保持宿主机零改动，留作后续宿主机 Nginx 专项优化）；同理 `speed.png`（1.36 MiB，既有历史文件）后续可单独压缩为轻量 favicon。
   - **测试末段出现 `429 RATE_LIMITED` 的真相核实**：Neon 无头浏览器遍历 8 条路由 × 4 视口（共 33 次页面导航，每次未登录挂载触发数条 `/api/campus/*` 请求）叠加 Kaze 交互验收，在 15 分钟内从本机同一出口公网 IP 累计发出了满 300 次 `/api/` 请求，从而触发了 `campusServer.js:73` 的 `300次/15分钟` IP 限流器（证明真实客户端 IP 限流生效，且前端优雅降级提示「操作较频繁，请稍后重试。」无崩溃）。Claude 与 Neon 建议后续将 `/api/health` 移至 `rateLimit` 之前，属合理的后续代码优化项。
   - **Neon 标记的侧边栏文案 `已检测到 Clerk 公钥。本地开发身份不会覆盖正式登录。`（设计意图复核）**：经核查 `frontend/src/campus/__tests__/auth.test.jsx`，该文案为 `10-18-identity-diagnostics` / `10-26-clerk-auth-integration` 明确要求并写入单元测试断言的身份诊断提示，并非意外泄露的调试代码（属既有产品设计，后续若需精简需同步调整产品规范与单测）。
   - **Claude 白盒审查发现的既有后端纵深加固建议**：`campusServer.js` 停用旧版子路由拦截时的路径大小写/尾斜杠规范化（如已登录态 `/api/interview/parse-jd/`）及 `/api/resumes/from-text` 补充 `aiRateLimiter`，均为历史既有代码（非本次 Dockerfile 变更引入），已完整记录供下一轮后端安全加固任务单列跟进。
