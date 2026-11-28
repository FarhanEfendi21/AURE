import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import { RealtimeClock } from '@/components/ui/RealtimeClock';

describe('RealtimeClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders visitor local date/time and ticks every second', () => {
    const start = new Date(2026, 10, 26, 16, 14, 5, 0);
    vi.setSystemTime(start);
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'id');

    render(
      <LanguageProvider>
        <RealtimeClock />
      </LanguageProvider>,
    );

    const group = screen.getByRole('group', { name: 'Waktu lokal Anda' });
    expect(group).toBeInTheDocument();

    const timeEl = group.querySelector('time');
    expect(timeEl).not.toBeNull();
    expect(timeEl).toHaveAttribute('dateTime', start.toISOString());
    expect(timeEl?.textContent).toContain('16:14:05');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(timeEl?.textContent).toContain('16:14:06');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(timeEl?.textContent).toContain('16:14:09');
  });

  it('adapts date and accessible label to English locale', () => {
    vi.setSystemTime(new Date(2026, 10, 26, 9, 5, 2, 0));
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');

    render(
      <LanguageProvider>
        <RealtimeClock />
      </LanguageProvider>,
    );

    const group = screen.getByRole('group', { name: 'Your local time' });
    expect(group.textContent).toContain('Nov');
    expect(group.textContent).toContain('09:05:02');
  });

  it('pauses timer while tab is hidden and syncs immediately when visible again', () => {
    vi.setSystemTime(new Date(2026, 10, 26, 10, 0, 0, 0));
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'id');

    let isHidden = false;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => isHidden,
    });

    render(
      <LanguageProvider>
        <RealtimeClock />
      </LanguageProvider>,
    );

    const group = screen.getByRole('group', { name: 'Waktu lokal Anda' });
    expect(group.textContent).toContain('10:00:00');

    isHidden = true;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(group.textContent).toContain('10:00:00');

    isHidden = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(group.textContent).toContain('10:00:05');
  });
});
