import { env } from './config/env';
import { createApp } from './app';
import { prisma } from './lib/prisma';

async function main() {
  const { app } = await createApp(prisma);

  app.listen(env.port, () => {
    console.log(`Financy GraphQL API running at http://localhost:${env.port}/graphql`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
