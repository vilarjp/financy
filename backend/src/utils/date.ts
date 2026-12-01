import { badInputError } from './errors';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_PREFIX_REGEX = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * Normalizes a date string.
 * YYYY-MM-DD becomes YYYY-MM-DDT12:00:00.000Z to prevent UTC-3 day-shift issues.
 * Rejects invalid calendar dates (e.g. 2026-02-30, 2025-13-01) without silent JS Date rollover.
 */
export function normalizeDate(dateStr: string): Date {
  const trimmed = dateStr.trim();
  const isoMatch = ISO_DATE_PREFIX_REGEX.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      throw badInputError('Data inválida. Verifique o dia e o mês informados.');
    }
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw badInputError('Data inválida.');
  }
  return parsed;
}

/**
 * Returns [YYYY-MM-01T00:00:00.000Z, nextMonth-01T00:00:00.000Z) in UTC.
 */
export function getMonthRange(month: number, year: number): { start: Date; end: Date } {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw badInputError('Mês inválido. Deve estar entre 1 e 12.');
  }
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw badInputError('Ano inválido.');
  }
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  return { start, end };
}
