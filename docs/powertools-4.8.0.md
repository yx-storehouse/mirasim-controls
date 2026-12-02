# Mirasim Powertools 4.8.0 — 原生主题视觉重构与 WebGL 流光边框

版本：`4.8.3`（feature 标识：`powertools-ui-v6`）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859`（ABI 255 / 257 / 259）

### 4.8.3 修复（TPS 统计全面纠偏与实时性修复）
- **修复 Antigravity 会话 DB 命中率为 0% 的致命路由 Bug**：原先误调不存在的 `host.getSession(sessionKey)` 导致所有 Antigravity 会话拿 Mirasim UUID 查不到本地 SQLite，100% 降级查含全部 TTFT 的整轮聚合账本（且 `/boost` 子代理轮次 `durationMs: -1` 直接丢速度）。现改为按原生优先级拆分解析 `nativeSessionId`（`loom.io.getSnapshot` → `snapByKey` → `nativeIdForSession` → `listedNativeIdForSession` → `record.json`，完整支持首轮 `pendingFork`），同时严格保留 `mirasimSessionId` 供流量账本回退与在途调用匹配，并兼容 `params.agent` 为空时从 `sessionKey` 前缀兜底。
- **全面对齐 `agy-powertools` 的流式 TPS 口径**：
  1. 修正 `bufferedTail` 尾包冲刷阈值（`streamingMs < 1500 && streamingMs / durationMs < 0.06 && outputTokens >= 500`），不再误杀高速流式输出。
  2. `buildSessionLive` 与 `buildOverview`（总览 + 分模型）统一排除 `checkpoint` / `compaction` 压缩步，并采用 `stream / whole` 严格分桶计算 `avgTps`；未知压缩枚举改为沿用前序主模型，不再硬编码归入 `gemini-4-hydrogen`。
  3. 输入框 `lastWithTps` 过滤 `< 20 token` 短回复噪声，且在同模型出现极短 `< 500ms` 工具调用步时保持最近有效流式解码速度，避免误闪红字低速。
- **修复看板 87.4% 重复聚合行漏网与 Windows `.db-wal` 缓存滞后**：
  - `scanTrafficEvents` 保留 `turnTotal` 标记；`collectAllEvents` 结合 `mirasimSessionId -> nativeSessionId` 映射表与已删会话时间窗重叠校验，彻底消除 Antigravity `turnTotal` 行与本地 SQLite 的重复统计和均速拖累。
  - `buildSessionLive` 强制穿透 SQLite 缓存读取最新 WAL 数据；`scanAgyEvents` 对存在 `-wal` 的活跃库绕过快跳并缩短缓存 TTL，避免 Windows NTFS 元数据滞后导致速度停更。
- **前后端遥测细节修复**：
  - `buildSessionLive` 计入 `cacheWriteTokens`（修正 Claude 缓存命中率虚高并在「更多统计」展示缓存写入）；修正 `inFlight.elapsedMs` 读取 ISO `hit.ts`；`recentSpeedSeries` 保留真实请求序号并下发 `tpsDurationMs`，前端浮窗改用 Token 加权均值。
  - 切换会话时立即清理上一个会话残留 TPS（同会话 `busy`/`sending` 切换不闪烁），并在胶囊提示与浮窗中明确标注 `(整段)` 口径。

### 4.8.2 新增（发送秒亮 + 等待回复识别）
- **发送零延迟秒亮**：接入输入框 `submitting || sending` 状态，按下发送键瞬间即刻亮起运行流光，不再等待后端 `busy` 延迟回传。
- **等待回复精准识别（`awaiting`）**：结合当前分屏 `[data-tile-key]` 内 `[data-state="awaiting"]` 零延迟 DOM 监听 + 后端 `snapByKey.interactions` / `codexQuestions` 权威状态：
  - 当 Agent 弹出提问、权限审批或人工接管等待你回复时，流光自动切换为**琥珀金全边框柔和呼吸光晕**，并在输入框工具栏显示 `● 等待回复` 徽章；回复后即刻切回彩色运行流光。
  - `设置` 页新增「等待回复琥珀呼吸提醒」开关（可选择呼吸提醒或等待时暂停熄灭）及「运行流光 / 等待回复」双模式实时预览。

### 4.8.1 修复
- **修复流光边框发一会儿后熄灭不再发光的 Bug**：
  1. 淡出归零时不再卸载 `<canvas>`，并按 `glCanvas === canvas` 严格校验 WebGL 上下文归属，彻底解决多轮对话或 `busy` 抖动后 WebGL 仍绘制到已卸载旧画布导致屏幕永久空白的问题。
  2. 补齐 `backgroundBusy` 联动（与 Mirasim 原生停止按钮一致：`busy || backgroundBusy`），子代理与后台任务运行期间流光保持常亮。
  3. 修复 `active === true` 首帧 `dt === 0` 时误提前 `return` 导致动画循环终止的竞态，并启用 `preserveDrawingBuffer: true` 避免失焦降频期间 D3D11 交换链清屏闪烁。

## 核心升级

1. **完全采用 Mirasim 原生主题变量**
   - 移除 4.7.x 的硬编码配色，全面映射至 Mirasim 原生 CSS Token（`--surface-0/1/2/3`、`--th-panel`、`--th-dropdown`、`--th-fg/2/3/4/5`、`--edge-subtle/default/strong`、`--brand-cta`、`--th-ok/warn/err`）。
   - 自动适配 Mirasim 浅色、深色、Darcula、One Dark、Solarized Light 等所有内置主题。

2. **WebGL SDF 输入框运行光束（修复光圈偏短与边框错位）**
   - 移植 `agy-powertools` 同款 WebGL 1.0 SDF 圆角矩形着色器（48 点高斯尾焰 `orbitGlowBlobs` + 平滑淡入 `0.32s` / 淡出 `0.55s` + 失焦降频 / 隐藏暂停）。
   - 精确扣除容器的 `borderTopWidth` / `borderLeftWidth`，将画布以 `-(pad + border)` 像素定位在 `offsetWidth × offsetHeight` 外边框中心线上，彻底消除 1px 边框引起的尺寸缩水与对齐偏移。
   - 5 套配色：`Gemini`、`极光 Aurora`、`炫彩 Colorful`、`霓虹 Neon`、`跟随主题 Accent`（设置页内置实时 WebGL 预览）。

3. **同款可交互「会话统计」浮窗**
   - 点击输入框工具栏 `xxx.x tok/s` 胶囊弹出固定浮窗（支持点击外部 / `Esc` 关闭，右上角一键打开完整看板）。
   - 展示：`轮次 / 步数`、`累计 Token`、`API 参考费用`、`平均速度`、`峰值速度`、`最近速度`、可悬停查点的**`近期吞吐趋势` 平滑贝塞尔曲线卡片**（含均值虚线、输出 Token、TTFT 与 `流式`/`整段` 徽章）、`缓存命中`、可折叠 **`更多统计`**（输入 / 缓存读取 / 输出 / 思考 Token 占比 / 请求次数 / 错误次数 / 工具调用），以及底部 `模型用时` / `工具用时` / `首 Token 延迟`。

4. **同款 Powertools 完整看板**
   - **概览**：顶栏直接融入画布、3 张带浅角渐变的 KPI 卡片 + 面积图、7×53 列优先用量热力图（`Token / 请求 / 费用`）、32 槽模型健康时间线、Token & 费用细环分布图、**`项目用量统计`**（左侧多色项目环形图 + 右侧单项目 28 槽活动条 + `↗` 一键钻取到请求事件）、**`模型数据` 明细表**（请求次数 / Token / 缓存命中 / 费用 / 平均首字 / 平均速度 / 峰值速度，点击行过滤或 `↗` 钻取）。
   - **请求事件**：全文搜索 + `全部模型` / `全部会话` / `全部结果`（含 `缓存掉落`）筛选 + 9 列精简表（`速度 / 延迟` 双行堆叠、缓存命中率红黄绿色阶与缓存掉落标记）。
   - **峰值速度稳健化**：引入持续样本过滤 + Tukey 1.5×IQR 上界围栏，消除极短微包造成的失真峰值。

## 升级方式

已安装 4.7.x 或更早版本的电脑无需更换启动器：从系统托盘完全退出 Mirasim，双击现有的 `01-安装或修复.bat`，自动拉取 `4.8.0` 并从原件备份无损升级。
