import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowUpCircle,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  FolderArchive,
  Lock,
  MoonStar,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { pickLocalizedReleaseNotes, useI18n } from '../i18n';
import type {
  AppSettings,
  LanguageMode,
  ProxyTestResult,
  ThemeMode,
  UpdateState,
  WebDavSettingsPublic,
} from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  webdavStatus: WebDavSettingsPublic;
  appVersion: string;
  totalMemoryMB: number;
  updateState: UpdateState;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<{ ok: boolean; error?: string }>;
  onHibernateInactive: () => Promise<void>;
  onCheckUpdates: () => Promise<void>;
  onDownloadUpdate: () => Promise<void>;
  onInstallUpdate: () => void;
}

function formatSpeed(bytesPerSecond?: number): string {
  if (!bytesPerSecond || bytesPerSecond <= 0) return '';
  if (bytesPerSecond >= 1024 * 1024) {
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  return `${Math.round(bytesPerSecond / 1024)} KB/s`;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  webdavStatus,
  appVersion,
  totalMemoryMB,
  updateState,
  onClose,
  onUpdateSettings,
  onHibernateInactive,
  onCheckUpdates,
  onDownloadUpdate,
  onInstallUpdate,
}) => {
  const { lang, tr } = useI18n();
  const displayReleaseNotes = pickLocalizedReleaseNotes(updateState.releaseNotes, lang);
  const [shortcutDraft, setShortcutDraft] = useState(settings.globalShortcut);
  const [quickAskShortcutDraft, setQuickAskShortcutDraft] = useState(settings.quickAskShortcut);
  const [screenshotShortcutDraft, setScreenshotShortcutDraft] = useState(
    settings.screenshotShortcut
  );
  const [proxyDraft, setProxyDraft] = useState(settings.globalProxyUrl);
  const [defaultUrlDraft, setDefaultUrlDraft] = useState(settings.defaultUrl);
  const [pinDraft, setPinDraft] = useState('');
  const [testingProxy, setTestingProxy] = useState(false);
  const [proxyResult, setProxyResult] = useState<ProxyTestResult | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [webdavUrlDraft, setWebdavUrlDraft] = useState(webdavStatus.url);
  const [webdavUserDraft, setWebdavUserDraft] = useState(webdavStatus.username);
  const [webdavPassDraft, setWebdavPassDraft] = useState('');
  const [webdavPassphraseDraft, setWebdavPassphraseDraft] = useState('');
  const [webdavStatusMsg, setWebdavStatusMsg] = useState<string | null>(null);
  const [webdavBusy, setWebdavBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setShortcutDraft(settings.globalShortcut);
    setQuickAskShortcutDraft(settings.quickAskShortcut);
    setScreenshotShortcutDraft(settings.screenshotShortcut);
    setProxyDraft(settings.globalProxyUrl);
    setDefaultUrlDraft(settings.defaultUrl);
    setWebdavUrlDraft(webdavStatus.url);
    setWebdavUserDraft(webdavStatus.username);
    setFeedback(null);
    setWebdavStatusMsg(null);
    // Sync drafts only when modal opens so typing doesn't get overwritten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleSaveNetworkAndShortcut = async () => {
    const res = await onUpdateSettings({
      globalShortcut: shortcutDraft.trim(),
      quickAskShortcut: quickAskShortcutDraft.trim(),
      screenshotShortcut: screenshotShortcutDraft.trim(),
      globalProxyUrl: proxyDraft.trim(),
      defaultUrl: defaultUrlDraft.trim() || 'https://muse.ai',
    });
    if (res.ok) {
      setFeedback(tr('設定を保存しました', 'Settings saved'));
      setTimeout(() => setFeedback(null), 2500);
    } else {
      setFeedback(res.error || tr('保存に失敗しました', 'Failed to save'));
    }
  };

  const saveWebDavFromDrafts = async (): Promise<boolean> => {
    const res = await window.museDesk.saveWebDavConfig({
      url: webdavUrlDraft.trim(),
      username: webdavUserDraft.trim(),
      password: webdavPassDraft ? webdavPassDraft : undefined,
      passphrase: webdavPassphraseDraft ? webdavPassphraseDraft : undefined,
    });
    if (!res.ok) {
      setWebdavStatusMsg(res.error || tr('WebDAV 設定の保存に失敗しました', 'Failed to save WebDAV config'));
      return false;
    }
    if (webdavPassDraft) setWebdavPassDraft('');
    if (webdavPassphraseDraft) setWebdavPassphraseDraft('');
    return true;
  };

  const handleExport = async () => {
    const json = await window.museDesk.exportConfig();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `musedesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await window.museDesk.importConfig(text);
    setFeedback(
      res.ok
        ? tr(
            `${res.count ?? 0} 件のアカウント設定をインポートしました`,
            `Imported ${res.count ?? 0} account(s)`
          )
        : res.error || tr('インポートに失敗しました', 'Import failed')
    );
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] max-h-[86vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
              Muse<em className="italic text-[var(--wf-accent)]">Desk</em> {tr('偏好设置', 'Preferences')}
            </h2>
            <p className="text-[11.5px] text-[var(--wf-secondary)] mt-0.5">
              {tr(
                'アップデート、外観・言語、バックグラウンド先読み、プロキシ・プライバシー設定',
                'Updates, language, appearance, preloading, proxy & privacy'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="wf-press w-8 h-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Software Updates */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                {tr('ソフトウェア更新', 'Software Updates')}
              </h3>
              <span className="text-[11px] tabular-nums text-[var(--wf-tertiary)]">
                {tr(`現在のバージョン v${appVersion}`, `Current v${appVersion}`)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-[15.5px] text-[var(--wf-ink)]">
                    {updateState.status === 'checking'
                      ? tr('新しいバージョンを確認中…', 'Checking for updates…')
                      : updateState.status === 'available'
                        ? tr(
                            `新しいバージョンが利用可能：v${updateState.latestVersion}`,
                            `Update available: v${updateState.latestVersion}`
                          )
                        : updateState.status === 'downloading'
                          ? tr(
                              `更新をダウンロード中 (${updateState.downloadPercent ?? 0}%)`,
                              `Downloading update (${updateState.downloadPercent ?? 0}%)`
                            )
                          : updateState.status === 'downloaded'
                            ? tr(
                                `v${updateState.latestVersion} のインストール準備が完了しました`,
                                `v${updateState.latestVersion} ready to install`
                              )
                            : updateState.status === 'up-to-date'
                              ? tr('最新バージョンです', "You're up to date")
                              : updateState.status === 'error'
                                ? tr('更新の確認に失敗しました', 'Update check failed')
                                : `MuseDesk v${appVersion}`}
                  </span>
                  {updateState.status === 'up-to-date' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--wf-accent)] shrink-0" />
                  )}
                  {(updateState.status === 'available' ||
                    updateState.status === 'downloaded') && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]">
                      NEW
                    </span>
                  )}
                </div>
                {updateState.status === 'error' && updateState.errorMessage && (
                  <p className="text-[11px] text-[var(--wf-flag)] mt-0.5 break-all">
                    {updateState.errorMessage}
                  </p>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-1.5">
                {updateState.status === 'available' && (
                  <button
                    type="button"
                    onClick={() => void onDownloadUpdate()}
                    className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1.5"
                  >
                    {updateState.canAutoInstall ? (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        {tr('今すぐダウンロード', 'Download Update')}
                      </>
                    ) : (
                      <>
                        <ExternalLink className="w-3.5 h-3.5" />
                        {tr('リリースページを開く', 'Download Release')}
                      </>
                    )}
                  </button>
                )}

                {updateState.status === 'downloaded' && (
                  <button
                    type="button"
                    onClick={onInstallUpdate}
                    className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1.5"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    {tr('再起動してインストール', 'Restart & Install')}
                  </button>
                )}

                {(updateState.status === 'idle' ||
                  updateState.status === 'up-to-date' ||
                  updateState.status === 'error' ||
                  updateState.status === 'checking') && (
                  <button
                    type="button"
                    disabled={updateState.status === 'checking'}
                    onClick={() => void onCheckUpdates()}
                    className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)] inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        updateState.status === 'checking' ? 'animate-spin' : ''
                      }`}
                    />
                    {updateState.status === 'checking'
                      ? tr('確認中…', 'Checking…')
                      : tr('更新を確認', 'Check Updates')}
                  </button>
                )}
              </div>
            </div>

            {updateState.status === 'downloading' && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--wf-well)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--wf-accent)] transition-all duration-200"
                    style={{ width: `${updateState.downloadPercent ?? 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-[var(--wf-tertiary)] tabular-nums">
                  <span>{formatSpeed(updateState.bytesPerSecond)}</span>
                  <span>{updateState.downloadPercent ?? 0}%</span>
                </div>
              </div>
            )}

            {displayReleaseNotes &&
              (updateState.status === 'available' ||
                updateState.status === 'downloading' ||
                updateState.status === 'downloaded' ||
                updateState.status === 'up-to-date') && (
                <div className="p-3 rounded-xl bg-[var(--wf-well)] border border-[var(--wf-hairline)] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--wf-ink)]">
                      v{updateState.latestVersion || updateState.currentVersion}{' '}
                      {tr('リリースノート', 'Release Notes')}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.museDesk.openReleasesPage(updateState.releaseUrl)}
                      className="inline-flex items-center gap-1 text-[10.5px] text-[var(--wf-accent)] hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {tr('GitHub で見る', 'View on GitHub')}
                    </button>
                  </div>
                  <div className="text-[11.5px] text-[var(--wf-secondary)] whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed select-text">
                    {displayReleaseNotes}
                  </div>
                </div>
              )}

            {updateState.status === 'error' && (
              <button
                type="button"
                onClick={() => window.museDesk.openReleasesPage()}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--wf-accent)] hover:underline"
              >
                <ExternalLink className="w-3 h-3" />
                {tr('ブラウザで GitHub Releases を開く', 'Open GitHub Releases')}
              </button>
            )}

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('起動時に自動で更新を確認する', 'Check for updates automatically on launch')}
              </span>
              <input
                type="checkbox"
                checked={settings.autoCheckUpdates}
                onChange={(e) =>
                  void onUpdateSettings({ autoCheckUpdates: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>
          </section>

          {/* Appearance & Language */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
              {tr('外観・言語・ウィンドウ質感', 'Appearance & Language')}
            </h3>

            {/* Language Selector */}
            <div>
              <label className="block text-[12px] text-[var(--wf-secondary)] mb-1.5">
                {tr('表示言語 (Language)', 'Interface Language')}
              </label>
              <div className="p-1 rounded-full bg-[var(--wf-well)] grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'system', label: tr('システムに従う', 'Auto (System)') },
                    { id: 'zh-CN', label: '日本語' },
                    { id: 'en-US', label: 'English' },
                  ] as { id: LanguageMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void onUpdateSettings({ language: item.id })}
                    className={`h-8 rounded-full text-[12px] transition-all ${
                      (settings.language ?? 'system') === item.id
                        ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] font-semibold shadow-xs'
                        : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Warm Folio Segmented Well Capsule */}
            <div className="p-1 rounded-full bg-[var(--wf-well)] grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'light', label: tr('ライト', 'Light Folio') },
                  { id: 'dark', label: tr('ダーク', 'Dark Espresso') },
                  { id: 'system', label: tr('システム', 'System') },
                ] as { id: ThemeMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void onUpdateSettings({ theme: item.id })}
                  className={`h-8 rounded-full text-[12.5px] transition-all ${
                    settings.theme === item.id
                      ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] font-semibold shadow-xs'
                      : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[12px] text-[var(--wf-secondary)] mb-1">
                {tr('新規アカウントのデフォルト URL', 'Default URL for New Accounts')}
              </label>
              <input
                type="text"
                value={defaultUrlDraft}
                onChange={(e) => setDefaultUrlDraft(e.target.value)}
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
              />
            </div>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('Muse アバターに合わせてアクセントカラーを自動調整', 'Dynamic accent color from avatar')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '現在のキャラクターアバターの基調色に合わせて強調色やブックマーク色を滑らかに切り替えます',
                    "Adapts accent & bookmark colors to the active Muse's portrait"
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.dynamicAccent}
                onChange={(e) => void onUpdateSettings({ dynamicAccent: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr(
                    'ウィンドウの半透明マテリアル（Win11 Mica / macOS Vibrancy）',
                    'Translucent window material (Win11 Mica / macOS Vibrancy)'
                  )}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    'サイドバーとタイトルバーにデスクトップ壁紙の色合いを柔らかく透過させます（再起動またはテーマ切替で反映）',
                    'Subtly blends desktop wallpaper tones behind the sidebar and title bar'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.enableMica}
                onChange={(e) => void onUpdateSettings({ enableMica: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>
          </section>

          {/* Speed & Memory Optimization */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                  {tr('パフォーマンスとメモリ休止', 'Performance & Hibernation')}
                </h3>
                {totalMemoryMB > 0 && (
                  <p className="text-[11px] text-[var(--wf-tertiary)] tabular-nums mt-0.5">
                    {tr(
                      `アクティブなアカウントの合計メモリ使用量：約 ${totalMemoryMB} MB`,
                      `Active accounts total: ~${totalMemoryMB} MB`
                    )}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void onHibernateInactive()}
                className="wf-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
              >
                <MoonStar className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
                {tr('バックグラウンドを休止', 'Hibernate Inactive')}
              </button>
            </div>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('他のアカウントをバックグラウンドで静かに先読み（推奨）', 'Silent background preloading (Recommended)')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '起動後に他アカウントをバックグラウンドで事前読み込みし、初回切替時の待ち時間をなくします',
                    'Warms up secondary accounts after launch for instant switching'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.preloadAccounts}
                onChange={(e) =>
                  void onUpdateSettings({ preloadAccounts: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <div className="flex items-center justify-between py-1">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('アイドルアカウントの自動休止（ピン留め除く）', 'Auto-hibernate idle accounts (except pinned)')}
              </span>
              <select
                value={settings.autoHibernateMinutes}
                onChange={(e) =>
                  void onUpdateSettings({ autoHibernateMinutes: Number(e.target.value) })
                }
                className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
              >
                <option value={0}>{tr('オフ', 'Off')}</option>
                <option value={5}>{tr('5 分', '5 min')}</option>
                <option value={10}>{tr('10 分', '10 min')}</option>
                <option value={15}>{tr('15 分', '15 min')}</option>
                <option value={30}>{tr('30 分', '30 min')}</option>
                <option value={60}>{tr('60 分', '60 min')}</option>
              </select>
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('同時アクティブアカウント数の上限', 'Max concurrent active accounts')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '上限を超えると最も長く未使用の非ピン留めアカウントを自動で休止し、動作の重さを軽減します',
                    'Auto-hibernates oldest unused unpinned background accounts to prevent lag'
                  )}
                </div>
              </div>
              <select
                value={settings.maxActiveAccounts ?? 3}
                onChange={(e) =>
                  void onUpdateSettings({ maxActiveAccounts: Number(e.target.value) })
                }
                className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
              >
                <option value={2}>{tr('最大 2 件（省メモリ）', 'Max 2 (Lowest RAM)')}</option>
                <option value={3}>{tr('最大 3 件（推奨）', 'Max 3 (Recommended)')}</option>
                <option value={4}>{tr('最大 4 件', 'Max 4')}</option>
                <option value={0}>{tr('無制限', 'Unlimited')}</option>
              </select>
            </div>
          </section>

          {/* Desktop & Proxy */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
              {tr('デスクトップ動作とグローバルプロキシ', 'Desktop Behavior & Global Proxy')}
            </h3>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('ウィンドウを閉じたときにシステムトレイへ最小化', 'Minimize to tray when closing window')}
              </span>
              <input
                type="checkbox"
                checked={settings.minimizeToTray}
                onChange={(e) => void onUpdateSettings({ minimizeToTray: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('バックグラウンドアカウントの未読バッジ通知をミュート', 'Mute unread badge alerts for background accounts')}
              </span>
              <input
                type="checkbox"
                checked={settings.muteNotifications}
                onChange={(e) => void onUpdateSettings({ muteNotifications: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr(
                  'バックグラウンドでの返信完了時にデスクトップ通知を表示',
                  'Desktop notification when background replies finish'
                )}
              </span>
              <input
                type="checkbox"
                checked={settings.notifyOnReplyComplete}
                onChange={(e) =>
                  void onUpdateSettings({ notifyOnReplyComplete: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[var(--wf-secondary)] mb-1">
                  {tr('ウィンドウ表示切替ショートカット', 'Global Toggle Shortcut')}
                </label>
                <input
                  type="text"
                  value={shortcutDraft}
                  onChange={(e) => setShortcutDraft(e.target.value)}
                  placeholder="Alt+Shift+M"
                  className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[var(--wf-secondary)] mb-1">
                  {tr('クイック質問ショートカット', 'Quick Ask Shortcut')}
                </label>
                <input
                  type="text"
                  value={quickAskShortcutDraft}
                  onChange={(e) => setQuickAskShortcutDraft(e.target.value)}
                  placeholder="Alt+Shift+Q"
                  className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[var(--wf-secondary)] mb-1">
                  {tr('画面キャプチャ送信ショートカット', 'Region Screenshot Shortcut')}
                </label>
                <input
                  type="text"
                  value={screenshotShortcutDraft}
                  onChange={(e) => setScreenshotShortcutDraft(e.target.value)}
                  placeholder="Alt+Shift+S"
                  className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] text-[var(--wf-secondary)]">
                    {tr('グローバルデフォルトプロキシ（空欄はシステム設定）', 'Global Proxy (blank = system)')}
                  </label>
                  <button
                    type="button"
                    disabled={testingProxy}
                    onClick={async () => {
                      setTestingProxy(true);
                      try {
                        const res = await window.museDesk.testProxy(proxyDraft);
                        setProxyResult(res);
                      } finally {
                        setTestingProxy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--wf-accent)] hover:underline disabled:opacity-50"
                  >
                    <Activity className="w-3 h-3" />
                    {testingProxy ? tr('テスト中…', 'Testing…') : tr('テスト', 'Test')}
                  </button>
                </div>
                <input
                  type="text"
                  value={proxyDraft}
                  onChange={(e) => {
                    setProxyDraft(e.target.value);
                    setProxyResult(null);
                  }}
                  placeholder="http://127.0.0.1:7890"
                  className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
                {proxyResult && (
                  <p
                    className={`text-[10.5px] mt-1 ${
                      proxyResult.ok ? 'text-[var(--wf-accent)]' : 'text-[var(--wf-flag)]'
                    }`}
                  >
                    {proxyResult.ok
                      ? `✓ ${proxyResult.latencyMs}ms${proxyResult.region ? ` · ${proxyResult.region}` : ''}${proxyResult.ip ? ` (${proxyResult.ip})` : ''}`
                      : `✗ ${proxyResult.error || tr('接続に失敗しました', 'Connection failed')}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11.5px] text-[var(--wf-accent)]">{feedback ?? ''}</span>
              <button
                type="button"
                onClick={() => void handleSaveNetworkAndShortcut()}
                className="wf-press h-8 px-4 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)]"
              >
                {tr('ネットワークとショートカットを適用', 'Apply Network & Shortcut')}
              </button>
            </div>
          </section>

          {/* Privacy Lock */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                {tr('プライバシーロック (PIN)', 'Privacy PIN Lock')}
              </h3>
              {settings.pinHash && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--wf-accent)]">
                  <Lock className="w-3 h-3" />
                  {tr('有効', 'Enabled')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="password"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value)}
                placeholder={
                  settings.pinHash
                    ? tr('新しい PIN を入力して変更…', 'Enter new PIN to update…')
                    : tr('ロック用 PIN を設定…', 'Set a lock PIN…')
                }
                className="flex-1 h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
              />
              <button
                type="button"
                disabled={!pinDraft.trim()}
                onClick={async () => {
                  await window.museDesk.setPin(pinDraft);
                  setPinDraft('');
                  setFeedback(tr('プライバシー PIN を保存しました', 'Privacy PIN saved'));
                }}
                className="wf-press h-9 px-4 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] disabled:opacity-40"
              >
                {settings.pinHash ? tr('PIN を更新', 'Update PIN') : tr('ロックを有効化', 'Enable PIN')}
              </button>
              {settings.pinHash && (
                <button
                  type="button"
                  onClick={async () => {
                    await window.museDesk.clearPin();
                    setFeedback(tr('プライバシーロックを無効にしました', 'Privacy lock disabled'));
                  }}
                  className="wf-press h-9 px-3.5 rounded-full text-[12px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-flag)]/12 hover:text-[var(--wf-flag)] text-[var(--wf-secondary)]"
                >
                  {tr('解除', 'Clear')}
                </button>
              )}
            </div>

            {settings.pinHash && (
              <div className="flex items-center justify-between py-1">
                <span className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('PC アイドル時の自動ロック', 'Auto-lock after idle time')}
                </span>
                <select
                  value={settings.autoLockMinutes}
                  onChange={(e) =>
                    void onUpdateSettings({ autoLockMinutes: Number(e.target.value) })
                  }
                  className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
                >
                  <option value={0}>{tr('オフ', 'Off')}</option>
                  <option value={5}>{tr('5 分', '5 min')}</option>
                  <option value={15}>{tr('15 分', '15 min')}</option>
                  <option value={30}>{tr('30 分', '30 min')}</option>
                </select>
              </div>
            )}
          </section>

          {/* Encrypted WebDAV Sync */}
          <section className="space-y-2.5 pt-4 border-t border-[var(--wf-hairline)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
                <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                  {tr('AES-256 暗号化クラウド同期 (WebDAV)', 'Encrypted WebDAV Sync (AES-256)')}
                </h3>
              </div>
              {webdavStatus.lastSyncAt && (
                <span className="text-[10.5px] text-[var(--wf-tertiary)] tabular-nums">
                  {tr('最終同期：', 'Last: ')}
                  {new Date(webdavStatus.lastSyncAt).toLocaleString()}
                </span>
              )}
            </div>

            <p className="text-[11px] text-[var(--wf-tertiary)]">
              {tr(
                'ローカルで AES-256-GCM エンドツーエンド暗号化し、アカウント設定・スキル & MCP ハブ・コンテキストカードを同期します（ログイン Cookie は含みません。Jianguoyun / Nextcloud 対応）。',
                'Syncs accounts, Skills/MCP hub & context cards using local AES-256-GCM encryption (excludes login cookies).'
              )}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={webdavUrlDraft}
                onChange={(e) => setWebdavUrlDraft(e.target.value)}
                placeholder="https://dav.jianguoyun.com/dav/MuseDesk/"
                className="col-span-2 h-8.5 px-3 rounded-xl bg-[var(--wf-well)] text-[12px] text-[var(--wf-ink)] outline-none select-text"
              />
              <input
                type="text"
                value={webdavUserDraft}
                onChange={(e) => setWebdavUserDraft(e.target.value)}
                placeholder={tr('WebDAV ユーザー名 / メール', 'WebDAV Username')}
                className="h-8.5 px-3 rounded-xl bg-[var(--wf-well)] text-[12px] text-[var(--wf-ink)] outline-none select-text"
              />
              <input
                type="password"
                value={webdavPassDraft}
                onChange={(e) => setWebdavPassDraft(e.target.value)}
                placeholder={
                  webdavStatus.hasPassword
                    ? tr('アプリパスワード（保存済み・空欄で維持）', 'App Password (saved)')
                    : tr('WebDAV アプリ専用パスワード', 'WebDAV App Password')
                }
                className="h-8.5 px-3 rounded-xl bg-[var(--wf-well)] text-[12px] text-[var(--wf-ink)] outline-none select-text"
              />
              <input
                type="password"
                value={webdavPassphraseDraft}
                onChange={(e) => setWebdavPassphraseDraft(e.target.value)}
                placeholder={
                  webdavStatus.hasPassphrase
                    ? tr('暗号化パスフレーズ（保存済み・空欄で維持）', 'E2EE Passphrase (saved)')
                    : tr('E2EE 暗号化パスフレーズ（全端末で同じ値を設定）', 'E2EE Passphrase (same on all devices)')
                }
                className="col-span-2 h-8.5 px-3 rounded-xl bg-[var(--wf-well)] text-[12px] text-[var(--wf-ink)] outline-none select-text"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={webdavBusy}
                onClick={async () => {
                  setWebdavBusy(true);
                  setWebdavStatusMsg(null);
                  try {
                    const ok = await saveWebDavFromDrafts();
                    if (!ok) return;
                    const res = await window.museDesk.testWebDavConnection();
                    setWebdavStatusMsg(
                      res.ok
                        ? res.error || tr('WebDAV 接続に成功しました', 'WebDAV connection OK')
                        : res.error || tr('接続に失敗しました', 'Connection failed')
                    );
                  } finally {
                    setWebdavBusy(false);
                  }
                }}
                className="wf-press h-8 px-3 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[11.5px] font-medium text-[var(--wf-ink)] disabled:opacity-40"
              >
                {tr('接続テスト', 'Test')}
              </button>
              <button
                type="button"
                disabled={webdavBusy}
                onClick={async () => {
                  setWebdavBusy(true);
                  setWebdavStatusMsg(null);
                  try {
                    const ok = await saveWebDavFromDrafts();
                    if (!ok) return;
                    const res = await window.museDesk.pushWebDavSync();
                    setWebdavStatusMsg(
                      res.ok
                        ? tr('暗号化して WebDAV へアップロードしました', 'Encrypted & pushed to WebDAV')
                        : res.error || tr('アップロード同期に失敗しました', 'Push failed')
                    );
                  } finally {
                    setWebdavBusy(false);
                  }
                }}
                className="wf-press h-8 px-3.5 rounded-full bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] text-[11.5px] font-medium text-[var(--wf-page)] disabled:opacity-40"
              >
                {tr('保存してアップロード', 'Save & Push')}
              </button>
              <button
                type="button"
                disabled={webdavBusy}
                onClick={async () => {
                  setWebdavBusy(true);
                  setWebdavStatusMsg(null);
                  try {
                    const ok = await saveWebDavFromDrafts();
                    if (!ok) return;
                    const res = await window.museDesk.pullWebDavSync();
                    setWebdavStatusMsg(
                      res.ok
                        ? tr(
                            `クラウドから統合完了：${res.accountsMerged ?? 0} アカウント・${res.extensionsMerged ?? 0} スキル/MCP・${res.cardsMerged ?? 0} カード`,
                            `Merged: ${res.accountsMerged ?? 0} account(s), ${res.extensionsMerged ?? 0} skill/MCP, ${res.cardsMerged ?? 0} card(s)`
                          )
                        : res.error || tr('取得に失敗しました', 'Pull failed')
                    );
                  } finally {
                    setWebdavBusy(false);
                  }
                }}
                className="wf-press h-8 px-3.5 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[11.5px] font-medium text-[var(--wf-ink)] disabled:opacity-40"
              >
                {tr('クラウドから取得・統合', 'Pull & Merge')}
              </button>
            </div>

            {webdavStatusMsg && (
              <p className="text-[11px] text-[var(--wf-accent)]">{webdavStatusMsg}</p>
            )}
          </section>

          {/* Backup */}
          <section className="space-y-2.5 pt-4 border-t border-[var(--wf-hairline)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
              {tr('設定バックアップと環境移行', 'Backup & Migration')}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {tr('設定 JSON をエクスポート', 'Export Config JSON')}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                {tr('設定 JSON をインポート', 'Import Config JSON')}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const res = await window.museDesk.backupEnvironment();
                  if (res.ok)
                    setFeedback(
                      tr(`フル環境バックアップを保存しました：${res.path}`, `Environment backed up to ${res.path}`)
                    );
                  else if (res.error) setFeedback(res.error);
                }}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
                {tr('フル環境をエクスポート (.zip・ログイン状態含む)', 'Export Full Archive (.zip)')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await window.museDesk.restoreEnvironment();
                  if (res.error) setFeedback(res.error);
                }}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                {tr('.zip から環境を復元', 'Restore from .zip')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
