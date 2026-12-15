# SupportDesk Backend

Backend-first API for SupportDesk: auth/roles, document management with embeddings, and grounded agent answers.

## Stack

- TypeScript, Express, Prisma, PostgreSQL + `pgvector`
- OpenAI embeddings (`text-embedding-3-small`) and chat (`gpt-4o-mini`)
- Tests: Node.js `node:test` via `tsx`, plus Supertest (OpenAI mocked)

## Setup

You (the human) run database migrations. Agents must request explicit permission before applying migrations. See `AGENTS.md` §7.5 and TECH-007.

Postgres must use a `pgvector`-enabled image (see `docker-compose.yml`).

```powershell
docker compose up -d
copy .env.example .env
# set OPENAI_API_KEY in .env for live upload/ask
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

### Environment

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `JWT_SECRET` | yes | Signing secret for access tokens |
| `JWT_EXPIRES_IN` | no | Default `1h` |
| `PORT` | no | Default `3000` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | no | Seed/bootstrap admin credentials |
| `OPENAI_API_KEY` | yes for live | Not needed for `npm test` |
| `OPENAI_EMBEDDING_MODEL` | no | Default `text-embedding-3-small` |
| `OPENAI_CHAT_MODEL` | no | Default `gpt-4o-mini` |
| `RETRIEVAL_TOP_K` | no | Default `5` |
| `RETRIEVAL_MIN_SIMILARITY` | no | Default `0.35` |

### pgAdmin

`docker compose up -d` also starts pgAdmin at http://localhost:5050

- Login: `admin@example.com` / `admin`
- Server host inside Docker: `postgres`, port `5432`, db/user/password: `supportdesk`

## Tests

```powershell
npm test
```

Tests inject a fake LLM client; they do not call OpenAI. Domain scenarios SCN-002–SCN-007 live in `tests/scenarios.test.ts`.

## Error shape

Failed requests return JSON:

```json
{ "error": "message" }
```

Common statuses: `400` validation, `401` unauthenticated, `403` forbidden, `404` not found.

## Main endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | — | Liveness |
| POST | `/auth/login` | — | Returns JWT |
| GET | `/auth/me` | Bearer | Current user |
| GET | `/agents` | Administrator | List Support Agents |
| POST | `/agents` | Administrator | Create Support Agent |
| DELETE | `/agents/:id` | Administrator | Hard-delete Support Agent |
| POST | `/documents` | Administrator | Upload PDF/txt/md; embeds before `READY` |
| GET | `/documents` | Administrator | List documents |
| GET | `/documents/:id` | Administrator | Document metadata |
| PUT | `/documents/:id` | Administrator | Replace file |
| DELETE | `/documents/:id` | Administrator | Hard-delete |
| POST | `/answers` | Support Agent | Grounded answer + sources, or insufficient evidence |
| GET | `/settings/custom-prompt` | Administrator | Current custom prompt (`{ "customPrompt": "..." }`; core never returned) |
| PUT | `/settings/custom-prompt` | Administrator | Save custom prompt (empty allowed; max 5000 chars after trim) |
| POST | `/settings/custom-prompt/reset` | Administrator | Clear custom prompt immediately |

Ask completions always use a fixed server-side core system prompt plus the stored custom prompt (if any). The custom prompt may tune tone/hardness/phrasing only; format, grounding, IR-only scope, and safety rules stay in the core.

## Example flows

Replace tokens after login. Do not commit real API keys.

### Admin login and create agent

```powershell
# login
curl.exe -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"AdminPassword123!\"}"

# create agent (use admin token)
curl.exe -X POST http://localhost:3000/agents -H "Authorization: Bearer ADMIN_TOKEN" -H "Content-Type: application/json" -d "{\"email\":\"agent@example.com\",\"password\":\"AgentPassword123!\"}"
```

### Upload a document

```powershell
curl.exe -X POST http://localhost:3000/documents -H "Authorization: Bearer ADMIN_TOKEN" -F "file=@test_docs/acme_desk_faq.md"
```

Successful processing returns `status: "READY"`. Embedding or extract failures return `status: "FAILED"` with `failureReason`.

### Admin custom prompt

```powershell
curl.exe -X GET http://localhost:3000/settings/custom-prompt -H "Authorization: Bearer ADMIN_TOKEN"

curl.exe -X PUT http://localhost:3000/settings/custom-prompt -H "Authorization: Bearer ADMIN_TOKEN" -H "Content-Type: application/json" -d "{\"customPrompt\":\"Prefer a concise tone. When related content exists, say so clearly.\"}"

curl.exe -X POST http://localhost:3000/settings/custom-prompt/reset -H "Authorization: Bearer ADMIN_TOKEN"
```

### Agent ask

```powershell
curl.exe -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"agent@example.com\",\"password\":\"AgentPassword123!\"}"

curl.exe -X POST http://localhost:3000/answers -H "Authorization: Bearer AGENT_TOKEN" -H "Content-Type: application/json" -d "{\"question\":\"What is Acme Desk and who is it for?\"}"
```

Success shape:

```json
{
  "status": "answered",
  "answer": "...",
  "sources": [{ "documentId": "...", "originalFilename": "...", "chunkId": "...", "chunkIndex": 0, "excerpt": "..." }]
}
```

Insufficient evidence:

```json
{
  "status": "insufficient_evidence",
  "message": "Cannot answer from available company documents.",
  "sources": []
}
```
