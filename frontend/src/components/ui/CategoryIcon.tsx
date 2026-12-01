import {
  BaggageClaim,
  BookOpen,
  BriefcaseBusiness,
  CarFront,
  Dumbbell,
  Gift,
  HeartPulse,
  House,
  Mailbox,
  PawPrint,
  PiggyBank,
  ReceiptText,
  ShoppingBasket,
  ShoppingCart,
  Tag,
  Ticket,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { getCategoryPalette } from '@/lib/colors';

export interface CategoryIconOption {
  name: string;
  label: string;
  component: LucideIcon;
}

export const CATEGORY_ICONS: CategoryIconOption[] = [
  { name: 'briefcase-business', label: 'Trabalho', component: BriefcaseBusiness },
  { name: 'car-front', label: 'Transporte', component: CarFront },
  { name: 'heart-pulse', label: 'Saúde', component: HeartPulse },
  { name: 'piggy-bank', label: 'Investimento', component: PiggyBank },
  { name: 'shopping-cart', label: 'Mercado', component: ShoppingCart },
  { name: 'ticket', label: 'Entretenimento', component: Ticket },
  { name: 'tool-case', label: 'Utilidades', component: ShoppingBasket },
  { name: 'utensils', label: 'Alimentação', component: Utensils },
  { name: 'paw-print', label: 'Pets', component: PawPrint },
  { name: 'house', label: 'Moradia', component: House },
  { name: 'gift', label: 'Presentes', component: Gift },
  { name: 'dumbbell', label: 'Academia', component: Dumbbell },
  { name: 'book-open', label: 'Educação', component: BookOpen },
  { name: 'baggage-claim', label: 'Viagem', component: BaggageClaim },
  { name: 'mailbox', label: 'Contas', component: Mailbox },
  { name: 'receipt-text', label: 'Recibos', component: ReceiptText },
];

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICONS.map((item) => [item.name, item.component]),
);

export function getCategoryIconComponent(iconName?: string | null): LucideIcon {
  if (!iconName) return Tag;
  return CATEGORY_ICON_MAP[iconName] ?? Tag;
}

export interface CategoryIconProps {
  icon?: string | null;
  color?: string | null;
  className?: string;
}

export function CategoryIcon({ icon, color, className = '' }: CategoryIconProps) {
  const palette = getCategoryPalette(color);
  const Icon = getCategoryIconComponent(icon);

  return (
    <div
      style={{ backgroundColor: palette.light, color: palette.dark }}
      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${className}`}
    >
      <Icon className="w-[18px] h-[18px]" />
    </div>
  );
}
