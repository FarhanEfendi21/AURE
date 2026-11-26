import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import { useLanguage } from '@/hooks/language-context';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { AvailabilityBadge, ConditionBadge } from '@/components/ui/Badge';
import { buildWhatsAppProductUrl } from '@/lib/formatters';

function I18nHarness() {
  const { locale, t } = useLanguage();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <h1>{t('home.heroTitle')}</h1>
      <p>{t('pagination.summary', { page: 2, totalPages: 5, total: 50 })}</p>
      <AvailabilityBadge status="available" />
      <ConditionBadge condition="like_new" />
      <LanguageSwitch />
    </div>
  );
}

describe('LanguageProvider & i18n', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = 'id';
  });

  it('switches cleanly between Indonesian and English, persists to localStorage, and updates <html lang>', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'id');
    const user = userEvent.setup();

    render(
      <LanguageProvider>
        <I18nHarness />
      </LanguageProvider>,
    );

    expect(screen.getByTestId('locale')).toHaveTextContent('id');
    expect(document.documentElement.lang).toBe('id');
    expect(screen.getByText('Tersedia')).toBeInTheDocument();
    expect(screen.getByText('Seperti Baru')).toBeInTheDocument();
    expect(screen.getByText('Halaman 2 dari 5 (50 item)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ganti bahasa/i }));

    expect(screen.getByTestId('locale')).toHaveTextContent('en');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(screen.getByText('Available')).toBeInTheDocument();
    expect(screen.getByText('Like New')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 5 (50 items)')).toBeInTheDocument();
  });

  it('generates English WhatsApp message when locale is en', () => {
    const url = buildWhatsAppProductUrl({
      whatsappNumber: '6281234567890',
      productName: 'Wool Blazer',
      price: 250000,
      productUrl: 'https://aure.example/products/wool-blazer',
      availabilityStatus: 'available',
      locale: 'en',
    });

    const decoded = decodeURIComponent(url.split('?text=')[1]);
    expect(decoded).toContain("I'm interested in *Wool Blazer*");
    expect(decoded).toContain('Product link: https://aure.example/products/wool-blazer');
  });
});
