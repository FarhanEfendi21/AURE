import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CircularGallery } from '@/components/ui/CircularGallery';
import { CircularGallerySkeleton } from '@/components/ui/Skeleton';

describe('CircularGallery', () => {
  it('renders accessible carousel controls, disables placeholder items, and wires open-card action CTA', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();

    render(
      <CircularGallery
        items={[
          {
            image: 'https://example.com/a.jpg',
            text: 'Flannel',
            description: 'Rp50.000 · Good',
            actionLabel: 'View details',
            onActionClick: onAction,
          },
          {
            image: 'https://example.com/placeholder.svg',
            alt: 'AURE Coming Soon 1',
            disabled: true,
          },
        ]}
        textColor="#18181B"
        aria-label="New arrivals"
      />,
    );

    expect(screen.getByRole('region', { name: 'New arrivals' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Flannel, 1 of 2' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'AURE Coming Soon 1, 2 of 2' })).toBeDisabled();

    const cta = screen.getByRole('button', { name: 'View details', hidden: true });
    await user.click(cta);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders fallback content cleanly when WebGL2 is unavailable', () => {
    render(
      <CircularGallery
        items={[{ image: 'https://example.com/a.jpg', text: 'Flannel' }]}
        fallback={<div data-testid="gallery-fallback">Grid Fallback</div>}
      />,
    );

    expect(screen.getByTestId('gallery-fallback')).toHaveTextContent('Grid Fallback');
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('exposes accessible pause/resume toggle when autoScroll is enabled', async () => {
    const user = userEvent.setup();

    render(
      <CircularGallery
        items={[
          { image: 'https://example.com/a.jpg', text: 'Item A' },
          { image: 'https://example.com/b.jpg', text: 'Item B' },
        ]}
        autoScroll={0.35}
        pauseLabel="Jeda putar otomatis galeri"
        playLabel="Lanjutkan putar otomatis galeri"
      />,
    );

    const toggle = screen.getByRole('button', { name: 'Jeda putar otomatis galeri' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);
    expect(
      screen.getByRole('button', { name: 'Lanjutkan putar otomatis galeri' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders height-matched CircularGallerySkeleton status region', () => {
    render(<CircularGallerySkeleton />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('scopes CircularGallery.css inside @layer components so Tailwind v4 height utilities are not overridden', () => {
    const css = readFileSync(resolve(__dirname, '../CircularGallery.css'), 'utf8');
    expect(css.trimStart().startsWith('@layer components')).toBe(true);
  });
});
