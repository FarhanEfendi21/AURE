import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured, supabase } from '@/lib/supabase/client';
import {
  checkAdminRequiresMfa,
  checkIsAdmin,
  fetchMyProfile,
  signInAdmin,
  signInCustomer as signInCustomerService,
  signOutAdmin,
} from '@/services/auth.service';
import { AuthContext, type AuthContextValue } from '@/features/auth/auth-context';
import type { UserProfile } from '@/types/database';

function safeCheckAdminRequiresMfa(): Promise<{ required: boolean; factorId: string | null }> {
  return checkAdminRequiresMfa().catch(() => ({ required: false, factorId: null }));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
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
      setMfaRequired(false);
      setMfaFactorId(null);
      setIsUnauthorizedUser(false);
      setIsLoading(false);
      return;
    }

    activeUserIdRef.current = nextSession.user.id;

    try {
      const [adminOk, userProfile, mfaState] = await Promise.all([
        checkIsAdmin(),
        fetchMyProfile(nextSession.user.id),
        safeCheckAdminRequiresMfa(),
      ]);
      if (reqId !== hydrateIdRef.current) return;
      setIsAdmin(adminOk);
      setMfaRequired(mfaState.required);
      setMfaFactorId(mfaState.factorId);
      setIsUnauthorizedUser(!adminOk && !mfaState.required);
      setProfile(userProfile);
    } catch {
      if (reqId !== hydrateIdRef.current) return;
      activeUserIdRef.current = null;
      setIsAdmin(false);
      setMfaRequired(false);
      setMfaFactorId(null);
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
        queryClient.removeQueries({ queryKey: ['store-settings', 'auth'] });
      }

      // Avoid toggling isLoading when Supabase re-emits or refreshes the same signed-in user (e.g. browser tab switch)
      if (nextUserId && nextUserId === activeUserIdRef.current) {
        setSession(nextSession);
        if (event === 'MFA_CHALLENGE_VERIFIED') {
          void Promise.all([checkIsAdmin(), safeCheckAdminRequiresMfa()])
            .then(([adminOk, mfaState]) => {
              if (mounted && activeUserIdRef.current === nextUserId) {
                setIsAdmin(adminOk);
                setMfaRequired(mfaState.required);
                setMfaFactorId(mfaState.factorId);
                setIsUnauthorizedUser(!adminOk && !mfaState.required);
              }
            })
            .catch(() => undefined);
        } else if (event === 'USER_UPDATED') {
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
        setMfaRequired(false);
        setMfaFactorId(null);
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

  const signIn = useCallback(async (email: string, password: string, captchaToken?: string) => {
    return signInAdmin(email, password, captchaToken);
  }, []);

  const signInCustomer = useCallback(
    async (email: string, password: string, captchaToken?: string) => {
      await signInCustomerService(email, password, captchaToken);
    },
    [],
  );

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const [updated, adminOk, mfaState] = await Promise.all([
      fetchMyProfile(session.user.id),
      checkIsAdmin(),
      safeCheckAdminRequiresMfa(),
    ]);
    setProfile(updated);
    setIsAdmin(adminOk);
    setMfaRequired(mfaState.required);
    setMfaFactorId(mfaState.factorId);
    setIsUnauthorizedUser(!adminOk && !mfaState.required);
  }, [session?.user]);

  const signOut = useCallback(async () => {
    await signOutAdmin();
    invalidateHydration();
    // Clear sensitive user & admin query cache on logout (FR-AUTH-04)
    queryClient.removeQueries({ queryKey: ['admin'] });
    queryClient.removeQueries({ queryKey: ['customer'] });
    queryClient.removeQueries({ queryKey: ['store-settings', 'auth'] });
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setMfaRequired(false);
    setMfaFactorId(null);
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
      mfaRequired,
      mfaFactorId,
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
      mfaRequired,
      mfaFactorId,
      signIn,
      signInCustomer,
      signOut,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
