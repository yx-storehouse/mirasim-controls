# Mira 0.0.868（ABI 265）兼容适配说明（补丁 4.8.5）

版本：`4.8.5`（兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.868`，ABI 255 / 257 / 259 / 263 / 265）

## 本次版本变化与适配要点

1. **MiniMax Code 默认模型归一化分支（后端 `catalog`）**
   - `0.0.868` 在后端 [runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs) 的 `catalog` 函数（`0.0.868` 为 `Xhi`）默认模型解析链中为新增的 MiniMax Code 补充了单条分支：`j7==="minimax"&&z7&&!z7["startsWith"]("profile:")?C1t(z7,q10)??void 0:`。
   - 经结构指纹比对验证：移除该单一分支后，结构哈希与 `0.0.863`–`0.0.867` 的可信哈希（`3f4c8fb5d38bacf494256eb7e4306e84d4a28c027b853d41d6b25fda0242133e`）完全一致；已将新指纹 `541fef632181ca3bf3b3a647f5a67052da3ce7812ae4ed71aeb8e4e01211c1f0` 加入白名单并完整保留原生 MiniMax 分支。

2. **Antigravity 历史模块初始化器 `Nbi` 精简 `node:fs` 依赖（后端 `/boost`）**
   - `0.0.868` 中 Antigravity `/boost` 的 9 项结构指纹（命令表、`getCommands`、`onNotification`、后台活跃探测、`Oee`/`lre`、`Bmt`/`Rvt`、`j7r`/`Zus`、子代理读写器与 `Lyi`/`YDi`）均保持不变。
   - 仅历史模块初始化器（`0.0.868` 为 `Nbi`，此前为 `Pni` / `Nhi` / `Cfi`）移除了直接的 `require("node:fs")` 并在调用 `omtInit`（`Mvt`）前引入了共享读文件模块初始化器（`Ii()`）。
   - [runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs) 放宽 `pniInitMatch` 以同时匹配 `0.0.842`–`0.0.867` 与 `0.0.868` 的初始化器形态，并以严格标识符边界校验匹配块同时拥有 `readStepVar=()=>null` 与行格式化器（`rowVar` 内联赋值或其 `toolInput` 懒绑定如 `Obi=Svt(()=>[])["toolInput"]`），保持严格 fail-closed，确保冷启动调用 `readSubAgentTrail` 时能懒初始化 `Nbi()`（含 `Obi`/`Mbi`/`Mvt`/`ire`）。

3. **共享 `Select` 下拉组件支持可选 `option.badge`（前端）**
   - `0.0.868` 在共享前端资源 `triage-pending-Bf25Tby3.js` 的 `Select` 组件（`la`）中为选项行新增可选 `option.badge` 徽标渲染并将其纳入 `aria-label`。
   - 经结构指纹比对验证：移除两处 `option.badge` 增量后，结构哈希与 `0.0.859`–`0.0.867` 的可信哈希（`490bad5c0b482942ce667f961e5ba4a898b0cf082b9b664602ad192f86b673f3`）完全一致；已将新指纹 `8f0c06bfa9b8fb99d280011d4c8812b11025276ba237c850933bdd3a91cf9b8d` 加入 [runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs) 白名单。
   - `0.0.867` / `0.0.868` 的输入栏窄屏路由 `Fde` 与 `flex-1` 占位符均命中既有受信任模式，Powertools 前后端无需结构改动即可完整挂载。

## 验证记录

- 仓库单元测试：Linux 下 79/79 非 Windows PowerShell 用例全部通过（含 [tests/compat-0.0.868.test.cjs](../tests/compat-0.0.868.test.cjs)），完整 Windows 启动器测试由 GitHub Actions Windows CI 验证。
- 真实官方发布包跨版本校验：`0.0.864` / `0.0.865` / `0.0.866` / `0.0.867`（ABI 263）与 `0.0.868`（ABI 265）的前后端检测、补丁生成及 Node.js 24 CJS/ESM 语法校验全部通过。
- 真实 `Mira-0.0.868-win-x64.exe`（SHA-256 `35707b0d608914e798ffe7efbc75d4fc8e5c2c3118dd88898569c3ec41a65d8e`）与 `payload-0.0.868.tgz`（SHA-256 `bbdca8111cbab0b19a7667a514fc3bb234068c79e8b2fc58cfc9b9b76a723d20`）隔离全流程验证：
  - `@mirasimdesktop` 原地升级目录与 `Programs\Mira` 新装目录均正确识别 `bundled:0.0.868`（ABI 265）；
  - 真实 `Mira.exe` Electron 熔丝检查通过（`embeddedAsarIntegrityValidation: false`）；
  - `server-main.cjs`（CommonJS）与修补后的 `back-link-k_bHwxT9.js` / `triage-pending-Bf25Tby3.js`（ESM）均通过 Node.js 24 语法校验，全部注入符号命中顶层导入；
  - 重打包 `app.asar`（457 项）与 `dist/renderer/integrity.json` 双层 SHA-256 校验通过；
  - 在隔离 `HOME` 下实际启动修补后的真实 `0.0.868` `server-main.cjs` 并通过真实 WebSocket 端到端实测 `getCatalog`（Codex / Claude / MiniMax）、`setAgentDefaults`、`getCommands`（含 `/boost` 等 8 项内置命令）、冷启动 `loadSubAgentTrail` / `loadSubAgentReport`（含 SQLite `step_payload` 解截断）/ `loadToolDetail`、原生同步 Antigravity 会话以及 `powertoolsRpc` 全部通过；
  - 重复运行 `install` 正确返回 `already-installed`；
  - 安装版与缓存版 `restore` 均逐字节恢复原始文件（SHA-256 完全一致）。
