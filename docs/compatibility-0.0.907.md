# Mira 0.0.907（ABI 314）适配说明（补丁 4.8.13）

版本：`4.8.13`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.11`/`4.8.12` 的旧版本无需重复覆盖，升级到 `0.0.907` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.907`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314）

## 结构变化与适配明细

Codex 速度（`compat.cjs`）、Powertools 遥测后端（`powertools-backend.cjs`）与 Powertools 前端（`powertools-frontend.cjs`）以及 Claude 全部 6 项 `TRUSTED_FAST` 锚点均原生兼容；其余 4 处增量结构变化均按严格 fail-closed 核验后适配：

1. **Agent 默认设置、读取与路由过滤目录（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)）**
   - `setter`（`jEr`，指纹 `6357debb...`）：新增 Codex `memories` 布尔开关校验持久化及模型可选 effort 前缀列表。
   - `defaults`（`vut`，指纹 `ad8b0e47...`）：新增 Codex `memories` 持久化字段展开（移除该展开后与 `0.0.898` 指纹 `d275f40d...` 完全一致）。
   - `catalog`（`z5i`，指纹 `ad0c3fcc...`）：将 `listModels` 提前至 `persistedAgentDefaults` 之前，增加云端/本地路由过滤、`sourceOptions` 强度读取、`modelsLoading` 与 Codex `memories` 字段；同步放宽 `catalogHead` 定位正则以覆盖前后两种局部变量声明顺序。

2. **Claude Native BYOK Sealed 代理链路（[runtime/claude-controls-backend.cjs](../runtime/claude-controls-backend.cjs)）**
   - `sealed`（`mJc`，指纹 `14227c91...`）、`direct`（`_Ti`，指纹 `5a1300cb...`）、`register`（`ETi`，指纹 `540bb12d...`）：新增可选 `codexTools` 参数供 Codex sealed 代理透传。
   - `proxy`（`lVc`，指纹 `1f313074...`）与新拆出的 `proxyForward`（`TTi`，指纹 `4890c76e...`）：对于 Claude（无 `codex` 标记）直接透传原有头部替换函数 `aVc`（指纹 `c08bb7dc...` 未变）与丢弃头集合 `Hgr`（指纹 `40b4a3a3...` 未变）；补丁同步对 `proxyForward` 做严格指纹校验。

3. **Antigravity `/boost` 初始化与通知分发（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `pniInit`（`Teo`）：放宽 `omtInit` / `meeInit` 之间和之前伴随初始化调用的数量（`0..4`），保持对 `readStep` 与 `toolInput` 归属的严格校验。
   - `agyNotification`（`onNotification`，指纹 `f066ab59...`）：仅将失败文案正则 `.test(...)` 抽成辅助函数 `DKn(...)`，其余全部 ACP 与 `tool_call` 处理逻辑未变。

4. **分片前端去重目录与跨分片 Effort 组件（[runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs)）**
   - `deduplicatedCatalog`（指纹 `214f4092...`）：新增 `modelsLoading: i.modelsLoading` 目录状态字段。
   - 桌面端 `Effort` 组件（`Lfr`，指纹 `8e912015...` 零变化）被打包器拆入共享 `owner` 分片（`triage-view-hint-*.js`）并通过具名导出（`Lfr as a83`）导入输入栏分片；补丁支持跨分片解析 `Effort` 定义，并核验其内部 `sheet` 布局 Hook（`gl as Ia`）与输入栏布局守卫绑定到同一导出。

## 验证记录

- 核验官方 Windows 安装包 `Mira-0.0.907-win-x64.exe` 与热更新包 `payload-0.0.907.tgz` 的 `server-main.cjs` 逐字节一致，`app.asar` 版本为 `0.0.907`（ABI `314`），`Mira.exe` Electron Fuse 为 `embeddedAsarIntegrityValidation: false`。
- 真实 `0.0.907` 全量前后端补丁生成与 CommonJS / ESM `--check` 全部通过（保留 `codexMemories`、`modelsLoading` 及全套控制项）。
- 隔离环境完成 `bundled:0.0.907` 安装 → 重复安装幂等跳过 → 原生 `0.0.907` `Mira.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar` → SHA-256 逐字节原样恢复，以及 `cache:0.0.907` 安装/跳过/恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.907.test.cjs](../tests/compat-0.0.907.test.cjs)。
