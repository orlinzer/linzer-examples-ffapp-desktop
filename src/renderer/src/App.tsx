import * as React from 'react';
import { createFfappClient } from '@ffapp/api-client';
import type { ReadinessResponse, SystemMetaResponse } from '@ffapp/contracts';
import type { SupportedLocale } from '@ffapp/core';
import { AuthAccountPanel, SystemStatusDashboard } from '@ffapp/ui-web';
import type { FfappDesktopApi } from '../../preload';

type DesktopBridgeWindow = Window & { ffappDesktop?: FfappDesktopApi };

export function App() {
  const [meta, setMeta] = React.useState<SystemMetaResponse | null>(null);
  const [readiness, setReadiness] = React.useState<ReadinessResponse | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [locale, setLocale] = React.useState<SupportedLocale>('en');
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');

  const apiBaseUrl =
    (import.meta as unknown as { env?: Record<string, string> }).env?.['VITE_API_BASE_URL'] ||
    'http://127.0.0.1:4000';

  const refresh = React.useCallback(async () => {
    try {
      const client = createFfappClient({ baseUrl: apiBaseUrl });
      const [metaRes, readyRes] = await Promise.all([
        client.GET('/api/v1/meta'),
        client.GET('/readyz'),
      ]);
      if (metaRes.data) setMeta(metaRes.data);
      if (readyRes.data) setReadiness(readyRes.data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reach Gateway');
    }
  }, [apiBaseUrl]);

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const getBridge = (): FfappDesktopApi | undefined =>
    typeof window !== 'undefined' ? (window as DesktopBridgeWindow).ffappDesktop : undefined;

  const handleLoadToken = React.useCallback(async () => {
    return getBridge()?.auth?.getToken('access_token') ?? null;
  }, []);

  const handleSaveToken = React.useCallback(async (token: string) => {
    await getBridge()?.auth?.setToken({ key: 'access_token', value: token });
  }, []);

  const handlePurge = React.useCallback(async () => {
    await getBridge()?.auth?.clearAll();
    await getBridge()?.storage?.purgeAll();
  }, []);

  return (
    <SystemStatusDashboard
      meta={meta}
      readiness={readiness}
      locale={locale}
      theme={theme}
      clientLabel="Electron 35 Desktop (-desktop)"
      errorMessage={errorMessage}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      onToggleLocale={() => setLocale((prev) => (prev === 'en' ? 'he' : 'en'))}
      onRefresh={() => {
        void refresh();
      }}
    >
      <AuthAccountPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        onLoadToken={handleLoadToken}
        onSaveToken={handleSaveToken}
        onPurgeLocalData={handlePurge}
      />
    </SystemStatusDashboard>
  );
}
