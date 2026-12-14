import React, { useEffect, useState } from 'react';
import {
  Check,
  Columns2,
  Loader2,
  MessageSquarePlus,
  Radio,
  Send,
  X,
  AlertCircle,
} from 'lucide-react';
import { useI18n } from '../i18n';
import type { Account, BroadcastTargetResult, SplitState } from '../types';
import { DefaultMuseAvatar } from './DefaultMuseAvatar';

interface BroadcastBarProps {
  open: boolean;
  accounts: Account[];
  activeAccountId: string | null;
  split: SplitState;
  onClose: () => void;
}

function isMuseUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'muse.ai' || host.endsWith('.muse.ai');
  } catch {
    return false;
  }
}

export const BroadcastBar: React.FC<BroadcastBarProps> = ({
  open,
  accounts,
  activeAccountId,
  split,
  onClose,
}) => {
  const { tr } = useI18n();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prompt, setPrompt] = useState('');
  const [splitCompare, setSplitCompare] = useState(true);
  const [openNewSideChat, setOpenNewSideChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [resultMap, setResultMap] = useState<Record<string, BroadcastTargetResult>>({});
  const [statusText, setStatusText] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedIds((prev) => {
      const valid = prev.filter((id) => accounts.some((a) => a.id === id));
      if (valid.length >= 2) return valid;
      if (split.enabled && split.primaryId && split.secondaryId) {
        return [split.primaryId, split.secondaryId];
      }
      if (accounts.length >= 2) {
        const first = activeAccountId || accounts[0].id;
        const second = accounts.find((a) => a.id !== first)?.id ?? accounts[1].id;
        return [first, second];
      }
      return accounts.map((a) => a.id);
    });
    setResultMap({});
    setStatusText('');
    // Initialize defaults only when the bar opens so snapshot updates don't wipe send status.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => accounts.some((a) => a.id === id)));
  }, [accounts]);

  if (!open) return null;

  const hasMuseTarget = selectedIds.some((id) => {
    const acct = accounts.find((a) => a.id === id);
    return acct ? isMuseUrl(acct.url) : false;
  });

  const allSelected =
    accounts.length > 0 && accounts.every((a) => selectedIds.includes(a.id));

  const toggleAccount = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBroadcast = async () => {
    const clean = prompt.trim();
    if (!clean || selectedIds.length === 0 || sending) return;

    setSending(true);
    setResultMap({});
    setStatusText(
      tr(
        `${selectedIds.length} 件のアカウントへ順次送信中…`,
        `Dispatching sequentially to ${selectedIds.length} account(s)…`
      )
    );

    try {
      const res = await window.museDesk.broadcastPrompt(selectedIds, clean, {
        openNewSideChat: hasMuseTarget && openNewSideChat,
        splitFirstTwo: splitCompare && selectedIds.length >= 2,
      });
      const nextMap: Record<string, BroadcastTargetResult> = {};
      for (const r of res.results) {
        nextMap[r.accountId] = r;
      }
      setResultMap(nextMap);

      const okCount = res.results.filter((r) => r.ok).length;
      if (okCount === res.results.length && okCount > 0) {
        setStatusText(
          tr(
            `一斉送信完了：${okCount}/${res.results.length} アカウント`,
            `Sent to ${okCount}/${res.results.length} accounts`
          )
        );
        setPrompt('');
      } else {
        const failedNames = res.results
          .filter((r) => !r.ok)
          .map((r) => accounts.find((a) => a.id === r.accountId)?.name ?? r.accountId)
          .join('、');
        setStatusText(
          tr(
            `送信完了 ${okCount}/${res.results.length}、失敗：${failedNames}`,
            `Sent ${okCount}/${res.results.length}; failed: ${failedNames}`
          )
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mb-2 px-3 py-2 rounded-[16px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-xs space-y-2 shrink-0">
      {/* Row 1: Header & Target Pills */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--wf-accent)] mr-1">
            <Radio className="w-3.5 h-3.5" />
            {tr('一斉送信', 'Broadcast')}
          </span>

          {accounts.map((acct) => {
            const selected = selectedIds.includes(acct.id);
            const res = resultMap[acct.id];
            return (
              <button
                key={acct.id}
                type="button"
                disabled={sending}
                onClick={() => toggleAccount(acct.id)}
                title={acct.name}
                className={`wf-press h-6.5 px-2 rounded-full border inline-flex items-center gap-1.5 text-[11px] transition-all disabled:opacity-60 ${
                  selected
                    ? 'bg-[var(--wf-accent-soft)] border-[var(--wf-accent)] text-[var(--wf-ink)] font-medium'
                    : 'bg-[var(--wf-well)]/70 border-transparent text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                }`}
              >
                {acct.avatarUrl ? (
                  <img
                    src={acct.avatarUrl}
                    alt={acct.name}
                    className="w-3.5 h-3.5 rounded-full object-cover"
                  />
                ) : (
                  <DefaultMuseAvatar color={acct.color} size={14} className="rounded-full" />
                )}
                <span className="truncate max-w-[90px]">{acct.name}</span>
                {sending && selected ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin text-[var(--wf-accent)]" />
                ) : res ? (
                  res.ok ? (
                    <Check className="w-2.5 h-2.5 text-[#2F855A]" />
                  ) : (
                    <span title={res.error}>
                      <AlertCircle className="w-2.5 h-2.5 text-[var(--wf-flag)]" />
                    </span>
                  )
                ) : null}
              </button>
            );
          })}

          {accounts.length > 2 && (
            <button
              type="button"
              disabled={sending}
              onClick={() =>
                setSelectedIds(allSelected ? [accounts[0].id] : accounts.map((a) => a.id))
              }
              className="h-6 px-2 rounded-full text-[10.5px] text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
            >
              {allSelected ? tr('先頭のみ', 'Reset') : tr('全選択', 'All')}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--wf-tertiary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 2: Composer & Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <textarea
          rows={1}
          value={prompt}
          disabled={sending}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleBroadcast();
            }
          }}
          placeholder={tr(
            'プロンプトを入力 — Enter で選択アカウントへ一斉送信して比較（Shift+Enter で改行）',
            'Type a prompt — press Enter to broadcast to selected accounts (Shift+Enter for newline)'
          )}
          className="flex-1 min-w-[220px] min-h-[32px] max-h-24 px-3 py-1.5 rounded-2xl bg-[var(--wf-well)] text-[12px] text-[var(--wf-ink)] placeholder:text-[var(--wf-tertiary)] outline-none select-text resize-none"
        />

        {selectedIds.length >= 2 && (
          <label
            title={tr('選択した先頭 2 アカウントを自動で左右分割して並べて比較', 'Auto-split first 2 selected accounts side-by-side')}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--wf-secondary)] cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={splitCompare}
              onChange={(e) => setSplitCompare(e.target.checked)}
              className="w-3.5 h-3.5 accent-[var(--wf-accent)]"
            />
            <Columns2 className="w-3 h-3 text-[var(--wf-accent)]" />
            {tr('分割比較', 'Split Compare')}
          </label>
        )}

        {hasMuseTarget && (
          <label
            title={tr('送信前に対象 Muse アカウントで新しいサイドチャットを開く', 'Open a new Muse Side Chat before sending')}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--wf-secondary)] cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={openNewSideChat}
              onChange={(e) => setOpenNewSideChat(e.target.checked)}
              className="w-3.5 h-3.5 accent-[var(--wf-accent)]"
            />
            <MessageSquarePlus className="w-3 h-3 text-[var(--wf-accent)]" />
            {tr('サイドチャット', 'Side Chat')}
          </label>
        )}

        <button
          type="button"
          disabled={sending || !prompt.trim() || selectedIds.length === 0}
          onClick={() => void handleBroadcast()}
          className="wf-press h-8 px-3.5 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1.5 disabled:opacity-40"
        >
          <Send className="w-3 h-3" />
          {tr(`一斉送信 (${selectedIds.length})`, `Broadcast (${selectedIds.length})`)}
        </button>
      </div>

      {statusText && (
        <div className="text-[11px] text-[var(--wf-secondary)] truncate">{statusText}</div>
      )}
    </div>
  );
};
