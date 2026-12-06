import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';

export const SPLASH_SEEN_KEY = 'aure-splash-seen';
export const SPLASH_EXIT_EVENT = 'aure:splash-exit';

interface SplashScreenProps {
  storeName?: string;
  tagline?: string;
  holdMs?: number;
  exitMs?: number;
}

type SplashPhase = 'visible' | 'exiting' | 'done';

function shouldSkipSplash(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  try {
    if (window.sessionStorage.getItem(SPLASH_SEEN_KEY) === '1') return true;
  } catch {
    // Ignore storage access errors in private browsing contexts
  }
  const pathname = window.location.pathname || '/';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return true;
  if (/^\/products\/[^/]+/.test(pathname)) return true;
  if (/([?&])(code|error)=/.test(window.location.search)) return true;
  if (/access_token=|error=/.test(window.location.hash)) return true;
  return false;
}

export function SplashScreen({
  storeName = 'AURE',
  tagline = 'CURATED PRELOVED GOODS',
  holdMs = 900,
  exitMs = 360,
}: SplashScreenProps) {
  const [phase, setPhase] = useState<SplashPhase>(() => (shouldSkipSplash() ? 'done' : 'visible'));

  const dismiss = useCallback(() => {
    setPhase((prev) => (prev === 'visible' ? 'exiting' : prev));
  }, []);

  // Lock page scroll and signal LandingPage before first rAF while splash is visible
  useLayoutEffect(() => {
    if (phase !== 'visible') return;

    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.dataset.splashActive = 'true';
    root.style.overflow = 'hidden';

    return () => {
      delete root.dataset.splashActive;
      root.style.overflow = prevOverflow;
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') return;

    if (phase === 'visible') {
      const holdTimer = window.setTimeout(dismiss, holdMs);
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') dismiss();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.clearTimeout(holdTimer);
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    try {
      window.sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new Event(SPLASH_EXIT_EVENT));

    const exitTimer = window.setTimeout(() => setPhase('done'), exitMs);
    return () => window.clearTimeout(exitTimer);
  }, [phase, holdMs, exitMs, dismiss]);

  if (phase === 'done') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      data-testid="aure-splash-screen"
      aria-hidden="true"
      onClick={dismiss}
      onWheel={dismiss}
      onTouchMove={dismiss}
      style={{ transitionDuration: `${exitMs}ms` }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAF9F7] px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] select-none transition-opacity ease-out dark:bg-[#0B0B0D] ${
        isExiting ? 'pointer-events-none opacity-0' : 'cursor-pointer opacity-100'
      }`}
    >
      <div
        style={{ transitionDuration: `${exitMs}ms` }}
        className={`flex flex-col items-center text-center transition-transform ease-out ${
          isExiting ? '-translate-y-1.5' : 'translate-y-0'
        }`}
      >
        <div className="animate-splash-rise">
          <BrandLogo storeName={storeName} size="lg" />
        </div>

        <div className="mt-5 h-px w-24 overflow-hidden bg-[#18181B]/[0.12] dark:bg-white/[0.12]">
          <span className="block h-full w-full origin-left bg-[#18181B]/75 animate-splash-line dark:bg-[#F4F4F5]/75" />
        </div>

        <p className="mt-4 animate-splash-sub text-[10px] font-medium uppercase tracking-[0.26em] text-[#59554E] sm:text-[11px] dark:text-[#A1A1AA]">
          {tagline}
        </p>
      </div>
    </div>
  );
}
