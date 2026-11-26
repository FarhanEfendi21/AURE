import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '@/hooks/ThemeProvider';
import { useTheme } from '@/hooks/theme-context';
import { BrandLogo } from '@/components/ui/BrandLogo';

function ThemeToggleHarness() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-state">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle theme
      </button>
      <BrandLogo storeName="AURE" />
    </div>
  );
}

describe('ThemeProvider & BrandLogo', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles dark mode, updates documentElement class, and persists to localStorage', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggleHarness />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-state')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByText('AURE')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(screen.getByTestId('theme-state')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('aure-theme')).toBe('dark');
  });
});
