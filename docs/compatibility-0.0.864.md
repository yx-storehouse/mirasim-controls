# Mira 0.0.863 / 0.0.864（ABI 263）兼容适配说明（补丁 4.8.4）

版本：`4.8.4`（兼容范围：Mirasim `0.0.842` / `0.0.854` / `0.0.856` / `0.0.857` / `0.0.859` + Mira `0.0.863` / `0.0.864`，ABI 255 / 257 / 259 / 263）

## 本次版本变化与适配要点

1. **桌面端更名为 `Mira`（`Mira.exe` / `Programs\Mira`）**
   - `0.0.863` / `0.0.864` 的 Windows 正式安装包 `Mira-0.0.864-win-x64.exe` 将主程序更名为 **`Mira.exe`**（已有用户从 `@mirasimdesktop` 原地迁移，新装可位于 `%LOCALAPPDATA%\Programs\Mira` 或 `%ProgramFiles%\Mira`）。
   - [runtime/bundled-manager.cjs](../runtime/bundled-manager.cjs) 新增 `selectBundledResources()` 与 `resolveExecutable()`：同时识别 `@mirasimdesktop`、`Mira`、`Mirasim` 目录（多目录共存时按 `package.json` 版本号自动选最新版），并优先读取 `Mira.exe`（回退 `Mirasim.exe`）校验 Electron ASAR 熔丝（实测 `0.0.864` 的 `Mira.exe` 仍为 `embeddedAsarIntegrityValidation: false`）。
   - [runtime/run.ps1](../runtime/run.ps1) 在内置 Electron 回退运行环境列表中补充 `Mira.exe` 候选路径（保留 UTF-8 BOM）。

2. **CodeBuddy `modelsUnread` 目录字段（前后端）**
   - 后端 [runtime/ultracode-backend.cjs](../runtime/ultracode-backend.cjs) 的 `catalog` 函数（`0.0.864` 为 `iai`）与前端 [runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs) 的 `deduplicatedCatalog` reducer 均为 CodeBuddy 新增了可选的 `modelsUnread` 字段。
   - 经结构指纹比对验证：移除该单一分支后，前后端结构哈希分别与 `0.0.854`–`0.0.859` 的可信哈希完全一致；已将新指纹加入白名单并完整保留原生 `modelsUnread` 传递。

3. **输入栏窄屏路由内联与 `flex-1` 布局守卫（前端）**
   - `0.0.864` 将窄屏（`sheet` 模式）的路由组件 `Hle` 移入单行横向 `data-composer="controls"` 内（样式由 `flex w-full` 改为 `flex min-w-0 flex-1`），同时为桌面端 `flex-1` 占位符加上 `!bn&&` 守卫。
   - [runtime/frontend-assets.cjs](../runtime/frontend-assets.cjs) 识别该内联变体后，不再把 Claude 窄屏双开关塞进 `Hle` 的 Fragment 内，而是独立挂载到 `data-composer="controls"` 外侧紧邻下方（与原生 `data-composer-route-override-mobile` 同级），避免窄屏挤压发送按钮；`0.0.840`–`0.0.859` 的旧布局输出保持逐字节不变。
   - [runtime/powertools-frontend.cjs](../runtime/powertools-frontend.cjs) 识别带可选守卫的 `(?:!@ID&&)?@ID.jsx("div",{className:"flex-1"})`，将 `MirasimPowertoolsComposerV1` 挂载到 `!bn&&` 之前，确保桌面与窄屏模式下 WebGL 流光、实时 `tok/s` 胶囊与用量看板均常驻，并原样保留 `!bn&&` 对 `flex-1` 的守卫。

## 验证记录

- 仓库单元测试：Linux 下 75/75 全部通过（含新增 [tests/compat-0.0.864.test.cjs](../tests/compat-0.0.864.test.cjs)），完整 86 项（含 Windows PowerShell 启动器测试）由 GitHub Actions Windows CI 验证。
- 真实 `Mira-0.0.864-win-x64.exe`（SHA-256 `ac7d22175a8bb5ff1994d685a6d0022aa7c2f02356239eba74e85c04dc9a4349`）隔离全流程验证：
  - 模拟 `@mirasimdesktop` 原地升级目录与 `Programs\Mira` 新装目录均正确识别 `bundled:0.0.864`（ABI 263）；
  - 真实 250 MB `Mira.exe` Electron 熔丝检查通过；
  - `server-main.cjs`（CommonJS）与修补后的 `back-link-tOSMvEUW.js` / `triage-pending-z-ymM0Q5.js`（ESM）均通过 Node.js 24 语法校验，7 个注入顶层导入符号全部命中；
  - 重打包 `app.asar`（455 项）与 `dist/renderer/integrity.json` 双层 SHA-256 校验通过；
  - 重复运行 `install` 正确返回 `already-installed`；
  - `restore` 逐字节恢复原始 `app.asar` 与 `server-main.cjs`（SHA-256 完全一致）。
