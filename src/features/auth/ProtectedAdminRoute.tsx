import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/hooks/language-context';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';

export function ProtectedAdminRoute() {
  const { session, isAdmin, isLoading, mfaRequired, signOut } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      setSignOutConfirmOpen(false);
      toast.success(t('account.signedOut'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.retry'));
    } finally {
      setLoggingOut(false);
    }
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#FAF9F7] px-4 dark:bg-[#0B0B0D]"
      >
        <Loader2 className="h-6 w-6 animate-spin text-[#18181B] dark:text-[#F4F4F5]" aria-hidden="true" />
        <p className="text-sm text-[#6B6B73] dark:text-[#A1A1AA]">{t('admin.verifyingSession')}</p>
      </div>
    );
  }

  if (!session || (!isAdmin && mfaRequired)) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF9F7] px-6 text-center dark:bg-[#0B0B0D]">
        <div className="w-full max-w-md rounded-[16px] border border-[#EAE8E3] bg-white p-7 space-y-4 dark:border-white/[0.08] dark:bg-[#141418]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display-serif text-xl font-normal text-[#18181B] dark:text-[#F4F4F5]">
            {t('admin.accessDenied')}
          </h1>
          <p className="text-sm text-[#6B6B73] dark:text-[#A1A1AA]">{t('admin.accessDeniedBody')}</p>
          <div className="flex justify-center gap-3 pt-2">
            <Button variant="secondary" disabled={loggingOut} onClick={() => setSignOutConfirmOpen(true)}>
              {t('account.signOut')}
            </Button>
            <a
              href="/home"
              className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#18181B] px-5 text-sm font-medium text-white hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white transition-colors"
            >
              {t('offlinePage.goHome')}
            </a>
          </div>
        </div>

        <ConfirmDialog
          open={signOutConfirmOpen}
          onClose={() => {
            if (!loggingOut) setSignOutConfirmOpen(false);
          }}
          onConfirm={() => void handleSignOut()}
          title={t('account.signOutConfirmTitle')}
          description={t('account.signOutConfirmBody')}
          confirmLabel={t('account.signOutConfirmAction')}
          variant="danger"
          isLoading={loggingOut}
        />
      </div>
    );
  }

  return <Outlet />;
}
