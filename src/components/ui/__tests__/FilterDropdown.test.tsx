import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterDropdown } from '@/components/ui/FilterDropdown';

const OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'available', label: 'Available', dotClass: 'bg-emerald-500' },
  { value: 'sold', label: 'Sold', dotClass: 'bg-zinc-400' },
];

describe('FilterDropdown', () => {
  it('opens listbox, selects an option, and closes on Escape', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <FilterDropdown
        ariaLabel="Status filter"
        value="all"
        options={OPTIONS}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Status filter' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox', { name: 'Status filter' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Available' }));
    expect(onChange).toHaveBeenCalledWith('available');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
