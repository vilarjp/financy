import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const testDbPath = path.join(os.tmpdir(), `financy-test-${process.pid}-${Date.now()}.db`);
const testDbUrl = `file:${testDbPath}`;

let prisma: PrismaClient;
let httpServer: http.Server;
let baseUrl: string;
let apolloStop: () => Promise<void>;

interface GraphQLResponse<T = Record<string, unknown>> {
  data?: T;
  errors?: Array<{ message: string; extensions?: { code?: string } }>;
}

async function gql<T = Record<string, unknown>>(
  query: string,
  variables?: Record<string, unknown>,
  token?: string,
): Promise<GraphQLResponse<T>> {
  const res = await fetch(`${baseUrl}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  return (await res.json()) as GraphQLResponse<T>;
}

async function registerUser(name: string, email: string, password = 'password123') {
  const res = await gql<{
    register: {
      token: string;
      user: { id: string; name: string; email: string };
    };
  }>(
    `mutation Register($input: RegisterInput!) {
      register(input: $input) {
        token
        user { id name email createdAt updatedAt }
      }
    }`,
    { input: { name, email, password } },
  );
  expect(res.errors).toBeUndefined();
  return res.data!.register;
}

beforeAll(async () => {
  process.env.DATABASE_URL = testDbUrl;
  process.env.JWT_SECRET = 'test-jwt-secret';

  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: 'pipe',
  });

  prisma = new PrismaClient({
    datasources: { db: { url: testDbUrl } },
  });
  await prisma.$connect();

  const { app, server } = await createApp(prisma);
  apolloStop = () => server.stop();

  await new Promise<void>((resolve) => {
    httpServer = app.listen(0, () => {
      const addr = httpServer.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

beforeEach(async () => {
  await prisma.transaction.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  if (apolloStop) await apolloStop();
  if (httpServer) {
    await new Promise<void>((resolve, reject) => {
      httpServer.close((err) => (err ? reject(err) : resolve()));
    });
  }
  if (prisma) await prisma.$disconnect();
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    const file = `${testDbPath}${suffix}`;
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
});

describe('Health & CORS', () => {
  it('GET /health returns status ok and CORS headers', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
  });
});

describe('Auth & Profile', () => {
  it('registers a user, normalizes email, and returns token', async () => {
    const res = await gql<{
      register: {
        token: string;
        user: { id: string; name: string; email: string; createdAt: string; updatedAt: string };
      };
    }>(
      `mutation Register($input: RegisterInput!) {
        register(input: $input) {
          token
          user { id name email createdAt updatedAt }
        }
      }`,
      { input: { name: '  João Silva  ', email: '  JOAO@Example.com ', password: 'password123' } },
    );

    expect(res.errors).toBeUndefined();
    expect(res.data?.register.token).toBeTruthy();
    expect(res.data?.register.user.name).toBe('João Silva');
    expect(res.data?.register.user.email).toBe('joao@example.com');
  });

  it('rejects duplicate email on register', async () => {
    await registerUser('João', 'joao@example.com');
    const res = await gql(
      `mutation Register($input: RegisterInput!) {
        register(input: $input) { token }
      }`,
      { input: { name: 'Outro', email: 'JOAO@example.com', password: 'password123' } },
    );
    expect(res.errors).toBeDefined();
    expect(res.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('rejects short password (< 8 chars) on register', async () => {
    const res = await gql(
      `mutation Register($input: RegisterInput!) {
        register(input: $input) { token }
      }`,
      { input: { name: 'João', email: 'short@example.com', password: '1234567' } },
    );
    expect(res.errors).toBeDefined();
    expect(res.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('logs in with valid credentials and respects rememberMe expiration', async () => {
    await registerUser('Maria', 'maria@example.com', 'secret123');

    const normalLogin = await gql<{ login: { token: string; user: { email: string } } }>(
      `mutation Login($input: LoginInput!) {
        login(input: $input) { token user { email } }
      }`,
      { input: { email: 'maria@example.com', password: 'secret123', rememberMe: false } },
    );
    expect(normalLogin.errors).toBeUndefined();
    const normalDecoded = jwt.decode(normalLogin.data!.login.token) as { exp: number; iat: number };

    const rememberedLogin = await gql<{ login: { token: string } }>(
      `mutation Login($input: LoginInput!) {
        login(input: $input) { token }
      }`,
      { input: { email: 'maria@example.com', password: 'secret123', rememberMe: true } },
    );
    expect(rememberedLogin.errors).toBeUndefined();
    const rememberedDecoded = jwt.decode(rememberedLogin.data!.login.token) as {
      exp: number;
      iat: number;
    };

    expect(rememberedDecoded.exp - rememberedDecoded.iat).toBeGreaterThan(
      normalDecoded.exp - normalDecoded.iat,
    );
  });

  it('rejects login with wrong password', async () => {
    await registerUser('Maria', 'maria@example.com', 'secret123');
    const res = await gql(
      `mutation Login($input: LoginInput!) {
        login(input: $input) { token }
      }`,
      { input: { email: 'maria@example.com', password: 'wrongpassword' } },
    );
    expect(res.errors).toBeDefined();
    expect(res.errors?.[0].extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('fetches me and updates profile name only', async () => {
    const unauthMe = await gql(`query { me { id } }`);
    expect(unauthMe.errors?.[0].extensions?.code).toBe('UNAUTHENTICATED');

    const { token } = await registerUser('Carlos', 'carlos@example.com');
    const meRes = await gql<{ me: { name: string; email: string } }>(
      `query { me { name email } }`,
      undefined,
      token,
    );
    expect(meRes.data?.me).toEqual({ name: 'Carlos', email: 'carlos@example.com' });

    const updateRes = await gql<{ updateProfile: { name: string; email: string } }>(
      `mutation UpdateProfile($input: UpdateProfileInput!) {
        updateProfile(input: $input) { name email }
      }`,
      { input: { name: 'Carlos Atualizado' } },
      token,
    );
    expect(updateRes.errors).toBeUndefined();
    expect(updateRes.data?.updateProfile).toEqual({
      name: 'Carlos Atualizado',
      email: 'carlos@example.com',
    });
  });
});

describe('Categories & CategorySummary', () => {
  it('supports full category CRUD and categorySummary', async () => {
    const { token } = await registerUser('Ana', 'ana@example.com');

    const cat1Res = await gql<{ createCategory: { id: string; title: string } }>(
      `mutation CreateCategory($input: CreateCategoryInput!) {
        createCategory(input: $input) { id title description icon color transactionCount totalAmount }
      }`,
      {
        input: {
          title: 'Alimentação',
          description: 'Mercado e restaurantes',
          icon: 'utensils',
          color: 'green',
        },
      },
      token,
    );
    expect(cat1Res.errors).toBeUndefined();
    const cat1Id = cat1Res.data!.createCategory.id;

    const cat2Res = await gql<{ createCategory: { id: string } }>(
      `mutation CreateCategory($input: CreateCategoryInput!) {
        createCategory(input: $input) { id }
      }`,
      { input: { title: 'Transporte', icon: 'car', color: 'blue' } },
      token,
    );
    const cat2Id = cat2Res.data!.createCategory.id;

    // Add transactions to Alimentação so it becomes mostUsedCategory
    await gql(
      `mutation CreateTx($input: CreateTransactionInput!) {
        createTransaction(input: $input) { id }
      }`,
      {
        input: {
          description: 'Supermercado',
          type: 'EXPENSE',
          amount: 150.5,
          date: '2026-12-01',
          categoryId: cat1Id,
        },
      },
      token,
    );
    await gql(
      `mutation CreateTx($input: CreateTransactionInput!) {
        createTransaction(input: $input) { id }
      }`,
      {
        input: {
          description: 'Padaria',
          type: 'EXPENSE',
          amount: 25.25,
          date: '2026-12-02',
          categoryId: cat1Id,
        },
      },
      token,
    );

    const listRes = await gql<{
      categories: Array<{ id: string; title: string; transactionCount: number; totalAmount: number }>;
    }>(`query { categories { id title transactionCount totalAmount } }`, undefined, token);
    expect(listRes.data?.categories).toHaveLength(2);
    const alim = listRes.data!.categories.find((c) => c.id === cat1Id)!;
    expect(alim.transactionCount).toBe(2);
    expect(alim.totalAmount).toBe(175.75);

    const singleRes = await gql<{ category: { id: string; title: string } }>(
      `query Category($id: ID!) { category(id: $id) { id title } }`,
      { id: cat1Id },
      token,
    );
    expect(singleRes.data?.category.title).toBe('Alimentação');

    const updateRes = await gql<{ updateCategory: { title: string; color: string } }>(
      `mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {
        updateCategory(id: $id, input: $input) { title color }
      }`,
      { id: cat2Id, input: { title: 'Mobilidade', color: 'purple' } },
      token,
    );
    expect(updateRes.data?.updateCategory).toEqual({ title: 'Mobilidade', color: 'purple' });

    const summaryRes = await gql<{
      categorySummary: {
        totalCategories: number;
        totalTransactions: number;
        mostUsedCategory: { id: string; title: string; transactionCount: number } | null;
      };
    }>(
      `query {
        categorySummary {
          totalCategories
          totalTransactions
          mostUsedCategory { id title transactionCount }
        }
      }`,
      undefined,
      token,
    );
    expect(summaryRes.data?.categorySummary).toEqual({
      totalCategories: 2,
      totalTransactions: 2,
      mostUsedCategory: { id: cat1Id, title: 'Alimentação', transactionCount: 2 },
    });

    const delRes = await gql<{ deleteCategory: boolean }>(
      `mutation DeleteCategory($id: ID!) { deleteCategory(id: $id) }`,
      { id: cat2Id },
      token,
    );
    expect(delRes.data?.deleteCategory).toBe(true);
  });
});

describe('Transactions, Filters, Pagination, Dashboard & Periods', () => {
  it('handles transaction CRUD, accent-insensitive search, filters, pagination, dashboardSummary, availablePeriods, and deleteCategory SetNull', async () => {
    const { token } = await registerUser('Pedro', 'pedro@example.com');

    const catSalary = (
      await gql<{ createCategory: { id: string } }>(
        `mutation CreateCategory($input: CreateCategoryInput!) { createCategory(input: $input) { id } }`,
        { input: { title: 'Salário', icon: 'wallet', color: 'green' } },
        token,
      )
    ).data!.createCategory.id;

    const catFood = (
      await gql<{ createCategory: { id: string } }>(
        `mutation CreateCategory($input: CreateCategoryInput!) { createCategory(input: $input) { id } }`,
        { input: { title: 'Alimentação', icon: 'utensils', color: 'orange' } },
        token,
      )
    ).data!.createCategory.id;

    const createTx = (input: Record<string, unknown>) =>
      gql<{ createTransaction: { id: string; date: string; amount: number } }>(
        `mutation CreateTx($input: CreateTransactionInput!) {
          createTransaction(input: $input) { id description type amount date categoryId }
        }`,
        { input },
        token,
      );

    // Date normalization check: YYYY-MM-DD -> YYYY-MM-DDT12:00:00.000Z
    const tx1 = await createTx({
      description: 'Salário Mensal',
      type: 'INCOME',
      amount: 5000.5,
      date: '2026-11-05',
      categoryId: catSalary,
    });
    expect(tx1.data?.createTransaction.date).toBe('2026-11-05T12:00:00.000Z');
    expect(tx1.data?.createTransaction.amount).toBe(5000.5);

    const tx2 = await createTx({
      description: 'Almoço Alimentação Saudável',
      type: 'EXPENSE',
      amount: 45.9,
      date: '2026-11-10',
      categoryId: catFood,
    });
    const tx3 = await createTx({
      description: 'Café da Manhã',
      type: 'EXPENSE',
      amount: 19.99,
      date: '2026-12-01',
      categoryId: catFood,
    });
    await createTx({
      description: 'Freelance Design',
      type: 'INCOME',
      amount: 1200,
      date: '2026-12-02',
      categoryId: null,
    });

    // Search with Portuguese accent folding (salario -> Salário Mensal)
    const searchSalary = await gql<{
      transactions: { items: Array<{ description: string }>; totalCount: number };
    }>(
      `query Txs($filter: TransactionFilterInput) {
        transactions(filter: $filter) { totalCount items { description } }
      }`,
      { filter: { search: 'salario' } },
      token,
    );
    expect(searchSalary.data?.transactions.totalCount).toBe(1);
    expect(searchSalary.data?.transactions.items[0].description).toBe('Salário Mensal');

    // Search with cedilla & tilde (alimentacao -> Almoço Alimentação Saudável)
    const searchFood = await gql<{
      transactions: { items: Array<{ description: string }>; totalCount: number };
    }>(
      `query Txs($filter: TransactionFilterInput) {
        transactions(filter: $filter) { totalCount items { description } }
      }`,
      { filter: { search: 'alimentacao' } },
      token,
    );
    expect(searchFood.data?.transactions.totalCount).toBe(1);
    expect(searchFood.data?.transactions.items[0].description).toBe('Almoço Alimentação Saudável');

    // Filter by type + month/year
    const novExpenses = await gql<{
      transactions: { items: Array<{ description: string }>; totalCount: number };
    }>(
      `query Txs($filter: TransactionFilterInput) {
        transactions(filter: $filter) { totalCount items { description } }
      }`,
      { filter: { type: 'EXPENSE', month: 11, year: 2026 } },
      token,
    );
    expect(novExpenses.data?.transactions.totalCount).toBe(1);
    expect(novExpenses.data?.transactions.items[0].description).toBe('Almoço Alimentação Saudável');

    // Filter by categoryId
    const byCat = await gql<{ transactions: { totalCount: number } }>(
      `query Txs($filter: TransactionFilterInput) {
        transactions(filter: $filter) { totalCount }
      }`,
      { filter: { categoryId: catFood } },
      token,
    );
    expect(byCat.data?.transactions.totalCount).toBe(2);

    // Pagination
    const page1 = await gql<{
      transactions: {
        items: Array<{ id: string }>;
        totalCount: number;
        page: number;
        pageSize: number;
        totalPages: number;
      };
    }>(
      `query Txs($page: Int, $pageSize: Int) {
        transactions(page: $page, pageSize: $pageSize) {
          totalCount page pageSize totalPages items { id }
        }
      }`,
      { page: 1, pageSize: 2 },
      token,
    );
    expect(page1.data?.transactions.totalCount).toBe(4);
    expect(page1.data?.transactions.totalPages).toBe(2);
    expect(page1.data?.transactions.items).toHaveLength(2);

    // Available periods (sorted desc)
    const periodsRes = await gql<{ availablePeriods: Array<{ month: number; year: number }> }>(
      `query { availablePeriods { month year } }`,
      undefined,
      token,
    );
    expect(periodsRes.data?.availablePeriods).toEqual([
      { month: 12, year: 2026 },
      { month: 11, year: 2026 },
    ]);

    // Dashboard summary for Nov 2026
    const dashNov = await gql<{
      dashboardSummary: {
        totalBalance: number;
        monthlyIncome: number;
        monthlyExpense: number;
        recentTransactions: Array<{ id: string }>;
        topCategories: Array<{ id: string }>;
      };
    }>(
      `query Dash($month: Int, $year: Int) {
        dashboardSummary(month: $month, year: $year) {
          totalBalance
          monthlyIncome
          monthlyExpense
          recentTransactions { id }
          topCategories { id }
        }
      }`,
      { month: 11, year: 2026 },
      token,
    );
    // Total balance = (5000.50 + 1200) - (45.90 + 19.99) = 6134.61
    expect(dashNov.data?.dashboardSummary.totalBalance).toBe(6134.61);
    expect(dashNov.data?.dashboardSummary.monthlyIncome).toBe(5000.5);
    expect(dashNov.data?.dashboardSummary.monthlyExpense).toBe(45.9);
    expect(dashNov.data?.dashboardSummary.recentTransactions).toHaveLength(4);
    expect(dashNov.data?.dashboardSummary.topCategories.length).toBeGreaterThanOrEqual(2);

    // Update transaction
    const updTx = await gql<{ updateTransaction: { description: string; amount: number } }>(
      `mutation UpdTx($id: ID!, $input: UpdateTransactionInput!) {
        updateTransaction(id: $id, input: $input) { description amount }
      }`,
      { id: tx2.data!.createTransaction.id, input: { description: 'Almoço Executivo', amount: 55 } },
      token,
    );
    expect(updTx.data?.updateTransaction).toEqual({ description: 'Almoço Executivo', amount: 55 });

    // Delete category preserves transactions (categoryId -> null)
    const delCat = await gql<{ deleteCategory: boolean }>(
      `mutation DelCat($id: ID!) { deleteCategory(id: $id) }`,
      { id: catFood },
      token,
    );
    expect(delCat.data?.deleteCategory).toBe(true);

    const txAfterCatDelete = await gql<{
      transaction: { id: string; categoryId: string | null; category: unknown };
    }>(
      `query Tx($id: ID!) { transaction(id: $id) { id categoryId category { id } } }`,
      { id: tx3.data!.createTransaction.id },
      token,
    );
    expect(txAfterCatDelete.data?.transaction.id).toBe(tx3.data!.createTransaction.id);
    expect(txAfterCatDelete.data?.transaction.categoryId).toBeNull();
    expect(txAfterCatDelete.data?.transaction.category).toBeNull();

    // Delete transaction
    const delTx = await gql<{ deleteTransaction: boolean }>(
      `mutation DelTx($id: ID!) { deleteTransaction(id: $id) }`,
      { id: tx3.data!.createTransaction.id },
      token,
    );
    expect(delTx.data?.deleteTransaction).toBe(true);
  });
});

describe('Multi-user Isolation', () => {
  it('prevents User B from reading, updating, deleting, or referencing User A data', async () => {
    const userA = await registerUser('User A', 'usera@example.com');
    const userB = await registerUser('User B', 'userb@example.com');

    const catA = (
      await gql<{ createCategory: { id: string } }>(
        `mutation CreateCategory($input: CreateCategoryInput!) { createCategory(input: $input) { id } }`,
        { input: { title: 'Cat A', icon: 'tag', color: 'red' } },
        userA.token,
      )
    ).data!.createCategory.id;

    const txA = (
      await gql<{ createTransaction: { id: string } }>(
        `mutation CreateTx($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
        {
          input: {
            description: 'Segredo A',
            type: 'EXPENSE',
            amount: 100,
            date: '2026-12-01',
            categoryId: catA,
          },
        },
        userA.token,
      )
    ).data!.createTransaction.id;

    // User B lists should be empty
    const catsB = await gql<{ categories: unknown[] }>(`query { categories { id } }`, undefined, userB.token);
    expect(catsB.data?.categories).toEqual([]);

    const txsB = await gql<{ transactions: { totalCount: number; items: unknown[] } }>(
      `query { transactions { totalCount items { id } } }`,
      undefined,
      userB.token,
    );
    expect(txsB.data?.transactions.totalCount).toBe(0);
    expect(txsB.data?.transactions.items).toEqual([]);

    // User B cannot read User A category or transaction
    const readCatB = await gql(`query($id: ID!) { category(id: $id) { id } }`, { id: catA }, userB.token);
    expect(readCatB.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    const readTxB = await gql(`query($id: ID!) { transaction(id: $id) { id } }`, { id: txA }, userB.token);
    expect(readTxB.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    // User B cannot update or delete User A category
    const updCatB = await gql(
      `mutation($id: ID!, $input: UpdateCategoryInput!) { updateCategory(id: $id, input: $input) { id } }`,
      { id: catA, input: { title: 'Hacked' } },
      userB.token,
    );
    expect(updCatB.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    const delCatB = await gql(
      `mutation($id: ID!) { deleteCategory(id: $id) }`,
      { id: catA },
      userB.token,
    );
    expect(delCatB.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    // User B cannot update or delete User A transaction
    const updTxB = await gql(
      `mutation($id: ID!, $input: UpdateTransactionInput!) { updateTransaction(id: $id, input: $input) { id } }`,
      { id: txA, input: { description: 'Hacked' } },
      userB.token,
    );
    expect(updTxB.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    const delTxB = await gql(
      `mutation($id: ID!) { deleteTransaction(id: $id) }`,
      { id: txA },
      userB.token,
    );
    expect(delTxB.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    // User B cannot create a transaction referencing User A's categoryId
    const createTxWithCatA = await gql(
      `mutation($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
      {
        input: {
          description: 'Roubo de categoria',
          type: 'EXPENSE',
          amount: 50,
          date: '2026-12-01',
          categoryId: catA,
        },
      },
      userB.token,
    );
    expect(createTxWithCatA.errors?.[0].extensions?.code).toBe('NOT_FOUND');

    // User B cannot update their own transaction to reference User A's categoryId
    const txB = (
      await gql<{ createTransaction: { id: string } }>(
        `mutation CreateTx($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
        {
          input: {
            description: 'Despesa própria B',
            type: 'EXPENSE',
            amount: 30,
            date: '2026-12-01',
          },
        },
        userB.token,
      )
    ).data!.createTransaction.id;

    const updTxWithCatA = await gql(
      `mutation($id: ID!, $input: UpdateTransactionInput!) { updateTransaction(id: $id, input: $input) { id } }`,
      { id: txB, input: { categoryId: catA } },
      userB.token,
    );
    expect(updTxWithCatA.errors?.[0].extensions?.code).toBe('NOT_FOUND');
  });
});

describe('Validation & Edge Cases', () => {
  it('rejects invalid calendar dates without silent rollover', async () => {
    const { token } = await registerUser('Validação Data', 'dateval@example.com');

    for (const invalidDate of ['2026-02-30', '2025-13-01', '2026-02-30T12:00:00.000Z']) {
      const res = await gql(
        `mutation($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
        {
          input: {
            description: 'Data inválida',
            type: 'EXPENSE',
            amount: 50,
            date: invalidDate,
          },
        },
        token,
      );
      expect(res.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');
    }
  });

  it('rejects amount <= 0 and amount above 32-bit safe limit', async () => {
    const { token } = await registerUser('Validação Valor', 'amountval@example.com');

    for (const invalidAmount of [0, -10, 20_000_000.01, 50_000_000]) {
      const res = await gql(
        `mutation($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
        {
          input: {
            description: 'Valor inválido',
            type: 'EXPENSE',
            amount: invalidAmount,
            date: '2026-12-01',
          },
        },
        token,
      );
      expect(res.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');
    }
  });

  it('rejects out-of-range pagination parameters', async () => {
    const { token } = await registerUser('Validação Paginação', 'pageval@example.com');

    const badPageLow = await gql(
      `query($page: Int) { transactions(page: $page) { totalCount } }`,
      { page: 0 },
      token,
    );
    expect(badPageLow.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');

    const badPageSizeHigh = await gql(
      `query($pageSize: Int) { transactions(pageSize: $pageSize) { totalCount } }`,
      { pageSize: 101 },
      token,
    );
    expect(badPageSizeHigh.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');

    const badPageSizeLow = await gql(
      `query($pageSize: Int) { transactions(pageSize: $pageSize) { totalCount } }`,
      { pageSize: 0 },
      token,
    );
    expect(badPageSizeLow.errors?.[0].extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('clears category description with empty string or null and computes negative totalBalance', async () => {
    const { token } = await registerUser('Edge Cases', 'edge@example.com');

    const createdCat = await gql<{ createCategory: { id: string; description: string | null } }>(
      `mutation($input: CreateCategoryInput!) {
        createCategory(input: $input) { id description }
      }`,
      { input: { title: 'Lazer', description: 'Gastos de fim de semana', icon: 'smile', color: 'purple' } },
      token,
    );
    expect(createdCat.data?.createCategory.description).toBe('Gastos de fim de semana');
    const catId = createdCat.data!.createCategory.id;

    // Clear description using empty string
    const clearedEmpty = await gql<{ updateCategory: { description: string | null } }>(
      `mutation($id: ID!, $input: UpdateCategoryInput!) {
        updateCategory(id: $id, input: $input) { description }
      }`,
      { id: catId, input: { description: '' } },
      token,
    );
    expect(clearedEmpty.errors).toBeUndefined();
    expect(clearedEmpty.data?.updateCategory.description).toBeNull();

    // Restore then clear description using null
    await gql(
      `mutation($id: ID!, $input: UpdateCategoryInput!) {
        updateCategory(id: $id, input: $input) { id }
      }`,
      { id: catId, input: { description: 'Restaurada' } },
      token,
    );

    const clearedNull = await gql<{ updateCategory: { description: string | null } }>(
      `mutation($id: ID!, $input: UpdateCategoryInput!) {
        updateCategory(id: $id, input: $input) { description }
      }`,
      { id: catId, input: { description: null } },
      token,
    );
    expect(clearedNull.errors).toBeUndefined();
    expect(clearedNull.data?.updateCategory.description).toBeNull();

    // Negative totalBalance in dashboardSummary
    await gql(
      `mutation($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
      { input: { description: 'Freela', type: 'INCOME', amount: 100, date: '2026-12-01' } },
      token,
    );
    await gql(
      `mutation($input: CreateTransactionInput!) { createTransaction(input: $input) { id } }`,
      { input: { description: 'Aluguel', type: 'EXPENSE', amount: 350, date: '2026-12-02', categoryId: catId } },
      token,
    );

    const dash = await gql<{
      dashboardSummary: { totalBalance: number; monthlyIncome: number; monthlyExpense: number };
    }>(
      `query($month: Int, $year: Int) {
        dashboardSummary(month: $month, year: $year) {
          totalBalance monthlyIncome monthlyExpense
        }
      }`,
      { month: 12, year: 2026 },
      token,
    );
    expect(dash.errors).toBeUndefined();
    expect(dash.data?.dashboardSummary.totalBalance).toBe(-250);
    expect(dash.data?.dashboardSummary.monthlyIncome).toBe(100);
    expect(dash.data?.dashboardSummary.monthlyExpense).toBe(350);
  });
});
