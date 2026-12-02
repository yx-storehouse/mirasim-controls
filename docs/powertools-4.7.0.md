# Mirasim Powertools 内置遥测与用量看板（控制区 4.7.0）

控制区 **4.7.0** 在保留原有全部能力（Codex 速度选择、Claude Fast / Ultracode 双开关、Sealed BYOK 认证修复、Antigravity `/boost` 与多级子代理追踪）的基础上，直接通过原有一键 BAT 补丁为 Mirasim 内置 **`agy-powertools` 同款前端视觉与多智能体用量看板**，无需任何外挂进程、无需 CDP 快捷方式，双击原有的 **`01-安装或修复.bat`** 即可自动获取。

## 新增功能一览

1. **输入框「正在运行」流光边框动效（`composerWorkingBeam`）**
   - 当会话正在运行或执行工具时，在输入框（`[data-composer="root"]`）外圈自动展示 GPU 加速 SVG 双层流光边框动效（含柔光外晕与圆角自适应 `ResizeObserver`）。
   - 支持 **5 套配色**（Gemini / 赛博青 / 翡翠绿 / 日落橙 / 极光彩）、**速度滑块（40%–200%）** 与随时开关，设置页带实时边框预览。

2. **输入框底栏常驻上下文进度环 + 实时 TPS 速度胶囊**
   - 在输入栏底栏直接展示紧凑的**圆形上下文进度环（如 `11%`）**与**速度仪表胶囊（如 `225.2 tok/s`）**，按速率语义自动着色（绿 / 蓝 / 琥珀 / 红），运行中带实时呼吸绿点并每 2 秒自动刷新。
   - **悬停详情浮窗**：展示最新速度、会话均速、峰值速度、平均首字延迟（TTFT）、缓存命中率、请求次数与输出量、本会话估算费用。
   - **单击胶囊或按 `Alt + Shift + P`**：一键打开完整的 **Powertools 用量看板**。

3. **内置多智能体 Powertools 用量看板（6 大标签页，自适应浅色/深色主题）**
   - **概览**：
     - 时间范围切换（本轮周限额内用量 / 最近 24 小时 / 近 7 天 / 近 30 天 / 全部历史）与智能体筛选（全部 / Antigravity / Claude / Codex / 其他）。
     - **3 张 KPI 卡片 + 面积趋势图**：请求次数（成功 / 错误 / 重试与均速）、累计 Token（输入 / 输出与缓存命中率%）、费用（单次均价与已定价占比）。
     - **用量热力图**：7×32 密度矩阵，支持切换 `Token / 请求 / 费用` 三个维度，悬停查看精确时段数据。
     - **模型健康时间线**：按模型展示 28 时段绿/黄/红健康条与成功率 %。
     - **Token 分布 & 费用分布**：并排双环形 Donut 图与各模型占比图例。
   - **请求事件 & 错误事件**：支持关键词搜索、按模型与时间筛选、分页查看每条调用的输入/缓存/输出/TPS/耗时/费用，错误行提供一键「复制报错」。
   - **额度**：本轮周限额窗口总消耗、按模型占比进度条及 Mirasim 原生额度状态。
   - **价格**：内置 Gemini 4 / Gemini 3 / Claude 5.5 & 4.x / GPT-6 & Codex 等单价表，支持在线新增/覆盖自定义模型单价及 `USD ($)` / `CNY (¥)` 汇率切换。
   - **设置**：管理流光动效、输入栏胶囊、数据源开关（Mirasim 流量账本 + Antigravity CLI + Antigravity 桌面端）。所有设置独立保存在 `~/.mirasim-extras/powertools-settings.json`，不修改 Mirasim 原生 `setting.json`。

## 数据来源与技术实现

- **后端模块 `runtime/powertools-backend.cjs`**：在 `server-main.cjs` 注册 `powertoolsRpc` WebSocket 协议，只读汇总：
  - Mirasim 本地流量账本（覆盖 Claude / Codex / BYOK / 平台中转调用及在途请求）；
  - Antigravity 本地 SQLite 会话库（`~/.gemini/antigravity-cli/conversations/*.db` 与 `~/.gemini/antigravity/conversations/*.db`，按文件 mtime+WAL 缓存，使用与 `agy-powertools` 一致的 protobuf 字段与去 TTFT 解码速率算法）。
- **前端模块 `runtime/powertools-frontend.cjs` + `runtime/powertools-ui.template.js`**：通过语义属性锚点注入输入框与 `document.body` Portal，不修改 `index.html` CSP，完整更新 `integrity.json` 与原件备份。

## 2026-12-02 验证结果

- **真实版本适配与语法校验**：`0.0.842`、`0.0.856`、`0.0.857` 与最新正式版 **`0.0.859`** 原版前后端全部通过结构识别、补丁生成与 CommonJS / ESM 语法校验（已核对 `0.0.859` 前端 `select` 控件仅新增可选 `option.short` 短文案回落）。
- **真实本地数据验证**：在真实本机 66 份 Antigravity 会话库上验证，冷扫 5,314 条调用耗时 557 ms，准确解析 `gemini-4-neon` / `gemini-4-hydrogen` / `gemini-4-argon` 等模型用量、缓存命中率、费用分布与当前会话 `sessionLive` 实时 TPS / 上下文占比。
- **全组件渲染验证**：`MirasimPowertoolsComposerV1`、`MirasimPowertoolsBeamV1` 与 `MirasimPowertoolsDashboardModalV1` 全部 6 个标签页（`overview` / `requests` / `errors` / `quota` / `pricing` / `settings`）使用真实数据完成渲染树遍历，无报错。
- **隔离安装、升级与恢复**：在隔离环境完成 `0.0.857` 安装版与 `0.0.856` 缓存版全新安装、重复安装幂等跳过、`4.6.0 -> 4.7.0` 升级、原生 `Mirasim.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar` 及 SHA-256 逐字节原样恢复。
- **全量单元测试与清单**：`release.json`（21 个 `runtime/` 文件）与 81 项单元测试全部通过。
