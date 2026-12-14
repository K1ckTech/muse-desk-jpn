import React, { useEffect, useState } from 'react';
import {
  BookUser,
  Pencil,
  Plus,
  Send,
  Sparkles,
  TextCursorInput,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import type {
  Account,
  ContextCard,
  ContextCardCategory,
  ContextCardDraft,
} from '../types';

interface ContextCardsModalProps {
  open: boolean;
  accounts: Account[];
  focusedAccountId: string | null;
  cards: ContextCard[];
  onClose: () => void;
  onInjectCard: (cardId: string, accountId: string, autoSend: boolean) => Promise<void>;
}

export const ContextCardsModal: React.FC<ContextCardsModalProps> = ({
  open,
  accounts,
  focusedAccountId,
  cards,
  onClose,
  onInjectCard,
}) => {
  const { isEn, tr } = useI18n();
  const [targetAccountId, setTargetAccountId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ContextCardCategory>('profile');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTargetAccountId((prev) =>
      prev && accounts.some((a) => a.id === prev)
        ? prev
        : focusedAccountId || accounts[0]?.id || ''
    );
  }, [open, accounts, focusedAccountId]);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('profile');
    setContent('');
  };

  const openEdit = (card: ContextCard) => {
    setEditingId(card.id);
    setTitle(card.title);
    setCategory(card.category);
    setContent(card.content);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const draft: ContextCardDraft = {
      title: title.trim(),
      category,
      content: content.trim(),
    };
    if (editingId) {
      await window.museDesk.updateContextCard(editingId, draft);
    } else {
      await window.museDesk.addContextCard(draft);
    }
    resetForm();
    setFormOpen(false);
  };

  const addStarterTemplate = async (preset: ContextCardDraft) => {
    await window.museDesk.addContextCard(preset);
  };

  const categoryLabel = (cat: ContextCardCategory) => {
    switch (cat) {
      case 'profile':
        return tr('プロフィール', 'Profile');
      case 'project':
        return tr('プロジェクト', 'Project');
      case 'style':
        return tr('出力スタイル', 'Style');
      default:
        return tr('カスタム', 'Custom');
    }
  };

  const handleInject = async (card: ContextCard, autoSend: boolean) => {
    if (!targetAccountId || busy) return;
    setBusy(true);
    try {
      onClose();
      await onInjectCard(card.id, targetAccountId, autoSend);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[620px] max-h-[86vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--wf-accent-soft)] flex items-center justify-center">
              <BookUser className="w-4 h-4 text-[var(--wf-accent)]" />
            </div>
            <div>
              <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
                {isEn ? (
                  <>
                    Shared <em className="italic text-[var(--wf-accent)]">Context Cards</em>
                  </>
                ) : (
                  <>
                    共享背景 &amp; <em className="italic text-[var(--wf-accent)]">コンテキストカード</em>
                  </>
                )}
              </h2>
              <p className="text-[11.5px] text-[var(--wf-secondary)]">
                {tr(
                  '自己紹介、プロジェクト概要、回答スタイルをカードとして保存し、新しいアカウントや会話へワンクリックで挿入できます',
                  'Save your bio, project context, or style preferences and inject them into any account in one click'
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

        {/* Action bar */}
        <div className="px-5 py-2.5 bg-[var(--wf-well)]/55 border-b border-[var(--wf-hairline)] flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11.5px] text-[var(--wf-secondary)]">
              {tr('挿入先アカウント：', 'Target account:')}
            </span>
            <select
              value={targetAccountId}
              onChange={(e) => setTargetAccountId(e.target.value)}
              className="h-7.5 px-2.5 rounded-full bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              if (formOpen) {
                setFormOpen(false);
                resetForm();
              } else {
                resetForm();
                setFormOpen(true);
              }
            }}
            className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            {formOpen ? tr('閉じる', 'Close') : tr('新規カード', 'New Card')}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {formOpen && (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="p-4 rounded-2xl bg-[var(--wf-well)]/75 border border-[var(--wf-hairline)] space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={tr('カードタイトル（例：仕事のプロフィール）', 'Card title (e.g. My Work Bio)')}
                  className="sm:col-span-2 h-8.5 px-3 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ContextCardCategory)}
                  className="h-8.5 px-2.5 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
                >
                  <option value="profile">{tr('プロフィール', 'Profile')}</option>
                  <option value="project">{tr('プロジェクト', 'Project')}</option>
                  <option value="style">{tr('出力スタイル', 'Style')}</option>
                  <option value="custom">{tr('カスタム', 'Custom')}</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={tr(
                  'AI に記憶させたい背景情報や回答の好みを入力…',
                  'Write background context or formatting preferences to inject…'
                )}
                className="w-full p-2.5 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none select-text resize-y"
              />
              <div className="flex items-center justify-end gap-2">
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
                  disabled={!title.trim() || !content.trim()}
                  className="wf-press h-7.5 px-4 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] disabled:opacity-40"
                >
                  {tr('保存', 'Save')}
                </button>
              </div>
            </form>
          )}

          {cards.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <Sparkles className="w-8 h-8 mx-auto text-[var(--wf-tertiary)] opacity-60" />
              <p className="font-editorial text-[16px] text-[var(--wf-ink)]">
                {tr('共有コンテキストカードがまだありません', 'No context cards yet')}
              </p>
              <p className="text-[12px] text-[var(--wf-secondary)] max-w-md mx-auto">
                {tr(
                  '下のテンプレートから作成するか、右上の「新規カード」から自由に作成できます：',
                  'Pick a starter template below or create your own card above:'
                )}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void addStarterTemplate({
                      title: tr('マイプロフィール', 'My Profile'),
                      category: 'profile',
                      content: tr(
                        '【私について】職種・役割：___／主な業務領域：___／使用技術・ツール：___。この背景を踏まえて今後の会話に回答してください。',
                        '[About Me] Role: ___; Focus areas: ___; Tools/Stack: ___. Please keep this context in mind.'
                      ),
                    })
                  }
                  className="wf-press h-7.5 px-3 rounded-full text-[11.5px] bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
                >
                  + {tr('プロフィールテンプレート', 'Profile Template')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void addStarterTemplate({
                      title: tr('回答・出力スタイル', 'Response Style'),
                      category: 'style',
                      content: tr(
                        '【回答の好み】前置きは省き、結論と実行可能な手順を先に提示してください。コードや設計案ではエッジケースや潜在リスクも明記してください。',
                        '[Preferences] Lead with concise conclusions and actionable steps. Highlight edge cases and risks directly.'
                      ),
                    })
                  }
                  className="wf-press h-7.5 px-3 rounded-full text-[11.5px] bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
                >
                  + {tr('出力スタイルテンプレート', 'Style Template')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void addStarterTemplate({
                      title: tr('現在のプロジェクト概要', 'Current Project'),
                      category: 'project',
                      content: tr(
                        '【プロジェクト概要】名称：___／主な目的：___／重要な制約：___。以降の質問はこのプロジェクトを前提に進めます。',
                        '[Project Context] Name: ___; Goal: ___; Key constraints: ___. Upcoming questions relate to this project.'
                      ),
                    })
                  }
                  className="wf-press h-7.5 px-3 rounded-full text-[11.5px] bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
                >
                  + {tr('プロジェクトテンプレート', 'Project Template')}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cards.map((card) => (
                <div
                  key={card.id}
                  className="p-3.5 rounded-2xl bg-[var(--wf-well)]/65 border border-[var(--wf-hairline)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]">
                          {categoryLabel(card.category)}
                        </span>
                        <span className="font-editorial text-[15px] text-[var(--wf-ink)] truncate">
                          {card.title}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--wf-secondary)] mt-1 whitespace-pre-wrap line-clamp-3 leading-relaxed">
                        {card.content}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(card)}
                        title={tr('編集', 'Edit')}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-page)]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void window.museDesk.deleteContextCard(card.id)}
                        title={tr('削除', 'Delete')}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-flag)] hover:bg-[var(--wf-page)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-[var(--wf-hairline)]/70">
                    <button
                      type="button"
                      disabled={!targetAccountId || busy}
                      onClick={() => void handleInject(card, false)}
                      className="wf-press h-7 px-3 rounded-full text-[11px] font-medium bg-[var(--wf-page)] border border-[var(--wf-hairline)] hover:border-[var(--wf-accent)] text-[var(--wf-ink)] inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <TextCursorInput className="w-3 h-3 text-[var(--wf-accent)]" />
                      {tr('入力欄に挿入', 'Pre-fill')}
                    </button>
                    <button
                      type="button"
                      disabled={!targetAccountId || busy}
                      onClick={() => void handleInject(card, true)}
                      className="wf-press h-7 px-3 rounded-full text-[11px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <Send className="w-3 h-3" />
                      {tr('今すぐ送信', 'Send Now')}
                    </button>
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
