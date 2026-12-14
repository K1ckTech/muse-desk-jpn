import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  Globe,
  ImagePlus,
  Pin,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ACCENT_LIST, URL_PRESETS, type UrlPreset, type UrlPresetCategory } from '../constants';
import { useI18n } from '../i18n';
import { EDITORIAL_SWATCHES } from '../theme/tokens';
import type {
  AccentColorKey,
  Account,
  AccountDraft,
  ProxyTestResult,
  UserAgentMode,
} from '../types';
import { DefaultMuseAvatar } from './DefaultMuseAvatar';

interface AccountModalProps {
  open: boolean;
  editingAccount: Account | null;
  defaultUrl: string;
  nextIndex: number;
  onClose: () => void;
  onSave: (draft: AccountDraft, editingId?: string) => Promise<void>;
}

function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像を解析できませんでした'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas が利用できません'));
          return;
        }
        const scale = Math.max(96 / img.width, 96 / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (96 - w) / 2, (96 - h) / 2, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  editingAccount,
  defaultUrl,
  nextIndex,
  onClose,
  onSave,
}) => {
  const { isEn, tr } = useI18n();
  const [name, setName] = useState('');
  const [url, setUrl] = useState(defaultUrl);
  const [color, setColor] = useState<AccentColorKey>('sage');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [customName, setCustomName] = useState(false);
  const [customAvatar, setCustomAvatar] = useState(false);
  const [note, setNote] = useState('');
  const [group, setGroup] = useState('');
  const [proxyUrl, setProxyUrl] = useState('');
  const [userAgentMode, setUserAgentMode] = useState<UserAgentMode>('auto');
  const [customUserAgent, setCustomUserAgent] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingProxy, setTestingProxy] = useState(false);
  const [proxyResult, setProxyResult] = useState<ProxyTestResult | null>(null);
  const [urlDropdownOpen, setUrlDropdownOpen] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const urlWrapRef = useRef<HTMLDivElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!urlDropdownOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (urlWrapRef.current && !urlWrapRef.current.contains(e.target as Node)) {
        setUrlDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [urlDropdownOpen]);

  useEffect(() => {
    if (!open) return;
    setProxyResult(null);
    setUrlDropdownOpen(false);
    if (editingAccount) {
      setName(editingAccount.name);
      setUrl(editingAccount.url);
      setColor(editingAccount.color);
      setAvatarUrl(editingAccount.avatarUrl);
      setCustomName(Boolean(editingAccount.customName));
      setCustomAvatar(Boolean(editingAccount.customAvatar));
      setNote(editingAccount.note);
      setGroup(editingAccount.group ?? '');
      setProxyUrl(editingAccount.proxyUrl);
      setUserAgentMode(editingAccount.userAgentMode ?? 'auto');
      setCustomUserAgent(editingAccount.customUserAgent ?? '');
      setPinned(editingAccount.pinned);
    } else {
      const idx = Math.max(1, nextIndex);
      setName(`Muse ${idx}`);
      setUrl(defaultUrl || 'https://muse.ai');
      setColor(ACCENT_LIST[(idx - 1) % ACCENT_LIST.length]?.key ?? 'sage');
      setAvatarUrl(undefined);
      setCustomName(false);
      setCustomAvatar(false);
      setNote('');
      setGroup('');
      setProxyUrl('');
      setUserAgentMode('auto');
      setCustomUserAgent('');
      setPinned(false);
    }
  }, [open, editingAccount, defaultUrl, nextIndex]);

  const selectUrlPreset = (preset: UrlPreset) => {
    setUrl(preset.url);
    setUrlDropdownOpen(false);
    if (!editingAccount && !customName) {
      const isMuse = preset.hint === 'muse.ai' || preset.hint === 'museai.cc';
      if (isMuse) {
        setName(`Muse ${Math.max(1, nextIndex)}`);
      } else {
        setName(isEn && preset.labelEn ? preset.labelEn : preset.label);
      }
    }
  };

  const quickBarUrls = [
    'https://muse.ai',
    'https://chatgpt.com',
    'https://gemini.google.com',
    'https://chat.deepseek.com',
  ];
  const quickBarPresets = URL_PRESETS.filter((p) => quickBarUrls.includes(p.url));

  const trimmedUrl = url.trim().toLowerCase();
  const isExactPresetUrl = URL_PRESETS.some((p) => p.url.toLowerCase() === trimmedUrl);
  const urlQuery = isExactPresetUrl ? '' : trimmedUrl;
  const filteredPresets = urlQuery
    ? URL_PRESETS.filter(
        (p) =>
          p.label.toLowerCase().includes(urlQuery) ||
          (p.labelEn?.toLowerCase().includes(urlQuery) ?? false) ||
          p.url.toLowerCase().includes(urlQuery) ||
          p.hint.toLowerCase().includes(urlQuery)
      )
    : URL_PRESETS;

  const groupedCategories: { id: UrlPresetCategory; title: string }[] = [
    { id: 'agent', title: tr('パーソナルエージェント / Personal Agents', 'Personal Agents') },
    { id: 'global', title: tr('グローバル主要 AI', 'Global AI') },
    { id: 'china', title: tr('中国主要 AI', 'China AI') },
  ];

  if (!open) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setAvatarUrl(dataUrl);
      setCustomAvatar(true);
    } catch {
      // Ignore unreadable image
    }
  };

  const handleResetAutoSync = async () => {
    setCustomName(false);
    setCustomAvatar(false);
    setAvatarUrl(undefined);
    if (editingAccount) {
      const synced = await window.museDesk.syncAccountProfile(editingAccount.id);
      if (synced?.name) setName(synced.name);
      if (synced?.avatarUrl) setAvatarUrl(synced.avatarUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || `Muse ${nextIndex}`;
    const isAutoPlaceholder = /^Muse\s+\d+$/i.test(finalName);
    setSaving(true);
    try {
      await onSave(
        {
          name: finalName,
          url: url.trim() || 'https://muse.ai',
          avatarText: finalName.slice(0, 1).toUpperCase(),
          avatarUrl,
          customName: editingAccount
            ? customName || finalName !== editingAccount.name
            : !isAutoPlaceholder,
          customAvatar,
          color,
          note: note.trim(),
          group: group.trim() || undefined,
          proxyUrl: proxyUrl.trim(),
          userAgentMode,
          customUserAgent:
            userAgentMode === 'custom' ? customUserAgent.trim() : undefined,
          pinned,
          zoomFactor: editingAccount?.zoomFactor ?? 1,
          muted: editingAccount?.muted ?? false,
          cooldownUntil: editingAccount?.cooldownUntil ?? null,
          cooldownLabel: editingAccount?.cooldownLabel ?? '',
        },
        editingAccount?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[476px] max-h-[88vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
              {editingAccount
                ? tr(`編集：「${editingAccount.name}」`, `Edit "${editingAccount.name}"`)
                : tr('独立 AI / Muse アカウントを追加', 'Add Isolated AI / Muse Account')}
            </h2>
            <p className="text-[11.5px] text-[var(--wf-secondary)] mt-0.5">
              {tr(
                'Muse AI や主要な Web AI / エージェントに対応。名前・アイコンを自動同期し、Cookie を完全に分離します',
                'Supports Muse AI & major web AI/Agents with isolated cookies and auto profile sync'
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

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 overflow-y-auto">
          {/* Avatar preview + Name */}
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-14 h-14 rounded-[14px] object-cover border border-[var(--wf-hairline)] bg-[var(--wf-well)]"
                />
              ) : (
                <DefaultMuseAvatar color={color} size={56} className="rounded-[14px]" />
              )}
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                title={tr('カスタムアバター画像をアップロード', 'Upload Custom Avatar')}
                className="wf-press absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-xs flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]"
              >
                <ImagePlus className="w-3 h-3" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handleAvatarUpload(e)}
                className="hidden"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[12px] font-medium text-[var(--wf-secondary)]">
                  {tr('Muse 名（デフォルトのままならログイン後に自動同期）', 'Name (auto-syncs if left default)')}
                </label>
                {editingAccount && (customName || customAvatar) && (
                  <button
                    type="button"
                    onClick={() => void handleResetAutoSync()}
                    className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--wf-accent)] hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {tr('自動同期に戻す', 'Reset to Auto-Sync')}
                  </button>
                )}
              </div>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setCustomName(true);
                }}
                placeholder={`Muse ${nextIndex}`}
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] border border-transparent focus:border-[var(--wf-accent)] focus:bg-[var(--wf-page)] text-[13px] text-[var(--wf-ink)] outline-none select-text transition-all"
              />
            </div>
          </div>

          {/* URL Editable Combobox & Categorized Presets */}
          <div ref={urlWrapRef} className="relative">
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <label className="text-[12px] font-medium text-[var(--wf-secondary)] shrink-0">
                {tr('アクセス URL（プリセット選択または直接入力）', 'URL (pick preset or type custom)')}
              </label>
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {quickBarPresets.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => selectUrlPreset(preset)}
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium transition-colors ${
                      url.trim() === preset.url
                        ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]'
                        : 'bg-[var(--wf-chip)] text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                    }`}
                  >
                    {isEn && preset.labelEn ? preset.labelEn : preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex items-center">
              <input
                ref={urlInputRef}
                type="text"
                value={url}
                onFocus={() => setUrlDropdownOpen(true)}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setUrlDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && urlDropdownOpen) {
                    e.stopPropagation();
                    setUrlDropdownOpen(false);
                  }
                }}
                placeholder="https://muse.ai"
                className="w-full h-9 pl-3.5 pr-9 rounded-xl bg-[var(--wf-well)] border border-transparent focus:border-[var(--wf-accent)] focus:bg-[var(--wf-page)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text transition-all"
              />
              <button
                type="button"
                onClick={() => {
                  setUrlDropdownOpen((v) => !v);
                  urlInputRef.current?.focus();
                }}
                title={tr('主要な AI URL プリセットを表示', 'Browse AI & Agent presets')}
                className="absolute right-1.5 w-7 h-7 rounded-lg flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-page)]/80"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    urlDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {urlDropdownOpen && (
              <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
                <div className="max-h-60 overflow-y-auto p-1.5 space-y-2">
                  {groupedCategories.map((cat) => {
                    const items = filteredPresets.filter((p) => p.category === cat.id);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat.id} className="space-y-0.5">
                        <div className="px-2.5 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-[1px] text-[var(--wf-tertiary)]">
                          {cat.title}
                        </div>
                        {items.map((preset) => {
                          const selected = url.trim().toLowerCase() === preset.url.toLowerCase();
                          const displayName =
                            isEn && preset.labelEn ? preset.labelEn : preset.label;
                          return (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() => selectUrlPreset(preset)}
                              className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                                selected
                                  ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-ink)]'
                                  : 'hover:bg-[var(--wf-well)] text-[var(--wf-ink)]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[12.5px] font-medium truncate">
                                  {displayName}
                                </span>
                                <span className="text-[11px] font-mono text-[var(--wf-tertiary)] truncate">
                                  {preset.hint}
                                </span>
                              </div>
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-[var(--wf-accent)] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}

                  {filteredPresets.length === 0 && (
                    <div className="px-3 py-2 text-[11.5px] text-[var(--wf-secondary)]">
                      {tr(
                        '一致するプリセットがありません。入力したカスタム URL をそのまま使用します',
                        'No preset matched — your custom URL will be used directly'
                      )}
                    </div>
                  )}
                </div>

                <div className="border-t border-[var(--wf-hairline)] p-1.5 bg-[var(--wf-well)]/45">
                  <button
                    type="button"
                    onClick={() => {
                      setUrl('');
                      setUrlDropdownOpen(false);
                      setTimeout(() => urlInputRef.current?.focus(), 0);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-[12px] text-[var(--wf-accent)] font-medium hover:bg-[var(--wf-page)]"
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span>{tr('その他の URL（手動入力…）', 'Custom URL (type manually…)')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Flat Editorial Swatch Palette */}
          <div>
            <label className="block text-[12px] font-medium text-[var(--wf-secondary)] mb-2">
              {tr('アクセントカラー（アバター未同期時のバッジ色）', 'Accent Swatch (fallback badge)')}
            </label>
            <div className="flex items-center gap-2">
              {ACCENT_LIST.map((item) => {
                const selected = item.key === color;
                const swatch = EDITORIAL_SWATCHES[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={item.label}
                    onClick={() => setColor(item.key)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                      selected
                        ? 'scale-110 ring-2 ring-offset-2 ring-[var(--wf-ink)]/35'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.backdrop }}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note & Optional Proxy */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--wf-secondary)] mb-1.5">
                {tr('メモ / ラベル（任意）', 'Note / Label (optional)')}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={tr('例：個人用 / 仕事用', 'e.g. Personal / Work')}
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] border border-transparent focus:border-[var(--wf-accent)] focus:bg-[var(--wf-page)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[12px] font-medium text-[var(--wf-secondary)]">
                  {tr('個別プロキシ（任意）', 'Proxy (optional)')}
                </label>
                <button
                  type="button"
                  disabled={testingProxy}
                  onClick={async () => {
                    setTestingProxy(true);
                    try {
                      const res = await window.museDesk.testProxy(proxyUrl);
                      setProxyResult(res);
                    } finally {
                      setTestingProxy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--wf-accent)] hover:underline disabled:opacity-50"
                >
                  <Activity className="w-3 h-3" />
                  {testingProxy ? tr('テスト中…', 'Testing…') : tr('テスト', 'Test')}
                </button>
              </div>
              <input
                type="text"
                value={proxyUrl}
                onChange={(e) => {
                  setProxyUrl(e.target.value);
                  setProxyResult(null);
                }}
                placeholder="http://127.0.0.1:7890"
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] border border-transparent focus:border-[var(--wf-accent)] focus:bg-[var(--wf-page)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text transition-all"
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

          {/* Browser Compatibility / User-Agent */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[12px] font-medium text-[var(--wf-secondary)]">
                {tr('ユーザーエージェント (User-Agent)', 'User-Agent Mode')}
              </label>
              <select
                value={userAgentMode}
                onChange={(e) => setUserAgentMode(e.target.value as UserAgentMode)}
                className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[11.5px] text-[var(--wf-ink)] outline-none"
              >
                <option value="auto">
                  {tr(
                    'スマート互換（推奨・Google / Gemini ログイン対応）',
                    'Smart Auto (Recommended · Google/Gemini Sign-in)'
                  )}
                </option>
                <option value="chrome">{tr('標準 Chrome', 'Standard Chrome')}</option>
                <option value="firefox">{tr('Firefox（ブロック回避）', 'Firefox (Anti-Block)')}</option>
                <option value="custom">{tr('カスタム UA', 'Custom UA')}</option>
              </select>
            </div>
            {userAgentMode === 'custom' && (
              <input
                type="text"
                value={customUserAgent}
                onChange={(e) => setCustomUserAgent(e.target.value)}
                placeholder="Mozilla/5.0 (...) Chrome/... Safari/537.36"
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] border border-transparent focus:border-[var(--wf-accent)] focus:bg-[var(--wf-page)] text-[12px] text-[var(--wf-ink)] outline-none select-text transition-all"
              />
            )}
          </div>

          {/* Workspace Group */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[12px] font-medium text-[var(--wf-secondary)] mb-1">
                {tr('ワークスペースグループ（任意）', 'Workspace Group (optional)')}
              </label>
              <input
                type="text"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder={tr('例：仕事 / 創作 / プライベート', 'e.g. Work / Creative / Personal')}
                className="w-full h-8.5 px-3 rounded-xl bg-[var(--wf-well)] border border-transparent focus:border-[var(--wf-accent)] focus:bg-[var(--wf-page)] text-[12px] text-[var(--wf-ink)] outline-none select-text transition-all"
              />
            </div>
            <div className="flex items-center gap-1 pt-5">
              {[
                { val: '', label: tr('なし', 'None') },
                { val: tr('仕事', 'Work'), label: tr('仕事', 'Work') },
                { val: tr('創作', 'Creative'), label: tr('創作', 'Creative') },
                { val: tr('プライベート', 'Personal'), label: tr('プライベート', 'Personal') },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setGroup(preset.val)}
                  className={`h-7 px-2.5 rounded-full text-[11px] transition-colors ${
                    group.trim() === preset.val
                      ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-accent)] font-medium'
                      : 'bg-[var(--wf-well)] text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pin toggle */}
          <label className="flex items-center justify-between py-2 border-t border-[var(--wf-hairline)] cursor-pointer">
            <div className="flex items-center gap-2">
              <Pin className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />
              <div>
                <div className="text-[12.5px] font-medium text-[var(--wf-ink)]">
                  {tr('ピン留め（休止防止）', 'Pin (Prevent Hibernation)')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    'オンにすると自動・一括のバックグラウンド休止から除外され、常時オンラインを維持します',
                    'Keeps this account alive when hibernating background tabs'
                  )}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-4 h-4 accent-[var(--wf-accent)]"
            />
          </label>

          <div className="pt-2 border-t border-[var(--wf-hairline)] flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--wf-tertiary)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
              {tr('独立サンドボックスセッション（アカウント混在防止）', 'Isolated session partition')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="wf-press h-9 px-4 rounded-full text-[12.5px] font-medium text-[var(--wf-secondary)] hover:bg-[var(--wf-well)]"
              >
                {tr('キャンセル', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="wf-press h-9 px-5 rounded-full text-[12.5px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
              >
                {saving
                  ? tr('保存中…', 'Saving…')
                  : editingAccount
                    ? tr('変更を保存', 'Save Changes')
                    : tr('作成して開く', 'Create & Open')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
