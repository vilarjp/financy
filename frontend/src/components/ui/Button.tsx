import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline';
  size?: 'md' | 'sm';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const variantClasses =
    variant === 'primary'
      ? 'bg-brand-base hover:bg-brand-dark text-white disabled:bg-brand-base/50 disabled:hover:bg-brand-base/50'
      : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-200 disabled:text-gray-400 disabled:hover:bg-white';

  const sizeClasses =
    size === 'sm' ? 'h-9 px-3.5 text-xs gap-1.5' : 'h-11 px-4 text-sm gap-2';

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-medium rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed ${variantClasses} ${sizeClasses} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
