# API da Loja de Eletrônicos

API REST para administrar o catálogo da loja virtual do Projeto PTAC. O recurso `products` permite cadastro, consulta, atualização e exclusão lógica em SQLite. Usuários podem ser persistidos em JSON ou MongoDB Atlas via Prisma, conforme a configuração.

## Executar

Requer Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

O servidor inicia em `http://localhost:3000`. As rotas de saúde e de recursos também são versionadas.

### CORS e interface React

A API permite por padrão a origem local do Vite (`http://localhost:5173`). Em outro ambiente, configure `FRONTEND_ORIGIN` com a origem exata do frontend. O middleware responde às requisições preflight `OPTIONS`.

Há um cliente React mínimo em `client/` para listar e cadastrar usuários. Com a API em execução, abra outro terminal:

```bash
cd client
npm install
npm run dev
```

Copie `client/.env.example` para `client/.env` se a API não estiver em `http://localhost:3000`. O cliente apresenta estados de carregamento, erro e sucesso e atualiza a lista sem recarregar a página.

### Persistência de usuários

JSON (`data/users.json`) continua sendo o padrão. Para usar Atlas pelo Prisma, copie `.env.example` para `.env`, defina `USERS_STORAGE=prisma` e preencha `DATABASE_URL` com a connection string do seu cluster. O schema em `prisma/schema.prisma` declara o ObjectId, o email único e os timestamps.

```bash
cp -n .env.example .env
cp -n client/.env.example client/.env
# Edite .env localmente: USERS_STORAGE=prisma e DATABASE_URL=<URI do Atlas>
npm run prisma:push
npm run prisma:generate
```

O `cp -n` preserva arquivos `.env` existentes. URL-encode caracteres especiais na senha da connection string. O `db push` altera o banco indicado por `DATABASE_URL`; confira a URI antes de executá-lo. A conexão real e o `db push` não foram executados porque nenhuma URI Atlas foi fornecida. Documentos antigos gravados pelo driver precisam ter `createdAt` preenchido e datas `deletedAt`/`updatedAt` convertidas para BSON Date antes de usar o schema Prisma; `db push` não converte os dados existentes. A versão Prisma 6.19.3 está fixada porque o suporte MongoDB não está disponível na linha Prisma 7, conforme a documentação oficial.

## Primeiros passos com Express

Rotas introdutórias para praticar respostas HTTP, parâmetros de caminho e query params ficam sob `/api/v1`:

| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/v1` | Texto `Hello, world!` |
| GET | `/api/v1/json` | JSON com mensagem e timestamp |
| GET | `/api/v1/saudar/:nome` | Saudação com o nome informado |
| GET | `/api/v1/health` | `{ "status": "ok" }` |
| GET | `/api/v1/soma/:a/:b` | `{ "soma": número }`; parâmetros inválidos retornam 400 |
| GET | `/api/v1/echo` | JSON com todos os query params recebidos |

Exemplos: `/api/v1/saudar/Ana`, `/api/v1/soma/2/3` e `/api/v1/echo?nome=ana&idade=20`.

Todas as rotas CRUD são versionadas. Produtos usam `/api/v1/products` ou `/api/v2/products`; usuários usam `/api/v1/users` (lista no formato legado de array) ou `/api/v2/users` (envelope paginado). Não há aliases CRUD sem versão.

As listas `/api/v1/products`, `/api/v2/products` e `/api/v2/users` respondem com `{ data, meta }`. Elas aceitam `page` (padrão `1`), `limit` (padrão `20`, máximo `100`) e `sort=campo`/`sort=-campo`. Produtos podem ser filtrados por `nome`, `search` e `min`; usuários por `nome` e `email`. Os resultados são filtrados, ordenados e só então paginados. `/api/v1/users` mantém uma lista JSON simples.

As operações de atualização seguem a semântica REST: `PUT` exige os campos obrigatórios e substitui os dados editáveis, enquanto `PATCH` preserva campos não enviados. No PATCH, `id`, `createdAt` e `updatedAt` são ignorados e `updatedAt` é atualizado pelo servidor.

Routers versionados ficam em `routes/v1/` e `routes/v2/`; eles delegam aos controllers sem regras de negócio.

### Middlewares da Aula 07

A fila global registra `express.json()` antes do logger e das rotas; o logger registra método, URL, status e duração no evento `finish`. Rotas inexistentes passam pelo middleware 404 e o handler central de erros fica por último, mantendo o formato padrão das respostas.

O middleware Zod `valida(schema)` é aplicado às rotas POST e PUT de produtos e usuários, além dos PATCH com body. Erros de validação, recursos inexistentes e falhas inesperadas passam pelo handler central e usam o mesmo formato `{ status, titulo, detalhe, timestamp }`. A rota de demonstração `GET /api/v1/provocar-erro` chama `next(error)` e só fica registrada fora de `NODE_ENV=production`; o detalhe interno continua oculto na resposta 500 e é registrado no servidor.

### Exercícios de POST — Usuários

`POST /api/v1/users` recebe `{ "nome": "...", "email": "..." }` e retorna o usuário criado com status `201`. `nome` e `email` são obrigatórios; email inválido retorna `400` e email duplicado (ignorando maiúsculas/minúsculas) retorna `409`.

`POST /api/v1/users/batch` recebe um array desses objetos e retorna os usuários criados com status `201`. O lote é validado integralmente: se houver email duplicado no banco ou no próprio lote, nenhum usuário é gravado e a resposta é `409`.

`PUT /api/v1/users/:id` substitui `nome` e `email`, mantendo o ID da URL; ambos os campos são obrigatórios. `PATCH /api/v1/users/:id` mescla `nome` e/ou `email`, ignora `id`, `createdAt` e `updatedAt` do corpo e atualiza `updatedAt` automaticamente. As duas rotas retornam `404` para IDs inexistentes e `409` para email duplicado.

`GET /api/v2/users?page=2&limit=5&nome=ana&email=gmail&sort=-nome` filtra por correspondência parcial, ordena e retorna a segunda página. `meta` inclui `total`, `page`, `limit` e `totalPages`.

### Esboço de autenticação

`services/auth.service.js` contém um rascunho comentado de como localizar o usuário pelo e-mail com `usersModel.findAll`, recarregá-lo com `findById` e comparar a senha usando um verificador de hash.

**Troca de JSON por MongoDB (3 frases):** O service continua concentrado nas regras de autenticação e chama a mesma interface do model. A implementação do model usa Prisma para consultar a coleção MongoDB, sem exigir que controller e service conheçam detalhes do armazenamento. Assim, separar as camadas reduz o impacto da migração, embora consultas, índices e tratamento de falhas do banco precisem ser adaptados no model.

### Exercícios de DELETE — Soft delete

`DELETE /api/v1/users/:id` marca o usuário com `deletedAt` e retorna `204`. Usuários removidos não aparecem nas listagens nem em `GET /api/v1/users/:id`.
`DELETE /api/v1/users/:id?force=true` remove o usuário definitivamente.
`PATCH /api/v1/users/:id/restore` restaura um usuário removido.

Produtos usam soft delete nas rotas `DELETE /api/v1/products/:id` e podem ser restaurados com `PATCH /api/v1/products/:id/restore`. A segunda exclusão retorna `409` e o recurso restaurado volta às listagens.

### Contrato v1 — Usuários

| Método | Rota | Corpo enviado | Resposta de sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/v1/users` | — | `200: User[]` | 400, 500 |
| GET | `/api/v1/users/:id` | — | `200: User` | 400, 404 |
| POST | `/api/v1/users` | `{ nome, email }` | `201: User` | 400, 409 |
| PUT | `/api/v1/users/:id` | `{ nome, email }` | `200: User` | 400, 404, 409 |
| PATCH | `/api/v1/users/:id` | campos parciais | `200: User` | 400, 404, 409 |
| DELETE | `/api/v1/users/:id` | — | `204: sem corpo` | 400, 404, 409 |

### Contrato v2 — Usuários

| Método | Rota | Corpo enviado | Resposta de sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/v2/users` | — | `200: { data: User[], meta }` | 400, 500 |
| GET | `/api/v2/users/:id` | — | `200: { data: User, meta: null }` | 400, 404 |
| POST | `/api/v2/users` | `{ nome, email }` | `201: { data: User, meta: null }` | 400, 409 |
| PUT | `/api/v2/users/:id` | `{ nome, email }` | `200: { data: User, meta: null }` | 400, 404, 409 |
| PATCH | `/api/v2/users/:id` | campos parciais | `200: { data: User, meta: null }` | 400, 404, 409 |
| DELETE | `/api/v2/users/:id` | — | `204: sem corpo` | 400, 404, 409 |

O DTO público de usuário contém somente `id`, `nome`, `email` e `createdAt`. Campos internos como `deletedAt`, `updatedAt`, `passwordHash` ou `_id` não são serializados.

## Contrato da API

### API v1 — Produtos

A v1 mantém o formato de produto: listas retornam `{ data, meta }`, e operações sobre um produto retornam o produto diretamente. Os campos são filtrados pelo DTO público.

| Método | Rota | Corpo enviado | Resposta de sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/v1/products` | — | `200: { data: Product[], meta }` | 400 |
| GET | `/api/v1/products/:id` | — | `200: Product` | 400, 404 |
| POST | `/api/v1/products` | `{ name, category, price, stock, description? }` | `201: Product` | 400 |
| PUT | `/api/v1/products/:id` | `{ name, category, price, stock, description? }` | `200: Product` | 400, 404 |
| PATCH | `/api/v1/products/:id` | Campos de produto parciais | `200: Product` | 400, 404 |
| PATCH | `/api/v1/products/:id/restore` | — | `200: Product` | 400, 404, 409 |
| DELETE | `/api/v1/products/:id` | — | `204: sem corpo` | 400, 404, 409 |

`GET /api/v1/products` aceita `page` (padrão `1`), `limit` (padrão `20`, máximo `100`), `nome`, `search`, `min` (preço mínimo, inclusive) e `sort`. A ordenação aceita `nome`, `preco`, `id`, `category`, `stock`, `createdAt` e `updatedAt`; use `-` para ordem decrescente. `min` deve ser um número não negativo.

### API v2 — Produtos

A v2 convive com a v1 e usa `{ data, meta }` nas respostas com corpo. Na listagem, `meta` contém os campos de paginação; nas operações de item, `meta` é `null`. A exclusão continua retornando `204` sem corpo.

`GET /api/v2/products` aceita os mesmos filtros, ordenação e paginação da v1.

| Método | Rota | Corpo enviado | Resposta de sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/v2/products` | — | `200: { data: Product[], meta }` | 400 |
| GET | `/api/v2/products/:id` | — | `200: { data: Product, meta: null }` | 400, 404 |
| POST | `/api/v2/products` | `{ name, category, price, stock, description? }` | `201: { data: Product, meta: null }` | 400 |
| PUT | `/api/v2/products/:id` | `{ name, category, price, stock, description? }` | `200: { data: Product, meta: null }` | 400, 404 |
| PATCH | `/api/v2/products/:id` | Campos de produto parciais | `200: { data: Product, meta: null }` | 400, 404 |
| PATCH | `/api/v2/products/:id/restore` | — | `200: { data: Product, meta: null }` | 400, 404, 409 |
| DELETE | `/api/v2/products/:id` | — | `204: sem corpo` | 400, 404, 409 |

### Formato de erros

Todos os erros usam o mesmo formato, inclusive validação, 404 e falhas inesperadas:

```json
{
  "status": 400,
  "titulo": "Dados inválidos",
  "detalhe": "Dados inválidos: nome: nome é obrigatório.",
  "timestamp": "2026-10-23T21:00:00.000Z"
}
```

Erros inesperados retornam detalhe genérico para não expor informações internas; a causa é registrada no servidor.

### Exemplos com curl

Listar produtos na v1:

```bash
curl "http://localhost:3000/api/v1/products"
```

Cadastrar um produto na v1:

```bash
curl -X POST "http://localhost:3000/api/v1/products" \
  -H "Content-Type: application/json" \
  -d '{ "name": "Fone de ouvido", "category": "Áudio", "price": 199.9, "stock": 10 }'
```

Listar produtos na v2:

```bash
curl "http://localhost:3000/api/v2/products"
```

Listar usuários no contrato legado da v1 e no envelope paginado da v2:

```bash
curl "http://localhost:3000/api/v1/users"
curl "http://localhost:3000/api/v2/users?page=1&limit=20"
```

Cadastrar um usuário:

```bash
curl -X POST "http://localhost:3000/api/v1/users" \
  -H "Content-Type: application/json" \
  -d '{ "nome": "Ana", "email": "ana@example.com" }'
```

O Insomnia pode usar `base_url = http://localhost:3000/api/v1` para as chamadas da v1 e `base_url = http://localhost:3000/api/v2` para a v2.
