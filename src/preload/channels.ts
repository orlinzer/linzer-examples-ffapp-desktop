import { z } from 'zod';

/**
 * Exhaustive 7-channel typed preload IPC contract (NFR-SEC-017 / DES-SEC-005).
 */
export const ALLOWED_IPC_CHANNELS = [
  'auth:getToken',
  'auth:setToken',
  'auth:clearAll',
  'storage:query',
  'storage:mutate',
  'storage:purgeAll',
  'dialog:openFiles',
  'dialog:saveFile',
  'notify:show',
  'updater:check',
  'updater:install',
  'deeplink:onOpen',
  'app:getInfo',
] as const;

export const AuthSetTokenSchema = z.object({
  key: z.enum(['access_token', 'refresh_token']),
  value: z.string().min(1).max(8192),
});

export const StorageKeySchema = z.object({
  key: z.string().min(1).max(128).regex(/^[a-zA-Z0-9:_-]+$/),
});

export const StorageSetSchema = z.object({
  key: z.string().min(1).max(128).regex(/^[a-zA-Z0-9:_-]+$/),
  valueJson: z.string().max(1_000_000),
});

export const DialogOpenSchema = z.object({
  extensions: z.array(z.string().regex(/^[a-z0-9]+$/)).max(10),
  multi: z.boolean().default(false),
});

export const NotifyShowSchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(500),
  deepLink: z.string().regex(/^linzerhub:\/\/[a-zA-Z0-9/_-]{1,200}$/).optional(),
});

export interface AppInfoResponse {
  name: string;
  version: string;
  platform: string;
}
