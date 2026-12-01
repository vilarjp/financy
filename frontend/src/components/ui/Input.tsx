import React, { forwardRef, useId, useState } from 'react';
import { Eye, EyeClosed, type LucideIcon } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  icon?: LucideIcon;
  prefixText?: string;
  isPassword?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      icon: Icon,
      prefixText,
      isPassword = false,
      disabled,
      className = '',
      type,
      value,
      defaultValue,
      onFocus,
      onBlur,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [focused, setFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const hasError = Boolean(error);
    const hasValue =
      value !== undefined
        ? String(value).length > 0
        : defaultValue !== undefined
          ? String(defaultValue).length > 0
          : false;

    const labelColor = disabled
      ? 'text-gray-400'
      : hasError
        ? 'text-danger'
        : focused
          ? 'text-brand-base'
          : 'text-gray-700';

    const iconColor = disabled
      ? 'text-gray-400'
      : hasError
        ? 'text-danger'
        : focused
          ? 'text-brand-base'
          : hasValue
            ? 'text-gray-700'
            : 'text-gray-400';

    const borderColor = hasError
      ? 'border-danger'
      : focused
        ? 'border-brand-base'
        : 'border-gray-300';

    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={`text-sm font-medium transition-colors ${labelColor}`}
          >
            {label}
          </label>
        )}

        <div
          className={`flex items-center gap-2.5 h-11 px-3 rounded-lg border bg-white transition-colors ${borderColor} ${
            disabled ? 'bg-white cursor-not-allowed' : ''
          }`}
        >
          {Icon && <Icon className={`w-4 h-4 shrink-0 transition-colors ${iconColor}`} />}
          {prefixText && (
            <span
              className={`text-sm font-medium shrink-0 select-none ${
                disabled ? 'text-gray-400' : 'text-gray-800'
              }`}
            >
              {prefixText}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            disabled={disabled}
            value={value}
            defaultValue={defaultValue}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            className={`w-full bg-transparent text-sm outline-none placeholder:text-gray-400 ${
              disabled ? 'text-gray-400 cursor-not-allowed' : 'text-gray-800'
            } ${className}`}
            {...props}
          />

          {isPassword && (
            <button
              type="button"
              tabIndex={-1}
              disabled={disabled}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              className="text-gray-600 hover:text-gray-800 transition-colors shrink-0 disabled:text-gray-400 cursor-pointer"
            >
              {showPassword ? (
                <Eye className="w-4 h-4" />
              ) : (
                <EyeClosed className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {(error || helperText) && (
          <p className={`text-xs ${hasError ? 'text-danger' : 'text-gray-500'}`}>
            {error ?? helperText}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
