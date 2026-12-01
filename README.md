# Financy

Aplicação fullstack de gerenciamento financeiro pessoal, permitindo controle de transações (receitas e despesas), organização por categorias personalizadas, acompanhamento de saldo e métricas mensais em tempo real, com isolamento completo de dados por usuário.

---

## Estrutura do Projeto

```text
financy/
├── backend/          # API GraphQL (Express + Apollo Server + Prisma + SQLite)
│   ├── prisma/       # Schema Prisma e migrations SQLite
│   ├── src/          # Resolvers, schema GraphQL, autenticação JWT e regras de negócio
│   └── .env.example  # Exemplo de variáveis de ambiente do back-end
├── frontend/         # SPA React (Vite + TypeScript + TailwindCSS + Apollo Client)
│   ├── src/          # Páginas, componentes, modais, hooks e operações GraphQL
│   └── .env.example  # Exemplo de variáveis de ambiente do front-end
└── README.md
```

---

## Stack Tecnológica

### Back-end (`backend/`)
- **TypeScript** & **Node.js**
- **Express** + **Apollo Server (`@apollo/server`)** + **GraphQL**
- **Prisma ORM** + **SQLite**
- **JWT (`jsonwebtoken`)** + **bcryptjs** para autenticação
- **Zod** para validação de entradas
- **Vitest** para testes automatizados

### Front-end (`frontend/`)
- **React 18** + **TypeScript** + **Vite**
- **TailwindCSS v4** + **Radix UI (`@radix-ui/react-dialog`)** + **Lucide React**
- **Apollo Client (`@apollo/client`)** para integração GraphQL e cache
- **React Router DOM** para roteamento e guardas de rota
- **React Hook Form** + **Zod** para formulários e validações
- **Sonner** para notificações toast

---

## Funcionalidades Implementadas

- **Autenticação & Guardas de Rota:** Cadastro de conta, login com e-mail e senha, persistência de sessão via JWT, redirecionamento automático de rotas protegidas quando deslogado e logout.
- **Dashboard:** Resumo financeiro com **Saldo Total**, **Receitas do Mês**, **Despesas do Mês**, listagem das **5 transações recentes** e resumo das **5 principais categorias**.
- **Transações (CRUD completo):** Criação, edição e exclusão (com modal de confirmação) de receitas e despesas, busca por descrição (com suporte a acentuação), filtros por tipo (Entrada/Saída), categoria e período (mês/ano), e paginação (10 itens por página).
- **Categorias (CRUD completo):** Criação, edição e exclusão (com modal de confirmação) de categorias com título, descrição, ícone e cor personalizados, além de KPIs (total de categorias, total de transações e categoria mais utilizada).
- **Perfil do Usuário:** Visualização do e-mail (desabilitado para edição), atualização do nome completo com persistência e encerramento de sessão.
- **Isolamento Multi-usuário:** Todas as queries e mutations no back-end são escopadas pelo usuário autenticado.

---

## Variáveis de Ambiente

### Back-end (`backend/.env.example`)
Crie `backend/.env` a partir de `backend/.env.example`:

```env
JWT_SECRET=sua_chave_secreta_jwt
DATABASE_URL="file:./dev.db"
PORT=4000
CORS_ORIGIN=http://localhost:5173
```

### Front-end (`frontend/.env.example`)
Crie `frontend/.env` a partir de `frontend/.env.example`:

```env
VITE_BACKEND_URL=http://localhost:4000/graphql
```

---

## Como Executar Localmente

### 1. Instalar dependências

```bash
# Back-end
cd backend
npm install

# Front-end
cd ../frontend
npm install
```

### 2. Configurar variáveis de ambiente e banco de dados (SQLite)

```bash
cd backend
cp .env.example .env
# Edite backend/.env preenchendo JWT_SECRET e DATABASE_URL="file:./dev.db"

# Gerar Prisma Client e aplicar migrations
npx prisma generate
npx prisma migrate deploy
```

```bash
cd ../frontend
cp .env.example .env
# Edite frontend/.env preenchendo VITE_BACKEND_URL=http://localhost:4000/graphql
```

### 3. Iniciar os servidores em desenvolvimento

Em dois terminais separados:

```bash
# Terminal 1 — Back-end (porta 4000)
cd backend
npm run dev
```

```bash
# Terminal 2 — Front-end (porta 5173)
cd frontend
npm run dev
```

Acesse a aplicação em `http://localhost:5173` (health check do back-end disponível em `http://localhost:4000/health`).

---

## Verificação, Build e Testes

### Back-end (`backend/`)
```bash
npm run typecheck
npm run build
npm test
```

### Front-end (`frontend/`)
```bash
npm run typecheck
npm run build
```
