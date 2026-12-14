import React, { useEffect, useState } from 'react';
import {
  Blocks,
  Check,
  Download,
  FileText,
  Pencil,
  Plug,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Account,
  SharedExtension,
  SharedExtensionDraft,
} from '../types';
import { useI18n } from '../i18n';

interface ExtensionsModalProps {
  open: boolean;
  accounts: Account[];
  activeAccountId: string | null;
  extensions: SharedExtension[];
  onClose: () => void;
  onSelectAccount: (accountId: string) => void;
}

type FilterKind = 'all' | 'mcp' | 'skill';

export const ExtensionsModal: React.FC<ExtensionsModalProps> = ({
  open,
  accounts,
  activeAccountId,
  extensions,
  onClose,
  onSelectAccount,
}) => {
  const { isEn, tr } = useI18n();
  const [auditAccountId, setAuditAccountId] = useState<string>(
    activeAccountId || accounts[0]?.id || ''
  );
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [statusText, setStatusText] = useState('');
  const [busy, setBusy] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<'skill' | 'mcp'>('mcp');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mcpUrl, setMcpUrl] = useState('');
  const [mcpTransport, setMcpTransport] = useState<
    'streamable-http' | 'sse' | 'stdio'
  >('streamable-http');
  const [mcpAuth, setMcpAuth] = useState<'oauth' | 'api-key' | 'none'>('oauth');
  const [mcpCommand, setMcpCommand] = useState('');
  const [skillContent, setSkillContent] = useState('');
  const [installedIds, setInstalledIds] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setAuditAccountId((prev) =>
        prev && accounts.some((a) => a.id === prev)
          ? prev
          : activeAccountId || accounts[0]?.id || ''
      );
      setStatusText('');
    }
  }, [open, activeAccountId, accounts]);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setKind('mcp');
    setName('');
    setDescription('');
    setMcpUrl('');
    setMcpTransport('streamable-http');
    setMcpAuth('oauth');
    setMcpCommand('');
    setSkillContent('');
    setInstalledIds(auditAccountId ? [auditAccountId] : []);
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (ext: SharedExtension) => {
    setEditingId(ext.id);
    setKind(ext.kind);
    setName(ext.name);
    setDescription(ext.description);
    setMcpUrl(ext.mcpUrl ?? '');
    setMcpTransport(
      ext.mcpTransport ?? (ext.mcpUrl ? 'streamable-http' : 'stdio')
    );
    setMcpAuth(ext.mcpAuth ?? 'oauth');
    setMcpCommand(ext.mcpCommand ?? '');
    setSkillContent(ext.skillContent ?? '');
    setInstalledIds([...ext.installedAccountIds]);
    setFormOpen(true);
  };

  const handleAuditSend = async () => {
    if (!auditAccountId || busy) return;
    setBusy(true);
    try {
      const ok = await window.museDesk.auditAccountExtensions(auditAccountId);
      const acctName = accounts.find((a) => a.id === auditAccountId)?.name ?? tr('このアカウント', 'this account');
      setStatusText(
        ok
          ? tr(
              `「${acctName}」へ棚卸し指示を送信しました。JSON の返信が完了したら右側の「② 返信を読み込んでインポート」をクリックしてください`,
              `Audit prompt sent to "${acctName}". Once it replies with JSON, click "② Parse & Import"`
            )
          : tr(
              `「${acctName}」へ棚卸し指示を送信できませんでした。チャット画面を開き、入力欄が使えるか確認してください`,
              `Failed to send audit prompt to "${acctName}". Ensure its chat page and composer are ready`
            )
      );
    } finally {
      setBusy(false);
    }
  };

  const handleImportReply = async () => {
    if (!auditAccountId || busy) return;
    setBusy(true);
    try {
      const res = await window.museDesk.importExtensionsFromReply(auditAccountId);
      if (res.ok) {
        setStatusText(
          tr(
            `返信から ${res.imported} 件のスキル / MCP を解析して共有ハブにインポートしました`,
            `Parsed and imported ${res.imported} Skill(s) / MCP(s) into the hub`
          )
        );
      } else {
        setStatusText(res.error || tr('インポートに失敗しました', 'Import failed'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setStatusText(tr('Skill または MCP の名称を入力してください', 'Please enter a Skill or MCP name'));
      return;
    }
    if (kind === 'mcp' && mcpTransport !== 'stdio' && !mcpUrl.trim()) {
      setStatusText(
        tr(
          'リモート MCP にはサーバー URL を入力してください（ローカル VM ツールは stdio に切り替えてください）',
          'Remote MCP requires a server URL (switch to stdio for local VM tools)'
        )
      );
      return;
    }

    const draft: SharedExtensionDraft = {
      kind,
      name: trimmedName,
      description: description.trim(),
      mcpUrl:
        kind === 'mcp' && mcpTransport !== 'stdio' && mcpUrl.trim()
          ? mcpUrl.trim()
          : undefined,
      mcpTransport: kind === 'mcp' ? mcpTransport : undefined,
      mcpAuth: kind === 'mcp' ? mcpAuth : undefined,
      mcpCommand:
        kind === 'mcp' && mcpCommand.trim() ? mcpCommand.trim() : undefined,
      skillContent: kind === 'skill' ? skillContent.trim() : undefined,
      installedAccountIds: installedIds,
      sourceAccountId: auditAccountId || installedIds[0],
    };

    if (editingId) {
      await window.museDesk.updateExtension(editingId, draft);
      setStatusText(tr(`更新しました：「${trimmedName}」`, `Updated "${trimmedName}"`));
    } else {
      await window.museDesk.addExtension(draft);
      setStatusText(tr(`「${trimmedName}」を共有ハブに追加しました`, `Added "${trimmedName}" to the hub`));
    }
    setFormOpen(false);
    resetForm();
  };

  const handleSyncToAccount = async (ext: SharedExtension, acct: Account) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await window.museDesk.syncExtensionToAccount(ext.id, acct.id);
      if (res.ok) {
        setStatusText(
          ext.kind === 'mcp'
            ? tr(
                `「${acct.name}」へ MCP 接続指示を送信しました。切り替えて確認・認証してください`,
                `Sent MCP setup instructions to "${acct.name}". Switch to confirm or authorize`
              )
            : tr(
                `「${acct.name}」へ Skill のインストール手順を送信しました。保存完了の確認をお待ちください`,
                `Sent Skill installation instructions to "${acct.name}"`
              )
        );
      } else {
        setStatusText(res.error || tr('同期送信に失敗しました', 'Sync dispatch failed'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSyncAllToAccount = async (acct: Account) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await window.museDesk.syncAllExtensionsToAccount(
        acct.id,
        filterKind
      );
      if (res.ok) {
        setStatusText(
          tr(
            `${res.count} 件の Skill / MCP を一括送信しました →「${acct.name}」。切り替えて確認・認証してください`,
            `Batch-sent ${res.count} Skill(s) / MCP(s) to "${acct.name}". Switch over to confirm or authorize`
          )
        );
      } else {
        setStatusText(res.error || tr('一括同期に失敗しました', 'Batch sync failed'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSkillFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (text) {
        setSkillContent(text);
        if (!name.trim()) {
          setName(file.name.replace(/\.(md|txt)$/i, ''));
        }
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const filtered = extensions.filter(
    (item) => filterKind === 'all' || item.kind === filterKind
  );
  const mcpCount = extensions.filter((e) => e.kind === 'mcp').length;
  const skillCount = extensions.filter((e) => e.kind === 'skill').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[680px] max-h-[86vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--wf-accent-soft)] flex items-center justify-center">
              <Blocks className="w-4 h-4 text-[var(--wf-accent)]" />
            </div>
            <div>
              <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
                {isEn ? (
                  <>
                    Skills &amp; MCP <em className="italic text-[var(--wf-accent)]">Hub</em>
                  </>
                ) : (
                  <>
                    技能 &amp; MCP <em className="italic text-[var(--wf-accent)]">共有ハブ</em>
                  </>
                )}
              </h2>
              <p className="text-[11.5px] text-[var(--wf-secondary)]">
                {tr(
                  `カスタム Skill / MCP コネクタを一元管理・バックアップ（登録済み ${mcpCount} MCP・${skillCount} Skill）。他の Muse アカウントへワンクリックで同期できます`,
                  `Backup & share custom Skills / MCPs (${mcpCount} MCP · ${skillCount} Skill) across accounts in one click`
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="wf-press w-8 h-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Audit & Action Bar */}
        <div className="px-5 py-3 bg-[var(--wf-well)]/55 border-b border-[var(--wf-hairline)] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <select
                value={auditAccountId}
                onChange={(e) => setAuditAccountId(e.target.value)}
                className="h-7.5 px-2.5 rounded-full bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={busy || !auditAccountId}
                onClick={() => void handleAuditSend()}
                className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Send className="w-3 h-3" />
                {tr('① 導入済み一覧を棚卸し', '① Audit Installed List')}
              </button>

              <button
                type="button"
                disabled={busy || !auditAccountId}
                onClick={() => void handleImportReply()}
                className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-page)] border border-[var(--wf-hairline)] hover:border-[var(--wf-accent)] text-[var(--wf-ink)] inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Download className="w-3 h-3 text-[var(--wf-accent)]" />
                {tr('② 返信を読み込んでインポート', '② Parse & Import')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => (formOpen ? setFormOpen(false) : openCreateForm())}
              className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-page)] border border-[var(--wf-hairline)] hover:bg-[var(--wf-well)] text-[var(--wf-ink)] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
              {formOpen ? tr('フォームを閉じる', 'Close Form') : tr('手動で追加', 'Add Manually')}
            </button>
          </div>

          {statusText && (
            <div className="text-[11.5px] text-[var(--wf-accent)] font-medium">
              {statusText}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {formOpen && (
            <form
              onSubmit={(e) => void handleSaveForm(e)}
              className="p-4 rounded-2xl bg-[var(--wf-well)]/75 border border-[var(--wf-hairline)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 rounded-full bg-[var(--wf-page)] p-0.5 border border-[var(--wf-hairline)]">
                  <button
                    type="button"
                    onClick={() => setKind('mcp')}
                    className={`px-3 py-1 rounded-full text-[11.5px] font-medium inline-flex items-center gap-1 ${
                      kind === 'mcp'
                        ? 'bg-[var(--wf-accent)] text-[var(--wf-page)]'
                        : 'text-[var(--wf-secondary)]'
                    }`}
                  >
                    <Plug className="w-3 h-3" />
                    MCP / Connector
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind('skill')}
                    className={`px-3 py-1 rounded-full text-[11.5px] font-medium inline-flex items-center gap-1 ${
                      kind === 'skill'
                        ? 'bg-[var(--wf-accent)] text-[var(--wf-page)]'
                        : 'text-[var(--wf-secondary)]'
                    }`}
                  >
                    <FileText className="w-3 h-3" />
                    Skill (SKILL.md)
                  </button>
                </div>

                <span className="text-[11px] text-[var(--wf-tertiary)]">
                  {editingId ? tr('項目を編集', 'Edit Item') : tr('共有項目を追加', 'New Shared Item')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    kind === 'mcp'
                      ? tr('MCP 名（例：Notion MCP）', 'MCP name (e.g. Notion MCP)')
                      : tr('Skill 名（例：日報ジェネレーター）', 'Skill name (e.g. Daily Digest)')
                  }
                  className="h-8.5 px-3 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={tr('用途の簡単な説明（任意）', 'Short description (optional)')}
                  className="h-8.5 px-3 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
              </div>

              {kind === 'mcp' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {mcpTransport === 'stdio' ? (
                    <input
                      type="text"
                      value={mcpCommand}
                      onChange={(e) => setMcpCommand(e.target.value)}
                      placeholder={tr(
                        'インストール・起動コマンド（例：npx -y ...、任意）',
                        'Install / start command (e.g. npx -y ..., optional)'
                      )}
                      className="sm:col-span-1 h-8.5 px-3 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none select-text"
                    />
                  ) : (
                    <input
                      type="text"
                      value={mcpUrl}
                      onChange={(e) => setMcpUrl(e.target.value)}
                      placeholder={tr('リモート MCP URL (https://.../mcp)', 'Remote MCP URL (https://.../mcp)')}
                      className="sm:col-span-1 h-8.5 px-3 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none select-text"
                    />
                  )}
                  <select
                    value={mcpTransport}
                    onChange={(e) =>
                      setMcpTransport(
                        e.target.value as 'streamable-http' | 'sse' | 'stdio'
                      )
                    }
                    className="h-8.5 px-2.5 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
                  >
                    <option value="streamable-http">Streamable HTTP</option>
                    <option value="sse">SSE</option>
                    <option value="stdio">{tr('ローカル / stdio（VM 内インストール）', 'Local / stdio (in-VM)')}</option>
                  </select>
                  <select
                    value={mcpAuth}
                    onChange={(e) =>
                      setMcpAuth(e.target.value as 'oauth' | 'api-key' | 'none')
                    }
                    className="h-8.5 px-2.5 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
                  >
                    <option value="oauth">{tr('OAuth 認証', 'OAuth')}</option>
                    <option value="api-key">API Key</option>
                    <option value="none">{tr('認証なし', 'None')}</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[var(--wf-secondary)]">
                      {tr('SKILL.md 内容 / スキルルール', 'SKILL.md Content / Rules')}
                    </span>
                    <label className="wf-press cursor-pointer px-2.5 py-1 rounded-full bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[11px] text-[var(--wf-ink)] inline-flex items-center gap-1">
                      <Upload className="w-3 h-3 text-[var(--wf-accent)]" />
                      {tr('ローカル .md をインポート', 'Import Local .md')}
                      <input
                        type="file"
                        accept=".md,.txt"
                        onChange={handleSkillFilePick}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={4}
                    value={skillContent}
                    onChange={(e) => setSkillContent(e.target.value)}
                    placeholder={tr(
                      'SKILL.md の全文またはプロンプト手順を貼り付け…',
                      'Paste full SKILL.md instructions or steps…'
                    )}
                    className="w-full p-2.5 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none select-text resize-y"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-[var(--wf-secondary)]">
                    {tr('導入済みアカウント：', 'Installed on: ')}
                  </span>
                  {accounts.map((a) => {
                    const checked = installedIds.includes(a.id);
                    return (
                      <label
                        key={a.id}
                        className="inline-flex items-center gap-1 text-[11.5px] text-[var(--wf-ink)] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setInstalledIds((prev) =>
                              e.target.checked
                                ? [...prev, a.id]
                                : prev.filter((id) => id !== a.id)
                            )
                          }
                          className="w-3.5 h-3.5 accent-[var(--wf-accent)]"
                        />
                        {a.name}
                      </label>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      resetForm();
                    }}
                    className="h-7.5 px-3 rounded-full text-[11.5px] text-[var(--wf-secondary)] hover:bg-[var(--wf-page)]"
                  >
                    {tr('キャンセル', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    className="wf-press h-7.5 px-4 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)]"
                  >
                    {tr('保存', 'Save')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Filter pills */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1 rounded-full bg-[var(--wf-well)] p-0.5">
              {(
                [
                  { id: 'all', label: tr(`すべて (${extensions.length})`, `All (${extensions.length})`) },
                  { id: 'mcp', label: `MCP (${mcpCount})` },
                  { id: 'skill', label: `Skill (${skillCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterKind(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11.5px] transition-colors ${
                    filterKind === tab.id
                      ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] font-medium shadow-2xs'
                      : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filtered.length > 0 && accounts.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-[var(--wf-secondary)]">
                  {tr('一括インポート：', 'Batch Sync All: ')}
                </span>
                {accounts.map((acct) => {
                  const pendingCount = filtered.filter(
                    (e) => !e.installedAccountIds.includes(acct.id)
                  ).length;
                  return pendingCount > 0 ? (
                    <button
                      key={acct.id}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSyncAllToAccount(acct)}
                      className="wf-press h-7 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <Send className="w-3 h-3" />
                      {tr(
                        `一括同期 (${pendingCount}件) → ${acct.name}`,
                        `Sync All (${pendingCount}) → ${acct.name}`
                      )}
                    </button>
                  ) : (
                    <span
                      key={acct.id}
                      className="h-7 px-2.5 rounded-full text-[11px] text-[var(--wf-tertiary)] bg-[var(--wf-well)] inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3 text-[var(--wf-accent)]" />
                      {tr(`${acct.name} 同期済み`, `${acct.name} synced`)}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <Sparkles className="w-8 h-8 mx-auto text-[var(--wf-tertiary)] opacity-60" />
              <p className="font-editorial text-[16px] text-[var(--wf-ink)]">
                {tr('登録済みの Skill または MCP がありません', 'No Skills or MCPs saved yet')}
              </p>
              <p className="text-[12px] text-[var(--wf-secondary)] max-w-md mx-auto leading-relaxed">
                {tr(
                  '上で取得元アカウントを選んで「① 導入済み一覧を棚卸し」を押し、JSON の返信後に「② 返信を読み込んでインポート」をクリックするか、右上の「手動で追加」から SKILL.md / リモート MCP を登録してください。',
                  'Pick your source account above, click "① Audit Installed List", wait for the JSON reply, then click "② Parse & Import" — or add a SKILL.md / remote MCP manually.'
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((ext) => (
                <div
                  key={ext.id}
                  className="p-3.5 rounded-2xl bg-[var(--wf-well)]/65 border border-[var(--wf-hairline)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                            ext.kind === 'mcp'
                              ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]'
                              : 'bg-[var(--wf-chip)] text-[var(--wf-ink)]'
                          }`}
                        >
                          {ext.kind === 'mcp' ? 'MCP' : 'Skill'}
                        </span>
                        <span className="font-editorial text-[15px] text-[var(--wf-ink)] truncate">
                          {ext.name}
                        </span>
                      </div>
                      {ext.description && (
                        <p className="text-[12px] text-[var(--wf-secondary)] leading-snug">
                          {ext.description}
                        </p>
                      )}
                      {ext.kind === 'mcp' && ext.mcpUrl && (
                        <p className="text-[11px] font-mono text-[var(--wf-tertiary)] truncate">
                          {ext.mcpUrl}
                        </p>
                      )}
                      {ext.kind === 'mcp' && !ext.mcpUrl && (
                        <p className="text-[11px] font-mono text-[var(--wf-tertiary)] truncate">
                          {ext.mcpCommand
                            ? `stdio · ${ext.mcpCommand}`
                            : tr('ローカル / VM 内 MCP（名称と説明に基づいて同期インストール）', 'Local / in-VM stdio MCP (synced by name & description)')}
                        </p>
                      )}
                      {ext.kind === 'skill' && ext.skillContent && (
                        <p className="text-[11px] text-[var(--wf-tertiary)] line-clamp-2">
                          {ext.skillContent}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(ext)}
                        title={tr('編集', 'Edit')}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-page)]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void window.museDesk.deleteExtension(ext.id)}
                        title={tr('削除', 'Delete')}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-flag)] hover:bg-[var(--wf-page)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Per-account sync pills */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--wf-hairline)]/70">
                    {accounts.map((acct) => {
                      const hasInstalled = ext.installedAccountIds.includes(acct.id);
                      return hasInstalled ? (
                        <button
                          key={acct.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectAccount(acct.id);
                          }}
                          title={tr(`「${acct.name}」に設定済み（クリックでアカウント切替）`, `Configured on "${acct.name}"; click to switch`)}
                          className="h-6.5 px-2.5 rounded-full text-[11px] font-medium bg-[var(--wf-accent-soft)] text-[var(--wf-accent)] inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          {acct.name}
                        </button>
                      ) : (
                        <button
                          key={acct.id}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSyncToAccount(ext, acct)}
                          title={tr(`ワンクリック同期：「${acct.name}」`, `Sync to "${acct.name}"`)}
                          className="wf-press h-6.5 px-2.5 rounded-full text-[11px] font-medium bg-[var(--wf-page)] border border-[var(--wf-hairline)] hover:border-[var(--wf-accent)] text-[var(--wf-ink)] inline-flex items-center gap-1 disabled:opacity-40"
                        >
                          <Send className="w-2.5 h-2.5 text-[var(--wf-accent)]" />
                          {tr(`同期先：${acct.name}`, `Sync to ${acct.name}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
