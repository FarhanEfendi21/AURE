import type { User as SupabaseUser } from '@supabase/supabase-js';

export function getUserAvatarSeed(
  user: Pick<SupabaseUser, 'id' | 'email' | 'user_metadata'>,
  fallbackName?: string,
): string {
  const custom = (user.user_metadata?.avatar_seed as string | undefined)?.trim();
  return custom || user.id || user.email || fallbackName?.trim() || 'aure-member';
}

export function createRandomAvatarSeed(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `aure-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
