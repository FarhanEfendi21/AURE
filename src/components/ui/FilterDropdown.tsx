import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface FilterDropdownOption {
  value: string;
  label: string;
  dotClass?: string;
}

interface FilterDropdownProps {
  value: string;
  options: FilterDropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  icon?: ReactNode;
  active?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export function FilterDropdown({
  value,
  options,
  onChange,
  ariaLabel,
  icon,
  active = false,
  align = 'left',
  className = '',
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );
  const selected = options[selectedIndex] ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) setHighlightedIndex(selectedIndex);
      return next;
    });
  };

  const selectOption = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (options.length === 0) return;

    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setOpen(true);
        setHighlightedIndex(selectedIndex);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setHighlightedIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setHighlightedIndex(options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const target = options[highlightedIndex >= 0 ? highlightedIndex : selectedIndex];
      if (target) selectOption(target.value);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`inline-flex h-10 w-full items-center justify-between gap-2.5 rounded-[10px] border px-3.5 text-xs sm:text-[13px] font-medium transition-[border-color,background-color,color,box-shadow] duration-150 cursor-pointer ${
          active || open
            ? 'border-[#18181B] bg-white text-[#18181B] shadow-[0_1px_3px_rgba(24,24,27,0.06)] dark:border-white/30 dark:bg-[#1A1A21] dark:text-[#F4F4F5] dark:shadow-none'
            : 'border-[#EAE8E3] bg-white text-[#3F3F46] hover:border-[#D4D1C9] hover:text-[#18181B] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#D4D4D8] dark:hover:border-white/20 dark:hover:text-[#F4F4F5]'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {selected?.dotClass ? (
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClass}`}
            />
          ) : icon ? (
            <span className="shrink-0 text-[#71717A] dark:text-[#A1A1AA]" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span className="truncate">{selected?.label ?? ariaLabel}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#71717A] transition-transform duration-150 dark:text-[#A1A1AA] ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute z-30 mt-1.5 min-w-[185px] max-h-64 overflow-y-auto rounded-[12px] border border-[#EAE8E3] bg-white p-1.5 shadow-[0_12px_32px_rgba(24,24,27,0.09)] dark:border-white/[0.1] dark:bg-[#16161B] dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => selectOption(opt.value)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#F5F3EF] font-medium text-[#18181B] dark:bg-white/[0.08] dark:text-[#F4F4F5]'
                      : isHighlighted
                        ? 'bg-[#FAF9F7] text-[#18181B] dark:bg-white/[0.05] dark:text-[#F4F4F5]'
                        : 'text-[#52525B] hover:bg-[#FAF9F7] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-white/[0.05] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {opt.dotClass && (
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`}
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[#18181B] dark:text-[#F4F4F5]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
