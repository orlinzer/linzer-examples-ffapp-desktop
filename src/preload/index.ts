import { contextBridge, ipcRenderer } from 'electron';
import type { AppInfoResponse } from './channels';

const desktopApi = {
  auth: {
    getToken: (key: 'access_token' | 'refresh_token'): Promise<string | null> =>
      ipcRenderer.invoke('auth:getToken', key),
    setToken: (input: { key: 'access_token' | 'refresh_token'; value: string }): Promise<void> =>
      ipcRenderer.invoke('auth:setToken', input),
    clearAll: (): Promise<void> => ipcRenderer.invoke('auth:clearAll'),
  },
  storage: {
    query: (key: string): Promise<string | null> => ipcRenderer.invoke('storage:query', { key }),
    mutate: (key: string, valueJson: string): Promise<void> =>
      ipcRenderer.invoke('storage:mutate', { key, valueJson }),
    purgeAll: (): Promise<void> => ipcRenderer.invoke('storage:purgeAll'),
  },
  dialog: {
    openFiles: (extensions: string[], multi = false): Promise<string[]> =>
      ipcRenderer.invoke('dialog:openFiles', { extensions, multi }),
    saveFile: (defaultName: string): Promise<string | null> =>
      ipcRenderer.invoke('dialog:saveFile', defaultName),
  },
  notify: {
    show: (input: { title: string; body: string; deepLink?: string }): Promise<void> =>
      ipcRenderer.invoke('notify:show', input),
  },
  updater: {
    check: (): Promise<{ available: boolean; version?: string }> =>
      ipcRenderer.invoke('updater:check'),
    install: (): Promise<void> => ipcRenderer.invoke('updater:install'),
  },
  deeplink: {
    onOpen: (handler: (url: string) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, url: string) => handler(url);
      ipcRenderer.on('deeplink:onOpen', listener);
      return () => ipcRenderer.removeListener('deeplink:onOpen', listener);
    },
  },
  app: {
    getInfo: (): Promise<AppInfoResponse> => ipcRenderer.invoke('app:getInfo'),
  },
};

contextBridge.exposeInMainWorld('ffappDesktop', desktopApi);
export type FfappDesktopApi = typeof desktopApi;
