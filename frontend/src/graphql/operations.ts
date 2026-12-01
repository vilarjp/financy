import { gql } from '@apollo/client';

export const USER_FIELDS = gql`
  fragment UserFields on User {
    id
    name
    email
    createdAt
    updatedAt
  }
`;

export const CATEGORY_FIELDS = gql`
  fragment CategoryFields on Category {
    id
    title
    description
    icon
    color
    transactionCount
    totalAmount
    createdAt
    updatedAt
  }
`;

export const TRANSACTION_FIELDS = gql`
  fragment TransactionFields on Transaction {
    id
    description
    type
    amount
    date
    categoryId
    category {
      id
      title
      icon
      color
    }
    createdAt
    updatedAt
  }
`;

export const ME_QUERY = gql`
  ${USER_FIELDS}
  query Me {
    me {
      ...UserFields
    }
  }
`;

export const LOGIN_MUTATION = gql`
  ${USER_FIELDS}
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        ...UserFields
      }
    }
  }
`;

export const REGISTER_MUTATION = gql`
  ${USER_FIELDS}
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        ...UserFields
      }
    }
  }
`;

export const UPDATE_PROFILE_MUTATION = gql`
  ${USER_FIELDS}
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      ...UserFields
    }
  }
`;

export const DASHBOARD_SUMMARY_QUERY = gql`
  ${CATEGORY_FIELDS}
  ${TRANSACTION_FIELDS}
  query DashboardSummary($month: Int, $year: Int) {
    dashboardSummary(month: $month, year: $year) {
      totalBalance
      monthlyIncome
      monthlyExpense
      recentTransactions {
        ...TransactionFields
      }
      topCategories {
        ...CategoryFields
      }
    }
  }
`;

export const CATEGORIES_QUERY = gql`
  ${CATEGORY_FIELDS}
  query Categories {
    categories {
      ...CategoryFields
    }
  }
`;

export const CATEGORY_SUMMARY_QUERY = gql`
  ${CATEGORY_FIELDS}
  query CategorySummary {
    categorySummary {
      totalCategories
      totalTransactions
      mostUsedCategory {
        ...CategoryFields
      }
    }
  }
`;

export const CREATE_CATEGORY_MUTATION = gql`
  ${CATEGORY_FIELDS}
  mutation CreateCategory($input: CreateCategoryInput!) {
    createCategory(input: $input) {
      ...CategoryFields
    }
  }
`;

export const UPDATE_CATEGORY_MUTATION = gql`
  ${CATEGORY_FIELDS}
  mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {
    updateCategory(id: $id, input: $input) {
      ...CategoryFields
    }
  }
`;

export const DELETE_CATEGORY_MUTATION = gql`
  mutation DeleteCategory($id: ID!) {
    deleteCategory(id: $id)
  }
`;

export const TRANSACTIONS_QUERY = gql`
  ${TRANSACTION_FIELDS}
  query Transactions($filter: TransactionFilterInput, $page: Int, $pageSize: Int) {
    transactions(filter: $filter, page: $page, pageSize: $pageSize) {
      items {
        ...TransactionFields
      }
      totalCount
      page
      pageSize
      totalPages
    }
  }
`;

export const AVAILABLE_PERIODS_QUERY = gql`
  query AvailablePeriods {
    availablePeriods {
      month
      year
    }
  }
`;

export const CREATE_TRANSACTION_MUTATION = gql`
  ${TRANSACTION_FIELDS}
  mutation CreateTransaction($input: CreateTransactionInput!) {
    createTransaction(input: $input) {
      ...TransactionFields
    }
  }
`;

export const UPDATE_TRANSACTION_MUTATION = gql`
  ${TRANSACTION_FIELDS}
  mutation UpdateTransaction($id: ID!, $input: UpdateTransactionInput!) {
    updateTransaction(id: $id, input: $input) {
      ...TransactionFields
    }
  }
`;

export const DELETE_TRANSACTION_MUTATION = gql`
  mutation DeleteTransaction($id: ID!) {
    deleteTransaction(id: $id)
  }
`;
