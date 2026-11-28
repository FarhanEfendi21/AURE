import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ModalDialog, UnsavedChangesDialog } from '@/components/ui/Dialog';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import { AdminProductFormPage } from '@/pages/admin/AdminProductFormPage';
import * as StoreData from '@/hooks/useStoreData';

describe('Stage 3 — Modal focus trap, SPA unsaved guard, ErrorBoundary & Admin Form UX', () => {
  afterEach(() => {
    document.documentElement.lang = 'id';
    window.localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    vi.restoreAllMocks();
  });

  it('traps Tab and Shift+Tab focus inside ModalDialog and restores focus on Escape', async () => {
    const user = userEvent.setup();

    function ModalHarness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          <ModalDialog open={open} onClose={() => setOpen(false)} title="Focus Trap Test">
            <button type="button">First Action</button>
            <button type="button">Second Action</button>
          </ModalDialog>
        </div>
      );
    }

    render(<ModalHarness />);
    const opener = screen.getByRole('button', { name: 'Open Dialog' });
    opener.focus();
    await user.click(opener);

    const closeBtn = screen.getByRole('button', { name: 'Tutup' });
    const firstBtn = screen.getByRole('button', { name: 'First Action' });
    const secondBtn = screen.getByRole('button', { name: 'Second Action' });

    secondBtn.focus();
    expect(document.activeElement).toBe(secondBtn);

    // Tab from last focusable wraps to first focusable (Close button)
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first focusable wraps back to last focusable
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(secondBtn);

    firstBtn.focus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(opener);
  });

  it('blocks dirty SPA navigation with UnsavedChangesDialog and allows bypassNavigation', async () => {
    const user = userEvent.setup();

    function DirtyFormRoute() {
      const [dirty, setDirty] = useState(true);
      const navigate = useNavigate();
      const { blocker, bypassNavigation } = useUnsavedChanges(dirty);

      return (
        <div>
          <h1>Dirty Form</h1>
          <button type="button" onClick={() => setDirty(false)}>
            Mark Clean
          </button>
          <Link to="/next">Leave via Link</Link>
          <button
            type="button"
            onClick={() => {
              bypassNavigation();
              navigate('/saved');
            }}
          >
            Save and Redirect
          </button>
          <UnsavedChangesDialog blocker={blocker} />
        </div>
      );
    }

    const router = createMemoryRouter(
      [
        { path: '/form', element: <DirtyFormRoute /> },
        { path: '/next', element: <h1>Next Page</h1> },
        { path: '/saved', element: <h1>Saved Page</h1> },
      ],
      { initialEntries: ['/form'] },
    );

    render(<RouterProvider router={router} />);

    // Attempt SPA navigation while dirty -> blocked with dialog
    await user.click(screen.getByRole('link', { name: 'Leave via Link' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Perubahan belum disimpan')).toBeInTheDocument();

    // Stay on page
    await user.click(screen.getByRole('button', { name: 'Tetap di Sini' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dirty Form' })).toBeInTheDocument();

    // Programmatic post-save bypass navigates without prompt
    await user.click(screen.getByRole('button', { name: 'Save and Redirect' }));
    expect(await screen.findByRole('heading', { name: 'Saved Page' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders bilingual English and dark-mode classes in ErrorBoundary', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    document.documentElement.lang = 'en';

    function BrokenChild(): never {
      throw new Error('Render boom');
    }

    const { container } = render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reload Page/i })).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain('dark:bg-[#0B0B0D]');
    consoleSpy.mockRestore();
  });

  it('renders English AdminProductFormPage, auto-generates slug, and shows live Rupiah readout', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');

    vi.spyOn(StoreData, 'useAdminCategories').mockReturnValue({
      data: [{ id: '11111111-1111-1111-1111-111111111111', name: 'Outerwear', slug: 'outerwear', description: null, sort_order: 1, is_active: true, created_at: '', updated_at: '' }],
      isLoading: false,
    } as unknown as ReturnType<typeof StoreData.useAdminCategories>);

    vi.spyOn(StoreData, 'useAdminProductById').mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.useAdminProductById>);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const router = createMemoryRouter(
      [{ path: '/admin/products/new', element: <AdminProductFormPage /> }],
      { initialEntries: ['/admin/products/new'] },
    );

    render(
      <LanguageProvider>
        <QueryClientProvider client={qc}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </LanguageProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Add New Product' })).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/Product Name/i);
    await user.type(nameInput, 'Linen Overshirt');
    expect(screen.getByLabelText(/URL Slug/i)).toHaveValue('linen-overshirt');

    const priceInput = screen.getByLabelText(/Price \(IDR\)/i);
    await user.clear(priceInput);
    await user.type(priceInput, '125000');
    expect(screen.getByText(/Rp\s*125\.000/)).toBeInTheDocument();
  });
});
