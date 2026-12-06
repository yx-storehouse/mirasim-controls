# Mira 0.0.875 / 0.0.877（ABI 266）兼容适配说明（补丁 4.8.6）

版本：`4.8.6`（兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.877`，ABI 255 / 257 / 259 / 263 / 265 / 266）

## 本次版本变化与适配要点

1. **Antigravity 路径助手双根目录解析适配（后端 `/boost`）**
   - `0.0.875`–`0.0.877` 中，Antigravity `/boost` 的全部 9 项结构指纹（命令表、`getCommands`、`onNotification`、后台活跃探测、`Oee`/`Sre`、`Bmt`/`Pkt`、`j7r`/`lhs`、子代理读写器与 `Lyi`/`yFi`）均保持不变；Codex 速度、Claude Fast / Ultracode、MiniMax 目录、前端分包与 Powertools 前后端也均保持兼容。
   - 唯一结构变化在 Antigravity `brain` 路径助手函数（`0.0.875` / `0.0.877` 为 `wv`）：原本直接拼接 `path.join(home, ".gemini", "antigravity-cli", "brain", convId, ".system_generated")`，新版改为通过共享根路径解析函数（`0.0.875` 为 `Mps`，`0.0.877` 为 `Ops`）自动在 `.gemini/antigravity-cli` 与 `.gemini/antigravity` 之间选择会话根目录，再拼接 `"brain", convId, ".system_generated"`。
   - [runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs) 扩展 `brainHelper` 识别规则以同时支持旧版直拼与新版双根目录解析，并对新版调用的根路径解析函数执行严格单匹配校验（确认其参数顺序与 `.gemini/antigravity-cli`、`.gemini/antigravity` 解析结构），保持 fail-closed，同时让冷启动与历史加载自动兼容两类根目录。

## 验证记录

- 仓库单元测试：Linux 下 81/81 非 Windows PowerShell 用例全部通过（含新增 [tests/compat-0.0.877.test.cjs](../tests/compat-0.0.877.test.cjs)），完整 Windows 启动器测试由 GitHub Actions Windows CI 验证。
- 真实官方发布包跨版本校验：`0.0.868`（ABI 265）与 `0.0.875` / `0.0.876` / `0.0.877`（ABI 266）的前后端检测、补丁生成及 Node.js 24 CJS/ESM 语法校验全部通过。
- 真实 `Mira-0.0.877-win-x64.exe`（SHA-256 `60dee2739b873bbbe5ee4cac780647a985d27f0f00544c078857d328e01606ce`）、`payload-0.0.877.tgz`（SHA-256 `ca14cb83e4bf94b018d6b1a72187925689e07fbae4aab635a779c45e082e534d`）与 `payload-0.0.875.tgz`（SHA-256 `b9e265f287f4d6429f8b06c16b8e928d6eb6fa729192c3c5a69e4339fe4455c9`）隔离全流程验证：
  - 安装目录正确识别 `bundled:0.0.877`（ABI 266）；
  - 真实 `Mira.exe` Electron 熔丝检查通过（`embeddedAsarIntegrityValidation: false`）；
  - `server-main.cjs`（CommonJS）与修补后的 `triage-live-board-COWJDjau.js` / `triage-pending-DtZyYTAC.js`（ESM）均通过 Node.js 24 语法校验；
  - 重打包 `app.asar`（458 项）与 `dist/renderer/integrity.json`（450 项 size + SHA-256）双层完整性校验全部通过；
  - 在隔离 `HOME` 下实际启动修补后的真实 `0.0.877` `server-main.cjs` 并通过真实 WebSocket 端到端实测 `getCommands`（含 `/boost` 等 8 项内置命令）、`getCatalog` / `setAgentDefaults`（Codex 速度、Claude Fast / Ultracode、MiniMax 无泄漏）、冷启动 `loadSubAgentTrail` / `loadSubAgentReport` / `loadToolDetail`（同时验证 `.gemini/antigravity-cli` 与 `.gemini/antigravity` 双根目录）以及 `powertoolsRpc` 全部通过；
  - 重复运行 `install` 正确返回 `already-installed`；
  - 安装版（`0.0.877`）与缓存版（`0.0.875` / `0.0.877`）`restore` 均逐字节恢复原始文件（SHA-256 完全一致）。
