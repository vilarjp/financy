export const typeDefs = `#graphql
  enum TransactionType {
    INCOME
    EXPENSE
  }

  type User {
    id: ID!
    name: String!
    email: String!
    createdAt: String!
    updatedAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Category {
    id: ID!
    title: String!
    description: String
    icon: String!
    color: String!
    transactionCount: Int!
    totalAmount: Float!
    createdAt: String!
    updatedAt: String!
  }

  type Transaction {
    id: ID!
    description: String!
    type: TransactionType!
    amount: Float!
    date: String!
    categoryId: ID
    category: Category
    createdAt: String!
    updatedAt: String!
  }

  type PaginatedTransactions {
    items: [Transaction!]!
    totalCount: Int!
    page: Int!
    pageSize: Int!
    totalPages: Int!
  }

  type PeriodOption {
    month: Int!
    year: Int!
  }

  type DashboardSummary {
    totalBalance: Float!
    monthlyIncome: Float!
    monthlyExpense: Float!
    recentTransactions: [Transaction!]!
    topCategories: [Category!]!
  }

  type CategorySummary {
    totalCategories: Int!
    totalTransactions: Int!
    mostUsedCategory: Category
  }

  input RegisterInput {
    name: String!
    email: String!
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
    rememberMe: Boolean
  }

  input UpdateProfileInput {
    name: String!
  }

  input CreateCategoryInput {
    title: String!
    description: String
    icon: String!
    color: String!
  }

  input UpdateCategoryInput {
    title: String
    description: String
    icon: String
    color: String
  }

  input CreateTransactionInput {
    description: String!
    type: TransactionType!
    amount: Float!
    date: String!
    categoryId: ID
  }

  input UpdateTransactionInput {
    description: String
    type: TransactionType
    amount: Float
    date: String
    categoryId: ID
  }

  input TransactionFilterInput {
    search: String
    type: TransactionType
    categoryId: ID
    month: Int
    year: Int
  }

  type Query {
    me: User!
    categories: [Category!]!
    category(id: ID!): Category!
    categorySummary: CategorySummary!
    transactions(filter: TransactionFilterInput, page: Int, pageSize: Int): PaginatedTransactions!
    transaction(id: ID!): Transaction!
    availablePeriods: [PeriodOption!]!
    dashboardSummary(month: Int, year: Int): DashboardSummary!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    updateProfile(input: UpdateProfileInput!): User!
    createCategory(input: CreateCategoryInput!): Category!
    updateCategory(id: ID!, input: UpdateCategoryInput!): Category!
    deleteCategory(id: ID!): Boolean!
    createTransaction(input: CreateTransactionInput!): Transaction!
    updateTransaction(id: ID!, input: UpdateTransactionInput!): Transaction!
    deleteTransaction(id: ID!): Boolean!
  }
`;
