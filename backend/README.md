# SupportDesk Backend

Backend-first API for SupportDesk: auth/roles, document management with embeddings, and grounded agent answers.

## Stack

- TypeScript, Express, Prisma, PostgreSQL 16 with `pgvector` and ParadeDB `pg_search`
- OpenAI embeddings (`text-embedding-3-small`) and chat (`gpt-4o-mini`)
- Tests: Node.js `node:test` via `tsx`, plus Supertest (OpenAI mocked)

## Setup

You (the human) run database migrations. Agents must request explicit permission before applying migrations. See `AGENTS.md` §7.5 and TECH-007.

Local Postgres uses the pinned image `paradedb/paradedb:0.28.4-pg16` in `docker-compose.yml`. That image provides PostgreSQL 16, `pgvector`, and ParadeDB Community `pg_search`. Do not switch it to `latest`.

The hybrid-search migration enables `pg_search` and creates `DocumentChunk_paradedb_idx` with `USING paradedb (id, content)`. Apply that migration before `npm run dev` or `npm test`. If Ask cannot find `pg_search` or the BM25 index, it fails clearly and does not fall back to unfiltered chunks.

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
| `RETRIEVAL_TOP_K` | no | Default `5`. Final eligible chunks sent to the LLM |
| `RETRIEVAL_MIN_SIMILARITY` | no | Default `0.35`. Cosine floor for usable evidence |
| `RETRIEVAL_CANDIDATE_LIMIT` | no | Default `20`. Candidates taken from each retrieval branch |
| `RETRIEVAL_RRF_K` | no | Default `60`. RRF rank constant |
| `RETRIEVAL_BM25_WEIGHT` | no | Default `1` |
| `RETRIEVAL_SEMANTIC_WEIGHT` | no | Default `1` |
| `RETRIEVAL_MIN_BM25` | no | Optional. Leave unset until a judged evaluation records a production BM25 floor |

### Ask retrieval

`POST /answers` embeds the question, then retrieves `READY` chunks with hybrid search:

1. Up to `RETRIEVAL_CANDIDATE_LIMIT` BM25 matches using ParadeDB default `unicode_words` and any-token `content ||| question`.
2. Up to `RETRIEVAL_CANDIDATE_LIMIT` cosine matches from the current `pgvector` query. The cosine floor is not applied on this candidate list.
3. Reciprocal Rank Fusion of the two lists, with equal default weights.
4. Dual-floor eligibility: a chunk is usable if it meets `RETRIEVAL_MIN_SIMILARITY`, or if `RETRIEVAL_MIN_BM25` is set and the chunk has a verified BM25 match at or above that floor. Until a production BM25 floor is recorded, only the cosine floor can qualify a chunk. BM25 can still change fused ranking.
5. At most `RETRIEVAL_TOP_K` eligible chunks, in fused order, go to the LLM. If none remain, Ask returns insufficient evidence and does not call the LLM.

Ask responses keep the existing shape and do not include BM25, RRF, or similarity scores. `PROCESSING` and `FAILED` documents stay out of retrieval.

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
