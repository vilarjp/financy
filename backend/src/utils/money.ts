import { badInputError } from './errors';

const MAX_AMOUNT_IN_CENTS = 2_000_000_000;

export function toCents(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw badInputError('O valor deve ser um número positivo maior que zero.');
  }
  const cents = Math.round(amount * 100);
  if (cents <= 0) {
    throw badInputError('O valor deve ser maior que zero.');
  }
  if (cents > MAX_AMOUNT_IN_CENTS) {
    throw badInputError('O valor excede o limite máximo permitido (R$ 20.000.000,00).');
  }
  return cents;
}

export function fromCents(amountInCents: number): number {
  return amountInCents / 100;
}
