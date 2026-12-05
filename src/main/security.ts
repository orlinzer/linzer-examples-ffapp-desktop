import path from 'node:path';
import type { WebPreferences } from 'electron';

/**
 * Locked Electron BrowserWindow webPreferences (NFR-SEC-017 / DES-SEC-005).
 */
export function buildLockedWebPreferences(preloadPath: string): WebPreferences {
  return {
    preload: preloadPath,
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
    webSecurity: true,
    allowRunningInsecureContent: false,
    navigateOnDragDrop: false,
    spellcheck: true,
  };
}

export const LOCKED_WEB_PREFERENCES_INVARIANTS = {
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  webSecurity: true,
  allowRunningInsecureContent: false,
  navigateOnDragDrop: false,
  spellcheck: true,
} as const;

export function isAllowedNavigationUrl(rawUrl: string, rendererUrl?: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (rendererUrl) {
      const allowedOrigin = new URL(rendererUrl).origin;
      if (parsed.origin === allowedOrigin) {
        return true;
      }
    }
    return parsed.protocol === 'file:' && !rawUrl.includes('..');
  } catch {
    return false;
  }
}

export function isAllowedExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isAllowedDeepLink(rawUrl: string): boolean {
  return /^linzerhub:\/\/[a-zA-Z0-9/_-]{1,200}$/.test(rawUrl);
}

export function resolveDefaultPreloadPath(baseDir: string): string {
  return path.join(baseDir, '../preload/index.js');
}
