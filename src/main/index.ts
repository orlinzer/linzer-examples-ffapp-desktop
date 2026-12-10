import path from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, Notification, safeStorage } from 'electron';
import { AuthSetTokenSchema, NotifyShowSchema, StorageKeySchema, StorageSetSchema } from '../preload/channels';
import { evaluateUpdateAvailability, sanitizeCustomProtocolUrl } from './updater';
import { createHardenedWindow } from './window';

const tokenVault = new Map<string, string | Buffer>();
const scopedLocalStorage = new Map<string, string>();

function registerIpcHandlers() {
  ipcMain.handle('app:getInfo', () => ({
    name: app.getName(),
    version: app.getVersion() || '1.2.0',
    platform: process.platform,
  }));

  ipcMain.handle('auth:getToken', (_event, key: 'access_token' | 'refresh_token') => {
    const entry = tokenVault.get(key);
    if (!entry) {
      return null;
    }
    if (Buffer.isBuffer(entry) && safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(entry);
    }
    return typeof entry === 'string' ? entry : null;
  });

  ipcMain.handle('auth:setToken', (_event, raw) => {
    const parsed = AuthSetTokenSchema.parse(raw);
    if (safeStorage.isEncryptionAvailable()) {
      tokenVault.set(parsed.key, safeStorage.encryptString(parsed.value));
    } else {
      tokenVault.set(parsed.key, parsed.value);
    }
  });

  ipcMain.handle('auth:clearAll', () => {
    tokenVault.clear();
  });

  ipcMain.handle('storage:query', (_event, raw) => {
    const parsed = StorageKeySchema.parse(raw);
    return scopedLocalStorage.get(parsed.key) ?? null;
  });

  ipcMain.handle('storage:mutate', (_event, raw) => {
    const parsed = StorageSetSchema.parse(raw);
    scopedLocalStorage.set(parsed.key, parsed.valueJson);
  });

  ipcMain.handle('storage:purgeAll', () => {
    scopedLocalStorage.clear();
  });

  ipcMain.handle('dialog:openFiles', async () => {
    const res = await dialog.showOpenDialog({ properties: ['openFile'] });
    return res.canceled ? [] : res.filePaths;
  });
  ipcMain.handle('dialog:saveFile', async (_event, defaultName: string) => {
    const res = await dialog.showSaveDialog({ defaultPath: defaultName });
    return res.canceled ? null : res.filePath ?? null;
  });
  ipcMain.handle('notify:show', (_event, raw) => {
    const parsed = NotifyShowSchema.parse(raw);
    if (Notification.isSupported()) {
      new Notification({ title: parsed.title, body: parsed.body }).show();
    }
  });
  ipcMain.handle('updater:check', () =>
    evaluateUpdateAvailability({
      currentVersion: app.getVersion() || '1.2.0',
      manifest: null,
    }),
  );
  ipcMain.handle('updater:install', () => undefined);
}

void app.whenReady().then(() => {
  if (typeof app.setAsDefaultProtocolClient === 'function') {
    app.setAsDefaultProtocolClient('linzerhub');
  }
  registerIpcHandlers();
  const rendererUrl = process.env['ELECTRON_RENDERER_URL'];
  const win = createHardenedWindow(rendererUrl);

  app.on('open-url', (event, rawUrl) => {
    event.preventDefault();
    const safePath = sanitizeCustomProtocolUrl(rawUrl);
    if (safePath) {
      win.webContents.send('deeplink:onOpen', safePath);
    }
  });

  if (rendererUrl) {
    void win.loadURL(rendererUrl);
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const next = createHardenedWindow(rendererUrl);
      if (rendererUrl) {
        void next.loadURL(rendererUrl);
      } else {
        void next.loadFile(path.join(__dirname, '../renderer/index.html'));
      }
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
