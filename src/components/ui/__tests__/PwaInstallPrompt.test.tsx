import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import {
  INSTALL_DISMISS_STORAGE_KEY,
  resetPwaInstallStoreForTests,
  type BeforeInstallPromptEvent,
} from '@/hooks/usePwaInstall';
import { PwaInstallBanner, PwaInstallButton } from '@/components/ui/PwaInstallPrompt';

function mockDisplayMode(standalone: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(display-mode: standalone)' ? standalone : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function mockUserAgent(ua: string) {
  Object.defineProperty(window.navigator, 'userAgent', {
    configurable: true,
    value: ua,
  });
}

describe('PwaInstallPrompt', () => {
  const originalUserAgent = window.navigator.userAgent;

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'id');
    mockDisplayMode(false);
    mockUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/130.0.0.0 Mobile');
    resetPwaInstallStoreForTests();
  });

  afterEach(() => {
    mockUserAgent(originalUserAgent);
  });

  it('captures beforeinstallprompt, invokes native prompt on click, and hides after accepted', async () => {
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <PwaInstallButton />
        <PwaInstallBanner />
      </LanguageProvider>,
    );

    expect(screen.queryByRole('region', { name: 'Install aplikasi AURE' })).not.toBeInTheDocument();

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const installEvent = new Event('beforeinstallprompt') as BeforeInstallPromptEvent;
    Object.assign(installEvent, {
      prompt: promptMock,
      userChoice: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
    });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const banner = screen.getByRole('region', { name: 'Install aplikasi AURE' });
    expect(banner).toBeInTheDocument();

    const bannerInstallBtn = banner.querySelectorAll('button')[2];
    await user.click(bannerInstallBtn);

    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region', { name: 'Install aplikasi AURE' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Install aplikasi AURE' })).not.toBeInTheDocument();
  });

  it('shows iOS Add to Home Screen guide dialog on Safari iPhone', async () => {
    const user = userEvent.setup();
    mockUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1');

    render(
      <LanguageProvider>
        <PwaInstallButton />
        <PwaInstallBanner />
      </LanguageProvider>,
    );

    expect(screen.getByRole('region', { name: 'Install aplikasi AURE' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Install aplikasi AURE' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.textContent).toContain('Tambah ke Layar Utama');
  });

  it('hides all install UI when already running in standalone PWA mode', () => {
    mockDisplayMode(true);

    render(
      <LanguageProvider>
        <PwaInstallButton />
        <PwaInstallBanner />
      </LanguageProvider>,
    );

    expect(screen.queryByRole('button', { name: 'Install aplikasi AURE' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Install aplikasi AURE' })).not.toBeInTheDocument();
  });

  it('persists banner dismissal in localStorage while keeping header button accessible', async () => {
    const user = userEvent.setup();
    mockUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1');

    render(
      <LanguageProvider>
        <PwaInstallButton />
        <PwaInstallBanner />
      </LanguageProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Nanti' }));

    expect(screen.queryByRole('region', { name: 'Install aplikasi AURE' })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(INSTALL_DISMISS_STORAGE_KEY)).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Install aplikasi AURE' })).toBeInTheDocument();
  });
});
