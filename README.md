<div align="center">

<img src="docs/images/banner.png" alt="MuseDesk Warm Folio Banner" width="760" />

# MuseDesk

**Muse AI および主要な Web 版 AI / パーソナルエージェント向けに作られた Warm Folio 質感のマルチアカウント・デスクトップワークスペース**

Muse AI の複数アカウント同時ログインに対応し、ChatGPT・Gemini・Claude・Grok・DeepSeek・Doubao（豆包）・Tongyi Qianwen（通義千問）・Kimi・Manus などの Web AI を一元管理 · アバターと名前のリアルタイム同期 · アバター連動の動的アクセント配色 · デュアル Muse シアター · 一斉送信比較 · コンテキスト引き継ぎ切替 · スキル & MCP 共有ハブ

<p>
  <a href="https://github.com/Uki1206/muse-desk/releases/latest"><img src="https://img.shields.io/github/v/release/Uki1206/muse-desk?style=flat-square&color=2E5242&label=Release" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows%20%26%20macOS-A34E2E?style=flat-square" alt="Windows and macOS" />
  <img src="https://img.shields.io/badge/Built%20with-Electron%20%2B%20React-3B5998?style=flat-square" alt="Electron + React" />
  <img src="https://img.shields.io/github/license/Uki1206/muse-desk?style=flat-square&color=6E7065" alt="MIT License" />
</p>

**日本語** | [English](./README.en.md)

</div>

---

## ダウンロードとインストール

[GitHub Releases](https://github.com/Uki1206/muse-desk/releases/latest) から最新バージョンを直接ダウンロードできます：

- **Windows インストーラー版**：`MuseDesk-Setup-x.x.x.exe`（標準の Windows インストールウィザード。インストール先やデスクトップショートカットを指定でき、以降はアプリ内でのサイレント更新に対応）
- **Windows ポータブル版**：`MuseDesk-Portable-x.x.x.exe`（インストール不要でダブルクリックするだけで起動可能）
- **macOS (Apple Silicon / M チップ)**：`MuseDesk-x.x.x-mac-arm64.dmg`（または `.zip`）
- **macOS (Intel チップ)**：`MuseDesk-x.x.x-mac-x64.dmg`（または `.zip`）

> macOS で初回起動時に「壊れているため開けません / 開発元を検証できません」と表示される場合は、Apple の公証証明書がないためです。ターミナルで以下のコマンドを一度実行すると正常に起動できます：
> ```bash
> xattr -cr /Applications/MuseDesk.app
> ```

## 画面プレビュー

### デュアル Muse シアター & アバター連動の動的配色

> 分割モードで「シアター」をオンにすると、Muse ネイティブの「サイドチャット」を自動で開き、長期記憶への書き込み防止プロンプトを付与します。1 ステップ転送や複数ラウンドの自動リレーディベートに対応し、フォーカスするアカウントを切り替えると、テーマのアクセントカラーが Muse アバターの基調色に合わせて滑らかに変化します。

<div align="center">
  <img src="docs/images/dual-theater.png" alt="Dual-Muse Interactive Theater" width="880" />
</div>

<br />

<table>
  <tr>
    <td width="50%" align="center">
      <strong>2 画面並列 &amp; アバター・名前の自動同期</strong><br />
      <sub>アカウントごとに完全分離して動作し、各 Muse に設定されたアバターと名前を自動取得</sub>
      <br /><br />
      <img src="docs/images/split-avatars.png" alt="Split Screen & Profile Sync" />
    </td>
    <td width="50%" align="center">
      <strong>スキル &amp; MCP 共有ハブ（すりガラスモーダル）</strong><br />
      <sub>導入済みのカスタム Skill とリモート / ローカル VM MCP を棚卸しし、他アカウントへ一括同期</sub>
      <br /><br />
      <img src="docs/images/skills-mcp-hub.png" alt="Shared Skills & MCP Hub" />
    </td>
  </tr>
</table>

<div align="center">
  <p><strong>ミニコンパニオンウィンドウ（<code>Ctrl+M</code>）</strong><br />
  <sub><code>420×680</code> の最前面ミニウィンドウへワンクリックで折りたたみ、上部のアバターカプセルで瞬時にアカウント切替。解除時は元のウィンドウ配置を正確に復元</sub></p>
  <img src="docs/images/mini-companion.png" alt="Desktop Mini Companion Mode" width="340" />
</div>

## 主な機能

- **完全なセッション分離**：各アカウントに独立した `persist:muse-acct-<id>` セッションパーティションを割り当て、Cookie・LocalStorage・キャッシュを完全に隔離。サードパーティの OAuth ログインポップアップも現在のアカウントパーティションを自動継承します。
- **主要 AI / パーソナルエージェントの URL プリセット & 互換性**：Muse AI 向けに最適化しつつ、ドロップダウンから **ChatGPT、Gemini、Google AI Studio、Claude、Grok、NotebookLM、DeepSeek、Doubao（豆包）、Tongyi Qianwen（通義千問） / Qwen、Kimi、Tencent Yuanbao（騰訊元宝）、Zhipu Qingyan（智譜清言）、ERNIE Bot（文心一言）、Manus、Genspark、Coze（扣子）、Perplexity、Poe、MiniMax Agent** などの主要 Web AI・エージェントをすぐ選択可能（任意のカスタム URL も直接入力可）。スマート UA 偽装により Google / Gemini ログインにも完全対応します。
- **マルチアカウント常駐 & 高速切替**：Electron `WebContentsView` を採用し、アカウント切替時はビューの表示状態のみを切り替えるため、ページを再読み込みせず状態を保持します。
- **2 アカウント左右分割**：ワンクリックで 2 画面並列表示を切り替え、分割バーのドラッグで比率をリアルタイム調整（25%–75%）できます。
- **Warm Folio 質感の UI**：温かみのある紙面キャンバス、クリーム色のフローティングカード、フォレストグリーンのアクセントインク、ブックマークリボン、Windows 11 Mica マテリアルを備え、ライト（Warm Folio）とダーク（Espresso）の 2 モードを提供します。
- **バックグラウンド先読み**：メインアカウント起動後に他アカウントをバックグラウンドで事前読み込みし、初回切替時の白画面待ちを解消します。
- **Muse アバター & 名前の自動同期**：新規アカウントは初期状態で `Muse 1` / `Muse 2` とカスタムマスコットを表示し、ログイン後にページ内のアバターと名前を自動取得します（カスタム画像のアップロードや自動同期へのリセットも対応）。
- **アバター連動の動的配色**：アクティブな Muse アバターの基調色を自動抽出し、可読性コントラストを調整した上でアプリのアクセントカラーを滑らかに切り替えます（設定でオフ可能）。
- **デュアル Muse シアター**：分割モードで「シアター」を起動すると、Muse の「サイドチャット」への切替と長期記憶保護プロンプトの付与を自動で行い、手動転送や 2/3/5 ラウンドの自動リレーを楽しめます。
- **ミニコンパニオンウィンドウ (`Ctrl+M`)**：ワンクリックで `420×680` の最前面ミニウィンドウへ折りたたみ、サイドバーを隠して上部のアバターカプセルから素早くアカウントを切り替えられます。
- **スケジュールタスク集約ボード**：各 Muse アカウントの右側パネルにある「スケジュールタスク」を集約し、タイトルバーの「タスク」から全予定を一覧確認できます。
- **スキル & MCP 共有ハブ**：各アカウントのカスタム Skill（`SKILL.md`）やリモート / ローカル stdio MCP を棚卸しして保存し、別アカウントへワンクリックで一括同期できます。
- **日本語 / 英語バイリンガル UI (i18n)**：`日本語` と `English` の切り替えに対応。デフォルトで OS 言語に自動追従し、「設定 → 外観・言語・ウィンドウ質感」からリアルタイムで切り替えられます。
- **コンテキスト引き継ぎ切替 (`Ctrl+Shift+H`)**：現在のアカウントから直近の会話を自動抽出し、別の利用可能アカウントへ挿入・送信。サイドチャットの新規作成や、引き継ぎ元アカウントのクールダウン設定も同時に行えます。
- **一斉送信 / マルチ AI 比較 (`Ctrl+Shift+B`)**：1 回の入力で選択した複数アカウント（Muse / Gemini / DeepSeek など）へ同時に送信し、自動で左右分割して回答を比較できます。
- **バックグラウンド返信監視 & 完了通知**：サイドバーで「返信中…」のパルス表示と生成中の休止防止を行い、バックグラウンドで返信が完了すると未読ドットを点灯させ、クリックで直行できるデスクトップ通知を表示します。
- **グローバルクイック質問 (`Alt+Shift+Q`) & 範囲キャプチャ送信 (`Alt+Shift+S`)**：どのアプリの作業中でもホットキーでフローティング質問バーや画面範囲キャプチャを呼び出し、選択した AI アカウントへスクリーンショット付きで直接貼り付けられます。
- **AES-256 暗号化 WebDAV クラウド同期**：ローカルでエンドツーエンド暗号化し、Jianguoyun / Nextcloud などを経由してアカウント一覧・スキルハブ・コンテキストカード・設定を同期します（ログイン Cookie と PIN は含みません）。
- **ワークスペースグループ & 共有コンテキストカード**：サイドバーでアカウントをグループ別に絞り込み・一括休止でき、自己紹介やプロジェクト背景をカード保存して任意アカウントへワンクリックで挿入できます。
- **便利なショートカット & ユーティリティ**：
  - `Ctrl+1~9` でアカウント直接切替、`Ctrl+Tab` で順次切替
  - `Ctrl+T` でアカウント内新規サブタブ、`Ctrl+W` でサブタブを閉じる
  - `Ctrl+K` コマンドパレット、`Ctrl+F` ページ内検索、`Ctrl+\` 分割表示切替、`Ctrl+M` ミニウィンドウ
  - `Ctrl+R` 再読み込み、`Ctrl+= / - / 0` 個別ズーム、`Alt+Shift+M` グローバル表示/非表示
  - Windows 11 Mica マテリアル、すりガラスモーダル、Web 右クリックメニュー、最前面固定、サブ画面ポップアウト
  - アカウント別メモリ監視、セッション切れ検知、クールダウンタイマー通知、プロキシ速度テスト
  - アイドル自動休止 / バックグラウンド一括休止（ピン留め除外）、プライバシー PIN ロック、フル環境 `.zip` バックアップ・復元、サイレント自動更新

## ローカル開発と手動ビルド

```bash
# 依存パッケージのインストール
npm install

# 型チェックとビルド
npm run typecheck
npm run build

# デスクトップアプリの起動
npm start

# Windows インストーラーおよびポータブル版のビルド（release/ に出力）
npm run dist
```

## 新バージョンの自動リリース

GitHub Actions（`.github/workflows/release.yml`）が設定済みです。`package.json` のバージョンを更新して `v*` タグをプッシュすると、GitHub 上で自動ビルドされ Releases に公開されます：

```bash
git add .
git commit -m "chore: release v1.6.6"
git tag v1.6.6
git push origin main --tags
```
