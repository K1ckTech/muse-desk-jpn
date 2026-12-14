# MuseDesk Changelog

## v1.6.6
### 日本語
- **パフォーマンスと操作レスポンスの全面最適化**：
  - `runtime` 更新に伴うフロントエンド `ResizeObserver` の頻繁な再生成とメインプロセス `setBounds` の重複呼び出しを解消し、メインプロセスにビューの bounds / 表示状態 / スロットリングの差分チェックキャッシュを追加
  - 設定の保存処理を `350ms` デバウンス付き非同期アトミック書き込みへアップグレード（終了時は同期フラッシュ）し、`getSnapshot()` 内での OS キーチェーン復号 (`safeStorage`) の重複呼び出しを排除
  - 分割バーのドラッグを `requestAnimationFrame` でスロットリング（ドロップ時に永続化）、スナップショット通知のバッチ統合、およびトレイ関連フィールド変更時のみのネイティブトレイメニュー再構築を実施
  - バックグラウンド状態とメモリ監視のポーリング戦略を最適化：非表示・最小化中はメモリ取得を停止し、アイドル中バックグラウンドアカウントの巡回間隔を `12.5s` に延長、アバター・名前同期済みアカウントのプロフィール巡回頻度を自動バックオフ
  - フローティングウィンドウ (`#quick-ask` / `#snip-overlay`) と重量級モーダルを `React.lazy` で遅延読み込み・コード分割し、モーダル背景ぼかしキャプチャの待ち時間を短縮
- **デスクトップ体験のブラッシュアップと修正**：
  - **Quick Ask** ウィンドウが「システムに従う + OS ダークモード」環境でライトテーマとして表示される不具合を修正
  - アカウント切替後やモーダル終了後にキーボードフォーカスを自動で右側の AI ページへ戻すように改善し、全設定・機能モーダルで `Esc` による終了に統一対応
  - 起動時にマルチモニターの座標範囲外を自動検証・補正（外部ディスプレイ切断後にウィンドウが画面外へ出る問題を解消）し、ダークモード時の子ビュー背景色を合わせて起動時の白フラッシュを防止
  - macOS でクイック質問バーと範囲キャプチャオーバーレイをフルスクリーンアプリ上にも直接表示できるよう改善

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
### 日本語
- **グローバルクイック質問バー (`Alt+Shift+Q`) & 画面範囲キャプチャ送信 (`Alt+Shift+S`)** を追加：どの画面からでもホットキーで透明なフローティング質問バーや HiDPI 対応の画面範囲キャプチャを呼び出し、選択した Muse / AI の入力欄へ自動でスクリーンショットを貼り付け可能（3 つのグローバルショートカットは「設定」でカスタマイズ可）
- **AES-256-GCM エンドツーエンド暗号化クラウド同期 (WebDAV)** を追加：ローカルで `scrypt` + `aes-256-gcm` 暗号化し、アカウント一覧・ワークスペースグループ・スキル & MCP ハブ・コンテキストカード・移行可能な設定を同期（Jianguoyun / Nextcloud 等に対応、ローカル認証情報は `safeStorage` で保護し、ログイン Cookie と PIN はアップロードしません）
- **サイドバーのワークスペースグループ & 共有コンテキストカード** を追加：アカウントのグループ分け（初期候補：なし / 仕事 / 創作 / プライベート）と絞り込み・グループ一括休止に対応。さらにテンプレート付きの「コンテキストカード」モーダルを追加し、自己紹介・プロジェクト背景・出力スタイルをワンクリックで入力または送信可能
- **主要 Web AI & パーソナルエージェントの編集可能 URL プリセットドロップダウン** を強化：アカウント追加・編集時の URL 入力欄でキーワード検索付きドロップダウンに対応し、23 の主要サイト（Muse AI、ChatGPT、Gemini、Google AI Studio、Claude、Grok、NotebookLM、DeepSeek、Doubao、Tongyi Qianwen / Qwen、Kimi、Tencent Yuanbao、Zhipu Qingyan、ERNIE Bot、Manus、Genspark、Coze、Perplexity、Poe、MiniMax Agent 等）を内蔵。任意のカスタム URL も直接入力可能

### English
- Added **Global Quick Ask Spotlight (`Alt+Shift+Q`) & Region Screenshot-to-Muse (`Alt+Shift+S`)**: Trigger a transparent floating Quick Ask bar or HiDPI-aware screen region snip from anywhere to paste cropped screenshots straight into selected Muse / AI composers (all global shortcuts customizable in Settings)
- Added **AES-256-GCM Encrypted WebDAV Sync**: Client-side `scrypt` + `aes-256-gcm` encrypted cloud sync for accounts, groups, Skills & MCP hub, context cards, and portable preferences via Jianguoyun / Nextcloud / WebDAV (local credentials secured via `safeStorage`; excludes login cookies and local PIN)
- Added **Workspace Groups & Shared Context / Persona Cards**: Group accounts in the sidebar with quick filter tabs and per-group hibernation, plus reusable Context Cards (with starter templates) to pre-fill or send your bio, project context, and style rules in one click
- Upgraded **Account URL Editable Presets Combobox**: Categorized, searchable URL dropdown featuring 23 popular Global/China web AI & Personal Agent presets (Muse AI, ChatGPT, Gemini, Google AI Studio, Claude, Grok, DeepSeek, Doubao, Tongyi / Qwen, Kimi, Manus, Genspark, Coze, Perplexity, etc.) plus direct custom URL input

## v1.6.0
### 日本語
- **コンテキスト引き継ぎ切替（Context Handoff · `Ctrl+Shift+H`）** を追加：現在のアカウントから直近の会話コンテキストを自動抽出し、クールダウン中でない引き継ぎ先アカウントを推奨。内容の編集、Muse サイドチャットの新規作成、引き継ぎ元のクールダウン設定に対応し、「切り替えて入力欄に挿入」または「切り替えてそのまま送信」が可能
- **一斉送信 / マルチ AI 比較（Prompt Broadcast · `Ctrl+Shift+B`）** を追加：1 回の入力で選択した複数アカウント（Muse AI、Gemini、DeepSeek、ChatGPT、Doubao、Kimi 等）へ安全に順次送信。自動左右分割比較、新規サイドチャット、アカウント別の送信ステータス表示に対応
- **バックグラウンド生成監視 & 返信完了デスクトップ通知** を追加：軽量なアクティビティ監視で返信生成中にサイドバー・分割バーへオレンジのパルスと「返信中…」を表示し、生成中の休止を防止。バックグラウンドや非フォーカス時に返信が完了すると未読ドットを点灯し、クリックで移動できるネイティブデスクトップ通知を表示（設定でオン/オフ可能）

### English
- Added **Context Handoff (`Ctrl+Shift+H`)**: Extracts recent turns from the active chat, auto-suggests a ready non-cooling account, supports editing the handoff prompt, opening a fresh Muse side chat, optionally marking a cooldown timer on the source account, and either pre-filling or auto-sending in one click
- Added **Prompt Broadcast / Multi-AI Compare (`Ctrl+Shift+B`)**: Sequentially and safely dispatches one prompt across any selected accounts (Muse AI, Gemini, DeepSeek, ChatGPT, Doubao, Kimi, etc.) with optional auto side-by-side Split Compare, optional new side chat, and per-account delivery status
- Added **Background Reply Watch & Completion Notifications**: Zero-reflow activity monitor tracks active generation with pulsing sidebar/split badges (`Replying…`), shields generating tabs from background hibernation/throttling, lights up unread dots, and triggers clickable native desktop notifications when replies complete (toggleable in Settings)

## v1.5.5
### 日本語
- **バイリンガル UI & 国際化 (i18n)** に全面対応（GitHub Issue #2 対応）：
  - **設定 → 外観・言語・ウィンドウ質感** にリアルタイム言語スイッチャーを追加（`システムに従う` / `日本語` / `English`）。OS ロケール (`app.getLocale()`) に自動追従し、切り替え後すぐに反映
  - レンダラー UI 全体（サイドバー、タイトルバー、分割バー、コマンドパレット、デュアル Muse シアター、スケジュールタスク、スキル & MCP 共有ハブ、各種モーダル、ロック画面、ダウンロードバー、ページ内検索等）を完全ローカライズ
  - Electron メインプロセスのメニュー、トレイメニュー、右クリックメニュー、バックアップ/復元ダイアログ、デスクトップ通知、更新エラーメッセージ、および「スキル & MCP 共有ハブ / デュアル Muse シアター」の内蔵プロンプトテンプレートをローカライズ

### English
- Added full **bilingual Chinese / English UI & i18n support** (resolves GitHub Issue #2):
  - **Settings → Appearance & Language** adds a live language switcher (`Auto (System)` / `简体中文` / `English`), auto-detecting OS locale (`app.getLocale()`) on launch and applying immediately
  - Localized the entire renderer UI (sidebar, title bar, split bar, command palette, Dual-Muse Theater, Scheduled Tasks, Skills & MCP Hub, modals, lock screen, download bar, and find bar)
  - Localized Electron main-process application/tray/context menus, backup/restore dialogs, notifications, updater messages, and built-in prompts for Skills & MCP Hub and Dual-Muse Theater

## v1.5.4
- カスタム URL アカウント（Gemini / AI Studio 等）で Google OAuth ログインがブロックされる問題を完全に修正：スマート User-Agent（`User-Agent` / `Sec-CH-UA` ヘッダー偽装）とアカウント別 UA 切替（スマート互換 / 標準 Chrome / Firefox / カスタム UA）を追加
- 複数アカウント運用時のパフォーマンスと入力・スクロールの引っかかりを大幅に改善：プロフィール取得の全 DOM 走査を廃止しオンデマンドの緩やかなポーリング（45秒）へ変更、非表示タブのバックグラウンドスロットリング強化、メモリ計測の間引きとデバウンス、「同時アクティブアカウント数の上限」LRU 自動休止（デフォルト 3 件）を追加
- アバターと名前の自動同期を強化：`muse.ai` 上部のアバター・名前カプセル認識（Layout 0）を最適化し、Muse 以外のカスタム AI サイト（Doubao、DeepSeek、Kimi、Gemini 等）のファビコンとブランド名も自動同期に対応

## v1.5.3
- ローカル / stdio タイプの VM 内蔵 MCP（`chrome-devtools-mcp`、`codebase-memory-mcp`、`lightpanda` などのリモート URL を持たないツール）が個別・一括同期できない問題を修正
- **macOS ネイティブ対応（Apple Silicon `arm64` & Intel `x64`）** を追加：`.dmg` および `.zip` パッケージを提供し、GitHub Actions でのマルチプラットフォーム自動ビルドに対応
- macOS ネイティブ UI と操作への最適化：`hiddenInset` 信号機タイトルバー、半透明マテリアル (`Vibrancy`)、ネイティブアプリ/編集/ウィンドウメニュー（`⌘C/⌘V`、`⌘K/⌘M/⌘1~9` ショートカットおよび Dock クリック復帰対応）
- `.zip` フル環境バックアップ・復元を macOS にも全面対応（システム `zip` / `unzip` 利用）し、`1024×1024` 高解像度 Retina アプリアイコンへ刷新

## v1.5.2
- 「スキル & MCP 共有ハブ」に「一括インポート」ボタンを追加し、絞り込んだ未導入 Skill と MCP をまとめて指定の Muse アカウントへ一度に同期可能に改善

## v1.5.1
- 英語版 README（`README.en.md`）と言語切替リンクを追加
- `CHANGELOG.md` を追加し、GitHub Actions リリース時に該当バージョンの更新内容を自動抽出して GitHub Releases へ反映
- アプリ内の更新確認表示（設定 → ソフトウェア更新）を強化し、更新内容カードとリリースページリンクを表示
- English documentation (`README.en.md`), structured release notes in GitHub Releases, and detailed in-app changelog display after checking for updates

## v1.5.0
- `muse.ai` の実ページ構造に合わせて「デュアル Muse シアター」を刷新し、高精度セレクタとネイティブクリックにより「サイドチャット開始」無反応や返信取得失敗を解消
- 「スキル & MCP 共有ハブ」を追加：各アカウントのカスタム Skill（`SKILL.md`）とリモート MCP コネクタを棚卸しして他 Muse アカウントへワンクリック同期
- アプリ内アップデートのサイレントインストールを有効化（本バージョン以降の更新では NSIS ウィザードを表示せず更新可能）

## v1.4.1
- デュアル Muse シアターの狭幅表示での抽出および転送体験を改善

## v1.4.0
- 「デュアル Muse シアター」を追加（ネイティブサイドチャット、長期記憶保護プロンプト、単ステップ転送、2/3/5 ラウンド自動リレー対応）
- 「ミニコンパニオンウィンドウ (`Ctrl+M`)」の最前面コンパクトモードを追加
- 「Muse アバター連動の動的配色」と「スケジュールタスク集約ボード」を追加
