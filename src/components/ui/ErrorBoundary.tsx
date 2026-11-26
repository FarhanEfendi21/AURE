import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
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
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-white px-6 text-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F8FAFC] text-[#111827]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold text-[#111827]">Halaman mengalami kendala</h1>
          <p className="mt-2 max-w-md text-sm text-[#667085]">
            Terjadi kesalahan tak terduga saat menampilkan antarmuka. Muat ulang halaman untuk melanjutkan.
          </p>
          <div className="mt-6 flex gap-3">
            <Button onClick={this.handleReload}>
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Muat Ulang Halaman
              </span>
            </Button>
            <a
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E5E7EB] px-5 text-sm font-medium text-[#111827] hover:bg-[#F8FAFC] transition-colors"
            >
              Kembali ke Beranda
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
