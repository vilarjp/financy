import { z } from 'zod';
import type { Category, Prisma, Transaction } from '@prisma/client';
import type { GraphQLContext } from '../context';
import { requireAuth } from '../../utils/auth';
import { getMonthRange, normalizeDate } from '../../utils/date';
import { badInputError, notFoundError, parseWithZod } from '../../utils/errors';
import { fromCents, toCents } from '../../utils/money';
import { normalizeSearchText } from '../../utils/search';
import { attachCategoryStats, type CategoryWithStats } from './categories';

type TransactionWithCategory = Transaction & {
  category?: Category | null;
};

const transactionTypeEnum = z.enum(['INCOME', 'EXPENSE'], {
  errorMap: () => ({ message: 'Tipo de transação inválido. Use INCOME ou EXPENSE.' }),
});

const createTransactionSchema = z.object({
  description: z.string().trim().min(1, 'A descrição da transação é obrigatória.'),
  type: transactionTypeEnum,
  amount: z.number().finite('Valor inválido.').positive('O valor deve ser maior que zero.'),
  date: z.string().trim().min(1, 'A data da transação é obrigatória.'),
  categoryId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

const updateTransactionSchema = z.object({
  description: z.string().trim().min(1, 'A descrição da transação não pode ser vazia.').optional(),
  type: transactionTypeEnum.optional(),
  amount: z.number().finite('Valor inválido.').positive('O valor deve ser maior que zero.').optional(),
  date: z.string().trim().min(1, 'A data da transação não pode ser vazia.').optional(),
  categoryId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
});

const filterSchema = z
  .object({
    search: z.string().optional().nullable(),
    type: transactionTypeEnum.optional().nullable(),
    categoryId: z.string().optional().nullable(),
    month: z.number().int().min(1).max(12).optional().nullable(),
    year: z.number().int().min(1900).max(2100).optional().nullable(),
  })
  .optional()
  .nullable();

async function ensureOwnedCategory(
  ctx: GraphQLContext,
  userId: string,
  categoryId: string | null | undefined,
): Promise<void> {
  if (!categoryId) return;
  const category = await ctx.prisma.category.findFirst({
    where: { id: categoryId, userId },
  });
  if (!category) {
    throw notFoundError('Categoria não encontrada.');
  }
}

export const transactionResolvers = {
  Query: {
    transactions: async (
      _parent: unknown,
      args: { filter?: unknown; page?: number | null; pageSize?: number | null },
      ctx: GraphQLContext,
    ): Promise<{
      items: TransactionWithCategory[];
      totalCount: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }> => {
      const userId = requireAuth(ctx);
      const filter = parseWithZod(filterSchema, args.filter);

      const page = args.page ?? 1;
      const pageSize = args.pageSize ?? 10;
      if (!Number.isInteger(page) || page < 1) {
        throw badInputError('Página inválida. Deve ser maior ou igual a 1.');
      }
      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
        throw badInputError('Tamanho da página inválido. Deve estar entre 1 e 100.');
      }

      const where: Prisma.TransactionWhereInput = { userId };

      if (filter?.type) {
        where.type = filter.type;
      }
      if (filter?.categoryId) {
        where.categoryId = filter.categoryId;
      }
      if (filter?.month != null || filter?.year != null) {
        const targetYear = filter.year ?? new Date().getUTCFullYear();
        if (filter.month != null) {
          const { start, end } = getMonthRange(filter.month, targetYear);
          where.date = { gte: start, lt: end };
        } else {
          where.date = {
            gte: new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0)),
            lt: new Date(Date.UTC(targetYear + 1, 0, 1, 0, 0, 0, 0)),
          };
        }
      }

      const searchTerm = filter?.search ? normalizeSearchText(filter.search) : '';

      if (searchTerm.length > 0) {
        // SQLite LIKE does not fold Portuguese accents, so we filter normalized text in memory.
        const allMatching = await ctx.prisma.transaction.findMany({
          where,
          include: { category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        });

        const filtered = allMatching.filter((tx) =>
          normalizeSearchText(tx.description).includes(searchTerm),
        );
        const totalCount = filtered.length;
        const totalPages = Math.ceil(totalCount / pageSize);
        const offset = (page - 1) * pageSize;
        const items = filtered.slice(offset, offset + pageSize);

        return { items, totalCount, page, pageSize, totalPages };
      }

      const [totalCount, items] = await Promise.all([
        ctx.prisma.transaction.count({ where }),
        ctx.prisma.transaction.findMany({
          where,
          include: { category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      return {
        items,
        totalCount,
        page,
        pageSize,
        totalPages: Math.ceil(totalCount / pageSize),
      };
    },

    transaction: async (
      _parent: unknown,
      args: { id: string },
      ctx: GraphQLContext,
    ): Promise<TransactionWithCategory> => {
      const userId = requireAuth(ctx);
      const tx = await ctx.prisma.transaction.findFirst({
        where: { id: args.id, userId },
        include: { category: true },
      });
      if (!tx) {
        throw notFoundError('Transação não encontrada.');
      }
      return tx;
    },

    availablePeriods: async (
      _parent: unknown,
      _args: unknown,
      ctx: GraphQLContext,
    ): Promise<Array<{ month: number; year: number }>> => {
      const userId = requireAuth(ctx);
      const rows = await ctx.prisma.transaction.findMany({
        where: { userId },
        select: { date: true },
        orderBy: { date: 'desc' },
      });

      const seen = new Set<string>();
      const periods: Array<{ month: number; year: number }> = [];

      for (const row of rows) {
        const year = row.date.getUTCFullYear();
        const month = row.date.getUTCMonth() + 1;
        const key = `${year}-${month}`;
        if (!seen.has(key)) {
          seen.add(key);
          periods.push({ month, year });
        }
      }

      return periods;
    },

    dashboardSummary: async (
      _parent: unknown,
      args: { month?: number | null; year?: number | null },
      ctx: GraphQLContext,
    ): Promise<{
      totalBalance: number;
      monthlyIncome: number;
      monthlyExpense: number;
      recentTransactions: TransactionWithCategory[];
      topCategories: CategoryWithStats[];
    }> => {
      const userId = requireAuth(ctx);
      const now = new Date();
      const targetMonth = args.month ?? now.getUTCMonth() + 1;
      const targetYear = args.year ?? now.getUTCFullYear();
      const { start, end } = getMonthRange(targetMonth, targetYear);

      const [allGrouped, monthlyGrouped, recentTransactions, categories] = await Promise.all([
        ctx.prisma.transaction.groupBy({
          by: ['type'],
          where: { userId },
          _sum: { amountInCents: true },
        }),
        ctx.prisma.transaction.groupBy({
          by: ['type'],
          where: { userId, date: { gte: start, lt: end } },
          _sum: { amountInCents: true },
        }),
        ctx.prisma.transaction.findMany({
          where: { userId },
          include: { category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 5,
        }),
        ctx.prisma.category.findMany({ where: { userId } }),
      ]);

      let totalIncomeCents = 0;
      let totalExpenseCents = 0;
      for (const row of allGrouped) {
        if (row.type === 'INCOME') totalIncomeCents = row._sum.amountInCents ?? 0;
        if (row.type === 'EXPENSE') totalExpenseCents = row._sum.amountInCents ?? 0;
      }

      let monthlyIncomeCents = 0;
      let monthlyExpenseCents = 0;
      for (const row of monthlyGrouped) {
        if (row.type === 'INCOME') monthlyIncomeCents = row._sum.amountInCents ?? 0;
        if (row.type === 'EXPENSE') monthlyExpenseCents = row._sum.amountInCents ?? 0;
      }

      const categoriesWithStats = await attachCategoryStats(ctx.prisma, userId, categories);
      const topCategories = categoriesWithStats
        .sort((a, b) => {
          const amountDiff = (b._stats?.totalAmount ?? 0) - (a._stats?.totalAmount ?? 0);
          if (amountDiff !== 0) return amountDiff;
          return (b._stats?.transactionCount ?? 0) - (a._stats?.transactionCount ?? 0);
        })
        .slice(0, 5);

      return {
        totalBalance: fromCents(totalIncomeCents - totalExpenseCents),
        monthlyIncome: fromCents(monthlyIncomeCents),
        monthlyExpense: fromCents(monthlyExpenseCents),
        recentTransactions,
        topCategories,
      };
    },
  },

  Mutation: {
    createTransaction: async (
      _parent: unknown,
      args: { input: unknown },
      ctx: GraphQLContext,
    ): Promise<TransactionWithCategory> => {
      const userId = requireAuth(ctx);
      const data = parseWithZod(createTransactionSchema, args.input);

      await ensureOwnedCategory(ctx, userId, data.categoryId);

      const date = normalizeDate(data.date);
      const amountInCents = toCents(data.amount);

      return ctx.prisma.transaction.create({
        data: {
          description: data.description,
          type: data.type,
          amountInCents,
          date,
          categoryId: data.categoryId,
          userId,
        },
        include: { category: true },
      });
    },

    updateTransaction: async (
      _parent: unknown,
      args: { id: string; input: unknown },
      ctx: GraphQLContext,
    ): Promise<TransactionWithCategory> => {
      const userId = requireAuth(ctx);
      const data = parseWithZod(updateTransactionSchema, args.input);

      const existing = await ctx.prisma.transaction.findFirst({
        where: { id: args.id, userId },
      });
      if (!existing) {
        throw notFoundError('Transação não encontrada.');
      }

      if (data.categoryId !== undefined) {
        await ensureOwnedCategory(ctx, userId, data.categoryId);
      }

      return ctx.prisma.transaction.update({
        where: { id: existing.id },
        data: {
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.type !== undefined ? { type: data.type } : {}),
          ...(data.amount !== undefined ? { amountInCents: toCents(data.amount) } : {}),
          ...(data.date !== undefined ? { date: normalizeDate(data.date) } : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        },
        include: { category: true },
      });
    },

    deleteTransaction: async (
      _parent: unknown,
      args: { id: string },
      ctx: GraphQLContext,
    ): Promise<boolean> => {
      const userId = requireAuth(ctx);
      const existing = await ctx.prisma.transaction.findFirst({
        where: { id: args.id, userId },
      });
      if (!existing) {
        throw notFoundError('Transação não encontrada.');
      }

      await ctx.prisma.transaction.delete({ where: { id: existing.id } });
      return true;
    },
  },

  Transaction: {
    amount: (parent: Transaction): number => fromCents(parent.amountInCents),
    date: (parent: Transaction): string => parent.date.toISOString(),
    category: async (
      parent: TransactionWithCategory,
      _args: unknown,
      ctx: GraphQLContext,
    ): Promise<Category | null> => {
      if (parent.category !== undefined) {
        return parent.category;
      }
      if (!parent.categoryId) {
        return null;
      }
      return ctx.prisma.category.findFirst({
        where: { id: parent.categoryId, userId: parent.userId },
      });
    },
    createdAt: (parent: Transaction): string => parent.createdAt.toISOString(),
    updatedAt: (parent: Transaction): string => parent.updatedAt.toISOString(),
  },
};
