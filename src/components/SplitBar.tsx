import React from 'react';
import { Radio, Sparkles, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Account, AccountRuntimeState, SplitState } from '../types';
import { DefaultMuseAvatar } from './DefaultMuseAvatar';

interface SplitBarProps {
  accounts: Account[];
  runtime: Record<string, AccountRuntimeState>;
  split: SplitState;
  theaterOpen: boolean;
  broadcastOpen: boolean;
  onFocusPane: (pane: 'primary' | 'secondary') => void;
  onToggleTheater: () => void;
  onToggleBroadcast: () => void;
  onCloseSplit: () => void;
}

export const SplitBar: React.FC<SplitBarProps> = React.memo(({
  accounts,
  runtime,
  split,
  theaterOpen,
  broadcastOpen,
  onFocusPane,
  onToggleTheater,
  onToggleBroadcast,
  onCloseSplit,
}) => {
  const { tr } = useI18n();
  if (!split.enabled || !split.primaryId || !split.secondaryId) return null;
  const primary = accounts.find((a) => a.id === split.primaryId);
  const secondary = accounts.find((a) => a.id === split.secondaryId);
  if (!primary || !secondary) return null;

  const renderPaneBadge = (
    acct: Account,
    pane: 'primary' | 'secondary',
    label: string
  ) => {
    const focused = split.focusedPane === pane;
    return (
      <button
        type="button"
        onClick={() => onFocusPane(pane)}
        className={`flex-1 h-7 px-2.5 rounded-full flex items-center gap-2 transition-all min-w-0 ${
          focused
            ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] shadow-2xs border border-[var(--wf-hairline)]'
            : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
        }`}
      >
        <span
          className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full shrink-0 ${
            pane === 'primary'
              ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]'
              : 'bg-[#C8641E]/15 text-[#C8641E]'
          }`}
        >
          {label}
        </span>
        {acct.avatarUrl ? (
          <img
            src={acct.avatarUrl}
            alt={acct.name}
            className="w-4 h-4 rounded-full object-cover shrink-0"
          />
        ) : (
          <DefaultMuseAvatar color={acct.color} size={16} className="rounded-full" />
        )}
        <span className="font-editorial text-[13px] truncate">{acct.name}</span>
        {runtime[acct.id]?.isGenerating && (
          <span
            title={tr('返信を生成中…', 'Replying…')}
            className="w-2 h-2 rounded-full bg-[#C8641E] animate-pulse shrink-0"
          />
        )}
      </button>
    );
  };

  return (
    <div className="mb-2 h-8 p-0.5 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] flex items-center gap-1 shrink-0">
      {renderPaneBadge(primary, 'primary', tr('左', 'Left'))}
      {renderPaneBadge(secondary, 'secondary', tr('右', 'Right'))}
      <button
        type="button"
        onClick={onToggleBroadcast}
        title={tr('一斉送信バーを表示/非表示', 'Toggle Prompt Broadcast Bar')}
        className={`wf-press h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
          broadcastOpen
            ? 'bg-[var(--wf-accent)] text-[var(--wf-page)]'
            : 'bg-[var(--wf-page)] text-[var(--wf-ink)] border border-[var(--wf-hairline)] hover:bg-[var(--wf-accent-soft)]'
        }`}
      >
        <Radio className="w-3 h-3 text-current" />
        <span>{tr('一斉送信', 'Broadcast')}</span>
      </button>
      <button
        type="button"
        onClick={onToggleTheater}
        title={tr('デュアル Muse シアターをオン/オフ', 'Toggle Dual-Muse Interactive Theater')}
        className={`wf-press h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
          theaterOpen
            ? 'bg-[var(--wf-accent)] text-[var(--wf-page)]'
            : 'bg-[var(--wf-page)] text-[var(--wf-accent)] border border-[var(--wf-hairline)] hover:bg-[var(--wf-accent-soft)]'
        }`}
      >
        <Sparkles className="w-3 h-3" />
        <span>{tr('シアター', 'Theater')}</span>
      </button>
      <button
        type="button"
        onClick={onCloseSplit}
        title={tr('分割を終了 (Ctrl+\\)', 'Exit Split Screen')}
        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-flag)] hover:bg-[var(--wf-page)] shrink-0 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
});
