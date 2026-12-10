import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  buildLockedWebPreferences,
  isAllowedDeepLink,
  isAllowedExternalUrl,
  isAllowedNavigationUrl,
  LOCKED_WEB_PREFERENCES_INVARIANTS,
} from '../src/main/security';
import {
  evaluateUpdateAvailability,
  isUpdateNewer,
  sanitizeCustomProtocolUrl,
  verifySignedUpdateManifest,
} from '../src/main/updater';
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

  it('verifies Ed25519 signed desktop update manifests and sanitizes custom linzerhub:// links (FR-SUP-009, FR-COMP-008)', () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    const pubPem = publicKey.export({ format: 'pem', type: 'spki' }).toString();
    const unsigned = {
      version: '1.2.1',
      release_date: '2026-12-10T22:00:00.000Z',
      sha256: 'a'.repeat(64),
      download_url: 'https://releases.linzerhub.local/linzer-hub-1.2.1.AppImage',
      notes: 'Signed Stage 8 maintenance update',
    };
    const sig = crypto.sign(null, Buffer.from(JSON.stringify(unsigned), 'utf8'), privateKey).toString('base64url');
    const manifest = { ...unsigned, signature_ed25519: sig };

    expect(verifySignedUpdateManifest(manifest, pubPem).valid).toBe(true);
    expect(verifySignedUpdateManifest({ ...manifest, version: '9.9.9' }, pubPem).valid).toBe(false);
    expect(isUpdateNewer('1.2.0', '1.2.1')).toBe(true);
    expect(evaluateUpdateAvailability({ currentVersion: '1.2.0', manifest, publicKeyPem: pubPem }).available).toBe(true);

    expect(sanitizeCustomProtocolUrl('linzerhub://items/401?ref=attr_123')).toBe('/items/401?ref=attr_123');
    expect(sanitizeCustomProtocolUrl('javascript:alert(1)')).toBeNull();
  });
});
