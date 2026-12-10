import * as React from 'react';
import { createFfappClient } from '@ffapp/api-client';
import type { ReadinessResponse, SystemMetaResponse, UserProfile } from '@ffapp/contracts';
import type { SupportedLocale } from '@ffapp/core';
import {
  AiAssistantPanel,
  AuthAccountPanel,
  BillingMonetizationPanel,
  ComplianceSupportPanel,
  DomainExtensionsPanel,
  LegalReacceptanceGate,
  NotificationCenterPanel,
  RtcRoomsPanel,
  SystemStatusDashboard,
  WorkspaceHubPanel,
} from '@ffapp/ui-web';
import type { FfappDesktopApi } from '../../preload';

type DesktopBridgeWindow = Window & { ffappDesktop?: FfappDesktopApi };

export function App() {
  const [meta, setMeta] = React.useState<SystemMetaResponse | null>(null);
  const [readiness, setReadiness] = React.useState<ReadinessResponse | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [locale, setLocale] = React.useState<SupportedLocale>('en');
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');
  const [authUser, setAuthUser] = React.useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = React.useState<string | null>(null);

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

  const handleSelectLocalFile = React.useCallback(async () => {
    const paths = await getBridge()?.dialog?.openFiles(['jpg', 'jpeg', 'png', 'pdf', 'txt'], false);
    if (!paths || paths.length === 0) return null;
    await getBridge()?.notify?.show({ title: 'Linzer Hub', body: `Selected file: ${paths[0]}` });
    return null;
  }, []);

  const handleSaveLocalFile = React.useCallback(async (filename: string, _bytes: Uint8Array) => {
    const dest = await getBridge()?.dialog?.saveFile(filename);
    if (dest) {
      await getBridge()?.notify?.show({ title: 'PDF Export Ready', body: `Target path chosen: ${dest}` });
    }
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
        onAuthChanged={(u, token) => {
          setAuthUser(u);
          setAccessToken(token);
        }}
      />
      <LegalReacceptanceGate
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
      />
      <NotificationCenterPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
      />
      <WorkspaceHubPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
        onSelectLocalFile={handleSelectLocalFile}
        onSaveLocalFile={handleSaveLocalFile}
      />
      <AiAssistantPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
      />
      <RtcRoomsPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
      />
      <DomainExtensionsPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
        onCheckDesktopUpdate={async () => {
          const desktopApi = (window as DesktopBridgeWindow).ffappDesktop;
          if (!desktopApi) return 'Desktop IPC bridge unavailable.';
          const res = await desktopApi.updater.check();
          return res.available
            ? `Signed update ${res.version} available.`
            : 'Desktop client is on the latest signed build.';
        }}
      />
      <BillingMonetizationPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
      />
      <ComplianceSupportPanel
        apiBaseUrl={apiBaseUrl}
        mode="bearer"
        locale={locale}
        user={authUser}
        accessToken={accessToken}
      />
    </SystemStatusDashboard>
  );
}
