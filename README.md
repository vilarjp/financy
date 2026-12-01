<p align="center">
  <img src=".github/assets/banner.svg" alt="Financy — Gestão de finanças pessoais" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-1F6F43?style=flat-square&logo=react&logoColor=white&labelColor=111827" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-1F6F43?style=flat-square&logo=typescript&logoColor=white&labelColor=111827" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/GraphQL-Apollo-124B2B?style=flat-square&logo=graphql&logoColor=white&labelColor=111827" alt="GraphQL Apollo" />
  <img src="https://img.shields.io/badge/Prisma-SQLite-124B2B?style=flat-square&logo=prisma&logoColor=white&labelColor=111827" alt="Prisma + SQLite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-1F6F43?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=111827" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vitest-14_Testes-124B2B?style=flat-square&logo=vitest&logoColor=white&labelColor=111827" alt="Vitest" />
</p>

<p align="center">
  <strong>Controle financeiro pessoal com arquitetura GraphQL tipada de ponta a ponta, isolamento estrito por usuário e Design System próprio.</strong>
</p>

<p align="center">
  <a href="#-visão-geral--diferenciais-de-engenharia">Visão Geral</a> ·
  <a href="#-galeria-visual-da-aplicação">Galeria Visual</a> ·
  <a href="#-design-system--identidade-visual">Design System</a> ·
  <a href="#-arquitetura-de-ponta-a-ponta">Arquitetura</a> ·
  <a href="#-estrutura-do-projeto--divisão-de-pastas">Estrutura de Pastas</a> ·
  <a href="#-contrato-da-api-graphql">API GraphQL</a> ·
  <a href="#-guia-completo--como-rodar-de-ponta-a-ponta">Como Rodar</a> ·
  <a href="#-testes--qualidade">Testes</a>
</p>

---

## ✨ Visão Geral & Diferenciais de Engenharia

O **Financy** é uma aplicação full-stack de finanças pessoais projetada para oferecer clareza imediata sobre saldo total, receitas, despesas e distribuição por categorias, sem abrir mão de rigor técnico no tratamento de dinheiro, datas, autenticação e isolamento de dados.

A interface cobre **6 páginas** e **2 modais principais**:

- **Páginas públicas:** `LoginPage` (`/`) e `RegisterPage` (`/cadastro`) com validação em tempo real e sessão persistente.
- **Páginas autenticadas:** `DashboardPage` (`/`), `TransactionsPage` (`/transacoes`), `CategoriesPage` (`/categorias`) e `ProfilePage` (`/perfil`).
- **Modais de criação/edição:** `TransactionModal` (despesa/receita, valor mascarado em BRL e categoria) e `CategoryModal` (título, descrição, 16 ícones e 7 paletas de cor).

### Pilares Técnicos

- **Multi-tenancy estrito por usuário:** todas as queries e mutations autenticadas exigem `requireAuth(ctx)` com `userId` extraído do JWT no contexto do Apollo Server. Nenhuma categoria ou transação pode ser lida, editada, removida ou referenciada por outro usuário.
- **Precisão monetária em centavos:** valores nunca são armazenados como ponto flutuante no banco. O modelo `Transaction` persiste `amountInCents` (`Int`) no SQLite via Prisma, convertendo na borda com `toCents` (`Math.round(amount * 100)`, teto de R$ 20.000.000,00) e `fromCents`.
- **Datas sem deslocamento de fuso (`UTC Noon`):** datas no formato `YYYY-MM-DD` passam por `normalizeDate()` e são gravadas como `YYYY-MM-DDT12:00:00.000Z`, evitando que fusos como `UTC-3` recuem o lançamento para o dia anterior, além de rejeitar datas de calendário inválidas sem rollover silencioso.
- **Busca insensível a maiúsculas e acentos em português:** `normalizeSearchText()` aplica normalização `NFD` e remoção de diacríticos, permitindo que termos como `"alimentacao"` encontrem `"Alimentação"` de forma consistente.
- **CORS configurável e Design System próprio:** backend Express com lista de origens controladas via `CORS_ORIGIN` e frontend construído sobre tokens semânticos no Tailwind CSS v4 + primitivos reutilizáveis em `frontend/src/components/ui/`.

---

## 📸 Galeria Visual da Aplicação

### Destaque — Dashboard Financeiro

<p align="center">
  <img src=".github/assets/screenshots/dashboard.png" alt="Dashboard Financy — Visão geral de saldo, receitas, despesas e transações recentes" width="100%" />
  <br />
  <sub><strong>Dashboard</strong> — Visão consolidada com saldo total, receitas/despesas do mês, transações recentes e resumo por categorias.</sub>
</p>

### Fluxos Principais

<table>
  <tr>
    <td width="50%" align="center">
      <img src=".github/assets/screenshots/transactions.png" alt="Listagem de Transações" width="100%" />
      <br />
      <sub><strong>Transações</strong> — Busca textual, filtros combinados por tipo, categoria e período, além de paginação.</sub>
    </td>
    <td width="50%" align="center">
      <img src=".github/assets/screenshots/categories.png" alt="Gestão de Categorias" width="100%" />
      <br />
      <sub><strong>Categorias</strong> — Cards com ícones Lucide, paletas semânticas, contadores de uso e total movimentado.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src=".github/assets/screenshots/profile.png" alt="Perfil do Usuário" width="100%" />
      <br />
      <sub><strong>Perfil</strong> — Atualização do nome de exibição e gerenciamento seguro da sessão ativa.</sub>
    </td>
    <td width="50%" align="center">
      <img src=".github/assets/screenshots/login.png" alt="Tela de Login" width="100%" />
      <br />
      <sub><strong>Login</strong> — Autenticação com e-mail, senha e opção "Lembrar de mim" (token de 30 dias).</sub>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Ver fluxos de Cadastro e Modais de Criação/Edição</strong></summary>

  <br />
  <table>
    <tr>
      <td width="50%" align="center">
        <img src=".github/assets/screenshots/register.png" alt="Tela de Cadastro" width="100%" />
        <br />
        <sub><strong>Cadastro</strong> — Criação de conta com validação de e-mail e senha mínima de 8 caracteres.</sub>
      </td>
      <td width="50%" align="center">
        <img src=".github/assets/screenshots/modal-transaction.png" alt="Modal Nova Transação" width="100%" />
        <br />
        <sub><strong>Nova Transação</strong> — Alternância Despesa/Receita, máscara monetária em BRL e vínculo opcional de categoria.</sub>
      </td>
    </tr>
    <tr>
      <td colspan="2" align="center">
        <img src=".github/assets/screenshots/modal-category.png" alt="Modal Nova Categoria" width="60%" />
        <br />
        <sub><strong>Nova Categoria</strong> — Seletor visual com 16 ícones temáticos e 7 paletas semânticas.</sub>
      </td>
    </tr>
  </table>

</details>

---

## 🎨 Design System & Identidade Visual

<p align="center">
  <img src=".github/assets/design-system.svg" alt="Financy Design System — Cores, Paletas e Tipografia" width="100%" />
</p>

A identidade visual do Financy é definida diretamente em [`frontend/src/index.css`](frontend/src/index.css) usando **`@theme` do Tailwind CSS v4** e a fonte **`Inter`**:

- **Tokens de Marca e Superfície:** `#1F6F43` (`brand-base`), `#124B2B` (`brand-dark`), escala neutra (`gray-100` a `gray-800`) e cores de feedback (`#19AD70` para receitas/sucesso e `#EF4444` para despesas/erro).
- **7 Paletas de Categorias:** `green`, `blue`, `purple`, `pink`, `red`, `orange` e `yellow` (com fallback `gray`), cada uma com variantes `dark`, `base` e `light` centralizadas em [`frontend/src/lib/colors.ts`](frontend/src/lib/colors.ts).
- **16 Ícones Lucide:** mapeados em [`frontend/src/components/ui/CategoryIcon.tsx`](frontend/src/components/ui/CategoryIcon.tsx) para representar trabalho, transporte, saúde, investimento, mercado, entretenimento, moradia, educação, viagem e outros contextos.
- **Biblioteca de Primitivos (`frontend/src/components/ui/`):** `Avatar`, `Button`, `CategoryIcon`, `ConfirmDeleteDialog`, `IconButton`, `Input`, `Modal` (sobre `@radix-ui/react-dialog`), `PaginationButton`, `Select`, `Tag` e `TransactionTypeBadge`.

---

## 🏗 Arquitetura de Ponta a Ponta

### Visão Macro (Front-end ↔ Back-end ↔ Dados)

```mermaid
flowchart LR
    U["Navegador / Usuário"] --> FE["React 18 + Vite<br/>React Router + Tailwind CSS v4"]
    FE --> RHF["React Hook Form + Zod<br/>Validação de formulários"]
    FE --> AC["Apollo Client 3<br/>InMemoryCache + AuthLink + ErrorLink"]
    AC -->|"HTTP POST /graphql<br/>Bearer JWT"| EX["Express 4 + CORS<br/>GET /health"]
    EX --> AS["Apollo Server 4<br/>Contexto JWT + Resolvers"]
    AS --> UT["Camada de Domínio<br/>money.ts · date.ts · search.ts · auth.ts"]
    AS --> PR["Prisma ORM 6"]
    PR --> DB[("SQLite<br/>User · Category · Transaction")]
```

### Autenticação JWT & Isolamento Multi-usuário

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuário
    participant FE as Front-end (Apollo Client)
    participant API as Express + Apollo Server
    participant DB as Prisma + SQLite

    User->>FE: Envia login (email, password, rememberMe)
    FE->>API: Mutation login(input)
    API->>DB: Busca User por email normalizado
    DB-->>API: User + passwordHash
    API->>API: bcrypt.compare() + signToken(userId, 1d ou 30d)
    API-->>FE: AuthPayload (token + user)
    FE->>FE: Persiste token e atualiza AuthContext

    Note over FE,API: Requisições autenticadas subsequentes
    FE->>API: Query/Mutation + Header Authorization Bearer JWT
    API->>API: verifyToken(token) injeta userId no GraphQLContext
    API->>API: requireAuth(ctx) valida sessão ativa
    API->>DB: Consulta filtrada estritamente por where userId
    DB-->>API: Dados pertencentes apenas ao usuário autenticado
    API-->>FE: Resposta GraphQL tipada
```

> [!NOTE]
> **Banco local sem fricção:** o Financy utiliza **SQLite** via Prisma (`backend/prisma/dev.db`), eliminando a necessidade de subir Docker ou serviços externos para desenvolvimento e testes locais. A exclusão de uma categoria aplica `onDelete: SetNull` nas transações associadas, preservando o histórico financeiro do usuário.

> [!TIP]
> Caso o token JWT expire ou seja invalidado, o `errorLink` em [`frontend/src/lib/apollo.ts`](frontend/src/lib/apollo.ts) intercepta o código `UNAUTHENTICATED`, limpa a sessão local e redireciona o usuário automaticamente para a tela de login.

---

## 📁 Estrutura do Projeto & Divisão de Pastas

O repositório é organizado em dois pacotes independentes (`backend/` e `frontend/`) com ciclo de build, dependências e variáveis de ambiente próprios, além da pasta `.github/assets/` dedicada à identidade visual e documentação do projeto.

### Visão da Raiz

```text
financy/
├── .github/
│   └── assets/                  # Banner SVG, Design System SVG e screenshots da UI
├── backend/                     # API GraphQL (Express + Apollo Server + Prisma + SQLite)
├── frontend/                    # SPA React (Vite + TypeScript + Apollo Client + Tailwind v4)
└── README.md                    # Documentação principal do projeto
```

### Back-end (`backend/`)

```text
backend/
├── prisma/
│   ├── migrations/
│   │   ├── 20261201162031_init/
│   │   │   └── migration.sql    # DDL inicial de User, Category e Transaction
│   │   └── migration_lock.toml
│   ├── dev.db                   # Banco SQLite local (gerado após migrate/execução)
│   └── schema.prisma            # Modelos, índices e relações (Cascade / SetNull)
├── src/
│   ├── config/
│   │   └── env.ts               # Leitura e validação de PORT, JWT_SECRET, DATABASE_URL, CORS_ORIGIN
│   ├── graphql/
│   │   ├── resolvers/
│   │   │   ├── auth.ts          # register, login, me, updateProfile
│   │   │   ├── categories.ts    # CRUD de categorias, categorySummary e contadores
│   │   │   ├── transactions.ts  # CRUD de transações, filtros, paginação, períodos e dashboard
│   │   │   └── index.ts         # Agregação dos resolvers
│   │   ├── context.ts           # Tipagem de GraphQLContext (prisma + userId)
│   │   └── typeDefs.ts          # Schema GraphQL completo (Enums, Types, Inputs, Queries, Mutations)
│   ├── lib/
│   │   └── prisma.ts            # Instância compartilhada do PrismaClient
│   ├── utils/
│   │   ├── auth.ts              # Hash bcrypt, JWT sign/verify, Bearer extractor e requireAuth
│   │   ├── date.ts              # Normalização UTC noon e cálculo de intervalo mensal
│   │   ├── errors.ts            # Fábricas de GraphQLError padronizadas
│   │   ├── money.ts             # Conversão segura reais <-> centavos (toCents / fromCents)
│   │   └── search.ts            # Normalização NFD sem acentos para busca em português
│   ├── app.ts                   # Bootstrap Express, CORS, /health e middleware /graphql
│   └── index.ts                 # Inicialização do servidor HTTP na porta configurada
├── tests/
│   └── graphql.integration.test.ts  # Suíte de 14 testes integrados com Vitest
├── .env.example                 # Template de variáveis do back-end
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

| Camada / Pasta           | Responsabilidade                                                                                                                     |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| `src/config/`            | Centraliza variáveis de ambiente com fallback seguro em dev e validação estrita de `JWT_SECRET` em produção.                         |
| `src/lib/`               | Exporta o cliente Prisma (`PrismaClient`) reutilizado pela aplicação e pelos testes.                                                 |
| `src/utils/`             | Reúne regras puras de domínio: criptografia/JWT, conversão monetária em centavos, datas UTC noon, busca sem acentos e erros GraphQL. |
| `src/graphql/resolvers/` | Implementa as regras de negócio de autenticação, categorias, transações e agregações do dashboard com isolamento por `userId`.       |
| `prisma/migrations/`     | Versiona o schema do SQLite de forma determinística via `prisma migrate`.                                                            |
| `tests/`                 | Executa testes de integração ponta a ponta contra uma instância real do Express + Apollo Server + Prisma.                            |

### Front-end (`frontend/`)

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/
│   │   ├── logo-full.svg        # Logotipo completo Financy
│   │   └── logo-icon.svg        # Símbolo da marca
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppLayout.tsx    # Navbar superior, navegação ativa e container principal
│   │   │   └── RouteGuards.tsx  # ProtectedRoute e PublicOnlyRoute
│   │   ├── modals/
│   │   │   ├── CategoryModal.tsx     # Criação/edição de categoria (ícone + cor)
│   │   │   └── TransactionModal.tsx  # Criação/edição de transação (máscara BRL + Zod)
│   │   └── ui/
│   │       ├── Avatar.tsx
│   │       ├── Button.tsx
│   │       ├── CategoryIcon.tsx      # 16 ícones Lucide + paleta semântica
│   │       ├── ConfirmDeleteDialog.tsx
│   │       ├── IconButton.tsx
│   │       ├── Input.tsx
│   │       ├── Modal.tsx             # Wrapper acessível sobre @radix-ui/react-dialog
│   │       ├── PaginationButton.tsx
│   │       ├── Select.tsx
│   │       ├── Tag.tsx
│   │       ├── TransactionTypeBadge.tsx
│   │       └── index.ts
│   ├── contexts/
│   │   └── AuthContext.tsx      # Estado global de autenticação, login, logout e usuário atual
│   ├── graphql/
│   │   └── operations.ts        # Queries e Mutations GraphQL usadas pelo Apollo Client
│   ├── lib/
│   │   ├── apollo.ts            # HttpLink, authLink (Bearer), errorLink e InMemoryCache
│   │   ├── auth.ts              # Persistência e leitura do token de sessão
│   │   ├── colors.ts            # Definição das 7 paletas de categorias
│   │   └── format.ts            # Formatação BRL, datas e helpers de input monetário
│   ├── pages/
│   │   ├── CategoriesPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── ProfilePage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── TransactionsPage.tsx
│   ├── types/
│   │   └── graphql.ts           # Interfaces TypeScript espelhando o schema GraphQL
│   ├── App.tsx                  # Roteamento (React Router v7) + Toaster (Sonner)
│   ├── index.css                # Tokens @theme do Tailwind CSS v4
│   ├── main.tsx                 # Entry point com ApolloProvider e BrowserRouter
│   └── vite-env.d.ts
├── .env.example                 # Template com VITE_BACKEND_URL
├── index.html
├── package.json
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

| Camada / Pasta           | Responsabilidade                                                                                             |
| :----------------------- | :----------------------------------------------------------------------------------------------------------- |
| `src/assets/`            | Armazena os SVGs oficiais da marca exibidos na navbar e telas de autenticação.                               |
| `src/components/ui/`     | Componentes de interface puros, reutilizáveis e desacoplados de regra de negócio.                            |
| `src/components/layout/` | Estrutura compartilhada das páginas autenticadas e guardas de rota pública/privada.                          |
| `src/components/modals/` | Fluxos completos de formulário em modal integrados ao Apollo Client e Zod.                                   |
| `src/contexts/`          | Gerencia o ciclo de vida da sessão autenticada e expõe `useAuth()`.                                          |
| `src/graphql/`           | Centraliza todas as operações GraphQL (`gql`) consumidas pelas páginas e modais.                             |
| `src/lib/`               | Clientes e utilitários transversais: Apollo Client, storage de token, paletas de cor e formatação BRL/datas. |
| `src/pages/`             | Telas principais da aplicação conectadas às rotas do React Router.                                           |
| `src/types/`             | Contratos TypeScript para tipar respostas e inputs do GraphQL no cliente.                                    |

### Anatomia de uma Funcionalidade de Ponta a Ponta (Criar Transação)

1. **Modal & Formulário ([`TransactionModal.tsx`](frontend/src/components/modals/TransactionModal.tsx)):** o usuário escolhe `EXPENSE` ou `INCOME`, informa descrição, data, valor mascarado em reais (`0,00`) e uma categoria opcional.
2. **Validação Client-side (`Zod + React Hook Form`):** o schema valida descrição não vazia, data preenchida e valor monetário maior que zero antes de disparar qualquer requisição.
3. **Transporte (`Apollo Client`):** `CREATE_TRANSACTION_MUTATION` é enviada para `/graphql` com o header `Authorization: Bearer <token>` injetado pelo `authLink`.
4. **Resolver & Regras de Domínio ([`transactions.ts`](backend/src/graphql/resolvers/transactions.ts)):** o servidor valida a sessão com `requireAuth(ctx)`, verifica se a categoria informada pertence ao usuário, converte o valor para centavos via `toCents()` e normaliza a data para UTC noon via `normalizeDate()`.
5. **Persistência (`Prisma + SQLite`):** o registro é gravado na tabela `Transaction` com `amountInCents` e `userId`.
6. **Sincronização da UI (`refetchQueries`):** ao concluir a mutation, o modal solicita o refetch de `DASHBOARD_SUMMARY_QUERY`, `TRANSACTIONS_QUERY`, `CATEGORIES_QUERY`, `CATEGORY_SUMMARY_QUERY` e `AVAILABLE_PERIODS_QUERY`, atualizando cards, listagem e períodos instantaneamente.

---

## 🔌 Contrato da API GraphQL

Endpoint único em `POST /graphql` (além de `GET /health` retornando `{ "status": "ok" }`), definido em [`backend/src/graphql/typeDefs.ts`](backend/src/graphql/typeDefs.ts).

| Tipo       | Operação                               | Descrição                                                            | Autenticação |
| :--------- | :------------------------------------- | :------------------------------------------------------------------- | :----------: |
| `Query`    | `me`                                   | Retorna os dados do usuário autenticado                              |     JWT      |
| `Query`    | `categories`                           | Lista todas as categorias do usuário com contadores e totais         |     JWT      |
| `Query`    | `category(id)`                         | Busca uma categoria específica do usuário                            |     JWT      |
| `Query`    | `categorySummary`                      | Total de categorias, transações e categoria mais utilizada           |     JWT      |
| `Query`    | `transactions(filter, page, pageSize)` | Lista paginada com busca, tipo, categoria, mês e ano                 |     JWT      |
| `Query`    | `transaction(id)`                      | Busca uma transação específica do usuário                            |     JWT      |
| `Query`    | `availablePeriods`                     | Lista pares `{ month, year }` com transações existentes              |     JWT      |
| `Query`    | `dashboardSummary(month, year)`        | Saldo total, receitas/despesas do mês, recentes e top categorias     |     JWT      |
| `Mutation` | `register(input)`                      | Cria conta e retorna `AuthPayload` (`token` + `user`)                |   Pública    |
| `Mutation` | `login(input)`                         | Autentica credenciais e gera JWT (`1d` ou `30d` com `rememberMe`)    |   Pública    |
| `Mutation` | `updateProfile(input)`                 | Atualiza o nome do usuário autenticado                               |     JWT      |
| `Mutation` | `createCategory(input)`                | Cria categoria com título, descrição opcional, ícone e cor           |     JWT      |
| `Mutation` | `updateCategory(id, input)`            | Atualiza campos da categoria do usuário                              |     JWT      |
| `Mutation` | `deleteCategory(id)`                   | Remove categoria (transações vinculadas recebem `categoryId = null`) |     JWT      |
| `Mutation` | `createTransaction(input)`             | Cria receita ou despesa convertendo valor para centavos              |     JWT      |
| `Mutation` | `updateTransaction(id, input)`         | Atualiza transação pertencente ao usuário                            |     JWT      |
| `Mutation` | `deleteTransaction(id)`                | Remove transação pertencente ao usuário                              |     JWT      |

<details>
  <summary><strong>Exemplos prontos para testar no Apollo Sandbox</strong></summary>

```graphql
# 1. Criar conta
mutation Register {
  register(
    input: {
      name: "Maria Silva"
      email: "maria@financy.dev"
      password: "Password123!"
    }
  ) {
    token
    user {
      id
      name
      email
    }
  }
}

# 2. Criar categoria (enviar header Authorization: Bearer <token>)
mutation CreateCategory {
  createCategory(
    input: {
      title: "Alimentação"
      description: "Restaurantes e mercado"
      icon: "utensils"
      color: "green"
    }
  ) {
    id
    title
    icon
    color
  }
}

# 3. Consultar resumo do Dashboard (enviar header Authorization: Bearer <token>)
query Dashboard {
  dashboardSummary {
    totalBalance
    monthlyIncome
    monthlyExpense
    recentTransactions {
      id
      description
      type
      amount
      date
    }
  }
}
```

</details>

---

## 🚀 Guia Completo — Como Rodar de Ponta a Ponta

### Pré-requisitos

- **Node.js** (v20+ recomendado)
- **npm**
- **Git**

### 1. Clonar o repositório

```bash
git clone https://github.com/vilarjp/financy.git
cd financy
```

### 2. Configurar e rodar o Back-end

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Valide se a API está respondendo:

```bash
curl http://localhost:4000/health
# Resposta esperada: {"status":"ok"}
```

> [!TIP]
> Com o back-end em execução, você pode abrir `http://localhost:4000/graphql` no navegador para explorar o schema e executar operações no **Apollo Sandbox**.

### 3. Configurar e rodar o Front-end

Em um novo terminal, a partir da raiz do projeto:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Acesse a aplicação em **`http://localhost:5173`**.

> [!NOTE]
> Se o arquivo `frontend/.env` estiver com `VITE_BACKEND_URL=` vazio, o Apollo Client utiliza automaticamente `http://localhost:4000/graphql` como fallback em desenvolvimento.

### Variáveis de Ambiente

Valores baseados exatamente em [`backend/.env.example`](backend/.env.example) e [`frontend/.env.example`](frontend/.env.example):

| Pacote     | Variável           | Exemplo / Padrão em Dev                           | Descrição                                            |
| :--------- | :----------------- | :------------------------------------------------ | :--------------------------------------------------- |
| `backend`  | `JWT_SECRET`       | `sua-chave-secreta` (obrigatória em `production`) | Segredo usado para assinar e verificar tokens JWT    |
| `backend`  | `DATABASE_URL`     | `file:./dev.db`                                   | String de conexão do SQLite usada pelo Prisma        |
| `backend`  | `PORT`             | `4000`                                            | Porta HTTP do servidor Express + Apollo              |
| `backend`  | `CORS_ORIGIN`      | `http://localhost:5173`                           | Origens permitidas no CORS (separadas por vírgula)   |
| `frontend` | `VITE_BACKEND_URL` | `http://localhost:4000` (opcional em dev)         | URL base do back-end ou endpoint `/graphql` completo |

### Scripts Disponíveis

#### Back-end (`backend/package.json`)

| Script                    | Comando                  | Finalidade                                          |
| :------------------------ | :----------------------- | :-------------------------------------------------- |
| `npm run dev`             | `tsx watch src/index.ts` | Inicia a API em modo desenvolvimento com hot-reload |
| `npm run build`           | `tsc`                    | Compila TypeScript para `dist/`                     |
| `npm start`               | `node dist/index.js`     | Executa o build compilado em produção               |
| `npm test`                | `vitest run`             | Executa a suíte de testes de integração             |
| `npm run typecheck`       | `tsc --noEmit`           | Verifica tipagem estática sem gerar arquivos        |
| `npm run prisma:generate` | `prisma generate`        | Gera o Prisma Client a partir do `schema.prisma`    |
| `npm run prisma:migrate`  | `prisma migrate dev`     | Cria e aplica novas migrations em desenvolvimento   |

#### Front-end (`frontend/package.json`)

| Script              | Comando                | Finalidade                                  |
| :------------------ | :--------------------- | :------------------------------------------ |
| `npm run dev`       | `vite`                 | Sobe o servidor de desenvolvimento Vite     |
| `npm run build`     | `tsc -b && vite build` | Valida tipos e gera o bundle de produção    |
| `npm run typecheck` | `tsc --noEmit`         | Verifica tipagem estática do front-end      |
| `npm run preview`   | `vite preview`         | Serve localmente o bundle gerado em `dist/` |

---

## 🧪 Testes & Qualidade

Para executar a suíte de testes de integração do back-end e validar tipos/build em ambos os pacotes:

```bash
# Back-end: testes integrados + typecheck + build
cd backend
npm test
npm run typecheck && npm run build

# Front-end: typecheck + build de produção
cd ../frontend
npm run typecheck && npm run build
```

### Cobertura da Suíte Vitest (`backend/tests/graphql.integration.test.ts`)

São **14 testes de integração** executados contra a aplicação Express + Apollo Server + banco SQLite isolado:

- **Health & CORS (1 teste):** valida `GET /health` (`status: ok`) e cabeçalhos CORS.
- **Auth & Profile (6 testes):** cadastro com normalização de e-mail, rejeição de e-mail duplicado, senha mínima de 8 caracteres, login com expiração `1d` vs `30d` (`rememberMe`), rejeição de senha incorreta, consulta `me` e atualização exclusiva do nome em `updateProfile`.
- **Categories & CategorySummary (1 teste):** CRUD completo de categorias, contadores de transações e `categorySummary`.
- **Transactions, Filters, Pagination, Dashboard & Periods (1 teste):** CRUD de transações, busca sem acentos, filtros combinados, paginação, `dashboardSummary`, `availablePeriods` e comportamento `SetNull` ao excluir categoria.
- **Multi-user Isolation (1 teste):** garante que um Usuário B não consegue ler, alterar, excluir ou referenciar categorias e transações do Usuário A.
- **Validation & Edge Cases (4 testes):** rejeição de datas inválidas sem rollover, valores `<= 0` ou acima do limite seguro de 32 bits, parâmetros de paginação fora do intervalo e cálculo de `totalBalance` negativo.

---

<p align="center">
  <sub>Construído com foco em clareza financeira, segurança de dados e engenharia de produto.</sub>
</p>
