import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CircularGallery } from '@/components/ui/CircularGallery';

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
});
