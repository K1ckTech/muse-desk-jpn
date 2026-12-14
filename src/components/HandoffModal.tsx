import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Clock,
  RefreshCw,
  Send,
  Sparkles,
  TextCursorInput,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import type { Account, HandoffRequest } from '../types';
import { DefaultMuseAvatar } from './DefaultMuseAvatar';

interface HandoffModalProps {
  open: boolean;
  accounts: Account[];
  sourceAccountId: string | null;
  initialTargetAccountId?: string | null;
  onClose: () => void;
  onExecuteHandoff: (req: HandoffRequest) => Promise<void>;
}

function isMuseAccountUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'muse.ai' || host.endsWith('.muse.ai');
  } catch {
    return false;
  }
}

export const HandoffModal: React.FC<HandoffModalProps> = ({
  open,
  accounts,
  sourceAccountId,
  initialTargetAccountId,
  onClose,
  onExecuteHandoff,
}) => {
  const { isEn, tr } = useI18n();
  const [targetId, setTargetId] = useState<string>('');
  const [text, setText] = useState('');
  const [messageCount, setMessageCount] = useState(0);
  const [loadingContext, setLoadingContext] = useState(false);
  const [openNewSideChat, setOpenNewSideChat] = useState(true);
  const [cooldownMinutes, setCooldownMinutes] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const sourceAccount = accounts.find((a) => a.id === sourceAccountId) ?? null;
  const candidateTargets = accounts.filter((a) => a.id !== sourceAccountId);
  const selectedTarget =
    candidateTargets.find((a) => a.id === targetId) ?? candidateTargets[0] ?? null;

  const loadContext = async (acctId: string, sourceName: string) => {
    setLoadingContext(true);
    try {
      const res = await window.museDesk.extractConversationContext(acctId, 6);
      setMessageCount(res.messages.length);
      if (res.formatted.trim()) {
        setText(
          isEn
            ? `[Context Handoff from "${sourceName}"]\nPlease continue helping with this conversation:\n\n${res.formatted}\n\nMy next request: `
            : `【「${sourceName}」からの会話引き継ぎコンテキスト】\n以下の直近のやり取りを踏まえて引き続きサポートしてください：\n\n${res.formatted}\n\n続いての質問：`
        );
      } else {
        setText(
          isEn
            ? `[Context Handoff from "${sourceName}"]\nPlease continue from my previous session:\n`
            : `【「${sourceName}」からの会話引き継ぎ】\nこれまでの会話を踏まえて続けてください：`
        );
      }
    } finally {
      setLoadingContext(false);
    }
  };

  useEffect(() => {
    if (!open || !sourceAccount) return;
    const now = Date.now();
    const candidates = accounts.filter((a) => a.id !== sourceAccount.id);
    const preferred =
      (initialTargetAccountId &&
        candidates.find((a) => a.id === initialTargetAccountId)) ||
      candidates.find((a) => !a.cooldownUntil || a.cooldownUntil <= now) ||
      candidates[0];
    setTargetId(preferred?.id ?? '');
    setOpenNewSideChat(preferred ? isMuseAccountUrl(preferred.url) : true);
    setCooldownMinutes(null);
    setBusy(false);
    void loadContext(sourceAccount.id, sourceAccount.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sourceAccountId, initialTargetAccountId]);

  if (!open || !sourceAccount) return null;

  const now = Date.now();
  const isTargetMuse = selectedTarget ? isMuseAccountUrl(selectedTarget.url) : false;

  const handleSubmit = async (autoSend: boolean) => {
    if (!selectedTarget || !text.trim() || busy) return;
    setBusy(true);
    const req: HandoffRequest = {
      sourceAccountId: sourceAccount.id,
      targetAccountId: selectedTarget.id,
      text: text.trim(),
      autoSend,
      openNewSideChat: isTargetMuse ? openNewSideChat : false,
      sourceCooldownMinutes: cooldownMinutes,
    };
    onClose();
    await onExecuteHandoff(req);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[580px] max-h-[88vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--wf-accent-soft)] flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4 text-[var(--wf-accent)]" />
            </div>
            <div>
              <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
                {isEn ? (
                  <>
                    Context <em className="italic text-[var(--wf-accent)]">Handoff</em>
                  </>
                ) : (
                  <>
                    コンテキスト<em className="italic text-[var(--wf-accent)]">引き継ぎ切替</em>
                  </>
                )}
              </h2>
              <p className="text-[11.5px] text-[var(--wf-secondary)]">
                {tr(
                  `「${sourceAccount.name}」から直近の会話を抽出し、別アカウントへスムーズに引き継ぎます`,
                  `Extract recent context from "${sourceAccount.name}" and continue seamlessly in another account`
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {candidateTargets.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="font-editorial text-[16px] text-[var(--wf-ink)]">
                {tr('引き継ぎ可能な他のアカウントがありません', 'No other accounts available')}
              </p>
              <p className="text-[12px] text-[var(--wf-secondary)]">
                {tr(
                  '引き継ぎ機能を使うには、左側からアカウントを 2 つ以上追加してください。',
                  'Add at least 2 accounts first to use Context Handoff.'
                )}
              </p>
            </div>
          ) : (
            <>
              {/* Target Selector */}
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-medium text-[var(--wf-secondary)]">
                  {tr('引き継ぎ先アカウントを選択', 'Target Account')}
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {candidateTargets.map((acct) => {
                    const active = selectedTarget?.id === acct.id;
                    const cooling = Boolean(acct.cooldownUntil && acct.cooldownUntil > now);
                    return (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => {
                          setTargetId(acct.id);
                          setOpenNewSideChat(isMuseAccountUrl(acct.url));
                        }}
                        className={`wf-press h-9 px-3 rounded-full border inline-flex items-center gap-2 text-[12px] transition-all ${
                          active
                            ? 'bg-[var(--wf-accent-soft)] border-[var(--wf-accent)] text-[var(--wf-ink)] font-medium'
                            : 'bg-[var(--wf-well)]/70 border-[var(--wf-hairline)] text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                        }`}
                      >
                        {acct.avatarUrl ? (
                          <img
                            src={acct.avatarUrl}
                            alt={acct.name}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                        ) : (
                          <DefaultMuseAvatar color={acct.color} size={20} className="rounded-full" />
                        )}
                        <span className="truncate max-w-[130px]">{acct.name}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                            cooling
                              ? 'bg-[#C8641E]/15 text-[#C8641E]'
                              : 'bg-[#2F855A]/15 text-[#2F855A]'
                          }`}
                        >
                          {cooling ? tr('クールダウン中', 'Cooldown') : tr('利用可能', 'Ready')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Extracted Context Editor */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium text-[var(--wf-secondary)]">
                    {tr(
                      `引き継ぎメッセージのプレビューと編集${messageCount > 0 ? `（${messageCount} 件抽出）` : ''}`,
                      `Handoff Prompt${messageCount > 0 ? ` (${messageCount} messages captured)` : ''}`
                    )}
                  </span>
                  <button
                    type="button"
                    disabled={loadingContext}
                    onClick={() => void loadContext(sourceAccount.id, sourceAccount.name)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--wf-accent)] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingContext ? 'animate-spin' : ''}`} />
                    {tr('再取得', 'Re-extract')}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={tr(
                    '直近の会話を抽出中… 手動で貼り付けたり次の質問を追記することもできます',
                    'Extracting recent messages… or type/paste your context here'
                  )}
                  className="w-full p-3 rounded-2xl bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12.5px] text-[var(--wf-ink)] leading-relaxed outline-none select-text resize-y"
                />
                <div className="flex items-center justify-between text-[10.5px] text-[var(--wf-tertiary)]">
                  <span>
                    {tr(
                      '内容は自由に編集できます。末尾に次の質問を追記してください',
                      'Feel free to edit the summary or append your next instruction'
                    )}
                  </span>
                  <span className="tabular-nums">
                    {tr(`${text.length} 文字`, `${text.length} chars`)}
                  </span>
                </div>
              </div>

              {/* Options Row */}
              <div className="pt-2 border-t border-[var(--wf-hairline)] flex flex-col gap-2.5">
                {isTargetMuse && (
                  <label className="inline-flex items-center gap-2 text-[12px] text-[var(--wf-ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openNewSideChat}
                      onChange={(e) => setOpenNewSideChat(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[var(--wf-accent)]"
                    />
                    <Sparkles className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
                    <span>
                      {tr(
                        '引き継ぎ先の Muse アカウントで新しい「サイドチャット」を開く',
                        'Open a fresh Muse "Side Chat" in target account'
                      )}
                    </span>
                  </label>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--wf-secondary)]">
                    <Clock className="w-3.5 h-3.5 text-[#C8641E]" />
                    {tr(
                      `引き継ぎ元「${sourceAccount.name}」のクールダウンを設定：`,
                      `Cooldown timer for "${sourceAccount.name}":`
                    )}
                  </span>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { val: null, label: tr('設定しない', 'None') },
                        { val: 30, label: '30m' },
                        { val: 60, label: '1h' },
                        { val: 180, label: '3h' },
                        { val: 300, label: '5h' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setCooldownMinutes(opt.val)}
                        className={`h-6.5 px-2.5 rounded-full text-[11px] transition-colors ${
                          cooldownMinutes === opt.val
                            ? 'bg-[#C8641E]/18 text-[#C8641E] font-medium'
                            : 'bg-[var(--wf-well)] text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        {candidateTargets.length > 0 && (
          <div className="px-5 py-3.5 border-t border-[var(--wf-hairline)] flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-8.5 px-4 rounded-full text-[12px] text-[var(--wf-secondary)] hover:bg-[var(--wf-well)]"
            >
              {tr('キャンセル', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={!selectedTarget || !text.trim() || busy}
              onClick={() => void handleSubmit(false)}
              className="wf-press h-8.5 px-4 rounded-full text-[12px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] border border-[var(--wf-hairline)] text-[var(--wf-ink)] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <TextCursorInput className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
              {tr('切り替えて入力欄に挿入', 'Switch & Pre-fill')}
            </button>
            <button
              type="button"
              disabled={!selectedTarget || !text.trim() || busy}
              onClick={() => void handleSubmit(true)}
              className="wf-press h-8.5 px-4 rounded-full text-[12px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              {tr('切り替えてそのまま送信', 'Switch & Send')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
