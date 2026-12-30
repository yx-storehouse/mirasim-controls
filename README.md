# Mirasim 控制区：Git 自动更新入口

固定使用同一套 BAT。每次运行先检查本仓库 `main` 分支，下载并校验最新补丁脚本，再安装或执行所选操作，无须为日常补丁更新重新下载压缩包。

仓库：<https://github.com/yx-storehouse/mirasim-controls>，当前为私有仓库。补丁提供 Codex 速度选择、Claude Fast 开关、Claude Ultracode 开关、Antigravity `/boost` 多级子代理增强，以及内置 **Mirasim Powertools**（文本框运行流光动效、输入栏实时 `tok/s` 速度与上下文环、`agy-powertools` 同款多智能体用量看板）。

## 一次准备，以后直接双击

1. 安装 Git for Windows。私有仓库需要具有访问权限的 GitHub 登录；推荐安装 GitHub CLI 并运行一次 `gh auth login`。
2. 保留四个 BAT 与 `bootstrap.ps1` 在同一目录，或者克隆本仓库后直接使用根目录的 BAT。
3. 需要安装补丁时，等待 Mirasim 任务结束，从系统托盘退出 Mirasim，再运行 **01-安装或修复.bat**。完成后重新打开 Mirasim。

本机已经配置 Git、GitHub CLI 和账号登录，可直接使用。其他电脑首次使用时需要自行登录有权访问此仓库的账号。启动器通过现有 GitHub CLI 或 Git 凭据管理器认证，不在脚本中保存 Token。

| 固定入口 | 作用 |
|---|---|
| `01-安装或修复.bat` | 检查脚本更新，然后安装、升级或修复三项控制 |
| `02-查看状态.bat` | 检查脚本更新，然后查看实际补丁状态 |
| `03-恢复原版.bat` | 检查脚本更新，然后使用已校验的原件备份恢复 |
| `04-导出兼容报告.bat` | 检查脚本更新，然后导出当前版本的兼容信息 |

补丁运行需要 Node.js 20+；没有单独安装 Node 时，继续尝试 Mirasim 内置运行环境。启动器不终止正在运行的 Mirasim 或模型任务。安装目录的文件被占用时，会回滚并提示退出 Mirasim 后重试。

## 更新时发生什么

启动器读取远端 `main` 的提交号。已是最新时直接使用本地版本；有新提交时，先把该提交的 `runtime/` 和 `release.json` 放入独立临时目录，校验路径、文件集合和 SHA-256，再切换到新版本。运行窗口会显示补丁版本和 Git 提交号。

日常补丁更新只需维护者推送新脚本，用户继续双击原来的 BAT。固定启动器使用发布协议 1；仅在启动器自身或发布协议发生不兼容变更时，才可能需要重新分发启动器。

断网或远端暂时不可用时，有完整缓存会明确提示“无法确认是最新版本”，重新校验缓存后继续执行；首次运行没有有效缓存时会停止。下载内容校验失败不会切换当前版本，也不会执行错误的新内容。

| 本机位置 | 用途 |
|---|---|
| `%LOCALAPPDATA%\MirasimControls\repository.git` | 拉取本仓库的 Git 对象缓存 |
| `%LOCALAPPDATA%\MirasimControls\releases\<提交号>` | 每个提交的独立运行快照 |
| `%LOCALAPPDATA%\MirasimControls\current.json` | 当前已校验版本、提交号和清单哈希 |
| `%LOCALAPPDATA%\MirasimControls\diagnostics` | 固定的兼容报告目录 |
| `%USERPROFILE%\.mirasim-extras\speed-picker` | 各 Mirasim 版本的程序原件备份 |

恢复和故障诊断也可显式使用已有缓存：

```powershell
.\bootstrap.ps1 -Action restore -Offline
.\bootstrap.ps1 -Action diagnose -Offline
```

不要编辑缓存中的运行快照。维护代码应修改仓库中的 `runtime/`，更新清单并推送。缓存被修改时，校验会拒绝执行。

## 控制项与兼容性

- **Codex 速度**：跟随配置、标准、Fast、Ultrafast；独立于推理强度。
- **Claude Fast**：明确开启或关闭 Fast；未显式选择前保持原生设置继承。
- **Claude Ultracode**：独立启用原生 Ultracode 编排行为，同时保留所选推理强度；关闭开关不强制抹除其他原生来源的模式设置。
- **Antigravity `/boost` 与多级子代理增强（4.6.0 新增）**：补全 `/boost`、`/goal`、`/plan`、`/grill-me`、`/teamwork`、`/schedule`、`/browser`、`/learn` 快捷提示与实时 ACP `available_commands_update` 合并；递归追踪 L1 -> L2/L3 嵌套子代理卡片并修复 L1 等待子代理或后台任务时提前误标 `done` 及 10 分钟静默超时问题；支持展开查看 Antigravity 子代理的完整 Brief、轨迹与完整报告。[4.6.0 Antigravity `/boost` 说明](docs/antigravity-boost-4.6.0.md)
- **Mirasim Powertools 遥测与用量看板（4.8.0 原生主题重构 + WebGL 流光）**：内置免外挂的 WebGL SDF 输入框运行流光边框动效（精确贴合外边框零偏移，5 套配色含跟随主题 + 实时预览 + 速度调节）、输入栏常驻圆形上下文进度环与可点击 `tok/s` 速度胶囊（点击展开同款 `会话统计` 浮窗：轮次/步数、均值/峰值/最近速度、`近期吞吐趋势` 平滑曲线、可折叠 `更多统计`、模型/工具用时与首字延迟），完整 Powertools 看板严格跟随 Mirasim 当前主题配色（浅色 / 深色 / Darcula / Solarized 等），提供概览 KPI + 面积图、7×53 用量热力图、32 槽模型健康时间线、Token & 费用分布环形图、项目用量统计（环形图 + 28 槽活动条 + 一键钻取）、模型数据明细表、9 列请求事件表（速度/延迟双行、缓存命中率色阶与缓存掉落提示）、错误事件、额度、可编辑单价与设置。[4.8.0 Powertools 说明](docs/powertools-4.8.0.md)

**Mirasim 0.0.854 / 0.0.856 / 0.0.857 / 0.0.859 与 Mira 0.0.863–0.0.940（ABI 255 / 257 / 259 / 263 / 265 / 266 / 274 / 278 / 279 / 286 / 314 / 317 / 328 / 351 / 363 / 377）当前使用补丁 4.8.18。** 已装过 4.8.x / 4.7.x / 4.6.0 / 4.5.x 的机器双击原来的 `01-安装或修复.bat` 会自动拉取最新版本并识别为可无损升级（兼容更名后的 `Mira.exe`）；完成 Mira / Mirasim 更新后，从托盘退出并运行即可。[0.0.940（ABI 377）适配说明](docs/compatibility-0.0.940.md) · **4.8.18 适配 Mira 0.0.940（ABI 377），覆盖移除 `platformLargeWindow` 后的 `setter`/`defaults`/`catalog`、Antigravity `onNotification` 叙述过滤，以及子代理拒绝/取消错误（`refused`）结算为 `failed`。** · [0.0.937（ABI 363）适配说明](docs/compatibility-0.0.937.md) · **4.8.17 适配 Mira 0.0.937（ABI 363），覆盖 Claude sealed 代理可选 `hop` 转发参数与 Antigravity `onNotification` 叙述状态重置。** · [0.0.931 / 0.0.933（ABI 351）适配说明](docs/compatibility-0.0.933.md) · **4.8.16 适配稳定版 Mira 0.0.931 与最新版 0.0.933（ABI 351），覆盖 Codex `y2r` 单轮 `follow`/中转速度映射、Claude `autoCompactNative` 设置与目录字段，以及 Antigravity 异步刷新 SQLite WAL 缓存包装器。** · [0.0.919（ABI 328）适配说明](docs/compatibility-0.0.919.md) · **4.8.15 适配 Mira 0.0.919（ABI 328），覆盖新版 `--settings {"ultracode":true}` 插件机制、Codex `platformLargeWindow` 与 Antigravity `antigravityOrchestrator` 目录字段、Claude sealed 代理 `holder` 权限参数，以及 Antigravity BYOK Responses 桥接 32 槽位置顶。** · [0.0.909（ABI 314）/ 0.0.911（ABI 317）适配说明](docs/compatibility-0.0.911.md) · **4.8.14 适配稳定版 Mira 0.0.909（ABI 314）与最新版 0.0.911（ABI 317），覆盖前后端新增的 `modelDiscoveryError` 目录字段。** · [0.0.907（ABI 314）适配说明](docs/compatibility-0.0.907.md) · **4.8.13 适配 Mira 0.0.907（ABI 314），覆盖 Codex `memories` 与路由过滤版 `catalog`、Claude sealed 代理 `codexTools`/`TTi` 转发链校验、Antigravity `onNotification` 与历史初始化器，以及跨分片 `Effort` 组件与 `modelsLoading` 目录字段。** · [0.0.896 / 0.0.898（ABI 286）适配说明](docs/compatibility-0.0.896.md) · **4.8.12 适配 Mira 0.0.898（ABI 286），兼容新增的 `antigravityRunMode` 设置校验、默认读取与目录字段展开。** · **4.8.11 适配 Mira 0.0.896（ABI 286），覆盖新版 `catalog` / `merge`、Claude BYOK `CLAUDE_CODE_THINKING_DISPLAY_UPDATES` 常量校验、Antigravity `readSubAgentTrail` 原生兜底与同步/异步共用会话状态映射 `FOs`，以及新版 `Select` / `Route` / `Effort` 控件。** · [0.0.883 / 0.0.886 / 0.0.887 适配说明](docs/compatibility-0.0.886.md) · **4.8.10 适配 Mira 0.0.883（ABI 274）、0.0.886（ABI 278）与 0.0.887（ABI 279），完整保留 Codex 速度、Claude Fast / Ultracode / BYOK 认证修复、Antigravity `/boost` 与 BYOK 32 槽位置顶（含 GenAI `models/` 前缀规范化），以及 Powertools 4.8.9 软渲染降级与原生高刷不限帧。** · [0.0.881 适配与修复说明](docs/compatibility-0.0.881.md) · **4.8.9 修复软件渲染（WARP / SwiftShader）下 Powertools WebGL 流光边框打满 CPU 并引发 `AppHangB1` 假死的问题（自动降级为无模糊轻量 SVG、持续严重阻塞自动熔断、后台隐藏分屏暂停渲染并延迟创建 WebGL 上下文，硬件加速下保持聚焦态原生刷新率不限帧）。** · **4.8.8 适配 Mira 0.0.881（ABI 274），并修复 Antigravity BYOK 网关返回超过 32 个模型时 `agy.EXE` 截断导致 `Unknown model ID`（A08 / HTTP 404）的问题，同时完整保留 Tier 3 自动发现的 `max_completion_tokens = 65535` 上限。** · [0.0.875 / 0.0.877 适配说明](docs/compatibility-0.0.877.md) · [0.0.868 适配说明](docs/compatibility-0.0.868.md) · [0.0.863 / 0.0.864 适配说明](docs/compatibility-0.0.864.md) · [4.8.x Powertools 说明](docs/powertools-4.8.0.md) · [4.6.0 `/boost` 增强说明](docs/antigravity-boost-4.6.0.md) · [0.0.854 / 0.0.856 基础适配说明](docs/compatibility-0.0.856.md)

此前已适配的版本包括 0.0.824（ABI 227）、0.0.827（ABI 231）、0.0.828（ABI 233）、0.0.830（ABI 234）、0.0.840（ABI 243）和 0.0.842（ABI 245）。[0.0.842](docs/compatibility-0.0.842.md) · [0.0.840 输入栏](docs/compatibility-0.0.840.md) · [0.0.830 中转设置](docs/compatibility-0.0.830.md) · [0.0.828 安装包](docs/compatibility-0.0.828.md) · [Claude Fast 认证修复](docs/claude-fast-auth-4.5.1.md) · [0.0.824](docs/compatibility-0.0.824.md) · [0.0.827](docs/compatibility-0.0.827.md)

4.5.0发布时，旧版 `0.0.750、0.0.761、0.0.771、0.0.774、0.0.785、0.0.787、0.0.792` 的后端和前端候选输出已回归确认，与4.4.0逐字节一致；这是4.5.0的历史验证结论，相关说明见 [0.0.792安装包验证](docs/compatibility-0.0.792.md)。脚本自动更新不代表自动猜测任意新版结构；没有已验证适配的新Mirasim版本，仍会导出兼容报告并停止写入。

设置影响后续请求；补丁不会改写原生 Claude `settings.json` 或 Codex `config.toml`。上游是否提供实际加速取决于模型、账号及端点。

## 维护者发布更新

推荐直接修改仓库中的 `runtime/`。若已在本地版本目录完成适配，可按明确文件清单导入：

```powershell
node scripts/update-runtime.cjs "C:\path\to\adapted-controls"
```

导入仅接受明确登记的21个运行文件，保留运行时编码，并让兼容报告输出到固定缓存目录。真实应用原包、版本样本、账户资料与运行备份不属于发布文件。

发布前：

```powershell
node scripts/release-manifest.cjs
node scripts/release-manifest.cjs --check
node --test tests/*.test.cjs
git add runtime release.json scripts tests docs README.md bootstrap.ps1 .github .gitattributes .gitignore
git commit -m "Adapt controls to the new Mirasim version"
git push origin main
```

`main` 是用户启动器直接读取的发布分支，推送前须完成相应版本的结构核对和验证。CI 使用 Windows、Node.js 24，检查清单及不依赖应用原包的更新、安装、恢复测试。真实版本适配还需在本机保存的样本上验证，不能只靠通用 CI 判定兼容。

## 源码结构

`bootstrap.ps1` 和根目录 BAT 是固定入口；`runtime/` 是随 Git 提交更新的补丁引擎；`release.json` 描述运行文件及其哈希；`scripts/` 提供导入和清单生成；`tests/` 使用模拟程序文件及本地 Git 仓库验证更新和恢复，不依赖账户或在线模型。
