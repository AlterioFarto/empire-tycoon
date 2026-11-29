/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional Socket.IO server URL. Defaults to the page origin. */
  readonly VITE_SERVER_URL?: string;
  /** Dev/preview proxy target for the API and Socket.IO server. */
  readonly VITE_PROXY_TARGET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
