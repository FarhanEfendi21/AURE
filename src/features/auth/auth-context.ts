import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { AdminSignInResult } from '@/services/auth.service';
import type { UserProfile } from '@/types/database';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isLoading: boolean;
  isUnauthorizedUser: boolean;
  mfaRequired?: boolean;
  mfaFactorId?: string | null;
  signIn: (
    email: string,
    password: string,
    captchaToken?: string,
  ) => Promise<AdminSignInResult | void>;
  signInCustomer: (email: string, password: string, captchaToken?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
