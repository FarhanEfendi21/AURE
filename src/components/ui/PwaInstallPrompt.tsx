import { Download, Share, X } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/hooks/language-context';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';

interface PwaInstallButtonProps {
  /** Compact square icon button for collapsed desktop sidebar */
  iconOnly?: boolean;
  /** When false (desktop), only render if the browser supports native install prompt */
  allowManualGuide?: boolean;
  className?: string;
}

export function PwaInstallButton({
  iconOnly = false,
  allowManualGuide = true,
  className = '',
}: PwaInstallButtonProps) {
  const { t } = useLanguage();
  const { isInstalled, canNativeInstall, promptInstall } = usePwaInstall();

  if (isInstalled) return null;
  if (!allowManualGuide && !canNativeInstall) return null;

  const handleClick = async () => {
    const result = await promptInstall();
    if (result === 'accepted') {
      toast.success(t('pwa.installedToast'));
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      aria-label={t('pwa.installAppLabel')}
      title={t('pwa.installAppLabel')}
      className={`relative inline-flex h-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#111827] transition-colors duration-150 hover:bg-[#F3F4F6] hover:border-[#D1D5DB] dark:border-white/[0.08] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] dark:hover:border-white/20 cursor-pointer ${
        iconOnly ? 'w-9 px-0' : 'gap-1.5 px-2.5 text-xs font-medium'
      } ${className}`}
    >
      <Download className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
      {!iconOnly && <span>{t('pwa.install')}</span>}
    </button>
  );
}

interface PwaInstallBannerProps {
  /** Hide floating banner on routes that already use a sticky bottom CTA bar */
  hidden?: boolean;
}

export function PwaInstallBanner({ hidden = false }: PwaInstallBannerProps) {
  const { t } = useLanguage();
  const {
    isInstalled,
    isIos,
    canNativeInstall,
    bannerDismissed,
    guideOpen,
    dismissBanner,
    closeGuide,
    promptInstall,
  } = usePwaInstall();

  const showBanner = !hidden && !isInstalled && !bannerDismissed && (canNativeInstall || isIos);

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result === 'accepted') {
      toast.success(t('pwa.installedToast'));
    }
  };

  const steps = isIos
    ? [t('pwa.guideIosStep1'), t('pwa.guideIosStep2'), t('pwa.guideIosStep3')]
    : [t('pwa.guideBrowserStep1'), t('pwa.guideBrowserStep2')];

  return (
    <>
      {showBanner && (
        <div
          role="region"
          aria-label={t('pwa.installAppLabel')}
          className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-[14px] border border-[#EAE8E3] bg-white/95 p-3.5 shadow-[0_8px_28px_rgba(24,24,27,0.08)] backdrop-blur-md dark:border-white/[0.1] dark:bg-[#141418]/95 dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] lg:bottom-5 lg:left-auto lg:right-5"
        >
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt=""
              width={40}
              height={40}
              aria-hidden="true"
              className="h-10 w-10 shrink-0 rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] object-cover dark:border-white/[0.1] dark:bg-[#1A1A21]"
            />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {t('pwa.installTitle')}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-[#6B6B73] dark:text-[#A1A1AA]">
                {t('pwa.installBody')}
              </p>
            </div>

            <button
              type="button"
              onClick={dismissBanner}
              aria-label={t('common.close')}
              className="-mr-1 self-start rounded-[8px] p-1 text-[#6B6B73] hover:bg-[#F3F4F6] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#1E1E24] dark:hover:text-[#F4F4F5] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={dismissBanner}>
              {t('pwa.later')}
            </Button>
            <Button size="sm" onClick={() => void handleInstall()}>
              <span className="inline-flex items-center gap-1.5">
                {isIos && !canNativeInstall ? (
                  <Share className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {t('pwa.install')}
              </span>
            </Button>
          </div>
        </div>
      )}

      <ModalDialog
        open={guideOpen}
        onClose={closeGuide}
        title={t('pwa.guideTitle')}
        description={isIos ? t('pwa.guideIosDesc') : t('pwa.guideBrowserDesc')}
        maxWidthClass="max-w-sm"
      >
        <ol className="space-y-2.5 text-sm text-[#374151] dark:text-[#D4D4D8]">
          {steps.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-[10px] border border-[#EAE8E3] bg-[#FAF9F7] px-3 py-2.5 dark:border-white/[0.08] dark:bg-[#19191F]"
            >
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#18181B] text-[11px] font-medium text-white tabular-nums dark:bg-[#F4F4F5] dark:text-[#0B0B0D]">
                {index + 1}
              </span>
              <span className="leading-snug">{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex justify-end">
          <Button size="sm" onClick={closeGuide}>
            {t('pwa.guideDone')}
          </Button>
        </div>
      </ModalDialog>
    </>
  );
}
