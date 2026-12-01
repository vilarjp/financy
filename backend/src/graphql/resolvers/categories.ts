import { z } from 'zod';
import type { Category, PrismaClient } from '@prisma/client';
import type { GraphQLContext } from '../context';
import { requireAuth } from '../../utils/auth';
import { notFoundError, parseWithZod } from '../../utils/errors';
import { fromCents } from '../../utils/money';

export type CategoryWithStats = Category & {
  _stats?: {
    transactionCount: number;
    totalAmount: number;
  };
};

const createCategorySchema = z.object({
  title: z.string().trim().min(1, 'O título da categoria é obrigatório.'),
  description: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  icon: z.string().trim().min(1, 'O ícone da categoria é obrigatório.'),
  color: z.string().trim().min(1, 'A cor da categoria é obrigatória.'),
});

const updateCategorySchema = z.object({
  title: z.string().trim().min(1, 'O título da categoria não pode ser vazio.').optional(),
  description: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  icon: z.string().trim().min(1, 'O ícone da categoria não pode ser vazio.').optional(),
  color: z.string().trim().min(1, 'A cor da categoria não pode ser vazia.').optional(),
});

export async function attachCategoryStats(
  prisma: PrismaClient,
  userId: string,
  categories: Category[],
): Promise<CategoryWithStats[]> {
  if (categories.length === 0) return [];

  const grouped = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: {
      userId,
      categoryId: { in: categories.map((c) => c.id) },
    },
    _count: { _all: true },
    _sum: { amountInCents: true },
  });

  const statsMap = new Map<string, { transactionCount: number; totalAmount: number }>();
  for (const row of grouped) {
    if (row.categoryId) {
      statsMap.set(row.categoryId, {
        transactionCount: row._count._all,
        totalAmount: fromCents(row._sum.amountInCents ?? 0),
      });
    }
  }

  return categories.map((cat) => ({
    ...cat,
    _stats: statsMap.get(cat.id) ?? { transactionCount: 0, totalAmount: 0 },
  }));
}

export const categoryResolvers = {
  Query: {
    categories: async (
      _parent: unknown,
      _args: unknown,
      ctx: GraphQLContext,
    ): Promise<CategoryWithStats[]> => {
      const userId = requireAuth(ctx);
      const categories = await ctx.prisma.category.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      return attachCategoryStats(ctx.prisma, userId, categories);
    },

    category: async (
      _parent: unknown,
      args: { id: string },
      ctx: GraphQLContext,
    ): Promise<CategoryWithStats> => {
      const userId = requireAuth(ctx);
      const category = await ctx.prisma.category.findFirst({
        where: { id: args.id, userId },
      });
      if (!category) {
        throw notFoundError('Categoria não encontrada.');
      }
      const [withStats] = await attachCategoryStats(ctx.prisma, userId, [category]);
      return withStats;
    },

    categorySummary: async (
      _parent: unknown,
      _args: unknown,
      ctx: GraphQLContext,
    ): Promise<{
      totalCategories: number;
      totalTransactions: number;
      mostUsedCategory: CategoryWithStats | null;
    }> => {
      const userId = requireAuth(ctx);
      const [categories, totalTransactions] = await Promise.all([
        ctx.prisma.category.findMany({ where: { userId } }),
        ctx.prisma.transaction.count({ where: { userId } }),
      ]);

      const withStats = await attachCategoryStats(ctx.prisma, userId, categories);
      let mostUsedCategory: CategoryWithStats | null = null;

      for (const cat of withStats) {
        const count = cat._stats?.transactionCount ?? 0;
        if (count === 0) continue;
        if (
          !mostUsedCategory ||
          count > (mostUsedCategory._stats?.transactionCount ?? 0) ||
          (count === (mostUsedCategory._stats?.transactionCount ?? 0) &&
            (cat._stats?.totalAmount ?? 0) > (mostUsedCategory._stats?.totalAmount ?? 0))
        ) {
          mostUsedCategory = cat;
        }
      }

      return {
        totalCategories: categories.length,
        totalTransactions,
        mostUsedCategory,
      };
    },
  },

  Mutation: {
    createCategory: async (
      _parent: unknown,
      args: { input: unknown },
      ctx: GraphQLContext,
    ): Promise<CategoryWithStats> => {
      const userId = requireAuth(ctx);
      const data = parseWithZod(createCategorySchema, args.input);

      const category = await ctx.prisma.category.create({
        data: {
          title: data.title,
          description: data.description,
          icon: data.icon,
          color: data.color,
          userId,
        },
      });

      return {
        ...category,
        _stats: { transactionCount: 0, totalAmount: 0 },
      };
    },

    updateCategory: async (
      _parent: unknown,
      args: { id: string; input: unknown },
      ctx: GraphQLContext,
    ): Promise<CategoryWithStats> => {
      const userId = requireAuth(ctx);
      const data = parseWithZod(updateCategorySchema, args.input);

      const existing = await ctx.prisma.category.findFirst({
        where: { id: args.id, userId },
      });
      if (!existing) {
        throw notFoundError('Categoria não encontrada.');
      }

      const updated = await ctx.prisma.category.update({
        where: { id: existing.id },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.icon !== undefined ? { icon: data.icon } : {}),
          ...(data.color !== undefined ? { color: data.color } : {}),
        },
      });

      const [withStats] = await attachCategoryStats(ctx.prisma, userId, [updated]);
      return withStats;
    },

    deleteCategory: async (
      _parent: unknown,
      args: { id: string },
      ctx: GraphQLContext,
    ): Promise<boolean> => {
      const userId = requireAuth(ctx);
      const existing = await ctx.prisma.category.findFirst({
        where: { id: args.id, userId },
      });
      if (!existing) {
        throw notFoundError('Categoria não encontrada.');
      }

      await ctx.prisma.category.delete({ where: { id: existing.id } });
      return true;
    },
  },

  Category: {
    transactionCount: async (
      parent: CategoryWithStats,
      _args: unknown,
      ctx: GraphQLContext,
    ): Promise<number> => {
      if (parent._stats) return parent._stats.transactionCount;
      return ctx.prisma.transaction.count({
        where: { categoryId: parent.id, userId: parent.userId },
      });
    },
    totalAmount: async (
      parent: CategoryWithStats,
      _args: unknown,
      ctx: GraphQLContext,
    ): Promise<number> => {
      if (parent._stats) return parent._stats.totalAmount;
      const agg = await ctx.prisma.transaction.aggregate({
        where: { categoryId: parent.id, userId: parent.userId },
        _sum: { amountInCents: true },
      });
      return fromCents(agg._sum.amountInCents ?? 0);
    },
    createdAt: (parent: Category): string => parent.createdAt.toISOString(),
    updatedAt: (parent: Category): string => parent.updatedAt.toISOString(),
  },
};
