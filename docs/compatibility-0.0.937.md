# Mira 0.0.937（ABI 363）适配说明（补丁 4.8.17）

版本：`4.8.17`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.16` 的旧版本无需重复覆盖，升级到 `0.0.937` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.937`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314 / 317 / 328 / 351 / 363）

## 结构变化与适配明细

`0.0.937` 同时为官方 `latestVersion` 与 `stableVersion`（ABI `363`）。Codex 速度（`compat.cjs`）、Claude Ultracode / Fast 与 runner、Powertools 前后端、前端资源注入（`nav-history-keys-BoRRNTAH.js` + `triage-view-hint-Bz8YHRyp.js`），以及 Antigravity 异步刷新 SQLite WAL 缓存包装器（`shared-async`）、BYOK 32 槽位置顶（`M3i`，`6cac20fe...`）和其余 14 项 `antigravityBoost` 检查均原生兼容；仅 2 处结构漂移经严格 fail-closed 核验后适配：

1. **Claude Sealed BYOK 代理新增可选 `hop` 参数（[runtime/claude-controls-backend.cjs](../runtime/claude-controls-backend.cjs)）**
   - `sealed`（`HEu`，指纹 `ca32582f...`）：`direct` 回调签名为 `(url2, hop) => F_r(url2, key, tools, holder, hop)`，正则兼容新旧两种签名。
   - `direct`（`F_r`，指纹 `bbf24e85...`）：将可选 `hop` 参数透传给 `register`。
   - `register`（`hzi`，指纹 `378a0099...`）：在缓存键与映射表记录中附带可选 `hop` 字段。
   - `proxyForward`（`yzi`，指纹 `8a4b96c5...`）：仅在非 Codex 且存在 `hop` 时调用 `vIu(C, g["hop"], g["apiKey"])`；普通 Claude BYOK 路径不变。

2. **Antigravity `onNotification` 叙述文本重置与工具更新处理（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `agyNotification`（指纹 `40f517b0...`）：在 `user_message_chunk` 处重置 `v["stepProse"]=""`，并新增 `tool_call_update` 的计划项提取与 `stepProse` 清理分支；与 `onWire` / `available_commands_update` / 子代理追踪完全正交。

## 验证记录

- 核验官方 Windows 安装包 `Mira-0.0.937-win-x64.exe` 与热更新包 `payload-0.0.937.tgz` 的 `server-main.cjs` 逐字节一致（SHA-256 `7f7d39afc0dd81e528e971b40e48f8539085d2261649b02763953861de65b9bb`，20,572,082 B），`app.asar` 版本为 `0.0.937`（ABI `363`），`Mira.exe` Electron Fuse 为 `embeddedAsarIntegrityValidation: false`。
- 真实 `0.0.937` 全量前后端补丁生成与 CommonJS / ESM `--check` 通过（后端 25 处改动，前端 `nav-history-keys-BoRRNTAH.js` 与 `triage-view-hint-Bz8YHRyp.js`）。
- 隔离环境完成 `bundled:0.0.937` 安装 → 重复跳过（`already-installed`）→ 原生 `0.0.937` `Mira.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar` → SHA-256 逐字节原样恢复，以及 `cache:0.0.937` 安装 / 跳过 / 恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.937.test.cjs](../tests/compat-0.0.937.test.cjs)。
