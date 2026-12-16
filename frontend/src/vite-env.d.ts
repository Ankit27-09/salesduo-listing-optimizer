interface ImportMetaEnv {
  /** Backend URL in production. Unset in development, where Vite proxies /api. */
  readonly VITE_API_URL?: string;
}
