export type CategoryColorKey =
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'red'
  | 'orange'
  | 'yellow';

export interface CategoryColorToken {
  key: CategoryColorKey;
  label: string;
  dark: string;
  base: string;
  light: string;
}

export const CATEGORY_COLORS: CategoryColorToken[] = [
  { key: 'green', label: 'Verde', dark: '#15803D', base: '#16A34A', light: '#E0FAE9' },
  { key: 'blue', label: 'Azul', dark: '#1D4ED8', base: '#2563EB', light: '#DBEAFE' },
  { key: 'purple', label: 'Roxo', dark: '#7E22CE', base: '#9333EA', light: '#F3E8FF' },
  { key: 'pink', label: 'Rosa', dark: '#BE185D', base: '#DB2777', light: '#FCE7F3' },
  { key: 'red', label: 'Vermelho', dark: '#B91C1C', base: '#DC2626', light: '#FEE2E2' },
  { key: 'orange', label: 'Laranja', dark: '#C2410C', base: '#EA580C', light: '#FFEDD5' },
  { key: 'yellow', label: 'Amarelo', dark: '#A16207', base: '#CA8A04', light: '#F7F3CA' },
];

export const CATEGORY_COLOR_MAP: Record<string, { dark: string; base: string; light: string }> = {
  green: { dark: '#15803D', base: '#16A34A', light: '#E0FAE9' },
  blue: { dark: '#1D4ED8', base: '#2563EB', light: '#DBEAFE' },
  purple: { dark: '#7E22CE', base: '#9333EA', light: '#F3E8FF' },
  pink: { dark: '#BE185D', base: '#DB2777', light: '#FCE7F3' },
  red: { dark: '#B91C1C', base: '#DC2626', light: '#FEE2E2' },
  orange: { dark: '#C2410C', base: '#EA580C', light: '#FFEDD5' },
  yellow: { dark: '#A16207', base: '#CA8A04', light: '#F7F3CA' },
  gray: { dark: '#374151', base: '#6B7280', light: '#E5E7EB' },
};

export function getCategoryPalette(color?: string | null) {
  if (!color) return CATEGORY_COLOR_MAP.gray;
  return CATEGORY_COLOR_MAP[color] ?? CATEGORY_COLOR_MAP.gray;
}
