import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'danger' | 'whatsapp';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingLabel?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#111827] text-white border border-[#111827] hover:bg-[#1F2937] active:scale-[0.98] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:border-[#F4F4F5] dark:hover:bg-white disabled:opacity-50',
  secondary:
    'bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F8FAFC] hover:border-[#D1D5DB] active:scale-[0.98] dark:bg-[#141418] dark:text-[#F4F4F5] dark:border-white/[0.1] dark:hover:bg-[#1C1C22] dark:hover:border-white/20 disabled:opacity-50',
  subtle:
    'bg-transparent text-[#667085] border border-transparent hover:bg-[#F8FAFC] hover:text-[#111827] dark:text-[#A1A1AA] dark:hover:bg-[#16161B] dark:hover:text-[#F4F4F5] disabled:opacity-50',
  danger:
    'bg-red-600 text-white border border-red-600 hover:bg-red-700 active:bg-red-800 disabled:opacity-50',
  whatsapp:
    'bg-[#15803D] text-white border border-[#15803D] hover:bg-[#166534] active:bg-[#14532D] disabled:opacity-50',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-[8px] gap-1.5',
  md: 'h-11 px-5 text-sm font-medium rounded-[10px] gap-2',
  lg: 'h-12 px-6 text-base font-medium rounded-[12px] gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    loadingLabel,
    disabled,
    type = 'button',
    className = '',
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,transform] duration-150 cursor-pointer disabled:cursor-not-allowed select-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      <span>{isLoading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
});
