export type TransactionType = 'INCOME' | 'EXPENSE';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  title: string;
  description?: string | null;
  icon: string;
  color: string;
  transactionCount: number;
  totalAmount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Transaction {
  id: string;
  description: string;
  type: TransactionType;
  amount: number;
  date: string;
  categoryId?: string | null;
  category?: {
    id: string;
    title: string;
    icon: string;
    color: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginatedTransactions {
  items: Transaction[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PeriodOption {
  month: number;
  year: number;
}

export interface DashboardSummary {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  recentTransactions: Transaction[];
  topCategories: Category[];
}

export interface CategorySummary {
  totalCategories: number;
  totalTransactions: number;
  mostUsedCategory?: Category | null;
}
