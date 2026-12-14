import {
  BrowserWindow,
  Menu,
  app,
  clipboard,
  dialog,
  shell,
} from 'electron';
import type { ResolvedLanguage } from '../src/types';
import { resolveLanguage, tr } from './i18n';
import type { ConfigStore } from './store';
import type { ViewManager } from './viewManager';

export function showAccountContextMenu(
  mainWindow: BrowserWindow,
  store: ConfigStore,
  viewManager: ViewManager,
  accountId: string
): void {
  const account = store.getAccount(accountId);
  if (!account) return;
  const lang = resolveLanguage(store.getSettings().language, app.getLocale());
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const runtime = viewManager.getSnapshot().runtime[accountId];
  const split = store.getSplit();
  const focusedId = split.enabled
    ? split.focusedPane === 'secondary' && split.secondaryId
      ? split.secondaryId
      : split.primaryId
    : store.getAll().activeAccountId;
  const isSleeping = !runtime || runtime.status === 'sleeping';
  const isSecondary = split.enabled && split.secondaryId === accountId;

  const setCooldown = (minutes: number | null, label?: string) => {
    void viewManager.setAccountCooldown(accountId, minutes, label);
  };

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: isSecondary
        ? t('右分割ペインを閉じる', 'Close Right Split Pane')
        : t('右分割で開く', 'Open in Right Split'),
      enabled: store.getAccounts().length > 1,
      click: () => {
        if (isSecondary) {
          void viewManager.setSplitEnabled(false);
        } else {
          void viewManager.setSplitEnabled(true, accountId);
        }
      },
    },
    {
      label: t('独立ウィンドウで開く（サブ画面）', 'Pop Out in New Window'),
      click: () => void viewManager.popOutAccount(accountId),
    },
    ...(focusedId && focusedId !== accountId
      ? [
          {
            label: t('現在の会話をここへ引き継ぐ…', 'Handoff Current Chat Here…'),
            click: () => {
              mainWindow.webContents.send('context:action', {
                action: 'handoff',
                accountId,
              });
            },
          } as Electron.MenuItemConstructorOptions,
        ]
      : []),
    {
      label: t('新規サブタブ (Ctrl+T)', 'New Sub-Tab'),
      click: () => void viewManager.createTab(accountId),
    },
    { type: 'separator' },
    {
      label: t('ページを再読み込み', 'Reload Page'),
      click: () => viewManager.reload(accountId, false),
    },
    {
      label: t('強制再読み込み（キャッシュ無視）', 'Force Reload (Ignore Cache)'),
      click: () => viewManager.reload(accountId, true),
    },
    {
      label: account.muted
        ? t('ミュート解除', 'Unmute Account')
        : t('このアカウントをミュート', 'Mute Account'),
      click: () => viewManager.toggleMute(accountId),
    },
    {
      label: account.pinned
        ? t('ピン留めを解除', 'Unpin Account')
        : t('ピン留め（休止防止）', 'Pin (Prevent Hibernation)'),
      click: () => void viewManager.updateAccount(accountId, { pinned: !account.pinned }),
    },
    {
      label: t('クールダウンタイマー', 'Cooldown Reminder'),
      submenu: [
        {
          label: t('30 分後に通知', 'In 30 minutes'),
          click: () => setCooldown(30, t('30 分クールダウン', '30 min cooldown')),
        },
        {
          label: t('1 時間後に通知', 'In 1 hour'),
          click: () => setCooldown(60, t('1 時間クールダウン', '1 hr cooldown')),
        },
        {
          label: t('3 時間後に通知', 'In 3 hours'),
          click: () => setCooldown(180, t('3 時間クールダウン', '3 hr cooldown')),
        },
        {
          label: t('5 時間後に通知', 'In 5 hours'),
          click: () => setCooldown(300, t('5 時間クールダウン', '5 hr cooldown')),
        },
        { type: 'separator' },
        {
          label: t('タイマーを解除', 'Clear Timer'),
          enabled: Boolean(account.cooldownUntil),
          click: () => setCooldown(null),
        },
      ],
    },
    {
      label: isSleeping
        ? t('アカウントを起動', 'Wake Account')
        : t('休止してメモリを解放', 'Hibernate Account'),
      click: () => {
        if (isSleeping) {
          void viewManager.activateAccount(accountId);
        } else {
          viewManager.hibernateAccount(accountId);
        }
      },
    },
    { type: 'separator' },
    {
      label: t('現在のページからアバターと名前を同期', 'Sync Avatar & Name from Page'),
      enabled: !isSleeping,
      click: () => void viewManager.syncAccountProfile(accountId, true),
    },
    {
      label: t('アカウント設定を編集…', 'Edit Account…'),
      click: () => {
        mainWindow.webContents.send('context:action', {
          action: 'edit',
          accountId,
        });
      },
    },
    {
      label: t('メモ / アカウント情報をコピー', 'Copy Note'),
      enabled: Boolean(account.note),
      click: () => {
        if (account.note) clipboard.writeText(account.note);
      },
    },
    {
      label: t('開発者ツールを開く', 'Open DevTools'),
      enabled: !isSleeping,
      click: () => viewManager.openDevTools(accountId),
    },
    { type: 'separator' },
    {
      label: t('このアカウントのログインキャッシュを消去…', 'Clear Session Data…'),
      click: async () => {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: [t('キャンセル', 'Cancel'), t('消去する', 'Clear Data')],
          defaultId: 0,
          cancelId: 0,
          title: t('ログインキャッシュを消去', 'Clear Session Data'),
          message: t(
            `「${account.name}」の Cookie とローカルキャッシュを消去してもよろしいですか？`,
            `Clear cookies and local storage for "${account.name}"?`
          ),
          detail: t(
            '消去後はこの Muse アカウントに再ログインする必要があります。他のアカウントには影響しません。',
            'You will need to sign in again for this account. Other accounts are unaffected.'
          ),
        });
        if (res.response === 1) {
          await viewManager.clearAccountSession(accountId);
        }
      },
    },
    {
      label: t('アカウントを削除…', 'Delete Account…'),
      click: async () => {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: [t('キャンセル', 'Cancel'), t('削除', 'Delete')],
          defaultId: 0,
          cancelId: 0,
          title: t('アカウントを削除', 'Delete Account'),
          message: t(
            `「${account.name}」を削除してもよろしいですか？`,
            `Are you sure you want to delete "${account.name}"?`
          ),
          detail: t(
            'このアカウントをリストから削除し、開いているタブを閉じます。',
            'This removes the account from the sidebar and closes its active tabs.'
          ),
        });
        if (res.response === 1) {
          viewManager.deleteAccount(accountId);
        }
      },
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  menu.popup({ window: mainWindow });
}

export function showWebContextMenu(
  ownerWindow: BrowserWindow,
  viewManager: ViewManager,
  accountId: string,
  wc: Electron.WebContents,
  params: Electron.ContextMenuParams,
  allowSplitAndSubtab: boolean,
  lang: ResolvedLanguage = 'zh-CN'
): void {
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const items: Electron.MenuItemConstructorOptions[] = [];

  if (params.isEditable) {
    items.push(
      { label: t('元に戻す', 'Undo'), role: 'undo', enabled: params.editFlags.canUndo },
      { label: t('やり直す', 'Redo'), role: 'redo', enabled: params.editFlags.canRedo },
      { type: 'separator' },
      { label: t('切り取り', 'Cut'), role: 'cut', enabled: params.editFlags.canCut },
      { label: t('コピー', 'Copy'), role: 'copy', enabled: params.editFlags.canCopy },
      { label: t('貼り付け', 'Paste'), role: 'paste', enabled: params.editFlags.canPaste },
      { label: t('すべて選択', 'Select All'), role: 'selectAll' }
    );
  } else if (params.selectionText) {
    items.push(
      { label: t('選択テキストをコピー', 'Copy'), role: 'copy' },
      { type: 'separator' }
    );
  }

  if (params.linkURL) {
    if (allowSplitAndSubtab) {
      items.push({
        label: t('現在のアカウントの新規サブタブでリンクを開く', 'Open Link in New Sub-Tab'),
        click: () => void viewManager.createTab(accountId, params.linkURL),
      });
    }
    items.push(
      {
        label: t('既定のブラウザでリンクを開く', 'Open Link in Default Browser'),
        click: () => void shell.openExternal(params.linkURL),
      },
      {
        label: t('リンクアドレスをコピー', 'Copy Link Address'),
        click: () => clipboard.writeText(params.linkURL),
      },
      { type: 'separator' }
    );
  }

  if (params.mediaType === 'image' && params.srcURL) {
    items.push(
      {
        label: t('画像をコピー', 'Copy Image'),
        click: () => wc.copyImageAt(params.x, params.y),
      },
      {
        label: t('名前を付けて画像を保存…', 'Save Image As…'),
        click: () => wc.downloadURL(params.srcURL),
      },
      {
        label: t('画像アドレスをコピー', 'Copy Image Address'),
        click: () => clipboard.writeText(params.srcURL),
      },
      { type: 'separator' }
    );
  }

  items.push(
    {
      label: t('戻る', 'Back'),
      enabled: wc.navigationHistory.canGoBack(),
      click: () => wc.navigationHistory.goBack(),
    },
    {
      label: t('進む', 'Forward'),
      enabled: wc.navigationHistory.canGoForward(),
      click: () => wc.navigationHistory.goForward(),
    },
    {
      label: t('ページを再読み込み', 'Reload Page'),
      click: () => wc.reload(),
    },
    { type: 'separator' },
    {
      label: t('要素を検証', 'Inspect Element'),
      click: () => wc.inspectElement(params.x, params.y),
    }
  );

  const menu = Menu.buildFromTemplate(items);
  menu.popup({ window: ownerWindow });
}

export function buildTrayMenu(
  mainWindow: BrowserWindow,
  store: ConfigStore,
  viewManager: ViewManager,
  onLockApp: () => void,
  onQuit: () => void
): Menu {
  const lang = resolveLanguage(store.getSettings().language, app.getLocale());
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const accounts = store.getAccounts();
  const activeId = store.getAll().activeAccountId;
  const hasPin = Boolean(store.getSettings().pinHash);

  const accountItems: Electron.MenuItemConstructorOptions[] = accounts.map((acct) => ({
    label: acct.name,
    type: 'radio',
    checked: acct.id === activeId,
    click: () => {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      void viewManager.activateAccount(acct.id);
    },
  }));

  return Menu.buildFromTemplate([
    {
      label: t('MuseDesk メインウィンドウを表示', 'Show MuseDesk'),
      click: () => {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      },
    },
    { type: 'separator' },
    ...(accountItems.length > 0
      ? accountItems
      : [{ label: t('アカウントがありません', 'No accounts'), enabled: false }]),
    { type: 'separator' },
    {
      label: t('すべてのバックグラウンドアカウントを休止', 'Hibernate Inactive Accounts'),
      click: () => viewManager.hibernateInactive(),
    },
    ...(hasPin
      ? [
          {
            label: t('今すぐアプリをロック', 'Lock App'),
            click: onLockApp,
          },
        ]
      : []),
    {
      label: t('更新を確認…', 'Check for Updates…'),
      click: () => {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('context:action', { action: 'check-updates' });
      },
    },
    {
      label: t('MuseDesk を終了', 'Quit MuseDesk'),
      click: onQuit,
    },
  ]);
}
