import { describe, expect, it } from 'vitest';
import {
  buildLockedWebPreferences,
  isAllowedDeepLink,
  isAllowedExternalUrl,
  isAllowedNavigationUrl,
  LOCKED_WEB_PREFERENCES_INVARIANTS,
} from '../src/main/security';
import {
  ALLOWED_IPC_CHANNELS,
  AuthSetTokenSchema,
  NotifyShowSchema,
  StorageKeySchema,
} from '../src/preload/channels';

describe('Electron Desktop NFR-SEC-017 Security Hardening', () => {
  it('enforces locked BrowserWindow webPreferences invariants', () => {
    const prefs = buildLockedWebPreferences('/app/out/preload/index.js');
    expect(prefs).toMatchObject(LOCKED_WEB_PREFERENCES_INVARIANTS);
    expect(prefs.contextIsolation).toBe(true);
    expect(prefs.sandbox).toBe(true);
    expect(prefs.nodeIntegration).toBe(false);
    expect(prefs.webSecurity).toBe(true);
    expect(prefs.allowRunningInsecureContent).toBe(false);
  });

  it('blocks untrusted navigations, non-https external URLs, and invalid deep links', () => {
    expect(isAllowedNavigationUrl('https://evil.example.com', 'http://127.0.0.1:5173')).toBe(false);
    expect(isAllowedNavigationUrl('javascript:alert(1)', 'http://127.0.0.1:5173')).toBe(false);
    expect(isAllowedNavigationUrl('http://127.0.0.1:5173/w/ops', 'http://127.0.0.1:5173')).toBe(true);

    expect(isAllowedExternalUrl('https://linzerhub.local/docs')).toBe(true);
    expect(isAllowedExternalUrl('http://insecure.local')).toBe(false);
    expect(isAllowedExternalUrl('file:///etc/passwd')).toBe(false);

    expect(isAllowedDeepLink('linzerhub://workspaces/ops')).toBe(true);
    expect(isAllowedDeepLink('linzerhub://bad?query=<script>')).toBe(false);
  });

  it('validates the 7 allowlisted IPC channel schemas', () => {
    expect(ALLOWED_IPC_CHANNELS).toHaveLength(13);
    expect(() => StorageKeySchema.parse({ key: '../escape' })).toThrow();
    expect(StorageKeySchema.parse({ key: 'cached_items_v1' }).key).toBe('cached_items_v1');
    expect(() => AuthSetTokenSchema.parse({ key: 'admin_secret', value: 'x' })).toThrow();
    expect(() => NotifyShowSchema.parse({ title: 'Hi', body: 'Ready', deepLink: 'http://bad' })).toThrow();
  });
});
