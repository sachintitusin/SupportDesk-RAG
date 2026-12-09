# SupportDesk Backend

Backend-first API for SupportDesk (Phase 1: auth and roles).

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
