# MuseDesk Changelog

## v1.6.6
### 中文
- **底层性能与流畅度全面优化**：
  - 修复前端 `ResizeObserver` 随 `runtime` 频繁重建并反复触发主进程 `setBounds` 的性能消耗；主进程新增视图 bounds / 显隐 / 降频脏检查缓存
  - 配置写入升级为 `350ms` 防抖异步原子落盘（退出时同步 flush），移除 `getSnapshot()` 中重复调用系统密钥库解密 (`safeStorage`) 的开销
  - 分屏分割条改用 `requestAnimationFrame` 节流渲染（松手后落盘），快照推送合帧合并并仅在托盘关联字段变更时重建原生托盘菜单
  - 优化后台静默状态与内存轮询策略：窗口隐藏/最小化时暂停内存采集，空闲后台账号轮询降频至 `12.5s`，已同步完头像与名称的账号资料巡检自动退避
  - 对浮窗 (`#quick-ask` / `#snip-overlay`) 与低频重型弹窗实施前端懒加载分包 (`React.lazy`)，并加速弹窗背景毛玻璃抓图开启响应
- **基础桌面体验细节与修复**：
  - 修复 **Quick Ask** 速问浮窗在「跟随系统 + 系统深色模式」下错显示为浅色主题的问题
  - 切号及关闭弹窗后自动将键盘焦点还给右侧 AI 页面，支持直接打字与滚轮；所有设置与功能弹窗统一支持按 `Esc` 快捷关闭
  - 启动时自动校验并修正多显示器坐标越界（拔掉外接屏不再导致主窗口落在屏幕外）；深色模式下为子页面视图匹配深色底色消除唤醒白闪
  - macOS 上悬浮速问与框选截屏遮罩支持直接覆在全屏应用之上唤醒

### English
- **Performance & Responsiveness Pass**:
  - Removed redundant `ResizeObserver` teardown/recreation caused by `runtime` object updates and added native `WebContentsView` bounds/visibility/throttling dirty-checking
  - Upgraded `ConfigStore` persistence to 350ms debounced async atomic writes (with synchronous flush on quit) and removed repeated OS keychain (`safeStorage`) decryption inside `getSnapshot()`
  - Throttled split-pane divider dragging with `requestAnimationFrame` (persisting on release), microtask-coalesced snapshot IPC, and skipped redundant system tray menu rebuilds
  - Paused memory polling when hidden/minimized, backed off idle hidden-tab activity checks to 12.5s, and reduced profile polling frequency once an account has synced
  - Code-split floating windows (`#quick-ask`, `#snip-overlay`) and heavy modals via `React.lazy`, added `React.memo` on shell bars, and capped backdrop capture delay at 90ms so modals open instantaneously
- **Core Desktop Polish & Fixes**:
  - Fixed **Quick Ask** resolving to Light theme when `theme` is set to `system` under OS Dark Mode
  - Auto-restores keyboard focus to the active webview after switching accounts or closing modals, and added unified `Esc` dismissal across all modals
  - Clamps restored window coordinates to currently attached displays (prevents off-screen windows after unplugging external monitors) and matches `WebContentsView` background color to the active theme
  - Allows Quick Ask & Snip overlays to appear cleanly over full-screen Spaces on macOS

## v1.6.5
### 中文
- 新增 **全局悬浮速问条 (`Alt+Shift+Q`) & 区域截屏直贴 (`Alt+Shift+S`)**：任意界面按下热键随时唤出透明浮窗多选账号提问，或直接全屏框选截图（支持 HiDPI 高分屏准确裁剪），松手后自动附带截图直贴至 Muse / AI 输入框，三个全局快捷键均可在「设置」自定义
- 新增 **AES-256-GCM 端到端加密云同步 (WebDAV)**：本地 `scrypt` + `aes-256-gcm` 加密同步账号列表、工作区分组、技能 & MCP 库、记忆卡及可迁移设置（兼容坚果云 / Nextcloud 等，本地凭证受 `safeStorage` 保护，不上传登录 Cookie 与本地 PIN）
- 新增 **侧边栏工作区分组 & 共享背景 / 人设记忆卡**：支持为账号设置工作区分组（默认提供无 / 工作 / 创作 / 私人）并在侧边栏按组筛选与一键组休眠；新增「记忆卡」弹窗（内置常用模板），一键向任意账号填入或发送个人背景、项目上下文与输出风格
- 升级 **主流网页 AI & Personal Agent 可编辑网址下拉预设**：添加 / 编辑账号网址框支持下拉选择与关键词实时筛选，内置 23 个国内外主流站点（Muse AI、ChatGPT、Gemini、Google AI Studio、Claude、Grok、NotebookLM、DeepSeek、豆包、通义千问 / Qwen、Kimi、腾讯元宝、智谱清言、文心一言、Manus、Genspark、Coze、Perplexity、Poe、MiniMax Agent 等），并可随时自由输入自定义网址

### English
- Added **Global Quick Ask Spotlight (`Alt+Shift+Q`) & Region Screenshot-to-Muse (`Alt+Shift+S`)**: Trigger a transparent floating Quick Ask bar or HiDPI-aware screen region snip from anywhere to paste cropped screenshots straight into selected Muse / AI composers (all global shortcuts customizable in Settings)
- Added **AES-256-GCM Encrypted WebDAV Sync**: Client-side `scrypt` + `aes-256-gcm` encrypted cloud sync for accounts, groups, Skills & MCP hub, context cards, and portable preferences via Jianguoyun / Nextcloud / WebDAV (local credentials secured via `safeStorage`; excludes login cookies and local PIN)
- Added **Workspace Groups & Shared Context / Persona Cards**: Group accounts in the sidebar with quick filter tabs and per-group hibernation, plus reusable Context Cards (with starter templates) to pre-fill or send your bio, project context, and style rules in one click
- Upgraded **Account URL Editable Presets Combobox**: Categorized, searchable URL dropdown featuring 23 popular Global/China web AI & Personal Agent presets (Muse AI, ChatGPT, Gemini, Google AI Studio, Claude, Grok, DeepSeek, Doubao, Tongyi / Qwen, Kimi, Manus, Genspark, Coze, Perplexity, etc.) plus direct custom URL input

## v1.6.0
### 中文
- 新增 **带上下文接力切号（Context Handoff · `Ctrl+Shift+H`）**：自动提取当前账号最近对话上下文，智能推荐非冷却目标账号，支持编辑接力内容、一键新开 Muse 旁聊、顺便标记原账号冷却计时，支持「切换并填入输入框」或「切换并直接发送」
- 新增 **同题群发 / 多 AI 并排对比（Prompt Broadcast · `Ctrl+Shift+B`）**：一次输入顺序安全群发至多个勾选账号（兼容 Muse AI、Gemini、DeepSeek、ChatGPT、豆包、Kimi 等），支持自动双屏并排对比、可选新开旁聊与逐账号发送状态回显
- 新增 **后台生成状态监测与回复完成桌面通知**：零重排轻量监测各账号回复进度，侧边栏与分屏栏实时展示橙色呼吸灯与「回复中…」状态，生成期间自动防休眠与后台保活，回复完成后在后台或失焦时点亮未读红点并弹出原生系统桌面通知（点击直达账号，可在设置中随时开关）

### English
- Added **Context Handoff (`Ctrl+Shift+H`)**: Extracts recent turns from the active chat, auto-suggests a ready non-cooling account, supports editing the handoff prompt, opening a fresh Muse side chat, optionally marking a cooldown timer on the source account, and either pre-filling or auto-sending in one click
- Added **Prompt Broadcast / Multi-AI Compare (`Ctrl+Shift+B`)**: Sequentially and safely dispatches one prompt across any selected accounts (Muse AI, Gemini, DeepSeek, ChatGPT, Doubao, Kimi, etc.) with optional auto side-by-side Split Compare, optional new side chat, and per-account delivery status
- Added **Background Reply Watch & Completion Notifications**: Zero-reflow activity monitor tracks active generation with pulsing sidebar/split badges (`Replying…`), shields generating tabs from background hibernation/throttling, lights up unread dots, and triggers clickable native desktop notifications when replies complete (toggleable in Settings)

## v1.5.5
### 中文
- 新增完整 **中英双语界面与国际化 (i18n)** 支持（响应 GitHub Issue #2）：
  - **设置 → 外观与语言** 新增语言切换器：`跟随系统 (Auto)` / `简体中文` / `English`，默认根据操作系统区域 (`app.getLocale()`) 自动匹配，切换后即时生效
  - 全量覆盖渲染层界面（侧边栏、标题栏、分屏栏、命令面板、互动剧场、日程看板、技能与 MCP 共享中心、账号/设置弹窗、锁定屏、下载栏、页内查找等）
  - 同步本地化 Electron 主进程菜单、托盘菜单、右键菜单、环境备份/恢复弹窗、桌面通知与更新错误提示，以及「技能 & MCP 共享中心 / 双 Muse 互动剧场」内置提示词模板

### English
- Added full **bilingual Chinese / English UI & i18n support** (resolves GitHub Issue #2):
  - **Settings → Appearance & Language** adds a live language switcher (`Auto (System)` / `简体中文` / `English`), auto-detecting OS locale (`app.getLocale()`) on launch and applying immediately
  - Localized the entire renderer UI (sidebar, title bar, split bar, command palette, Dual-Muse Theater, Scheduled Tasks, Skills & MCP Hub, modals, lock screen, download bar, and find bar)
  - Localized Electron main-process application/tray/context menus, backup/restore dialogs, notifications, updater messages, and built-in prompts for Skills & MCP Hub and Dual-Muse Theater

## v1.5.4
- 彻底修复自定义网址账号（Gemini / AI Studio 等）Google OAuth 登录被拦截问题：新增智能浏览器标识 (`User-Agent` / `Sec-CH-UA` 请求头伪装) 与账号级 UA 切换（智能兼容 / 标准 Chrome / Firefox / 自定义 UA）
- 大幅优化多账号运行流畅度与打字/滚动卡顿：资料抓取消除全页面 DOM 遍历卡顿并改为仅按需温和轮询（45s），隐藏页面严格开启后台降频，内存采集降频并防抖，新增「最多同时保持活跃账号数」LRU 自动休眠（默认 3 个）
- 增强头像与名称自动同步：优化 `muse.ai` 顶部头像名称胶囊识别（Layout 0），并为非 Muse 自定义 AI 站点（豆包、DeepSeek、Kimi、Gemini 等）自动同步网页图标与品牌名称

## v1.5.3
- 修复本地 / stdio 类型的 VM 内置 MCP（如 `chrome-devtools-mcp`、`codebase-memory-mcp`、`lightpanda` 等无远程 URL 的工具）无法单项或一键批量同步的问题
- 新增 **macOS 原生支持（Apple Silicon `arm64` & Intel `x64`）**：提供 `.dmg` 安装镜像与 `.zip` 便携压缩包，自动通过 GitHub Actions 双平台构建发布
- 适配 macOS 原生界面与交互：`hiddenInset` 红绿灯标题栏、毛玻璃半透明材质 (`Vibrancy`)、原生应用/编辑/窗口菜单（支持 `⌘C/⌘V`、`⌘K/⌘M/⌘1~9` 快捷键与 Dock 点击唤起）
- `.zip` 完整环境备份与恢复全面支持 macOS（基于系统 `zip` / `unzip`），并升级至 `1024×1024` 高清 Retina 应用图标

## v1.5.2
- 「技能 & MCP 共享中心」新增「一键全量导入」按钮，可将筛选出的全部未安装 Skill 与 MCP 一次性合并发送给指定 Muse 账号，不再需要逐条点击同步

## v1.5.1
- 新增英文版仓库说明文档（`README.en.md`）及中/英文切换入口
- 新增 `CHANGELOG.md` 并在 GitHub Actions 发版时自动提取版本更新说明同步至 GitHub Releases
- 增强应用内检查更新弹窗（设置 → 软件更新）：检查后直观展示对应版本的更新内容卡片，并支持查看发布页链接
- English documentation (`README.en.md`), structured release notes in GitHub Releases, and detailed in-app changelog display after checking for updates

## v1.5.0
- 按 `muse.ai` 真实页面结构重写「双 Muse 互动剧场」，采用精准选择器与原生真点击，解决「开启旁聊」无反应与抓取回复失败问题
- 新增「技能 & MCP 共享中心」：盘点并收录各账号自定义 Skill（`SKILL.md`）与远程 MCP Connector，一键同步到其他 Muse 账号
- 开启应用内更新静默安装（从本版本升级至后续版本起不再弹出 NSIS 安装向导）

## v1.4.1
- 优化互动剧场窄屏提取与一键直传体验

## v1.4.0
- 新增「双 Muse 互动剧场」（支持原生旁聊、防记忆污染声明、单步转发与 2/3/5 轮自动接龙）
- 新增「桌面迷你伴侣小窗 (`Ctrl+M`)」置顶窄窗模式
- 新增「随 Muse 头像自动适配配色」与「多号预定任务聚合看板」
