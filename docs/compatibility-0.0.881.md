# Mira 0.0.881（ABI 274）适配与 Antigravity BYOK 32 槽位截断修复（补丁 4.8.8）

版本：`4.8.8`（新增 feature 标识：`antigravity-byok-model-pin`，从 `4.8.7` 及更早版本自动识别为可无损升级）  
兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863`–`0.0.881`（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274）

## 1. 修复 Antigravity BYOK 超过 32 个模型报 `Unknown model ID`（A08 / HTTP 404）

### 根因与关键发现
- Mira 启动 Antigravity BYOK 时将 `AGY_LLM_GATEWAY_MODELS` 置为 `""`，触发 `agy.EXE` 的 **Tier 3 自动发现**（请求 `/v1/models` 或 `/v1beta/models`）。
- `agy.EXE` 内部仅有 **32 个**自定义网关占位枚举槽（`MODEL_PLACEHOLDER_M336`–`M367`）。当上游网关（如 `exgw-4164`）返回 68 个模型时，过滤掉 4 个 `embedding/tts/moderation` 后仍剩 64 个，前 32 个之外的模型（如位于 index 38 的 `gpt-6.2-astra`）会被直接跳过，随后 `session/set_model` 在本地抛出 `Unknown model ID: gpt-6.2-astra`（UI 映射为 A08 / HTTP 404）。
- **为什么不能简单把 `AGY_LLM_GATEWAY_MODELS` 设为单个模型名**：实测 `agy.EXE 1.5.26` 发现，一旦设置 `AGY_LLM_GATEWAY_MODELS="gpt-6.2-astra"`（Tier 1 内联列表），`agy.EXE` 会把 **`max_completion_tokens` 静默截断为 `4096`**（`claude-opus-5-5` 截断为 `8192`），长代码编辑和写文件会被截断；而走 Tier 3 `/v1/models` 自动发现时（哪怕只有精简 `{ id }` 字段），`max_completion_tokens` 保持完整的 **`65535`**（Gemini 为 `65536`）。

### 修复方案（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）
- 覆盖 `0.0.857`–`0.0.881` 全部版本中结构完全一致的 Antigravity BYOK 入口（统一指纹 `9b9aef9e...`，**不改动 Mira 原生 sealed proxy `Whc`**，在 sealed 模式下真实 API Key 仍完全隔离在 `Whc` 内部，零泄漏）。
- 按需懒启动一个绑定 `127.0.0.1:0`（`unref()` 不阻塞退出、24 字节随机密钥 `timingSafeEqual` 校验、防路径穿越）的轻量本地回环包装器 `__mirasimAgyByokPin`：
  - **所有非 `/models` 请求**（`POST /v1/chat/completions`、`POST /v1/responses`、`:streamGenerateContent` 等 SSE 流式请求）：纯流式零缓冲透传，并透传客户端中断信号即时终止上游请求。
  - **仅对 `GET /v1/models`（或 GenAI `GET /v1beta/models`）HTTP 200 JSON 响应做无损重排**（支持 `gzip`/`deflate`/`br` 解压；非 200 报错、无效 JSON 或超大响应原样透传）：
    1. **当前选中模型置顶第 0 位**（优先精确匹配，其次大小写不敏感匹配；若首页列表中根本未列出该模型，则自动补齐最小 `{ id }` / `models/<id>` 占位，依然享受 `65535` 输出上限）。
    2. **同提供方其余已配置的 Antigravity 模型紧随其后**（读取 `setting.json` 的 `models.profiles`，排除仅限其他智能体的配置），确保同会话内切换模型也稳稳落在前 32 槽内。
    3. 其余对话模型按上游原序保留，完整保留上游原始元数据字段。
    4. 非对话辅助模型（`embedding`/`tts`/`whisper`/`moderation`/`rerank`/`dall-e`/`gpt-image`/`imagen`/`flux`/`sora`/`veo` 等）后置到队尾，避免挤占 32 个槽位（若用户显式选中了其中某个模型，仍照常置顶第 0 位）。
  - 在 `plain: true` 直连模式下自动将 `127.0.0.1,localhost` 合并进 `NO_PROXY` / `no_proxy`，避免本地回环被系统代理劫持。

## 2. Mira 0.0.881（ABI 274）结构变化适配

前端分片资产、`compat.cjs`（Codex 速度）与 `powertools` 前后端均原生兼容，无需改动。后端仅 3 处增量变化（全部保持严格 fail-closed）：

1. **Grok `contextWindow` 支持（[runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs)）**：
   - `setter`（`vir`）：`contextWindow` 分支新增 `grok`（`c566ff3a...`），移除该分支与 `0.0.875` 指纹 `f5e73090...` 逐字节一致。
   - `defaults`（`dXe`）：新增 `grok` 的 `contextWindow` 读取（`a35d8267...`）。
   - `catalog`（`FSi`）：新增 `grok` 的 `contextWindowOptions` 展开（`95b49b71...`）。
2. **Antigravity 内置命令表新增原生 `boost`（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**：
   - 同时兼容 `[compact, swarm]`（`0.0.842`–`0.0.877`）与 `[compact, boost, swarm]`（`0.0.881+`，指纹 `22c964bd...`），并在原生已含 `boost` 时自动跳过重复注入。
3. **Antigravity 会话摘要 SQLite 缓存迁移至共享助手（[runtime/antigravity-boost-backend.cjs](../runtime/antigravity-boost-backend.cjs)）**：
   - `0.0.881` 将 `agyNativeDbCache`（`$It`，指纹 `4536ad68...`）改为调用共享缓存 `S5("antigravity-catalog", ...)`（指纹 `00b3aff3...`）。补丁在不改动共享 `S5` 的前提下，于 `$It` 层保留 2000ms WAL / 运行中会话 TTL 与 `keepLastGood: true` 兜底。

## 3. 补丁 4.8.9：修复软件渲染下 Powertools WebGL 流光边框高 CPU 与假死（`powertools-ui-v7`）

- **根因**：当 Mira 因首帧超时（`render-mode.json` 记录 `"software": true`）进入 `--use-angle=d3d11-warp-webgl` + `--disable-gpu-compositing` 后，`MirasimPowertoolsBeamV1` 原先未检测软件 WebGL，也未暂停隐藏/驻留分屏，导致 CPU WARP 持续满载（实测 16 核 / `1600%+` `gpu.cpu`）并阻塞渲染主线程触发 `AppHangB1`。
- **修复（[runtime/powertools-ui.template.js](../runtime/powertools-ui.template.js)）**：
  1. `mptInitBeamGl` 传入 `failIfMajorPerformanceCaveat: true`、`preserveDrawingBuffer: false`（减少每帧额外拷贝），并通过 `WEBGL_debug_renderer_info` 与 `RENDERER`/`VENDOR` 识别 `Microsoft Basic Render Driver`、`WARP`、`SwiftShader`、`llvmpipe`、`softpipe`、`lavapipe`、`Software Rasterizer` 等软渲染器，主动释放上下文并标记软渲染回退；着色器编译/链接失败时同样释放上下文。
  2. SVG 回退边框移除 CPU 高斯模糊 `filter: blur(4px)`，改用无模糊双描边轻光晕（`data-beam-fallback` 标注回退原因），并在 CSS 中为 `[data-pane-hidden]` / `.pane-parked` / `[inert]` / `[hidden]` 暂停 SVG 动画。
  3. **硬件加速下保持聚焦态原生刷新率不限帧与最高 `2×` DPR**（仅沿用原有失焦 20 fps 节流）；同时保留非限帧的严重阻塞熔断（连续单帧同步绘制耗时 `>=25ms`，兜底隐匿渲染器字符串的软渲染场景，单次 GC 抖动不误触），触发后自动释放 WebGL 并回退轻量 SVG。
  4. 后台隐藏/驻留/离屏分屏（`MutationObserver` 监听 `[data-pane-hidden]` / `class` / `inert` / `hidden` + `IntersectionObserver`）延迟创建 WebGL 上下文并即时暂停动画，切回前台时自动唤醒。
