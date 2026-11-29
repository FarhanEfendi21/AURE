import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as AuthModule from '@/features/auth/auth-context';
import * as SupabaseClientModule from '@/lib/supabase/client';
import { useStoreSettings } from '@/hooks/useStoreData';
import { fetchStoreSettings } from '@/services/store-settings.service';

const repoRoot = resolve(__dirname, '../../..');

describe('Security Package 2 — WhatsApp column privilege lock, Storage cleanup, and Audit trail', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('omits whatsapp_number column for anon fetchStoreSettings(false) and includes it for authenticated fetchStoreSettings(true)', async () => {
    const selectCalls: string[] = [];

    const fakeClient = {
      from: vi.fn(() => ({
        select: (cols: string) => {
          selectCalls.push(cols);
          return {
            limit: () => ({
              maybeSingle: async () => ({
                data: cols.includes('whatsapp_number')
                  ? {
                      id: 's1',
                      store_name: 'AURE',
                      short_description: 'Curated',
                      whatsapp_number: '6281234567890',
                      instagram_url: null,
                      tiktok_url: null,
                      contact_email: null,
                      location_label: 'Jakarta',
                      show_sold_products: true,
                      updated_at: '2026-11-29T00:00:00Z',
                    }
                  : {
                      id: 's1',
                      store_name: 'AURE',
                      short_description: 'Curated',
                      instagram_url: null,
                      tiktok_url: null,
                      contact_email: null,
                      location_label: 'Jakarta',
                      show_sold_products: true,
                      updated_at: '2026-11-29T00:00:00Z',
                    },
                error: null,
              }),
            }),
          };
        },
      })),
    };

    vi.spyOn(SupabaseClientModule, 'isSupabaseConfigured', 'get').mockReturnValue(true);
    vi.spyOn(SupabaseClientModule, 'getSupabaseClient').mockReturnValue(fakeClient as never);

    const anonSettings = await fetchStoreSettings(false);
    expect(selectCalls[0]).not.toContain('whatsapp_number');
    expect(anonSettings.whatsapp_number).toBe('');
    expect(anonSettings.store_name).toBe('AURE');

    const authSettings = await fetchStoreSettings(true);
    expect(selectCalls[1]).toContain('whatsapp_number');
    expect(authSettings.whatsapp_number).toBe('6281234567890');
  });

  it('scopes useStoreSettings query by authentication state', async () => {
    const selectCalls: boolean[] = [];
    vi.spyOn(SupabaseClientModule, 'isSupabaseConfigured', 'get').mockReturnValue(true);
    vi.spyOn(SupabaseClientModule, 'getSupabaseClient').mockImplementation(
      () =>
        ({
          from: () => ({
            select: (cols: string) => {
              selectCalls.push(cols.includes('whatsapp_number'));
              return {
                limit: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: 's1',
                      store_name: 'AURE',
                      short_description: 'Curated',
                      whatsapp_number: cols.includes('whatsapp_number') ? '6281234567890' : undefined,
                      instagram_url: null,
                      tiktok_url: null,
                      contact_email: null,
                      location_label: 'Jakarta',
                      show_sold_products: true,
                      updated_at: '2026-11-29T00:00:00Z',
                    },
                    error: null,
                  }),
                }),
              };
            },
          }),
        }) as never,
    );

    let activeSession: Session | null = null;
    vi.spyOn(AuthModule, 'useAuth').mockImplementation(() => ({
      session: activeSession,
      user: activeSession?.user ?? null,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    }));

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(() => useStoreSettings(), { wrapper });

    await waitFor(() => expect(result.current.data?.store_name).toBe('AURE'));
    expect(result.current.data?.whatsapp_number).toBe('');
    expect(selectCalls).toEqual([false]);

    activeSession = { user: { id: 'u1', email: 'member@aure.id' } } as Session;
    rerender();

    await waitFor(() => expect(result.current.data?.whatsapp_number).toBe('6281234567890'));
    expect(selectCalls).toEqual([false, true]);
  });

  it('defines column-level REVOKE/GRANT, Storage UPDATE policy drop, and locked search_path audit trigger in SQL migration', () => {
    const sql = readFileSync(
      resolve(repoRoot, 'supabase/migrations/202611290001_security_package_2.sql'),
      'utf8',
    );
    expect(sql).toContain('REVOKE SELECT ON public.store_settings FROM anon;');
    expect(sql).not.toMatch(/GRANT\s+SELECT\s*\([^)]*whatsapp_number[^)]*\)\s+ON\s+public\.store_settings\s+TO\s+anon/i);
    expect(sql).toContain('DROP POLICY IF EXISTS "product_images_storage_update_admin" ON storage.objects;');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS private.audit_logs');
    expect(sql).toContain("SET search_path = ''");
    expect(sql).toContain('REVOKE ALL ON TABLE private.audit_logs FROM PUBLIC, anon, authenticated;');
  });
});
