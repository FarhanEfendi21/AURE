import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@/hooks/ThemeProvider';
import { SPLASH_EXIT_EVENT, SPLASH_SEEN_KEY, SplashScreen } from '@/components/ui/SplashScreen';

function renderSplash(props?: {
  storeName?: string;
  tagline?: string;
  holdMs?: number;
  exitMs?: number;
}) {
  return render(
    <ThemeProvider>
      <SplashScreen {...props} />
    </ThemeProvider>,
  );
}

describe('SplashScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
    document.documentElement.classList.remove('dark');
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.splashActive;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/');
    document.documentElement.style.overflow = '';
    delete document.documentElement.dataset.splashActive;
  });

  it('locks scroll, signals splashActive, dispatches exit event, persists session flag, and unmounts cleanly', () => {
    const onExit = vi.fn();
    window.addEventListener(SPLASH_EXIT_EVENT, onExit);

    renderSplash({ holdMs: 900, exitMs: 360 });

    const splash = screen.getByTestId('aure-splash-screen');
    expect(splash).toHaveAttribute('aria-hidden', 'true');
    expect(splash).toHaveClass('opacity-100', 'cursor-pointer');
    expect(document.documentElement.dataset.splashActive).toBe('true');
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(splash.querySelector('svg[viewBox="0 0 206 48"]')).not.toBeNull();
    expect(screen.getByText('CURATED PRELOVED GOODS')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(splash).toHaveClass('opacity-0', 'pointer-events-none');
    expect(document.documentElement.dataset.splashActive).toBeUndefined();
    expect(document.documentElement.style.overflow).toBe('');
    expect(window.sessionStorage.getItem(SPLASH_SEEN_KEY)).toBe('1');
    expect(onExit).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(360);
    });
    expect(screen.queryByTestId('aure-splash-screen')).toBeNull();

    window.removeEventListener(SPLASH_EXIT_EVENT, onExit);
  });

  it('allows immediate dismissal on click, wheel, touchMove, or Escape key', () => {
    const { unmount } = renderSplash({ holdMs: 900, exitMs: 300 });
    fireEvent.click(screen.getByTestId('aure-splash-screen'));
    expect(screen.getByTestId('aure-splash-screen')).toHaveClass('opacity-0', 'pointer-events-none');
    unmount();

    window.sessionStorage.clear();
    const wheelView = renderSplash({ holdMs: 900, exitMs: 300 });
    fireEvent.wheel(screen.getByTestId('aure-splash-screen'));
    expect(screen.getByTestId('aure-splash-screen')).toHaveClass('opacity-0', 'pointer-events-none');
    wheelView.unmount();

    window.sessionStorage.clear();
    const touchView = renderSplash({ holdMs: 900, exitMs: 300 });
    fireEvent.touchMove(screen.getByTestId('aure-splash-screen'));
    expect(screen.getByTestId('aure-splash-screen')).toHaveClass('opacity-0', 'pointer-events-none');
    touchView.unmount();

    window.sessionStorage.clear();
    renderSplash({ holdMs: 900, exitMs: 300 });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('aure-splash-screen')).toHaveClass('opacity-0', 'pointer-events-none');
  });

  it('skips splash when already seen in session, on /admin, on product deep-links, or under reduced motion', () => {
    window.sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    const seenView = renderSplash();
    expect(screen.queryByTestId('aure-splash-screen')).toBeNull();
    seenView.unmount();

    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/admin/products');
    const adminView = renderSplash();
    expect(screen.queryByTestId('aure-splash-screen')).toBeNull();
    adminView.unmount();

    window.history.replaceState({}, '', '/products/jaket-denim-vintage');
    const productView = renderSplash();
    expect(screen.queryByTestId('aure-splash-screen')).toBeNull();
    productView.unmount();

    window.history.replaceState({}, '', '/');
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    renderSplash();
    expect(screen.queryByTestId('aure-splash-screen')).toBeNull();
  });
});
