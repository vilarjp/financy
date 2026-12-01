import { useState } from 'react';
import { useQuery } from '@apollo/client';
import {
  ChevronRight,
  CircleArrowDown,
  CircleArrowUp,
  Plus,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TransactionModal } from '@/components/modals/TransactionModal';
import { CategoryIcon, Tag } from '@/components/ui';
import { DASHBOARD_SUMMARY_QUERY } from '@/graphql/operations';
import {
  formatBRL,
  formatBRLAmountOnly,
  formatItemCount,
  formatShortDate,
} from '@/lib/format';
import type { DashboardSummary } from '@/types/graphql';

export function DashboardPage() {
  const [modalOpen, setModalOpen] = useState(false);

  const { data, loading } = useQuery<{ dashboardSummary: DashboardSummary }>(
    DASHBOARD_SUMMARY_QUERY,
  );

  const summary = data?.dashboardSummary;
  const recentTransactions = summary?.recentTransactions ?? [];
  const topCategories = summary?.topCategories ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
            <Wallet className="w-4 h-4 text-cat-purple-base" />
            SALDO TOTAL
          </div>
          <p className="text-[28px] leading-tight font-bold text-gray-800 mt-3">
            {loading && !summary ? '—' : formatBRL(summary?.totalBalance ?? 0)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
            <CircleArrowUp className="w-4 h-4 text-cat-green-base" />
            RECEITAS DO MÊS
          </div>
          <p className="text-[28px] leading-tight font-bold text-gray-800 mt-3">
            {loading && !summary ? '—' : formatBRL(summary?.monthlyIncome ?? 0)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
            <CircleArrowDown className="w-4 h-4 text-cat-red-base" />
            DESPESAS DO MÊS
          </div>
          <p className="text-[28px] leading-tight font-bold text-gray-800 mt-3">
            {loading && !summary ? '—' : formatBRL(summary?.monthlyExpense ?? 0)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-xl border border-gray-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xs font-medium uppercase tracking-wider text-gray-500">
              TRANSAÇÕES RECENTES
            </h2>
            <Link
              to="/transacoes"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-base hover:underline"
            >
              Ver todas
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              {loading ? 'Carregando transações...' : 'Nenhuma transação registrada ainda.'}
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {recentTransactions.slice(0, 5).map((tx) => {
                const isIncome = tx.type === 'INCOME';
                return (
                  <div
                    key={tx.id}
                    className="px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {tx.description}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {formatShortDate(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center justify-center shrink-0">
                      <Tag
                        label={tx.category?.title ?? 'Sem categoria'}
                        color={tx.category?.color}
                      />
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 min-w-[130px] justify-end">
                      <span className="text-sm font-semibold text-gray-800">
                        {isIncome ? '+' : '-'} R$ {formatBRLAmountOnly(tx.amount)}
                      </span>
                      {isIncome ? (
                        <CircleArrowUp className="w-4 h-4 text-cat-green-base shrink-0" />
                      ) : (
                        <CircleArrowDown className="w-4 h-4 text-cat-red-base shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-base hover:text-brand-dark transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nova transação
            </button>
          </div>
        </section>

        <section className="lg:col-span-4 rounded-xl border border-gray-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xs font-medium uppercase tracking-wider text-gray-500">
              CATEGORIAS
            </h2>
            <Link
              to="/categorias"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-base hover:underline"
            >
              Gerenciar
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {topCategories.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              {loading ? 'Carregando categorias...' : 'Nenhuma categoria cadastrada.'}
            </div>
          ) : (
            <div className="px-6 py-4 flex flex-col gap-4">
              {topCategories.slice(0, 5).map((cat) => (
                <div key={cat.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Tag label={cat.title} color={cat.color} />
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs text-gray-500">
                      {formatItemCount(cat.transactionCount)}
                    </span>
                    <span className="text-sm font-semibold text-gray-800 min-w-[84px] text-right">
                      {formatBRL(cat.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <TransactionModal open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  );
}
