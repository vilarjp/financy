import React from 'react';

export interface PaginationButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function PaginationButton({
  active = false,
  children,
  className = '',
  type = 'button',
  ...props
}: PaginationButtonProps) {
  const stateClasses = active
    ? 'bg-brand-base border-brand-base text-white'
    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-200 disabled:text-gray-400 disabled:hover:bg-white';

  return (
    <button
      type={type}
      className={`w-8 h-8 rounded-lg border text-xs font-medium inline-flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${stateClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
