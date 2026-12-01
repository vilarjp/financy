import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { TransactionModal } from '@/components/modals/TransactionModal';
import {
  Button,
  CategoryIcon,
  ConfirmDeleteDialog,
  IconButton,
  Input,
  PaginationButton,
  Select,
  Tag,
  TransactionTypeBadge,
} from '@/components/ui';
import {
  AVAILABLE_PERIODS_QUERY,
  CATEGORIES_QUERY,
  CATEGORY_SUMMARY_QUERY,
  DASHBOARD_SUMMARY_QUERY,
  DELETE_TRANSACTION_MUTATION,
  TRANSACTIONS_QUERY,
} from '@/graphql/operations';
import {
  formatBRLAmountOnly,
  formatPeriodLabel,
  formatShortDate,
} from '@/lib/format';
import type {
  Category,
  PaginatedTransactions,
  PeriodOption,
  Transaction,
} from '@/types/graphql';

const PAGE_SIZE = 10;

function getPaginationItems(
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const items: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 3) {
    items.push('ellipsis');
  } else if (start === 3) {
    items.push(2);
  }

  for (let p = start; p <= end; p += 1) {
    items.push(p);
  }

  if (end < totalPages - 2) {
    items.push('ellipsis');
  } else if (end === totalPages - 2) {
    items.push(totalPages - 1);
  }

  items.push(totalPages);
  return items;
}

export function TransactionsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: categoriesData } = useQuery<{ categories: Category[] }>(CATEGORIES_QUERY);
  const { data: periodsData } = useQuery<{ availablePeriods: PeriodOption[] }>(
    AVAILABLE_PERIODS_QUERY,
  );

  const [selectedMonth, selectedYear] = periodFilter
    ? periodFilter.split('-').map(Number)
    : [undefined, undefined];

  const { data, loading } = useQuery<{ transactions: PaginatedTransactions }>(
    TRANSACTIONS_QUERY,
    {
      variables: {
        filter: {
          search: debouncedSearch || undefined,
          type: typeFilter || undefined,
          categoryId: categoryFilter || undefined,
          month: selectedMonth || undefined,
          year: selectedYear || undefined,
        },
        page,
        pageSize: PAGE_SIZE,
      },
    },
  );

  const [deleteTransaction, { loading: deleting }] = useMutation(DELETE_TRANSACTION_MUTATION, {
    refetchQueries: [
      TRANSACTIONS_QUERY,
      DASHBOARD_SUMMARY_QUERY,
      CATEGORIES_QUERY,
      CATEGORY_SUMMARY_QUERY,
      AVAILABLE_PERIODS_QUERY,
    ],
  });

  const paginated = data?.transactions;
  const items = paginated?.items ?? [];
  const totalCount = paginated?.totalCount ?? 0;
  const totalPages = Math.max(1, paginated?.totalPages ?? 1);

  useEffect(() => {
    if (paginated && totalPages >= 1 && page > totalPages) {
      setPage(totalPages);
    }
  }, [paginated, totalPages, page]);

  const effectivePage = Math.min(page, totalPages);
  const startIndex =
    totalCount === 0 ? 0 : Math.min((effectivePage - 1) * PAGE_SIZE + 1, totalCount);
  const endIndex = Math.min(effectivePage * PAGE_SIZE, totalCount);
  const paginationItems = getPaginationItems(effectivePage, totalPages);

  const categories = categoriesData?.categories ?? [];
  const periods = periodsData?.availablePeriods ?? [];

  const typeOptions = [
    { value: '', label: 'Todos' },
    { value: 'INCOME', label: 'Entrada' },
    { value: 'EXPENSE', label: 'Saída' },
  ];

  const categoryOptions = [
    { value: '', label: 'Todas' },
    ...categories.map((cat) => ({ value: cat.id, label: cat.title })),
  ];

  const periodOptions = [
    { value: '', label: 'Todos' },
    ...periods.map((p) => ({
      value: `${p.month}-${p.year}`,
      label: formatPeriodLabel(p.month, p.year),
    })),
  ];

  async function handleConfirmDelete() {
    if (!deletingTx) return;
    try {
      await deleteTransaction({ variables: { id: deletingTx.id } });
      toast.success('Transação excluída com sucesso!');
      setDeletingTx(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao excluir transação';
      toast.error(message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Transações</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Gerencie todas as suas transações financeiras
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Nova transação
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Input
          label="Buscar"
          icon={Search}
          placeholder="Buscar por descrição"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <Select
          label="Tipo"
          value={typeFilter}
          onChange={(val) => {
            setTypeFilter(val);
            setPage(1);
          }}
          options={typeOptions}
        />

        <Select
          label="Categoria"
          value={categoryFilter}
          onChange={(val) => {
            setCategoryFilter(val);
            setPage(1);
          }}
          options={categoryOptions}
        />

        <Select
          label="Período"
          value={periodFilter}
          onChange={(val) => {
            setPeriodFilter(val);
            setPage(1);
          }}
          options={periodOptions}
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="py-3.5 px-6">DESCRIÇÃO</th>
                <th className="py-3.5 px-4 text-center">DATA</th>
                <th className="py-3.5 px-4 text-center">CATEGORIA</th>
                <th className="py-3.5 px-4 text-center">TIPO</th>
                <th className="py-3.5 px-4 text-right">VALOR</th>
                <th className="py-3.5 px-6 text-right">AÇÕES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-sm text-gray-500">
                    {loading
                      ? 'Carregando transações...'
                      : 'Nenhuma transação encontrada para os filtros selecionados.'}
                  </td>
                </tr>
              ) : (
                items.map((tx) => {
                  const isIncome = tx.type === 'INCOME';
                  return (
                    <tr key={tx.id} className="hover:bg-gray-100/50 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <CategoryIcon
                            icon={tx.category?.icon}
                            color={tx.category?.color}
                          />
                          <span className="text-sm font-medium text-gray-800">
                            {tx.description}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center text-sm text-gray-600 whitespace-nowrap">
                        {formatShortDate(tx.date)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Tag
                          label={tx.category?.title ?? 'Sem categoria'}
                          color={tx.category?.color}
                        />
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex justify-center">
                          <TransactionTypeBadge type={tx.type} />
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right text-sm font-semibold text-gray-800 whitespace-nowrap">
                        {isIncome ? '+' : '-'} R$ {formatBRLAmountOnly(tx.amount)}
                      </td>

                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <IconButton
                            variant="danger"
                            aria-label="Excluir transação"
                            onClick={() => setDeletingTx(tx)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </IconButton>
                          <IconButton
                            aria-label="Editar transação"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                          >
                            <SquarePen className="w-4 h-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            <span className="font-semibold text-gray-700">
              {startIndex} a {endIndex}
            </span>{' '}
            | {totalCount} {totalCount === 1 ? 'resultado' : 'resultados'}
          </p>

          <div className="flex items-center gap-1.5">
            <PaginationButton
              aria-label="Página anterior"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </PaginationButton>

            {paginationItems.map((item, idx) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="w-8 h-8 inline-flex items-center justify-center text-xs font-medium text-gray-500 select-none"
                >
                  ...
                </span>
              ) : (
                <PaginationButton
                  key={item}
                  active={item === effectivePage}
                  onClick={() => setPage(item)}
                >
                  {item}
                </PaginationButton>
              ),
            )}

            <PaginationButton
              aria-label="Próxima página"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </PaginationButton>
          </div>
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingTx(null);
        }}
        transaction={editingTx}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open) setDeletingTx(null);
        }}
        title="Excluir transação"
        description={`Tem certeza que deseja excluir a transação "${deletingTx?.description ?? ''}"? Essa ação não pode ser desfeita.`}
        onConfirm={handleConfirmDelete}
        loading={deleting}
      />
    </div>
  );
}
