# Mira 0.0.875 / 0.0.877（ABI 266）兼容适配说明（补丁 4.8.7）

版本：`4.8.7`（兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.877`，ABI 255 / 257 / 259 / 263 / 265 / 266）

## 本次版本变化与适配要点

1. **4.8.7 Powertools 轮询与流量扫描防卡死优化（前端 + 后端，修复「正在重启，马上回来...」「刷新失败，内容可能不是最新的 / 重试中...」与 U01）**
   - **前端（[runtime/powertools-ui.template.js](../runtime/powertools-ui.template.js)）**：
     - 离线断路：`MirasimPowertoolsBusV1.rpc` 在 `client.connected === false` 时立即 reject（`Host client offline`），避免断线重连期间向出站 WS 队列堆积 `sessionLive` RPC。
     - 可见性门控与并发互斥：`MirasimPowertoolsComposerV1` 仅在标签页可见（非 `document.hidden` 且 composer 不处于 `[data-pane-hidden]` / `.pane-parked` / `[inert]`）且无 `inFlight` 请求时轮询 `sessionLive`，周期放宽至忙碌 `4000ms` / 空闲 `12000ms`，并在重连（`onConnection`）、标签页切换（`visibilitychange`）或 pane 状态变化（`MutationObserver`）时即时唤醒刷新。
   - **后端（[runtime/powertools-backend.cjs](../runtime/powertools-backend.cjs)）**：
     - 流量范围缓存对齐：`scanTrafficEvents` 将向 `deps.traffic().calls` 传入的 `fromMs` 对齐量化（带 `sessionFilter` 时按 `86400e3` UTC 天对齐，否则按 `60e3` 分钟对齐），解决此前每毫秒变化的 `now - 30 * 86400e3` 导致 Mira `N6r` 范围缓存 0% 命中并压垮 `traffic-lane`（触发主线程同步扫盘退化）的问题；返回行仍按精确 `exactFromMs` 严格过滤。
     - 限流 `bankRunningDirectTurns`：`buildSessionLive` 仅在活跃阶段（`streaming` / `queued` / `awaiting`）按 `BANK_COOLDOWN_MS = 8000` 节流同步扫描 `subagents`，在活跃转空闲（`settledTransition`）与首次查询时立即落盘；`collectAllEvents` 对全局 `bankRunningDirectTurns()` 节流 `5000ms`。
     - 同会话请求合并与事件循环让出：`powertoolsRpc` 对相同 `sessionKey + agent` 的并发 `sessionLive` 共用同一个 in-flight Promise（`sessionLiveInflight`）；`scanAgyEvents` 改为 `async` 并每扫描 8 个 `.db` 文件通过 `yieldEventLoop` 让出事件循环。

2. **4.8.7 Antigravity 桌面版已停止会话状态识别修复（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - **尾部步骤分类器（`agyTailStatus` / `Bhs`）**：将 `PLANNER_RESPONSE` 的 `CANCELLED` / `ERROR` / `FAILED`、`GENERIC` / `SYSTEM_MESSAGE` 的 `CANCELED` / `CANCELLED` 以及 `ERROR_MESSAGE` 识别为 `"idle"`，不再误判为 `"running"`。
   - **Windows NTFS WAL 缓存短 TTL（`agyNativeDbCache` / `i_n`）**：当 `conversation_summaries.db-wal` 非空（`!signature.endsWith("|-")`）或缓存中含运行中会话时，增加 `2000ms` 强制重读上限（`_mirasimReadAt`），避免 Windows NTFS 打开句柄下 `-wal` 元数据缓存滞后。
   - **权威空闲状态尊重（`agyListNativeSessions` / `tbe`）**：当 SQLite `conversation_summaries` 明确标为 `CASCADE_RUN_STATUS_IDLE && !notFullyIdle`（且 transcript `mtimeMs <= updatedMs + 5e3`）时，即使尾部仍留有带 `tool_calls` 的 `PLANNER_RESPONSE`，也立即返回 `running: false`，不再锁死长达 10 分钟（`Qu`）；同时保持三项结构指纹严格 fail-closed 校验。

3. **4.8.6 Antigravity 路径助手双根目录解析适配（后端 `/boost`）**
   - `0.0.875`–`0.0.877` 中，Antigravity `/boost` 的全部 9 项原有结构指纹（命令表、`getCommands`、`onNotification`、后台活跃探测、`Oee`/`Sre`、`Bmt`/`Pkt`、`j7r`/`lhs`、子代理读写器与 `Lyi`/`yFi`）均保持不变；Codex 速度、Claude Fast / Ultracode、MiniMax 目录、前端分包与 Powertools 前后端也均保持兼容。
   - 唯一结构变化在 Antigravity `brain` 路径助手函数（`0.0.875` / `0.0.877` 为 `wv`）：原本直接拼接 `path.join(home, ".gemini", "antigravity-cli", "brain", convId, ".system_generated")`，新版改为通过共享根路径解析函数（`0.0.875` 为 `Mps`，`0.0.877` 为 `Ops`）自动在 `.gemini/antigravity-cli` 与 `.gemini/antigravity` 之间选择会话根目录，再拼接 `"brain", convId, ".system_generated"`。
   - [runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs) 扩展 `brainHelper` 识别规则以同时支持旧版直拼与新版双根目录解析，并对新版调用的根路径解析函数执行严格单匹配校验（确认其参数顺序与 `.gemini/antigravity-cli`、`.gemini/antigravity` 解析结构），保持 fail-closed，同时让冷启动与历史加载自动兼容两类根目录。

## 验证记录

- **4.8.7 仓库单元测试**：Linux 下 83/83 非 Windows PowerShell 用例全部通过（含 [tests/compat-0.0.877.test.cjs](../tests/compat-0.0.877.test.cjs) 对 Antigravity 桌面版 `CASCADE_RUN_STATUS_IDLE` + WAL TTL + `CANCELLED` / `ERROR_MESSAGE` 尾部及 fail-closed 的验证，以及 [tests/powertools.test.cjs](../tests/powertools.test.cjs) 对 `fromMs` 量化、8 秒 `bankRunningDirectTurns` 节流与 settled 冲刷、并发 `sessionLive` 合并及前端离线/隐藏标签页/防重入的验证）；完整 Windows 启动器测试由 GitHub Actions Windows CI 验证。
- **4.8.7 真实 `0.0.877` 官方 `payload` 端到端实测**：隔离 `HOME` 下实际启动修补后的 `server-main.cjs serve` 并通过 WebSocket 验证 `getCommands`（19 项含 `/boost`）、`getHistory`、`powertoolsRpc`（`sessionLive`、`overview`）；模拟桌面版 SQLite WAL 会话停止（`CASCADE_RUN_STATUS_RUNNING` -> `CASCADE_RUN_STATUS_IDLE`）后，`listSessions` 状态准确从 `running` 翻转为 `completed`，且 `CANCELLED` / `ERROR_MESSAGE` 尾部立即呈 `completed`，仍在运行的会话保持 `running`；修补后两份拆分 ESM 前端资产也均通过 Node 语法校验。
- **4.8.6 全流程校验基线**：
- 真实官方发布包跨版本校验：`0.0.868`（ABI 265）与 `0.0.875` / `0.0.876` / `0.0.877`（ABI 266）的前后端检测、补丁生成及 Node.js 24 CJS/ESM 语法校验全部通过。
- 真实 `Mira-0.0.877-win-x64.exe`（SHA-256 `60dee2739b873bbbe5ee4cac780647a985d27f0f00544c078857d328e01606ce`）、`payload-0.0.877.tgz`（SHA-256 `ca14cb83e4bf94b018d6b1a72187925689e07fbae4aab635a779c45e082e534d`）与 `payload-0.0.875.tgz`（SHA-256 `b9e265f287f4d6429f8b06c16b8e928d6eb6fa729192c3c5a69e4339fe4455c9`）隔离全流程验证：
  - 安装目录正确识别 `bundled:0.0.877`（ABI 266）；
  - 真实 `Mira.exe` Electron 熔丝检查通过（`embeddedAsarIntegrityValidation: false`）；
  - `server-main.cjs`（CommonJS）与修补后的 `triage-live-board-COWJDjau.js` / `triage-pending-DtZyYTAC.js`（ESM）均通过 Node.js 24 语法校验；
  - 重打包 `app.asar`（458 项）与 `dist/renderer/integrity.json`（450 项 size + SHA-256）双层完整性校验全部通过；
  - 在隔离 `HOME` 下实际启动修补后的真实 `0.0.877` `server-main.cjs` 并通过真实 WebSocket 端到端实测 `getCommands`（含 `/boost` 等 8 项内置命令）、`getCatalog` / `setAgentDefaults`（Codex 速度、Claude Fast / Ultracode、MiniMax 无泄漏）、冷启动 `loadSubAgentTrail` / `loadSubAgentReport` / `loadToolDetail`（同时验证 `.gemini/antigravity-cli` 与 `.gemini/antigravity` 双根目录）以及 `powertoolsRpc` 全部通过；
  - 重复运行 `install` 正确返回 `already-installed`；
  - 安装版（`0.0.877`）与缓存版（`0.0.875` / `0.0.877`）`restore` 均逐字节恢复原始文件（SHA-256 完全一致）。
