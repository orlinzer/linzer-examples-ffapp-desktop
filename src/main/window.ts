import { BrowserWindow, shell } from 'electron';
import {
  buildLockedWebPreferences,
  isAllowedExternalUrl,
  isAllowedNavigationUrl,
  resolveDefaultPreloadPath,
} from './security';

export function createHardenedWindow(rendererUrl?: string): BrowserWindow {
  const win = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 800,
    minHeight: 600,
    title: 'Linzer Hub Desktop',
    webPreferences: buildLockedWebPreferences(resolveDefaultPreloadPath(__dirname)),
  });

  win.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedNavigationUrl(targetUrl, rendererUrl)) {
      event.preventDefault();
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  return win;
}
