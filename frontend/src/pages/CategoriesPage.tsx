import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import {
  ArrowUpDown,
  Plus,
  SquarePen,
  Tag as TagIcon,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { CategoryModal } from '@/components/modals/CategoryModal';
import {
  Button,
  CategoryIcon,
  ConfirmDeleteDialog,
  getCategoryIconComponent,
  IconButton,
  Tag,
} from '@/components/ui';
import {
  CATEGORIES_QUERY,
  CATEGORY_SUMMARY_QUERY,
  DASHBOARD_SUMMARY_QUERY,
  DELETE_CATEGORY_MUTATION,
  TRANSACTIONS_QUERY,
} from '@/graphql/operations';
import { getCategoryPalette } from '@/lib/colors';
import { formatItemCount } from '@/lib/format';
import type { Category, CategorySummary } from '@/types/graphql';

export function CategoriesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  const { data: categoriesData, loading: loadingCategories } = useQuery<{
    categories: Category[];
  }>(CATEGORIES_QUERY);

  const { data: summaryData, loading: loadingSummary } = useQuery<{
    categorySummary: CategorySummary;
  }>(CATEGORY_SUMMARY_QUERY);

  const [deleteCategory, { loading: deleting }] = useMutation(DELETE_CATEGORY_MUTATION, {
    refetchQueries: [
      CATEGORIES_QUERY,
      CATEGORY_SUMMARY_QUERY,
      DASHBOARD_SUMMARY_QUERY,
      TRANSACTIONS_QUERY,
    ],
  });

  const categories = categoriesData?.categories ?? [];
  const summary = summaryData?.categorySummary;
  const mostUsed = summary?.mostUsedCategory;
  const MostUsedIcon = getCategoryIconComponent(mostUsed?.icon);
  const mostUsedPalette = getCategoryPalette(mostUsed?.color);

  async function handleConfirmDelete() {
    if (!deletingCategory) return;
    try {
      await deleteCategory({ variables: { id: deletingCategory.id } });
      toast.success('Categoria excluída com sucesso!');
      setDeletingCategory(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao excluir categoria';
      toast.error(message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Categorias</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Organize suas transações por categorias
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingCategory(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Nova categoria
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-gray-200 bg-white p-6 flex items-start gap-4">
          <TagIcon className="w-6 h-6 text-gray-700 mt-1 shrink-0" />
          <div>
            <p className="text-[28px] leading-tight font-bold text-gray-800">
              {loadingSummary && !summary ? '—' : (summary?.totalCategories ?? 0)}
            </p>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mt-1">
              TOTAL DE CATEGORIAS
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 flex items-start gap-4">
          <ArrowUpDown className="w-6 h-6 text-cat-purple-base mt-1 shrink-0" />
          <div>
            <p className="text-[28px] leading-tight font-bold text-gray-800">
              {loadingSummary && !summary ? '—' : (summary?.totalTransactions ?? 0)}
            </p>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mt-1">
              TOTAL DE TRANSAÇÕES
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 flex items-start gap-4">
          <MostUsedIcon
            style={{ color: mostUsed ? mostUsedPalette.base : '#6B7280' }}
            className="w-6 h-6 mt-1 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[28px] leading-tight font-bold text-gray-800 truncate">
              {loadingSummary && !summary ? '—' : (mostUsed?.title ?? '—')}
            </p>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mt-1">
              CATEGORIA MAIS UTILIZADA
            </p>
          </div>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500">
          {loadingCategories
            ? 'Carregando categorias...'
            : 'Nenhuma categoria cadastrada ainda. Clique em "+ Nova categoria" para começar.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-4">
                  <CategoryIcon icon={cat.icon} color={cat.color} />

                  <div className="flex items-center gap-1.5">
                    <IconButton
                      variant="danger"
                      aria-label={`Excluir categoria ${cat.title}`}
                      onClick={() => setDeletingCategory(cat)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </IconButton>
                    <IconButton
                      aria-label={`Editar categoria ${cat.title}`}
                      onClick={() => {
                        setEditingCategory(cat);
                        setModalOpen(true);
                      }}
                    >
                      <SquarePen className="w-4 h-4" />
                    </IconButton>
                  </div>
                </div>

                <h3 className="text-base font-semibold text-gray-800 truncate">
                  {cat.title}
                </h3>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2 min-h-[32px]">
                  {cat.description || 'Sem descrição'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Tag label={cat.title} color={cat.color} />
                <span className="text-xs text-gray-500 shrink-0">
                  {formatItemCount(cat.transactionCount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <CategoryModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingCategory(null);
        }}
        category={editingCategory}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        title="Excluir categoria"
        description={`Tem certeza que deseja excluir a categoria "${deletingCategory?.title ?? ''}"? As transações vinculadas serão preservadas sem categoria.`}
        onConfirm={handleConfirmDelete}
        loading={deleting}
      />
    </div>
  );
}
