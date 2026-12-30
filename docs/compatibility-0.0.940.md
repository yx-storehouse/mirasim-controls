# Mira 0.0.940（ABI 377）适配说明（补丁 4.8.18）

版本：`4.8.18`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.17` 的旧版本无需重复覆盖，升级到 `0.0.940` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.940`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314 / 317 / 328 / 351 / 363 / 377）

## 结构变化与适配明细

`0.0.940` 同时为官方 `latestVersion` 与 `stableVersion`（ABI `377`）。Codex 速度（`compat.cjs`）、Claude Sealed BYOK / `hop` 代理与 runner（`claude-controls-backend.cjs`）、Powertools 前后端、前端分片注入（`nav-history-keys-BmXxKK4M.js` + `triage-view-hint-Cuwv5sDy.js`），以及 Antigravity 异步刷新 SQLite WAL 缓存（`shared-async`）、BYOK 32 槽位置顶（`xJi`，`6cac20fe...`）均原生兼容；仅 2 个后端模块发生结构更新并按严格 fail-closed 核验后适配：

1. **移除 Codex `platformLargeWindow` 字段（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)）**
   - `setter`（`Xjr`，指纹 `800a3d2b...`）、`defaults`（`Evt`，指纹 `6eda8922...`）、`catalog`（`rko`，指纹 `0694f5f5...`）：逐字节比对确认分别等于 `0.0.937` 移除 `platformLargeWindow` 分支后的结果；`plugin`（`QZo`）保持 `4319b47f...` 不变。

2. **Antigravity 叙述重置过滤与子代理 `refused` 状态（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `agyNotification`（指纹 `2e4ccf57...`）：仅在 `tool_call` 叙述文本发送前增加了 `rit(name, input)` 过滤判断，与 `onWire` / `available_commands_update` / 子代理追踪完全正交。
   - `agySubagentFold`（`Yge`，指纹 `ce182af1...`）与 `agySubagentWatch`（`hKt`，指纹 `72c8321c...`）：`0.0.940` 新增 `refused` 标志跟踪 `GENERIC` 步骤的 `CANCELED` 或匹配权限拒绝正则的 `ERROR`，并在结算时标记为 `"failed"` 而非 `"done"`；补丁按可选 `oi.refusedRe` 完整保留该语义，同时保持旧版本生成结果不变。

## 验证记录

- 核验官方 `payload-0.0.940.tgz`（SHA-256 `3035e3cba908451ee55a468e519923dd0385be3d16bfad6e8b4da49693052865`）与本机已安装 Windows 版 `server-main.cjs` 逐字节一致（SHA-256 `3602cb0c7be66cd623cdaeeb71bd423da121885d4166295bdfee2dad213e6bfc`，20,761,908 B），`app.asar` 版本为 `0.0.940`（ABI `377`），`Mira.exe` Electron Fuse 为 `embeddedAsarIntegrityValidation: false`。
- 真实 `0.0.940` 全量前后端补丁生成与 CommonJS / ESM `--check` 通过（后端 25 处改动，前端 `nav-history-keys-BmXxKK4M.js` 与 `triage-view-hint-Cuwv5sDy.js`），并在隔离 VM 中实测修补后 `Yge`/`hKt` 收到权限拒绝错误时准确结算 `status === "failed"`。
- 隔离环境完成 `bundled:0.0.940` 安装 → 重复跳过（`already-installed`）→ 原生 `0.0.940` `Mira.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar` → SHA-256 逐字节原样恢复，以及 `cache:0.0.940` 安装 / 跳过 / 恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.940.test.cjs](../tests/compat-0.0.940.test.cjs)。
