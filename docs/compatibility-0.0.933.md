# Mira 0.0.931 / 0.0.933（ABI 351）适配说明（补丁 4.8.16）

版本：`4.8.16`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.15` 的旧版本无需重复覆盖，升级到 `0.0.931` 或 `0.0.933` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.933`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314 / 317 / 328 / 351）

## 结构变化与适配明细

`0.0.931`（稳定版）与 `0.0.933`（最新版）共用 ABI `351` 且全部受控结构指纹完全一致。Claude Native BYOK 与 Sealed 代理（`claude-controls-backend.cjs`，17 项）、Powertools 前后端（`powertools-backend.cjs` / `powertools-frontend.cjs`）及 Antigravity BYOK 32 槽位置顶（`B8i`，`6cac20fe...`）、`onNotification`、`readSubAgentTrail` 均原生兼容；其余 4 处结构更新按严格 fail-closed 核验后适配：

1. **Codex 单轮速度映射（[runtime/compat.cjs](../runtime/compat.cjs)）**
   - `codexTurnTier`（`0.0.931` `d2r` / `0.0.933` `y2r`，指纹 `25f92871...`）：新增显式 `relay` 参数（第 4 参，默认 `false`）及 `"follow"` 哨兵分支；补丁继续在显式 `"standard"` 时映射为 `{"param":"default","speed":"standard"}`，并保持中转抑制逻辑不变。

2. **Claude 自动压缩原生模式开关与 runner 传参（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)、[runtime/claude-controls-backend.cjs](../runtime/claude-controls-backend.cjs)）**
   - `setter`（`w2r` / `C2r`，指纹 `b0112130...`）、`defaults`（`kbt` / `Rbt`，指纹 `4c1425ed...`）、`catalog`（`LAo` / `GAo`，指纹 `0f80c895...`）：新增 Claude `autoCompactNative` 与 `autoCompactOwn` 字段及默认模型回落；`plugin` / `fingerprint` / `merge` 保持不变。
   - `fast-runner`（`c5s` / `A5s`，指纹 `357eaa87...`）：向 `userAutoCompactWindow` 读取函数多传入第 2 参数 `model`，其余 5 项 `TRUSTED_FAST` 助手均未变化。

3. **Antigravity 异步刷新 SQLite 缓存包装器（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `0.0.931`/`0.0.933` 将 `agyNativeDbCache`（`u4t` / `y4t`，指纹 `9034bbca...`）拆为异步刷新入口（`e9s` / `c9s`，指纹 `e815660b...`）+ 底层同步缓存（`one`，指纹 `14f9ac9f...`）。
   - 补丁新增 `mode: 'shared-async'` 分支，在不修改共享 `c9s` / `d9s` / `one` 的前提下，于 `y4t` 层保留 2000ms WAL / 运行中会话 TTL 与 `keepLastGood: true` 兜底。

4. **前端去重目录 reducer（[runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs)）**
   - `deduplicatedCatalog`（指纹 `01927213...`）：保留新增的 `autoCompactPercent`、`autoCompactNative` 与 `autoCompactOwn` 字段（移除三项后与 `0.0.919` 指纹 `862d35c7...` 完全一致）。

## 验证记录

- 核验官方 Windows 安装包 `Mira-0.0.933-win-x64.exe` 与热更新包 `payload-0.0.933.tgz` 的 `server-main.cjs` 逐字节一致，`app.asar` 版本为 `0.0.933`（ABI `351`），`Mira.exe` Electron Fuse 为 `embeddedAsarIntegrityValidation: false`。
- 真实 `0.0.931` 与 `0.0.933` 全量前后端补丁生成、CommonJS / ESM `--check`，以及修补后 `y2r`（`standard` / `follow` / 中转抑制）和 `y4t`（2s WAL TTL 命中与刷新）VM 行为测试均通过。
- 隔离环境完成 `bundled:0.0.933` 安装 → 重复跳过 → 原生 `0.0.933` `Mira.exe` 读取修补后 `app.asar` → SHA-256 逐字节原样恢复，以及 `cache:0.0.931` 安装/跳过/恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.933.test.cjs](../tests/compat-0.0.933.test.cjs)。
