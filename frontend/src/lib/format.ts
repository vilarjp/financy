const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number): string {
  return brlFormatter.format(value);
}

export function formatBRLAmountOnly(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
}

export function formatShortDate(dateValue: string): string {
  if (!dateValue) return '';
  const datePart = dateValue.slice(0, 10);
  const [year, month, day] = datePart.split('-');
  if (!year || !month || !day) {
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return dateValue;
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const y = String(parsed.getUTCFullYear()).slice(-2);
    return `${d}/${m}/${y}`;
  }
  return `${day}/${month}/${year.slice(-2)}`;
}

export function toInputDate(dateValue?: string | null): string {
  if (!dateValue) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return dateValue.slice(0, 10);
}

export function formatItemCount(count: number): string {
  return count === 1 ? '1 item' : `${count} itens`;
}

export function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function formatPeriodLabel(month: number, year: number): string {
  const monthName = MONTH_NAMES[month - 1] ?? String(month);
  return `${monthName} / ${year}`;
}

export function formatCurrencyInputFromDigits(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  const cents = Number(clean || '0');
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function parseCurrencyInputToFloat(formatted: string): number {
  const clean = formatted.replace(/\D/g, '');
  if (!clean) return 0;
  return Number(clean) / 100;
}
