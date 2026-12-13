# SupportDesk Backend

Backend-first API for SupportDesk (auth, roles, documents, and grounded answers).

## Stack

- TypeScript, Express, Prisma, PostgreSQL + `pgvector`
- OpenAI embeddings (`text-embedding-3-small`) and chat (`gpt-4o-mini`)
- Tests: Node.js `node:test` via `tsx`, plus Supertest (OpenAI mocked)

## Setup

You (the human) run database migrations. Agents must request explicit permission before applying migrations (`prisma migrate …`, `db push`, schema-mutating `db execute`, etc.). See `AGENTS.md` §7.5 and TECH-007.

Postgres must use a `pgvector`-enabled image (see `docker-compose.yml`). If you previously used plain `postgres:16-alpine`, recreate the container/volume so the `vector` extension can install.

```powershell
docker compose up -d
copy .env.example .env
# set OPENAI_API_KEY in .env for live ask/upload embedding
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

### pgAdmin

`docker compose up -d` also starts pgAdmin at [http://localhost:5050](http://localhost:5050).

- Login: `admin@example.com` / `admin`
- Add a server → Host: `postgres` (Docker service name), Port: `5432`, Database: `supportdesk`, Username/Password: `supportdesk` / `supportdesk`

## Tests

```powershell
npm test
```

Tests inject a fake LLM client; they do not call OpenAI.

## Main endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/login` | — | Returns JWT |
| GET | `/auth/me` | Bearer | Current user |
| POST | `/agents` | Administrator | Create Support Agent |
| DELETE | `/agents/:id` | Administrator | Hard-delete Support Agent |
| POST | `/documents` | Administrator | Upload a PDF, `.txt`, or `.md` document (embeds chunks before `READY`) |
| GET | `/documents` | Administrator | List documents and statuses |
| GET | `/documents/:id` | Administrator | Document metadata and status |
| PUT | `/documents/:id` | Administrator | Replace a document file |
| DELETE | `/documents/:id` | Administrator | Hard-delete a document |
| POST | `/answers` | Support Agent | Ask a question; returns grounded answer + sources or insufficient evidence |
