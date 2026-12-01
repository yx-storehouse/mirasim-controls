# Antigravity `/boost` 与多级子代理支持（控制区 4.6.0）

控制区 **4.6.0** 在保留现有 Codex 速度选择、Claude Fast / Ultracode 双独立开关与 Sealed BYOK 认证修复的基础上，新增后端模块 `runtime/antigravity-boost-backend.cjs`，为 **Mirasim 0.0.842 / 0.0.854 / 0.0.856** 补齐 Antigravity（`agy 1.5.13+` / `1.5.21`）对 `/boost` 模式与多级子代理流水线的完整支持。

## 解决了什么问题

1. **缺少 `/boost` 等原生斜杠命令提示与高亮**：
   - Mirasim 原生 `x5l["antigravity"]` 仅硬编码了 `compact` 与 `swarm`，且未消费 `agy acp` 发送的 `available_commands_update`。
   - **4.6.0** 直接在 `antigravity` 内置命令表中补充 `agy 1.5.21` 原生系统命令：`/boost`、`/goal`、`/plan`、`/grill-me`、`/teamwork`、`/schedule`、`/browser`、`/learn`（打开输入框即可补全与高亮）；同时在 Antigravity ACP 通知入口捕获 `available_commands_update`，在 `getCommands` 中按不覆盖本地 Skill 的原则动态合并未来新增命令。

2. **L1 协调代理挂起等待 L2 工人时被误标 `done` 并反复跳变**：
   - `/boost` 采用 `根会话 (L0) -> DeepCoder / DeepInvestigator (L1) -> WorkerL0 / ImprovementWorker (L2)` 两层流水线。L1 派发 L2 后发出无工具调用的等待回复，原生 `Oee.ended()` 仅检查 `log.answered()`，立即将 L1 错判为 `done`；同时原生实现忽略了 `gw.waiting()`（后台命令或定时器等待）。
   - **4.6.0** 改造 `Oee` 与 `Bmt`，使 `ended()` 同时检查 `gw.waiting()`、在途 `invoke_subagent`、运行中的递归 L2/L3 子代理以及 L2 汇报到 L1 唤醒间的短时交接宽限（以步骤号推进即刻结束宽限，不拖慢真实收尾），并修复 `manage_subagents` 的 `kill_all` 与 `leaveRunning` 级联清理，同时增强 `onWire` 空参数补齐与未匹配兜底，避免子代理静默丢失。

3. **对话进度看不到 L2 真正干活的工人，且 10 分钟后触发静默超时**：
   - 原生 `Bmt` 与历史重建 `j7r` / `mXl` 只追 L1 单层；`Zyn` 活跃探测也仅查第 1 层目录，导致 L2 持续跑几十分钟时触发 `holdOn` 10 分钟静默超时并强制将子代理改写为 `(still running in the background)`。
   - **4.6.0** 递归追踪最多 4 层嵌套子代理（实时与历史一致），以 `↳ ` 层级前缀生成独立子代理卡片（实时显示工具调用数、模型、Token 与耗时，顶部 `subagents done/total` 汇总准确计数），在 L1 卡片等待期间实时展示活跃 L2 工人的当前进度，并递归升级 `Zyn` 探测各层 `tasks/*` 与 `logs/transcript.jsonl` 修改时间（含环路保护）。历史重建同步支持 `transcript_full.jsonl` 超过体积上限时回退 `transcript.jsonl`。

4. **展开卡片无法加载完整报告与完整 Brief**：
   - 原生 `readSubAgentReport` 与 `readSubAgentTrail` 对非 Claude 直接返回 `null`，Antigravity 报告被截断在 600 字符；原生 `Lyi` 返回大写 `Prompt` 字段，导致前端 `E$e` 无法解析完整 Brief。
   - **4.6.0** 在严格校验后代归属关系与安全 ID 的前提下，为 Antigravity 实现 `readSubAgentReport`（优先读取父目录 `.system_generated/messages/*.json` 完整消息，回退子会话日志）、`readSubAgentTrail` 与 `Lyi`（补齐小写 `prompt` 字段并支持 L1 实时线 ID 与 L2 `agy-sub:*` ID），展开卡片即可查看完整 Brief、步骤轨迹与完整报告。

## 2026-12-02 验证结果

- **真实版本适配与语法校验**：对本机真实 `0.0.842`、`0.0.854`（ABI 255）与 `0.0.856`（ABI 255）的 `server-main.cjs` 完成全部 9 项结构指纹校验、补丁生成与 `node --input-type=commonjs --check` 语法验证。
- **真实 `/boost` 会话实测**：将实际补丁后的 `0.0.856` 代码直接跑在真实 `/boost` 会话树上验证：
  - `DeepInvestigator` 历史重建准确展开 2 个 L2 工人卡片（分别载入 83 步与 53 步真实工具调用），展开报告分别读取完整 17,851 字符与 28,289 字符（对比原生 600 字符截断），Brief 完整解析为小写 `prompt`。
  - 正在运行的 `DeepCoder` 在 L1 `log.answered() === true` 时，`ended()` 正确保持 `false`，实时展示 L2 活跃进度（199 次工具调用）并生成独立 L2 卡片；递归 `Zyn` 在 L1 静默超过 60 分钟时仍准确探测到 L2 活跃写入。
- **前端兼容性验证**：在真实 `0.0.856` 渲染资源提取的 `_gs` 进度计数与 `E$e` Brief 解析函数上验证通过（无需修改前端资源即可准确显示 `0/2` -> `1/3` -> 完成及完整 Brief）。
- **隔离安装、升级与恢复验证**：在隔离目录完成 `bundled:0.0.854` 与 `cache:0.0.856` 的全新安装、从 `4.5.5` 记录升级至 `4.6.0`（`upgradeable -> installed`）、重复安装幂等跳过、原生 `Mirasim.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar`，以及 SHA-256 逐字节原样恢复。
- **仓库清单与全量单元测试**：`release.json`（18 个 `runtime/` 文件）校验通过，全量单元测试（含新增 6 项 `antigravity-boost` 行为、安全边界与 fail-closed 变异测试）全部通过。
