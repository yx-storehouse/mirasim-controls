# Mira 0.0.909（ABI 314）/ 0.0.911（ABI 317）适配说明（补丁 4.8.14）

版本：`4.8.14`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.13` 的旧版本无需重复覆盖，升级到 `0.0.909` 或 `0.0.911` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.911`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314 / 317）

## 结构变化与适配明细

- **稳定版 `0.0.909`（ABI `314`）**：前后端全部模块在 `4.8.13` / `4.8.14` 上原生兼容，零额外结构变化。
- **最新版 `0.0.911`（ABI `317`）**：Codex 速度（`compat.cjs`）、Claude Native BYOK 认证与 Sealed 代理链（`claude-controls-backend.cjs`，32 项校验全通）、Antigravity `/boost` 与 BYOK 32 槽位置顶（`antigravity-boost-backend.cjs`，14 项全通）、Powertools 前后端（`powertools-backend.cjs` / `powertools-frontend.cjs`）及 `Select` / `Route` / 跨分片 `Effort` 组件全部原生兼容；仅新增 1 处 `modelDiscoveryError` 目录字段：
  1. **后端目录函数（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)）**：`catalog`（`rYi`，指纹 `fea16444...`）新增 Antigravity 的 `modelDiscoveryError: "google-ineligible"` 字段展开；移除该展开后与 `0.0.907` 指纹 `ad0c3fcc...` 完全一致。
  2. **前端去重目录 reducer（[runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs)）**：`deduplicatedCatalog`（指纹 `49e0ea85...`）同步保留 `modelDiscoveryError: i.modelDiscoveryError`；移除该字段后与 `0.0.907` 指纹 `214f4092...` 完全一致。

## 验证记录

- 真实 `0.0.909`（ABI `314`）与 `0.0.911`（ABI `317`）全量前后端补丁生成、CommonJS / ESM `--check` 及隔离 `cache` 安装 / 重复跳过 / SHA-256 逐字节原样恢复均通过（确认完整保留 `modelDiscoveryError` 与全套控制项）。
- 核验官方 Windows 安装包 `Mira-0.0.911-win-x64.exe` 与热更新包 `payload-0.0.911.tgz` 的 `server-main.cjs` 一致性、`Mira.exe` Fuse 与原生 Electron 读取修补后 `app.asar` 及字节级恢复。
- 新增单元测试 [tests/compat-0.0.911.test.cjs](../tests/compat-0.0.911.test.cjs)。
