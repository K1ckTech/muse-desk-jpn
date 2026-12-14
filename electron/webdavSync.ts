import { net } from 'electron';
import crypto from 'node:crypto';
import type {
  Account,
  AppSettings,
  ContextCard,
  ResolvedLanguage,
  SharedExtension,
} from '../src/types';
import { tr } from './i18n';

export interface SyncBundleData {
  version: number;
  accounts: Account[];
  extensions: SharedExtension[];
  contextCards: ContextCard[];
  settings: Partial<AppSettings>;
  exportedAt: number;
}

interface EncryptedEnvelope {
  format: 'musedesk-e2ee-v1';
  kdf: 'scrypt';
  alg: 'aes-256-gcm';
  salt: string;
  iv: string;
  tag: string;
  ciphertext: string;
  updatedAt: number;
}

export const PORTABLE_SETTING_KEYS: (keyof AppSettings)[] = [
  'theme',
  'language',
  'defaultUrl',
  'autoHibernateMinutes',
  'maxActiveAccounts',
  'dynamicAccent',
  'notifyOnReplyComplete',
  'preloadAccounts',
  'enableMica',
  'globalProxyUrl',
];

export function extractPortableSettings(settings: AppSettings): Partial<AppSettings> {
  const out: Partial<AppSettings> = {};
  for (const key of PORTABLE_SETTING_KEYS) {
    const val = settings[key];
    if (val !== undefined) {
      (out as Record<string, unknown>)[key] = val;
    }
  }
  return out;
}

export function encryptSyncPayload(plaintextJson: string, passphrase: string): string {
  const cleanPass = passphrase.trim();
  if (!cleanPass) {
    throw new Error('Sync passphrase is required');
  }
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(cleanPass, salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintextJson, 'utf-8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  const envelope: EncryptedEnvelope = {
    format: 'musedesk-e2ee-v1',
    kdf: 'scrypt',
    alg: 'aes-256-gcm',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
    updatedAt: Date.now(),
  };
  return JSON.stringify(envelope, null, 2);
}

export function decryptSyncPayload(envelopeJson: string, passphrase: string): string {
  const cleanPass = passphrase.trim();
  if (!cleanPass) {
    throw new Error('Sync passphrase is required');
  }
  const env = JSON.parse(envelopeJson) as Partial<EncryptedEnvelope>;
  if (
    env.format !== 'musedesk-e2ee-v1' ||
    env.kdf !== 'scrypt' ||
    env.alg !== 'aes-256-gcm' ||
    typeof env.salt !== 'string' ||
    typeof env.iv !== 'string' ||
    typeof env.tag !== 'string' ||
    typeof env.ciphertext !== 'string'
  ) {
    throw new Error('Unsupported or corrupted MuseDesk encrypted sync payload');
  }

  const salt = Buffer.from(env.salt, 'base64');
  const iv = Buffer.from(env.iv, 'base64');
  const tag = Buffer.from(env.tag, 'base64');
  const ciphertext = Buffer.from(env.ciphertext, 'base64');

  const key = crypto.scryptSync(cleanPass, salt, 32);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf-8');
}

export function normalizeWebDavFileUrl(rawUrl: string): {
  fileUrl: string;
  dirUrl: string;
} {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('WebDAV URL must use http:// or https://');
  }
  if (/\.json$/i.test(parsed.pathname)) {
    const idx = parsed.pathname.lastIndexOf('/');
    const dirPath = idx > 0 ? parsed.pathname.slice(0, idx + 1) : '/';
    const dirUrl = new URL(dirPath, parsed.origin).toString();
    return { fileUrl: parsed.toString(), dirUrl };
  }
  const cleanDirPath = parsed.pathname.endsWith('/')
    ? parsed.pathname
    : `${parsed.pathname}/`;
  const dirUrl = new URL(cleanDirPath, parsed.origin).toString();
  const fileUrl = new URL('musedesk-sync.enc.json', dirUrl).toString();
  return { fileUrl, dirUrl };
}

export function mergeSyncBundle(
  local: SyncBundleData,
  remote: SyncBundleData
): {
  merged: SyncBundleData;
  counts: { accounts: number; extensions: number; cards: number };
} {
  // 1. Merge accounts by id
  const accountMap = new Map<string, Account>();
  for (const a of local.accounts) {
    accountMap.set(a.id, a);
  }
  let addedOrUpdatedAccounts = 0;
  for (const r of remote.accounts) {
    const existing = accountMap.get(r.id);
    if (!existing) {
      accountMap.set(r.id, r);
      addedOrUpdatedAccounts += 1;
    } else {
      accountMap.set(r.id, {
        ...existing,
        name: r.name || existing.name,
        url: r.url || existing.url,
        color: r.color || existing.color,
        avatarText: r.avatarText || existing.avatarText,
        avatarUrl: r.avatarUrl || existing.avatarUrl,
        accentHexLight: r.accentHexLight || existing.accentHexLight,
        accentHexDark: r.accentHexDark || existing.accentHexDark,
        note: r.note !== undefined ? r.note : existing.note,
        group: r.group !== undefined ? r.group : existing.group,
        pinned: typeof r.pinned === 'boolean' ? r.pinned : existing.pinned,
        proxyUrl: r.proxyUrl !== undefined ? r.proxyUrl : existing.proxyUrl,
        userAgentMode: r.userAgentMode ?? existing.userAgentMode,
        customUserAgent: r.customUserAgent ?? existing.customUserAgent,
      });
      addedOrUpdatedAccounts += 1;
    }
  }

  // 2. Merge extensions by id OR (kind + lowercase name)
  const extList: SharedExtension[] = local.extensions.map((e) => ({ ...e }));
  let mergedExtCount = 0;
  for (const r of remote.extensions) {
    const idx = extList.findIndex(
      (l) =>
        l.id === r.id ||
        (l.kind === r.kind &&
          l.name.trim().toLowerCase() === r.name.trim().toLowerCase())
    );
    if (idx === -1) {
      extList.push(r);
      mergedExtCount += 1;
    } else {
      const l = extList[idx];
      const winner = (r.updatedAt ?? 0) >= (l.updatedAt ?? 0) ? r : l;
      const loser = winner === r ? l : r;
      extList[idx] = {
        ...loser,
        ...winner,
        installedAccountIds: Array.from(
          new Set([...(l.installedAccountIds ?? []), ...(r.installedAccountIds ?? [])])
        ),
        updatedAt: Math.max(l.updatedAt ?? 0, r.updatedAt ?? 0),
      };
      mergedExtCount += 1;
    }
  }

  // 3. Merge context cards by id (newer updatedAt wins)
  const cardMap = new Map<string, ContextCard>();
  for (const c of local.contextCards) {
    cardMap.set(c.id, c);
  }
  let mergedCardCount = 0;
  for (const r of remote.contextCards) {
    const existing = cardMap.get(r.id);
    if (!existing) {
      cardMap.set(r.id, r);
      mergedCardCount += 1;
    } else if ((r.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      cardMap.set(r.id, r);
      mergedCardCount += 1;
    }
  }

  // 4. Merge portable settings only
  const mergedSettings: Partial<AppSettings> = { ...local.settings };
  for (const key of PORTABLE_SETTING_KEYS) {
    const rVal = remote.settings?.[key];
    if (rVal !== undefined) {
      (mergedSettings as Record<string, unknown>)[key] = rVal;
    }
  }

  return {
    merged: {
      version: 1,
      accounts: Array.from(accountMap.values()),
      extensions: extList,
      contextCards: Array.from(cardMap.values()),
      settings: mergedSettings,
      exportedAt: Date.now(),
    },
    counts: {
      accounts: addedOrUpdatedAccounts,
      extensions: mergedExtCount,
      cards: mergedCardCount,
    },
  };
}

function makeAuthHeaders(username: string, password: string): Record<string, string> {
  if (!username && !password) return {};
  const token = Buffer.from(`${username}:${password}`, 'utf-8').toString('base64');
  return { Authorization: `Basic ${token}` };
}

function formatHttpError(status: number, lang: ResolvedLanguage): string {
  if (status === 401 || status === 403) {
    return tr(
      lang,
      `WebDAV 認証に失敗しました (${status})。ユーザー名とパスワード / アプリ専用パスワードを確認してください`,
      `WebDAV auth failed (${status}). Check username and app password.`
    );
  }
  if (status === 404) {
    return tr(
      lang,
      'クラウド上のフォルダーまたは同期ファイルが見つかりません (404)',
      'Remote WebDAV folder or sync file not found (404).'
    );
  }
  return tr(lang, `WebDAV サーバーがエラーを返しました：HTTP ${status}`, `WebDAV server returned HTTP ${status}`);
}

export async function testWebDav(
  url: string,
  username: string,
  password: string,
  lang: ResolvedLanguage
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { dirUrl } = normalizeWebDavFileUrl(url);
    const headers = makeAuthHeaders(username, password);
    let res = await net.fetch(dirUrl, {
      method: 'PROPFIND',
      headers: { ...headers, Depth: '0' },
    });
    if (res.status === 405 || res.status === 501) {
      res = await net.fetch(dirUrl, { method: 'OPTIONS', headers });
    }
    if (res.ok || res.status === 207 || res.status === 204) {
      return { ok: true };
    }
    if (res.status === 404) {
      return {
        ok: true,
        error: tr(
          lang,
          '認証に成功しました（初回アップロード時にフォルダーを自動作成します）',
          'Authenticated (folder will be created on first Push if permitted)'
        ),
      };
    }
    return { ok: false, error: formatHttpError(res.status, lang) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : tr(lang, 'WebDAV サーバーへの接続に失敗しました', 'Failed to reach WebDAV server'),
    };
  }
}

export async function pushWebDav(
  url: string,
  username: string,
  password: string,
  passphrase: string,
  bundle: SyncBundleData,
  lang: ResolvedLanguage
): Promise<{ ok: boolean; syncedAt?: number; error?: string }> {
  if (!passphrase.trim()) {
    return {
      ok: false,
      error: tr(lang, '先にエンドツーエンド暗号化パスフレーズを設定してください', 'Please set an encryption passphrase first'),
    };
  }
  try {
    const { fileUrl, dirUrl } = normalizeWebDavFileUrl(url);
    const headers = makeAuthHeaders(username, password);
    const encrypted = encryptSyncPayload(JSON.stringify(bundle), passphrase);

    let res = await net.fetch(fileUrl, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: encrypted,
    });

    if (res.status === 404 || res.status === 409) {
      await net.fetch(dirUrl, { method: 'MKCOL', headers }).catch(() => null);
      res = await net.fetch(fileUrl, {
        method: 'PUT',
        headers: {
          ...headers,
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: encrypted,
      });
    }

    if (res.ok || res.status === 201 || res.status === 204) {
      return { ok: true, syncedAt: Date.now() };
    }
    return { ok: false, error: formatHttpError(res.status, lang) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : tr(lang, 'WebDAV へのアップロード同期に失敗しました', 'WebDAV upload failed'),
    };
  }
}

export async function pullWebDav(
  url: string,
  username: string,
  password: string,
  passphrase: string,
  lang: ResolvedLanguage
): Promise<{ ok: boolean; bundle?: SyncBundleData; error?: string }> {
  if (!passphrase.trim()) {
    return {
      ok: false,
      error: tr(lang, '復号するためエンドツーエンド暗号化パスフレーズを入力してください', 'Enter your encryption passphrase to decrypt'),
    };
  }
  try {
    const { fileUrl } = normalizeWebDavFileUrl(url);
    const headers = makeAuthHeaders(username, password);
    const res = await net.fetch(fileUrl, { method: 'GET', headers });
    if (!res.ok) {
      return { ok: false, error: formatHttpError(res.status, lang) };
    }
    const rawText = await res.text();
    let decryptedJson: string;
    try {
      decryptedJson = decryptSyncPayload(rawText, passphrase);
    } catch {
      return {
        ok: false,
        error: tr(
          lang,
          '復号に失敗しました：パスフレーズが違うかクラウドデータが破損しています',
          'Decryption failed: wrong passphrase or corrupted remote file'
        ),
      };
    }

    const parsed = JSON.parse(decryptedJson) as Partial<SyncBundleData>;
    if (!Array.isArray(parsed.accounts)) {
      return {
        ok: false,
        error: tr(lang, 'クラウド上の設定データ形式が無効です', 'Invalid remote sync bundle format'),
      };
    }

    return {
      ok: true,
      bundle: {
        version: 1,
        accounts: parsed.accounts,
        extensions: Array.isArray(parsed.extensions) ? parsed.extensions : [],
        contextCards: Array.isArray(parsed.contextCards) ? parsed.contextCards : [],
        settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
        exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : tr(lang, 'クラウドからの同期取得に失敗しました', 'Failed to pull from WebDAV'),
    };
  }
}
