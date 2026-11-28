import { useEffect, useSyncExternalStore } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

export const INSTALL_DISMISS_STORAGE_KEY = 'aure-pwa-install-dismissed';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

interface PwaInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  installedByEvent: boolean;
  guideOpen: boolean;
  dismissed: boolean;
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(INSTALL_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

let snapshot: PwaInstallSnapshot = {
  deferredPrompt: null,
  installedByEvent: false,
  guideOpen: false,
  dismissed: readDismissed(),
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function setSnapshot(patch: Partial<PwaInstallSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  emit();
}

let listenersAttached = false;

function ensureGlobalListeners() {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    setSnapshot({ deferredPrompt: event as BeforeInstallPromptEvent });
  });

  window.addEventListener('appinstalled', () => {
    setSnapshot({
      deferredPrompt: null,
      installedByEvent: true,
      guideOpen: false,
    });
  });
}

ensureGlobalListeners();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PwaInstallSnapshot {
  return snapshot;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const byDisplayMode =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(byDisplayMode || nav.standalone);
}

function detectIos(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent ?? '';
  const isTouchMac = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(ua) || isTouchMac;
}

export function resetPwaInstallStoreForTests() {
  snapshot = {
    deferredPrompt: null,
    installedByEvent: false,
    guideOpen: false,
    dismissed: readDismissed(),
  };
  emit();
}

export function usePwaInstall() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureGlobalListeners();
  }, []);

  const isStandalone = detectStandalone();
  const isInstalled = isStandalone || state.installedByEvent;
  const isIos = detectIos();
  const canNativeInstall = Boolean(state.deferredPrompt) && !isInstalled;

  const dismissBanner = () => {
    try {
      window.localStorage.setItem(INSTALL_DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage write errors
    }
    setSnapshot({ dismissed: true });
  };

  const openGuide = () => setSnapshot({ guideOpen: true });
  const closeGuide = () => setSnapshot({ guideOpen: false });

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = snapshot.deferredPrompt;
    if (!promptEvent) {
      openGuide();
      return 'unavailable';
    }

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      setSnapshot({
        deferredPrompt: null,
        installedByEvent: outcome === 'accepted' ? true : snapshot.installedByEvent,
      });
      return outcome;
    } catch {
      setSnapshot({ deferredPrompt: null });
      openGuide();
      return 'unavailable';
    }
  };

  return {
    isInstalled,
    isIos,
    canNativeInstall,
    bannerDismissed: state.dismissed,
    guideOpen: state.guideOpen,
    dismissBanner,
    openGuide,
    closeGuide,
    promptInstall,
  };
}
