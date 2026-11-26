import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured, supabase } from '@/lib/supabase/client';
import {
  checkIsAdmin,
  fetchMyProfile,
  signInAdmin,
  signInCustomer as signInCustomerService,
  signOutAdmin,
} from '@/services/auth.service';
import { AuthContext, type AuthContextValue } from '@/features/auth/auth-context';
import type { UserProfile } from '@/types/database';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnauthorizedUser, setIsUnauthorizedUser] = useState(false);
  const hydrateIdRef = useRef(0);
  const activeUserIdRef = useRef<string | null>(null);

  const invalidateHydration = useCallback(() => {
    hydrateIdRef.current += 1;
    activeUserIdRef.current = null;
  }, []);

  const hydrateSessionState = useCallback(async (nextSession: Session | null) => {
    const reqId = ++hydrateIdRef.current;
    setSession(nextSession);
    if (!nextSession?.user) {
      activeUserIdRef.current = null;
      setProfile(null);
      setIsAdmin(false);
      setIsUnauthorizedUser(false);
      setIsLoading(false);
      return;
    }

    activeUserIdRef.current = nextSession.user.id;

    try {
      const [adminOk, userProfile] = await Promise.all([
        checkIsAdmin(),
        fetchMyProfile(nextSession.user.id),
      ]);
      if (reqId !== hydrateIdRef.current) return;
      setIsAdmin(adminOk);
      setIsUnauthorizedUser(!adminOk);
      setProfile(userProfile);
    } catch {
      if (reqId !== hydrateIdRef.current) return;
      activeUserIdRef.current = null;
      setIsAdmin(false);
      setIsUnauthorizedUser(true);
      setProfile(null);
    } finally {
      if (reqId === hydrateIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    let initialResolved = false;

    const handleSessionChange = (
      event: AuthChangeEvent | 'BOOTSTRAP',
      nextSession: Session | null,
    ) => {
      if (!mounted) return;
      const nextUserId = nextSession?.user?.id ?? null;

      if (event === 'SIGNED_OUT') {
        queryClient.removeQueries({ queryKey: ['admin'] });
        queryClient.removeQueries({ queryKey: ['customer'] });
      }

      // Avoid toggling isLoading when Supabase re-emits or refreshes the same signed-in user (e.g. browser tab switch)
      if (nextUserId && nextUserId === activeUserIdRef.current) {
        setSession(nextSession);
        if (event === 'USER_UPDATED') {
          void fetchMyProfile(nextUserId)
            .then((updated) => {
              if (mounted && activeUserIdRef.current === nextUserId) {
                setProfile(updated);
              }
            })
            .catch(() => undefined);
        }
        return;
      }

      if (nextUserId) {
        setIsLoading(true);
      }
      void hydrateSessionState(nextSession);
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted || initialResolved) return;
        initialResolved = true;
        handleSessionChange('BOOTSTRAP', data.session);
      })
      .catch(() => {
        if (!mounted || initialResolved) return;
        initialResolved = true;
        activeUserIdRef.current = null;
        setIsAdmin(false);
        setProfile(null);
        setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      initialResolved = true;
      handleSessionChange(event, nextSession);
    });

    return () => {
      mounted = false;
      invalidateHydration();
      subscription.unsubscribe();
    };
  }, [hydrateSessionState, invalidateHydration, queryClient]);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInAdmin(email, password);
  }, []);

  const signInCustomer = useCallback(async (email: string, password: string) => {
    await signInCustomerService(email, password);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const updated = await fetchMyProfile(session.user.id);
    setProfile(updated);
  }, [session?.user]);

  const signOut = useCallback(async () => {
    await signOutAdmin();
    invalidateHydration();
    // Clear sensitive user & admin query cache on logout (FR-AUTH-04)
    queryClient.removeQueries({ queryKey: ['admin'] });
    queryClient.removeQueries({ queryKey: ['customer'] });
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setIsUnauthorizedUser(false);
    setIsLoading(false);
  }, [invalidateHydration, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      isAdmin,
      isLoading,
      isUnauthorizedUser,
      signIn,
      signInCustomer,
      signOut,
      refreshProfile,
    }),
    [
      session,
      profile,
      isAdmin,
      isLoading,
      isUnauthorizedUser,
      signIn,
      signInCustomer,
      signOut,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
