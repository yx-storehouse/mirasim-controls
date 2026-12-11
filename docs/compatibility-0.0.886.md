# Mira 0.0.883 / 0.0.886（ABI 278）/ 0.0.887（ABI 279）适配说明（补丁 4.8.10）

版本：`4.8.10`（沿用 `powertools-ui-v7` 功能集；已装 `4.8.9` 的旧版本无需重复覆盖，升级到 `0.0.883` / `0.0.886` / `0.0.887` 后可直接全新安装）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.887`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279）

## 结构变化与适配明细

Codex 速度（`compat.cjs`）、Claude Native API Key 认证与长上下文（`claude-controls-backend.cjs`）及 Powertools 遥测后端（`powertools-backend.cjs`）在 `0.0.883` / `0.0.886` / `0.0.887` 上全部原生兼容；其余 5 处增量变化均按严格 fail-closed 逐项核验后适配：

1. **Agent 默认设置校验与目录读取（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)）**
   - `setter`（`0.0.883` `eor` / `0.0.886` `hcr` / `0.0.887` `idr`，指纹 `df2cdcf7...`）：未显式传 `model` 时补充读取当前覆盖模型，并为 BYOK/Profile 模型优先解析其可用推理强度列表；逐字符核验移除这两处条件后与 `0.0.881` 指纹 `c566ff3a...` 完全一致。
   - `catalog`（`0.0.883` `C0i` / `0.0.886` `FRi` / `0.0.887` `NPi`，指纹 `cbc7eef6...`）：移除了已下线的 CodeBuddy `modelsUnread` 字段展开（前端 `deduplicatedCatalog` 随之回到已信任的 `1ec9a1ff...`）；核验补回该展开后与 `0.0.881` 指纹 `95b49b71...` 完全一致。

2. **Antigravity BYOK 网关与并行命令装配（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**
   - `agyByokGateway`（`0.0.886` `fci` / `0.0.887` `Udi`，指纹 `86445a5e...`）：在 `wire === "genai"` 时先剥离 `models/` 前缀得到规范化 `modelOverride`（`g4`/`g10`）；补丁同步将该规范化模型 ID 传给 `__mirasimAgyByokPin`，保持 OpenAI 与 GenAI 两条线的 32 槽位置顶和 `max_completion_tokens = 65535` 能力。
   - `hostGetCommands`（`0.0.887` `getCommands`，指纹 `880c52e6...`）：改为 `Promise.all` 并行拉取内置/实时命令与本地 Skills，并让本地命令/Skills 优先覆盖 `live: true` 条目；补丁继续在函数末尾 `return` 前按 `seen` 集合去重合并 Antigravity ACP 动态命令，不破坏本地优先级。

3. **共享 `Select` 下拉组件（[runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs)）**
   - `select`（`0.0.886` `Ys` / `0.0.887` `Ws`，指纹 `4df7b1cf...`）：当选项包含 `description` 时自动放宽菜单宽度、允许选项标题换行，并将说明文字样式提取为常量；组件 Props、回调与 Portal 契约零变化。

4. **Powertools 输入栏上下文指示器锚点（[runtime/powertools-frontend.cjs](../runtime/powertools-frontend.cjs)）**
   - `0.0.883`–`0.0.887` 将输入栏底部右侧上下文条包裹在 `gauge && <div className="flex shrink-0" data-composer="session-git-right">` 中；更新 `barMatch` 同时严格匹配旧版 `ml-auto flex shrink-0` 与新版 `session-git-right`（并校验条件守卫与 `gauge` 变量一致）。

## 验证记录

- 真实 `0.0.881` / `0.0.883` / `0.0.886`（ABI `278`）/ `0.0.887`（ABI `279`）全量前后端补丁生成与 CommonJS / ESM `--check` 全部通过。
- 隔离环境完成 `bundled:0.0.886` 安装 → 重复安装幂等跳过 → 原生 `Mira.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar`（636 文件，验证 `powertools-ui-v7` 与 `mptIsSoftwareWebGl`）→ SHA-256 逐字节原样恢复，以及 `cache:0.0.887`、`cache:0.0.883` 安装/跳过/恢复全流程验证。
- 新增单元测试 [tests/compat-0.0.886.test.cjs](../tests/compat-0.0.886.test.cjs)。
