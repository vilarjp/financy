import { ApolloClient, HttpLink, InMemoryCache, from } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { clearAuthSession, getStoredToken } from './auth';

export function normalizeGraphqlUrl(rawUrl?: string): string {
  const trimmed = (rawUrl ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://localhost:4000/graphql';
  }
  if (trimmed.endsWith('/graphql')) {
    return trimmed;
  }
  return `${trimmed}/graphql`;
}

let onUnauthenticatedCallback: (() => void) | null = null;

export function setOnUnauthenticatedCallback(cb: () => void) {
  onUnauthenticatedCallback = cb;
}

const httpLink = new HttpLink({
  uri: normalizeGraphqlUrl(import.meta.env.VITE_BACKEND_URL),
});

const authLink = setContext((_, { headers }) => {
  const token = getStoredToken();
  return {
    headers: {
      ...headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };
});

const errorLink = onError(({ graphQLErrors }) => {
  if (!graphQLErrors) return;
  const hasUnauthenticated = graphQLErrors.some(
    (err) => err.extensions?.code === 'UNAUTHENTICATED',
  );
  if (hasUnauthenticated) {
    clearAuthSession();
    if (onUnauthenticatedCallback) {
      onUnauthenticatedCallback();
    } else if (window.location.pathname !== '/') {
      window.location.replace('/');
    }
  }
});

export const apolloClient = new ApolloClient({
  link: from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
  },
});
