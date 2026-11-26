import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

interface FieldWrapperProps {
  id: string;
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  children: ReactNode;
}

export function FieldWrapper({
  id,
  label,
  required,
  helperText,
  error,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#111827] dark:text-[#F4F4F5]"
      >
        {label}
        {required && (
          <span className="ml-1 text-red-600 dark:text-red-400" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-[#667085] dark:text-[#A1A1AA]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

const baseFieldClass =
  'w-full rounded-[10px] border bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#98A2B3] transition-colors duration-150 disabled:bg-[#F8FAFC] disabled:text-[#667085] disabled:cursor-not-allowed dark:bg-[#141418] dark:text-[#F4F4F5] dark:placeholder:text-[#71717A] dark:disabled:bg-[#18181D] dark:disabled:text-[#71717A]';

function getStateClass(hasError: boolean): string {
  return hasError
    ? 'border-red-500 focus:border-red-600 dark:border-red-500/80'
    : 'border-[#E5E7EB] hover:border-[#D1D5DB] focus:border-[#111827] dark:border-white/[0.1] dark:hover:border-white/20 dark:focus:border-[#F4F4F5]';
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { hasError = false, className = '', ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={hasError || undefined}
      className={`h-11 ${baseFieldClass} ${getStateClass(hasError)} ${className}`}
      {...props}
    />
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { hasError = false, className = '', rows = 4, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={`py-2.5 ${baseFieldClass} ${getStateClass(hasError)} ${className}`}
      {...props}
    />
  );
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { hasError = false, className = '', children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={`h-11 ${baseFieldClass} ${getStateClass(hasError)} ${className}`}
      {...props}
    >
      {children}
    </select>
  );
});
