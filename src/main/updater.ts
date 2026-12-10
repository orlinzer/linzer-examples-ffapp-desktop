import crypto from 'node:crypto';
import type { DesktopUpdateManifest } from '@ffapp/contracts';
import { isSemverAtLeast, parseSafeDeepLink } from '@ffapp/core';

/**
 * Verifies signed Ed25519 desktop update manifests before offering an in-app
 * update prompt (FR-SUP-009, TEC-021).
 */
export function verifySignedUpdateManifest(
  manifest: DesktopUpdateManifest,
  publicKeyPem: string,
): { valid: boolean; reason: string } {
  try {
    const canonicalPayload = JSON.stringify({
      version: manifest.version,
      release_date: manifest.release_date,
      sha256: manifest.sha256,
      download_url: manifest.download_url,
      notes: manifest.notes,
    });
    const ok = crypto.verify(
      null,
      Buffer.from(canonicalPayload, 'utf8'),
      publicKeyPem,
      Buffer.from(manifest.signature_ed25519, 'base64url'),
    );
    return ok
      ? { valid: true, reason: 'Ed25519 manifest signature verified.' }
      : { valid: false, reason: 'Manifest Ed25519 signature mismatch.' };
  } catch {
    return { valid: false, reason: 'Malformed public key or Ed25519 signature.' };
  }
}

export function isUpdateNewer(currentVersion: string, candidateVersion: string): boolean {
  return candidateVersion !== currentVersion && isSemverAtLeast(candidateVersion, currentVersion);
}

export function evaluateUpdateAvailability(input: {
  currentVersion: string;
  manifest: DesktopUpdateManifest | null;
  publicKeyPem?: string;
}): { available: boolean; version?: string; verified: boolean; reason: string } {
  if (!input.manifest || !input.publicKeyPem) {
    return { available: false, verified: false, reason: 'No remote update feed configured in offline dev mode.' };
  }
  const sig = verifySignedUpdateManifest(input.manifest, input.publicKeyPem);
  if (!sig.valid) {
    return { available: false, verified: false, reason: sig.reason };
  }
  if (!isUpdateNewer(input.currentVersion, input.manifest.version)) {
    return { available: false, verified: true, reason: 'Already running latest signed release.' };
  }
  return {
    available: true,
    version: input.manifest.version,
    verified: true,
    reason: `Signed update v${input.manifest.version} ready to install.`,
  };
}

export function sanitizeCustomProtocolUrl(rawUrl: string): string | null {
  const parsed = parseSafeDeepLink(rawUrl);
  if (!parsed.valid) return null;
  return parsed.attributionToken ? `${parsed.path}?ref=${encodeURIComponent(parsed.attributionToken)}` : parsed.path;
}
