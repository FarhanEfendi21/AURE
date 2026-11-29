export const TURNSTILE_SITE_KEY =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() ?? '';

export function resolveTurnstileSiteKey(override?: string): string {
  return (override ?? TURNSTILE_SITE_KEY).trim();
}

export function isTurnstileConfigured(override?: string): boolean {
  return resolveTurnstileSiteKey(override).length > 0;
}
