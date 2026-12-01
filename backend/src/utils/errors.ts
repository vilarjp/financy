import { GraphQLError } from 'graphql';
import { ZodSchema } from 'zod';

export function badInputError(message: string): GraphQLError {
  return new GraphQLError(message, {
    extensions: { code: 'BAD_USER_INPUT' },
  });
}

export function unauthenticatedError(message = 'Não autenticado. Faça login para continuar.'): GraphQLError {
  return new GraphQLError(message, {
    extensions: { code: 'UNAUTHENTICATED' },
  });
}

export function notFoundError(message: string): GraphQLError {
  return new GraphQLError(message, {
    extensions: { code: 'NOT_FOUND' },
  });
}

export function parseWithZod<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw badInputError(firstIssue?.message || 'Dados inválidos.');
  }
  return result.data;
}
