import path from 'node:path';
import { app, BrowserWindow, ipcMain } from 'electron';
import { NotifyShowSchema, StorageKeySchema, StorageSetSchema } from '../preload/channels';
import { createHardenedWindow } from './window';

function registerIpcHandlers() {
  ipcMain.handle('app:getInfo', () => ({
    name: app.getName(),
    version: app.getVersion() || '0.1.0',
    platform: process.platform,
  }));

  ipcMain.handle('auth:getToken', () => null);
  ipcMain.handle('auth:setToken', () => undefined);
  ipcMain.handle('auth:clearAll', () => undefined);

  ipcMain.handle('storage:query', (_event, raw) => {
    StorageKeySchema.parse(raw);
    return null;
  });
  ipcMain.handle('storage:mutate', (_event, raw) => {
    StorageSetSchema.parse(raw);
  });
  ipcMain.handle('storage:purgeAll', () => undefined);

  ipcMain.handle('dialog:openFiles', () => []);
  ipcMain.handle('dialog:saveFile', () => null);
  ipcMain.handle('notify:show', (_event, raw) => {
    NotifyShowSchema.parse(raw);
  });
  ipcMain.handle('updater:check', () => ({ available: false }));
  ipcMain.handle('updater:install', () => undefined);
}

void app.whenReady().then(() => {
  registerIpcHandlers();
  const rendererUrl = process.env['ELECTRON_RENDERER_URL'];
  const win = createHardenedWindow(rendererUrl);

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
