import * as React from 'react';
import { createFfappClient } from '@ffapp/api-client';
import type { ReadinessResponse, SystemMetaResponse } from '@ffapp/contracts';
import type { SupportedLocale } from '@ffapp/core';
import { SystemStatusDashboard } from '@ffapp/ui-web';

export function App() {
  const [meta, setMeta] = React.useState<SystemMetaResponse | null>(null);
  const [readiness, setReadiness] = React.useState<ReadinessResponse | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [locale, setLocale] = React.useState<SupportedLocale>('en');
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');

  const refresh = React.useCallback(async () => {
    const baseUrl =
      (import.meta as unknown as { env?: Record<string, string> }).env?.['VITE_API_BASE_URL'] ||
      'http://127.0.0.1:4000';
    try {
      const client = createFfappClient({ baseUrl });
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
  }, []);

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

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
    />
  );
}
