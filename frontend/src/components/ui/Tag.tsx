import { getCategoryPalette } from '@/lib/colors';

export interface TagProps {
  label: string;
  color?: string | null;
  className?: string;
}

export function Tag({ label, color, className = '' }: TagProps) {
  const palette = getCategoryPalette(color);
  return (
    <span
      style={{ backgroundColor: palette.light, color: palette.dark }}
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${className}`}
    >
      {label}
    </span>
  );
}
