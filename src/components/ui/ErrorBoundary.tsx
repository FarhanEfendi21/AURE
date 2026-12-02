import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { translate, type Locale } from '@/lib/i18n/translations';
import { LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

function getActiveLocale(): Locale {
  if (typeof document !== 'undefined' && document.documentElement.lang === 'en') {
    return 'en';
  }
  if (typeof window !== 'undefined') {
    try {
      if (window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en') return 'en';
    } catch {
      // Ignore storage access errors
    }
  }
  return 'id';
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] Unhandled render error:', error.message, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const locale = getActiveLocale();
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF9F7] px-6 text-center text-[#18181B] dark:bg-[#0B0B0D] dark:text-[#F4F4F5]">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#EAE8E3] bg-white text-[#18181B] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display-serif text-2xl font-normal text-[#18181B] dark:text-[#F4F4F5]">
            {translate(locale, 'error.boundaryTitle')}
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
            {translate(locale, 'error.boundaryBody')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={this.handleReload}>
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {translate(locale, 'error.reloadPage')}
              </span>
            </Button>
            <a
              href="/home"
              className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#EAE8E3] bg-white px-5 text-sm font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors"
            >
              {translate(locale, 'error.backHome')}
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
