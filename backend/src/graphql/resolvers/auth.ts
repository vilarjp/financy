import { z } from 'zod';
import type { User } from '@prisma/client';
import type { GraphQLContext } from '../context';
import { comparePassword, hashPassword, requireAuth, signToken } from '../../utils/auth';
import { badInputError, parseWithZod, unauthenticatedError } from '../../utils/errors';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'O nome é obrigatório.'),
  email: z
    .string()
    .trim()
    .email('E-mail inválido.')
    .transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('E-mail inválido.')
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'A senha é obrigatória.'),
  rememberMe: z.boolean().optional().nullable(),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'O nome é obrigatório.'),
});

export const authResolvers = {
  Query: {
    me: async (_parent: unknown, _args: unknown, ctx: GraphQLContext): Promise<User> => {
      const userId = requireAuth(ctx);
      const user = await ctx.prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw unauthenticatedError('Usuário não encontrado.');
      }
      return user;
    },
  },
  Mutation: {
    register: async (
      _parent: unknown,
      args: { input: unknown },
      ctx: GraphQLContext,
    ): Promise<{ token: string; user: User }> => {
      const { name, email, password } = parseWithZod(registerSchema, args.input);

      const existing = await ctx.prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw badInputError('Já existe uma conta cadastrada com este e-mail.');
      }

      const passwordHash = await hashPassword(password);
      const user = await ctx.prisma.user.create({
        data: { name, email, passwordHash },
      });

      const token = signToken(user.id, false);
      return { token, user };
    },

    login: async (
      _parent: unknown,
      args: { input: unknown },
      ctx: GraphQLContext,
    ): Promise<{ token: string; user: User }> => {
      const { email, password, rememberMe } = parseWithZod(loginSchema, args.input);

      const user = await ctx.prisma.user.findUnique({ where: { email } });
      if (!user) {
        throw unauthenticatedError('E-mail ou senha inválidos.');
      }

      const valid = await comparePassword(password, user.passwordHash);
      if (!valid) {
        throw unauthenticatedError('E-mail ou senha inválidos.');
      }

      const token = signToken(user.id, Boolean(rememberMe));
      return { token, user };
    },

    updateProfile: async (
      _parent: unknown,
      args: { input: unknown },
      ctx: GraphQLContext,
    ): Promise<User> => {
      const userId = requireAuth(ctx);
      const { name } = parseWithZod(updateProfileSchema, args.input);

      const user = await ctx.prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw unauthenticatedError('Usuário não encontrado.');
      }

      return ctx.prisma.user.update({
        where: { id: userId },
        data: { name },
      });
    },
  },
  User: {
    createdAt: (parent: User): string => parent.createdAt.toISOString(),
    updatedAt: (parent: User): string => parent.updatedAt.toISOString(),
  },
};
