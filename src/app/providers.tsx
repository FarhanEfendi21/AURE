import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LanguageProvider } from '@/hooks/LanguageProvider';
import { ThemeProvider } from '@/hooks/ThemeProvider';
import { useTheme } from '@/hooks/theme-context';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { PwaUpdatePrompt } from '@/components/ui/PwaUpdatePrompt';

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="top-center"
      toastOptions={{
        className: 'rounded-[12px] border border-[#E5E7EB] dark:border-white/10 text-sm',
      }}
    />
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              {children}
              <ThemedToaster />
              <PwaUpdatePrompt />
            </AuthProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
