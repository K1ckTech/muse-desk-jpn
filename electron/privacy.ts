import { BrowserWindow, app, dialog } from 'electron';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { ResolvedLanguage } from '../src/types';
import { tr } from './i18n';

const execFileAsync = promisify(execFile);

const SKIPPED_PARTITION_DIRS = new Set([
  'Cache',
  'Code Cache',
  'GPUCache',
  'DawnCache',
  'GrShaderCache',
  'ShaderCache',
  'blob_storage',
]);

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(pin, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function copyFilteredDir(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIPPED_PARTITION_DIRS.has(entry.name)) {
      continue;
    }
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, destPath);
    } else if (entry.isFile()) {
      try {
        fs.copyFileSync(srcPath, destPath);
      } catch {
        // Skip locked Chromium journal files that may be held open transiently
      }
    }
  }
}

function escapePsLiteral(val: string): string {
  return val.replace(/'/g, "''");
}

export async function backupEnvironment(
  mainWindow: BrowserWindow,
  lang: ResolvedLanguage = 'zh-CN'
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const defaultName = `MuseDesk-Env-${new Date().toISOString().slice(0, 10)}.zip`;
  const saveRes = await dialog.showSaveDialog(mainWindow, {
    title: t(
      'フル環境バックアップをエクスポート（設定とログイン状態を含む）',
      'Export Full Environment Backup (Config & Sessions)'
    ),
    defaultPath: path.join(app.getPath('documents'), defaultName),
    filters: [{ name: t('ZIP アーカイブ', 'ZIP Archive'), extensions: ['zip'] }],
  });

  if (saveRes.canceled || !saveRes.filePath) {
    return { ok: false };
  }

  const userData = app.getPath('userData');
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'musedesk-backup-'));

  try {
    const cfgSrc = path.join(userData, 'musedesk-config.json');
    if (fs.existsSync(cfgSrc)) {
      fs.copyFileSync(cfgSrc, path.join(tempRoot, 'musedesk-config.json'));
    }
    const partSrc = path.join(userData, 'Partitions');
    if (fs.existsSync(partSrc)) {
      copyFilteredDir(partSrc, path.join(tempRoot, 'Partitions'));
    }

    if (fs.existsSync(saveRes.filePath)) {
      fs.unlinkSync(saveRes.filePath);
    }

    if (process.platform === 'win32') {
      const psCmd = `Compress-Archive -Path '${escapePsLiteral(tempRoot)}\\*' -DestinationPath '${escapePsLiteral(saveRes.filePath)}' -Force`;
      await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psCmd], {
        windowsHide: true,
      });
    } else {
      await execFileAsync('zip', ['-r', '-q', saveRes.filePath, '.'], {
        cwd: tempRoot,
      });
    }

    return { ok: true, path: saveRes.filePath };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : t('環境バックアップに失敗しました', 'Backup failed'),
    };
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

export async function restoreEnvironment(
  mainWindow: BrowserWindow,
  lang: ResolvedLanguage = 'zh-CN'
): Promise<{ ok: boolean; error?: string }> {
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const openRes = await dialog.showOpenDialog(mainWindow, {
    title: t('MuseDesk フル環境バックアップ (.zip) を選択', 'Select MuseDesk Environment Backup (.zip)'),
    filters: [{ name: t('ZIP アーカイブ', 'ZIP Archive'), extensions: ['zip'] }],
    properties: ['openFile'],
  });

  if (openRes.canceled || !openRes.filePaths[0]) {
    return { ok: false };
  }

  const zipPath = openRes.filePaths[0];
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'musedesk-restore-'));

  try {
    if (process.platform === 'win32') {
      const psCmd = `Expand-Archive -Path '${escapePsLiteral(zipPath)}' -DestinationPath '${escapePsLiteral(tempRoot)}' -Force`;
      await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psCmd], {
        windowsHide: true,
      });
    } else {
      await execFileAsync('unzip', ['-o', '-q', zipPath, '-d', tempRoot]);
    }

    const cfgExtracted = path.join(tempRoot, 'musedesk-config.json');
    if (!fs.existsSync(cfgExtracted)) {
      return {
        ok: false,
        error: t(
          '無効なバックアップファイル：musedesk-config.json が見つかりません',
          'Invalid backup archive: missing musedesk-config.json'
        ),
      };
    }

    const confirm = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      buttons: [t('キャンセル', 'Cancel'), t('復元して再起動', 'Restore & Relaunch')],
      defaultId: 0,
      cancelId: 0,
      title: t('フル環境を復元', 'Restore Full Environment'),
      message: t(
        'このバックアップで現在のアカウント設定とログイン状態を上書きしますか？',
        'Replace current account config and login sessions with this backup?'
      ),
      detail: t(
        '復元後、新しいセッションを読み込むため MuseDesk が自動で再起動します。',
        'MuseDesk will relaunch automatically to load the restored sessions.'
      ),
    });

    if (confirm.response !== 1) {
      return { ok: false };
    }

    const userData = app.getPath('userData');
    fs.copyFileSync(cfgExtracted, path.join(userData, 'musedesk-config.json'));

    const partExtracted = path.join(tempRoot, 'Partitions');
    if (fs.existsSync(partExtracted)) {
      const partDest = path.join(userData, 'Partitions');
      fs.rmSync(partDest, { recursive: true, force: true });
      copyFilteredDir(partExtracted, partDest);
    }

    app.relaunch();
    app.exit(0);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : t('バックアップの復元に失敗しました', 'Restore failed'),
    };
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}
