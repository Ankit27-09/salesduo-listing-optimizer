/** The most specific text for a caught value: some network errors carry a code but no message. */
export function rootMessage(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (error.cause) return rootMessage(error.cause);
  return error.message || String((error as NodeJS.ErrnoException).code ?? error.name);
}
