# Mira 0.0.919（ABI 328）适配说明（补丁 4.8.15）

版本：`4.8.15`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.14` 的旧版本无需重复覆盖，升级到 `0.0.919` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.919`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314 / 317 / 328）

## 结构变化与适配明细

Codex 速度（`compat.cjs`）、Powertools 遥测前后端（`powertools-backend.cjs` / `powertools-frontend.cjs`）、Claude `TRUSTED_FAST` 6 项校验、Claude BYOK 主函数 `p2i`、头部替换 `ddu` 与丢弃头集合 `NIr` 均原生兼容；其余 4 处结构更新按严格 fail-closed 核验后适配：

1. **Claude Ultracode 新版 `--settings {"ultracode":true}` 插件机制与设置/目录扩展（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)、[runtime/claude-controls-backend.cjs](../runtime/claude-controls-backend.cjs)）**
   - `0.0.919` 移除了旧版 `CLAUDE_WORKFLOW=1`，将 `mirasim-claude-workflow` 插件（`fjo`，指纹 `4319b47f...`）改为同步返回 `--settings '{"ultracode":true}'`。
   - 补丁同步适配 `sync-settings` 插件模式：将 `fastMode` 与 `ultracode: true` 合并为单个 `--settings` JSON 对象，独立开启 Ultracode 时保留所选推理强度（`--effort ultracode` + `CLAUDE_CODE_EFFORT_LEVEL`），不注入已废弃的 `CLAUDE_WORKFLOW`；`< 0.0.919` 仍保持原有 `async-env` 行为不变。
   - `setter`（`nNr`，指纹 `aadddeeb...`）：新增 Codex `platformLargeWindow` 与 Antigravity `antigravityOrchestrator` 校验持久化（移除两项后与 `0.0.907` 指纹 `6357debb...` 完全一致）。
   - `defaults`（`jmt`，指纹 `9158c96c...`）与 `catalog`（`coo`，指纹 `a8da43fd...`，增加可选第 4 参数路由提示）：透传 `modelsRead`、`platformLargeWindow`、`antigravityOrchestrator`。

2. **Claude Sealed 代理 `holder` 权限作用域（[runtime/claude-controls-backend.cjs](../runtime/claude-controls-backend.cjs)）**
   - `sealed`（`Mhu`，`8a24feac...`）、`direct`（`dqi`，`3f981c47...`）、`register`（`lqi`，`006f103a...`）、`proxyForward`（`hqi`，`6f0bd24e...`）：新增可选 `holder` 成员访问范围参数；Claude BYOK 认证修复与代理头部替换逻辑零变化。

3. **Antigravity `/boost` 通知分发与 BYOK Responses 桥接（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `agyNotification`（`onNotification`，指纹 `52d82d9b...`）：新增 `retryWatch.noteProgress()`、`spoke` 标记与 `steers.roundFailed`。
   - `agyByokGateway`（`x2i`，指纹 `6cac20fe...`）：新增 Responses 桥接路由；补丁同步对 `openai` / `genai` / `responses` 三条通道置顶选中模型（保留 `max_completion_tokens = 65535`），并在直连或本地桥接模式下将 `127.0.0.1,localhost` 并入 `NO_PROXY`。

4. **前端去重目录 reducer（[runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs)）**
   - `deduplicatedCatalog`（指纹 `862d35c7...`）：新增保留 `modelsRead`、`antigravityOrchestrator` 与 `antigravityOrchestratorChoices`。

## 验证记录

- 核验官方 Windows 安装包 `Mira-0.0.919-win-x64.exe` 与热更新包 `payload-0.0.919.tgz` 的 `server-main.cjs` 逐字节一致，`app.asar` 版本为 `0.0.919`（ABI `328`），`Mira.exe` Electron Fuse 为 `embeddedAsarIntegrityValidation: false`。
- 真实 `0.0.919` 全量前后端补丁生成、CommonJS / ESM `--check`，以及修补后 `fjo()` 插件 VM 行为测试（双开关合并 `--settings`、保留推理强度、不发 `CLAUDE_WORKFLOW`、回退 `ultra`、空开关返回 `null`）均通过。
- 隔离环境完成 `bundled:0.0.919` 安装 → 重复安装幂等跳过 → 原生 `0.0.919` `Mira.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar` → SHA-256 逐字节原样恢复，以及 `cache:0.0.919` 安装/跳过/恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.919.test.cjs](../tests/compat-0.0.919.test.cjs)。
