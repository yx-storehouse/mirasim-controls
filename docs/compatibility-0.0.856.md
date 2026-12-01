# Mirasim 0.0.854 / 0.0.856 使用控制区 4.5.5

完成 Mirasim 更新后，先等待当前会话任务结束，从系统托盘完整退出 Mirasim，再双击原来的 **01-安装或修复.bat**。启动器会拉取 **4.5.5** 并同时适配本机 **安装版 0.0.854（ABI 255）** 与 **缓存更新版 0.0.856（ABI 255）**。

如果 Mirasim 仍在运行，安装器尝试写入安装目录的 `app.asar` 时会安全回滚并提示占用（退出码 3）；完整退出托盘进程后重试即可。

## 这次为什么需要适配

- **Codex 模型粒度速度档位与原生入口并存**：`0.0.854` / `0.0.856` 后端将服务档位改为按模型聚合与校验（`serviceTiers` / `serviceTiersByModel`、`turnTier` 与结构化 `{ override, speed }` 结果），并在检测到 `model_provider` 为内置中转时受控抑制覆写。前端原生 `Effort` 菜单底部虽已加入速度页脚，但在自定义 API 提供方（如 `SUB2`）或中转路由下会隐藏，且不区分配对直连里的“跟随配置”和显式“标准（`default`）”。**4.5.5** 保留历史 `legacy` 兼容分支，新增 `model-scoped` 适配：向全局列表注入显式 `standard` 并映射为 `service_tier=default` / 单轮 `param: "default"`，同时保持 `byModel` / `serviceTiersByModel` 原样，既保留输入栏独立的 **Codex 速度选择器**，又避免直连模式原生菜单底部出现重复选项。
- **Claude 后端写入与长上下文解析**：`0.0.854` / `0.0.856` 在设置写入中新增 OpenCode 按模型查找可用推理强度，在目录读取中新增可选第三参数、`quotaRatioByModel` 及 Codex `serviceTiers`/`serviceTiersByModel` 展开，并在长上下文解析函数中加入内置名单窗口回退。**4.5.5** 已核对相关结构指纹，继续保持 **Claude Ultracode**、**Claude Fast** 双独立开关与原生 Sealed BYOK `ANTHROPIC_API_KEY` 认证修复。
- **前端分片结构与 `0.0.856` 动画菜单**：分片目录同步 `case "catalog"` 已原生写入 `serviceTiersByModel` 与 `serviceTier`，4.5.5 自动识别并在存在原生 `serviceTier` 时跳过重复键值，仅补充 `fastMode`、`ultracodeEnabled`、`serviceTiers`；窄屏紧凑路由改用 `ResizeObserver` 控制器 `reprobe()`，补丁通过 `controller.current?.reprobe()` 触发自适应重测；`0.0.854` 沿用已审核的 `Select` 组件，`0.0.856` 在 `Select` 列表内新增悬停高亮跟踪，两者均已纳入信任指纹并在结构变化时 fail closed。

## 2026-12-01 验证结果

- 使用本机真实 **安装版 0.0.854（ABI 255）** 与 **缓存版 0.0.856（ABI 255）** 原件完成前后端全量检测、补丁生成与 VM 行为验证：覆盖 Codex `standard` / `priority` / `ultrafast` / `default` / 中转抑制、`byModel` 保持不变，Claude Ultracode 与 Fast 独立持久化与合并参数，以及 BYOK Sealed API-key 与 >200k 长上下文阈值逻辑。
- 在隔离目录完成 `bundled:0.0.854` 与 `cache:0.0.856` 的安装、重复安装幂等跳过（`already-installed`）、原生 `Mirasim.exe`（`ELECTRON_RUN_AS_NODE=1`）读取修补后 `app.asar`，以及恢复操作对 `app.asar`、`server-main.cjs` 与分片渲染 JS 的 SHA-256 逐字节还原。
- 使用 Playwright Chromium 对 `0.0.854` 与 `0.0.856` 真实渲染产物与样式表进行端到端 UI 验证（桌面端、620/520/400px 窄屏、自定义提供方 `SUB2`、直连原生菜单无重复、Claude 双独立开关、OpenCode 原生模式、保存失败回退、外部点击关闭、`ResizeObserver` `reprobe()` 零溢出、明暗主题，全程无控制台或页面报错）。
- 对历史样本 `0.0.842` 完成回归对比，前端输出与 `prepared/0.0.842` 逐字节一致，并确认 `0.0.774` 至 `0.0.840` 历史兼容路径无回归；仓库发布清单 `release.json`（17 个 `runtime/` 文件）校验及全部 **72 项**自动化单元测试通过。
