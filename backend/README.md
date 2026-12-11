# SupportDesk Backend

Backend-first API for SupportDesk (auth, roles, and document management).

## Stack

- TypeScript, Express, Prisma, PostgreSQL
- Tests: Node.js `node:test` via `tsx`, plus Supertest

## Setup

You (the human) run database migrations. Agents must request explicit permission before applying migrations (`prisma migrate …`, `db push`, schema-mutating `db execute`, etc.). See `AGENTS.md` §7.5 and TECH-007.

```powershell
docker compose up -d
copy .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

## Tests

```powershell
npm test
```

## Main endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/login` | — | Returns JWT |
| GET | `/auth/me` | Bearer | Current user |
| POST | `/agents` | Administrator | Create Support Agent |
| DELETE | `/agents/:id` | Administrator | Hard-delete Support Agent |
| POST | `/documents` | Administrator | Upload a PDF, `.txt`, or `.md` document |
| GET | `/documents` | Administrator | List documents and statuses |
| GET | `/documents/:id` | Administrator | Document metadata and status |
| PUT | `/documents/:id` | Administrator | Replace a document file |
| DELETE | `/documents/:id` | Administrator | Hard-delete a document |
