# Mira 0.0.896 / 0.0.898（ABI 286）适配说明（补丁 4.8.11 / 4.8.12）

版本：`4.8.12`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.11` 的 `0.0.896` 保持 `installed` 无需重复覆盖，热更新或升级到 `0.0.898` 后直接安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.898`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286）

## 结构变化与适配明细

Codex 速度（`compat.cjs`）、Powertools 遥测后端（`powertools-backend.cjs`）与 Powertools 前端（`powertools-frontend.cjs`）以及 Antigravity BYOK 32 槽位置顶入口（`agyByokGateway`）在 `0.0.896` 上全部原生兼容；其余 4 处增量结构变化均按严格 fail-closed 核验后适配：

1. **Agent 目录与启动环境合并（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)）**
   - `catalog`（`Eqi`，指纹 `1bf05f13...`）：增加代理默认模型回落（`TSi(j5)`）、Antigravity 模型规范化（`Nnt`）及云端路由默认模型抑制（`b8t`）；逐字符核验移除这 3 处条件后与 `0.0.887` 指纹 `cbc7eef6...` 完全一致。
   - `merge`（`$Tt`，指纹 `991e2529...`）：在 `pathPrepend` 之外增加 `pathAppend` 与 Windows `Path` 大小写回落；`env` / `extraArgs` / `configOverrides` / `volatile` 合并逻辑零变化。

2. **Claude Native BYOK 认证修复（[runtime/claude-controls-backend.cjs](../runtime/claude-controls-backend.cjs)）**
   - `native-auth-byok`（`nvi`，指纹 `e6a9f402...`）：在非官方/桥接 BYOK 路由上新增 `Vwi = {"CLAUDE_CODE_THINKING_DISPLAY_UPDATES":"0"}` 环境变量展开（核验移除该展开后与 `0.0.887` 指纹 `de08a550...` 完全一致）。
   - 同步严格校验 `Vwi`（指纹 `59cf0a40...`）、`Kwi`（`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1"`）以及大上下文解析全家桶（共 31 项 fail-closed 校验）。

3. **Antigravity `/boost` 子代理轨迹读取与原生会话空闲状态映射（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `hostSubagentReaders`（指纹 `e90e8963...`）：`0.0.896` 的 `readSubAgentTrail` 为非 Claude 智能体增加了 `snapByKey` / `composeHistory` 兜底；补丁继续在 Antigravity 分支优先加载完整未截断 L1/L2/L3 轨迹，若磁盘记录尚未落盘则自然回退到 `0.0.896` 原生兜底，且完整保留其他智能体原生逻辑。
   - `agyTailStatus`（`_Os`，指纹 `f970864e...`）：`0.0.896` 原生补充了 `GENERIC + CANCELED => "idle"` 判定，补丁替换版本保持为其严格超集（继续覆盖 `ERROR_MESSAGE` 与 `CANCELLED`/`ERROR`/`FAILED`）。
   - `agyListNativeSessions`（`FOs`，指纹 `2990770e...`）：`0.0.896` 将会话状态映射抽取为同步（`OMt`）与异步（`UOs`）共用的 `FOs({meta, trStat, updatedMs}, tail, now)`；补丁同时支持旧版内联（`mode: 'inline'`）与新版共享映射（`mode: 'mapper'`），一次性覆盖同步与异步双路径的 `CASCADE_RUN_STATUS_IDLE` 校验。

4. **分片前端共享组件（[runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs)）**
   - `select`（`Fs`，指纹 `fa8c0b05...`）：新增可选 `menuMaxHeight = 420` 参数及列表容器 `overflow-x-hidden`。
   - `route`（`xAe`，指纹 `b147c0cb...`）：将 `ultra` 样式泛化为 `effort` 语气辅助函数，并给点击事件增加 `W.currentTarget.contains(W.target)` 防止 Portal 菜单冒泡重触发。
   - `effort`（`M0e`，指纹 `8e912015...`）：同步将 `ultra` 样式泛化为 `effort` / `muted` 语气辅助函数。

## 验证记录

- 核验官方 Windows 安装包 `Mira-0.0.896-win-x64.exe` 与热更新包 `payload-0.0.896.tgz` 的 `server-main.cjs` 逐字节一致，`app.asar` 版本为 `0.0.896`（ABI `286`），`Mira.exe` Electron Fuse 为 `embeddedAsarIntegrityValidation: false`。
- 真实 `0.0.886` / `0.0.887` / `0.0.896` 全量前后端补丁生成与 CommonJS / ESM `--check` 全部通过。
- 隔离环境完成 `bundled:0.0.896` 安装 → 重复安装幂等跳过 → 原生 `0.0.896` `Mira.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar` → SHA-256 逐字节原样恢复，以及 `cache:0.0.896` 安装/跳过/恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.896.test.cjs](../tests/compat-0.0.896.test.cjs)。

## 补充：Mira 0.0.898（ABI 286，补丁 4.8.12）

`0.0.898` 与 `0.0.896` 共用 ABI `286`，Codex 速度、Claude Native BYOK 认证与大上下文、Antigravity `/boost` 与 BYOK 32 槽位置顶、Powertools 前后端及全部 17 项分片前端锚点均原生兼容，仅在 [runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs) 新增了独立的 `antigravityRunMode`（`acp` / `print`）持久化与目录字段：

- `setter`（`vbr`，指纹 `385d5fb8...`）：移除 `antigravityRunMode` 校验持久化分支后与 `0.0.896` 指纹 `df2cdcf7...` 完全一致。
- `defaults`（`Hit`，指纹 `d275f40d...`）：移除 `antigravityRunMode` 默认字段展开后与 `0.0.896` 指纹 `a35d8267...` 完全一致。
- `catalog`（`NQi`，指纹 `d6ec5939...`）：移除 `antigravityRunMode` 目录字段展开后与 `0.0.896` 指纹 `1bf05f13...` 完全一致。
- 已在真实 `0.0.898` 热更新缓存上完成全量前后端补丁、CommonJS / ESM `--check` 与隔离安装/重复跳过/SHA-256 逐字节恢复验收。
