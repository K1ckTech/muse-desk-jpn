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
        return tr('个人简介', 'Profile');
      case 'project':
        return tr('项目背景', 'Project');
      case 'style':
        return tr('写作风格', 'Style');
      default:
        return tr('自定义', 'Custom');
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
                    共享背景 &amp; <em className="italic text-[var(--wf-accent)]">人设记忆卡</em>
                  </>
                )}
              </h2>
              <p className="text-[11.5px] text-[var(--wf-secondary)]">
                {tr(
                  '把个人简介、项目上下文或回答风格存成卡片，切换新号或新对话时一键注入',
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
              {tr('注入目标账号：', 'Target account:')}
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
            {formOpen ? tr('收起表单', 'Close') : tr('新建记忆卡', 'New Card')}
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
                  placeholder={tr('卡片标题（如：我的工作身份）', 'Card title (e.g. My Work Bio)')}
                  className="sm:col-span-2 h-8.5 px-3 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ContextCardCategory)}
                  className="h-8.5 px-2.5 rounded-xl bg-[var(--wf-page)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
                >
                  <option value="profile">{tr('个人简介', 'Profile')}</option>
                  <option value="project">{tr('项目背景', 'Project')}</option>
                  <option value="style">{tr('写作风格', 'Style')}</option>
                  <option value="custom">{tr('自定义', 'Custom')}</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={tr(
                  '输入想让 AI 记住的背景信息或沟通偏好…',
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
                  {tr('取消', 'Cancel')}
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
                {tr('还没有共享记忆卡', 'No context cards yet')}
              </p>
              <p className="text-[12px] text-[var(--wf-secondary)] max-w-md mx-auto">
                {tr(
                  '可点击下方常用模板快速创建，或点右上角「新建记忆卡」自定义：',
                  'Pick a starter template below or create your own card above:'
                )}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() =>
                    void addStarterTemplate({
                      title: tr('个人背景简介', 'My Profile'),
                      category: 'profile',
                      content: tr(
                        '【关于我】我的角色/职业是：___；主要工作场景：___；常用技术栈/工具：___。请记住这些背景并在后续对话中贴合我的场景回答。',
                        '[About Me] Role: ___; Focus areas: ___; Tools/Stack: ___. Please keep this context in mind.'
                      ),
                    })
                  }
                  className="wf-press h-7.5 px-3 rounded-full text-[11.5px] bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
                >
                  + {tr('个人身份模板', 'Profile Template')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void addStarterTemplate({
                      title: tr('沟通与输出偏好', 'Response Style'),
                      category: 'style',
                      content: tr(
                        '【回答偏好】请优先给出结论和可执行步骤，减少客套废话；涉及代码或方案时请标注边界条件与潜在风险。',
                        '[Preferences] Lead with concise conclusions and actionable steps. Highlight edge cases and risks directly.'
                      ),
                    })
                  }
                  className="wf-press h-7.5 px-3 rounded-full text-[11.5px] bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
                >
                  + {tr('输出风格模板', 'Style Template')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void addStarterTemplate({
                      title: tr('当前项目上下文', 'Current Project'),
                      category: 'project',
                      content: tr(
                        '【当前项目】项目名称：___；核心目标：___；关键约束：___。接下来的提问都基于此项目开展。',
                        '[Project Context] Name: ___; Goal: ___; Key constraints: ___. Upcoming questions relate to this project.'
                      ),
                    })
                  }
                  className="wf-press h-7.5 px-3 rounded-full text-[11.5px] bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
                >
                  + {tr('项目背景模板', 'Project Template')}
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
                        title={tr('编辑', 'Edit')}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-page)]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void window.museDesk.deleteContextCard(card.id)}
                        title={tr('删除', 'Delete')}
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
                      {tr('填入输入框', 'Pre-fill')}
                    </button>
                    <button
                      type="button"
                      disabled={!targetAccountId || busy}
                      onClick={() => void handleInject(card, true)}
                      className="wf-press h-7 px-3 rounded-full text-[11px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      <Send className="w-3 h-3" />
                      {tr('直接发送', 'Send Now')}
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
