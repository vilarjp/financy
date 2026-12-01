import { CircleArrowDown, CircleArrowUp } from 'lucide-react';

export interface TransactionTypeBadgeProps {
  type: 'INCOME' | 'EXPENSE';
}

export function TransactionTypeBadge({ type }: TransactionTypeBadgeProps) {
  if (type === 'INCOME') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D]">
        <CircleArrowUp className="w-4 h-4 text-[#16A34A] shrink-0" />
        Entrada
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C]">
      <CircleArrowDown className="w-4 h-4 text-[#DC2626] shrink-0" />
      Saída
    </span>
  );
}
