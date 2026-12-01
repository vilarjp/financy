import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: LucideIcon;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
}

export function Select({
  label,
  value,
  onChange,
  options,
  placeholder = 'Selecione',
  icon: Icon,
  error,
  helperText,
  disabled = false,
  className = '',
}: SelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const hasError = Boolean(error);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const labelColor = disabled
    ? 'text-gray-400'
    : hasError
      ? 'text-danger'
      : open
        ? 'text-brand-base'
        : 'text-gray-700';

  const iconColor = disabled
    ? 'text-gray-400'
    : hasError
      ? 'text-danger'
      : open
        ? 'text-brand-base'
        : selectedOption
          ? 'text-gray-700'
          : 'text-gray-400';

  const borderColor = hasError
    ? 'border-danger'
    : open
      ? 'border-brand-base'
      : 'border-gray-300';

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label htmlFor={id} className={`text-sm font-medium transition-colors ${labelColor}`}>
          {label}
        </label>
      )}

      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center justify-between gap-2 h-11 px-3 rounded-lg border bg-white text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${borderColor}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && <Icon className={`w-4 h-4 shrink-0 transition-colors ${iconColor}`} />}
          <span
            className={`text-sm truncate ${
              selectedOption
                ? disabled
                  ? 'text-gray-400'
                  : 'text-gray-800'
                : 'text-gray-400'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-gray-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-lg border border-gray-200 bg-white shadow-lg py-1.5 max-h-60 overflow-y-auto">
          {options.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-400">Nenhuma opção disponível</div>
          ) : (
            options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-left transition-colors hover:bg-gray-100 cursor-pointer ${
                    isSelected ? 'text-gray-800 font-medium' : 'text-gray-700'
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-success shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}

      {(error || helperText) && (
        <p className={`text-xs ${hasError ? 'text-danger' : 'text-gray-500'}`}>
          {error ?? helperText}
        </p>
      )}
    </div>
  );
}
