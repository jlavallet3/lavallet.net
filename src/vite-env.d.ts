/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MCP_API_URL?: string;
  readonly VITE_APPINSIGHTS_CONNECTION_STRING?: string;
  readonly VITE_CLARITY_PROJECT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
