import React from 'react';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'danger';
}

export function IconButton({
  variant = 'default',
  children,
  className = '',
  type = 'button',
  ...props
}: IconButtonProps) {
  const colorClasses =
    variant === 'danger'
      ? 'text-danger disabled:text-danger/40'
      : 'text-gray-700 disabled:text-gray-400';

  return (
    <button
      type={type}
      className={`w-8 h-8 rounded-lg border border-gray-300 bg-white hover:bg-gray-200 inline-flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-white ${colorClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
