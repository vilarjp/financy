import express from 'express';
import cors from 'cors';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import type { PrismaClient } from '@prisma/client';
import { env } from './config/env';
import { prisma as defaultPrisma } from './lib/prisma';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import type { GraphQLContext } from './graphql/context';
import { extractBearerToken, verifyToken } from './utils/auth';

export async function createApp(prismaClient: PrismaClient = defaultPrisma) {
  const app = express();

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  };

  app.use(cors(corsOptions));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const server = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
  });

  await server.start();

  app.use(
    '/graphql',
    cors<cors.CorsRequest>(corsOptions),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }): Promise<GraphQLContext> => {
        const token = extractBearerToken(req.headers.authorization);
        const payload = token ? verifyToken(token) : null;
        return {
          prisma: prismaClient,
          userId: payload?.userId ?? null,
        };
      },
    }),
  );

  return { app, server };
}
