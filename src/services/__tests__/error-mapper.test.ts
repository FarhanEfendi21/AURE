import { describe, expect, it } from 'vitest';
import { mapSupabaseError } from '@/services/error-mapper';

describe('mapSupabaseError', () => {
  it('maps unique slug constraint error to friendly message', () => {
    const msg = mapSupabaseError({
      code: '23505',
      message: 'duplicate key value violates unique constraint "products_slug_key"',
    });
    expect(msg.toLowerCase()).toContain('slug');
  });

  it('maps foreign key violation when category is in use', () => {
    const msg = mapSupabaseError({ code: '23503', message: 'violates foreign key constraint' });
    expect(msg.toLowerCase()).toContain('nonaktifkan');
  });

  it('maps RLS permission denied safely without exposing SQL', () => {
    const msg = mapSupabaseError({
      code: '42501',
      message: 'new row violates row-level security policy for table "products"',
    });
    expect(msg.toLowerCase()).toContain('akses');
    expect(msg).not.toContain('42501');
  });
});
