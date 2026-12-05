# linzer-examples-ffapp-desktop

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Hardened Electron 35 + `electron-vite` + React 19 Desktop Client for **Linzer Examples Full Featured Application** (**Linzer Hub**).

Orchestrated by [`linzer-examples-ffapp`](https://github.com/orlinzer/linzer-examples-ffapp) — see the [Local Development & Clients Guide](https://github.com/orlinzer/linzer-examples-ffapp/blob/dev/docs/usage/local-development.md).

---

## Security & Architecture Highlights (`NFR-SEC-017`)

- **Hardened `BrowserWindow`:** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, restricted navigation/new-window handlers, and strict CSP.
- **Typed 7-Channel Preload IPC (`window.ffappDesktop`):** Scoped namespaces (`auth`, `storage`, `dialog`, `notify`, `updater`, `deeplink`, `app`) with Zod schema validation on the main-process IPC boundary.
- **Shared Core & UI:** Reuses `@ffapp/tokens`, `@ffapp/api-client`, `@ffapp/core`, and `@ffapp/ui-web`.

---

## Prerequisites & Local Run

- **Node.js `24` LTS** & **npm**
- Running Gateway (`-gw`) at `http://127.0.0.1:4000` (via root `./run.sh start` or standalone `-gw`)

```sh
npm ci

# Start electron-vite dev server (renderer on http://127.0.0.1:5173) + Electron window
npm run dev
```

Override the target API base URL with `VITE_API_BASE_URL` (defaults to `http://127.0.0.1:4000`).

### Verification & Build

```sh
npm run verify   # Runs typecheck + Vitest + electron-vite build
npm run build    # Builds main, preload, and renderer bundles to out/
```

---

## License

This repository is licensed under the [MIT License](./LICENSE).
