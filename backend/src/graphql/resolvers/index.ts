import { authResolvers } from './auth';
import { categoryResolvers } from './categories';
import { transactionResolvers } from './transactions';

export const resolvers = {
  Query: {
    ...authResolvers.Query,
    ...categoryResolvers.Query,
    ...transactionResolvers.Query,
  },
  Mutation: {
    ...authResolvers.Mutation,
    ...categoryResolvers.Mutation,
    ...transactionResolvers.Mutation,
  },
  User: authResolvers.User,
  Category: categoryResolvers.Category,
  Transaction: transactionResolvers.Transaction,
};
