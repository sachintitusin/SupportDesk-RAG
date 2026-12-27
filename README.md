# SupportDesk

[![CI](https://github.com/sachintitusin/SupportDesk---documents/actions/workflows/ci.yml/badge.svg)](https://github.com/sachintitusin/SupportDesk---documents/actions/workflows/ci.yml)

**Ask a question about company documents. Get an answer with its sources, or an honest "I can't answer that."**

Support agents lose time digging through policies, FAQs and manuals while a customer waits. SupportDesk lets an administrator upload those documents once, so agents can ask questions in plain language and check the evidence before replying. It helps the agent; it never messages customers itself.

`TypeScript` · `Express` · `React` · `PostgreSQL` · `pgvector` · `ParadeDB` · `OpenAI`

## What it does

- **Hybrid search.** Combines meaning-based (vector) and keyword (BM25) search, so both paraphrased questions and exact terms have a say in the ranking.
- **Sources with answers.** Each answer comes with the document excerpts the model was given.
- **Knows when to stop.** If no excerpt is relevant enough, the language model isn't called at all. If the excerpts don't support an answer, the model is instructed to say so.
- **Two roles.** Administrators manage documents, support agents and answer tone. Agents ask questions. Permissions are enforced on the server.
- **Safe document handling.** PDF, text and Markdown uploads. A document is searchable only after it has been processed successfully.

## How a question is answered

```mermaid
flowchart TD
  q[Agent's question] --> v[Vector search<br/>pgvector]
  q --> k[BM25 keyword search<br/>ParadeDB]
  v --> f[Reciprocal Rank Fusion]
  k --> f
  f --> g{Any fused excerpt usable?<br/>similarity cutoff, or later BM25 floor}
  g -- no --> n[Insufficient evidence<br/>LLM is not called]
  g -- yes --> l[LLM answers from<br/>the top eligible excerpts]
  l --> a[Answer with sources]
  l --> n2[Insufficient evidence]
```

## Decisions worth a look

- **Rank fusion instead of adding scores.** BM25 and cosine similarity are on different scales, so the two result lists are merged by rank ([`rrf.ts`](backend/src/answers/rrf.ts)).
- **Everything in Postgres.** Data, vectors and the keyword index live in one database, so there is no separate search service to keep in sync.
- **No invented thresholds.** A keyword score cutoff stays switched off until an evaluation justifies a value.
- **Fail loudly.** If the keyword index is missing, asking returns an error instead of quietly giving weaker results.

## Run it locally

You need Node.js 22.12+, Docker and an OpenAI API key.

```bash
# Backend: http://localhost:3000
cd backend
docker compose up -d
cp .env.example .env      # add your OPENAI_API_KEY
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

```bash
# Frontend (second terminal): http://localhost:5173
cd frontend
npm install
npm run dev
```

Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env`, upload a file from [`backend/test_docs/`](backend/test_docs/), then create a support agent and ask away. The defaults are for local development only.

Endpoints, settings and example requests are in the [backend README](backend/README.md).

## Tests

```bash
cd backend
npm test
```

The tests replace OpenAI with a fake client, so they need no API key. They do need the database, and **they delete its data**, so don't point them at anything you want to keep.

## How it was built

I built SupportDesk with AI coding agents, using a spec-driven, test-first workflow. Each substantial feature starts with written requirements, a plan and validation criteria that I approve before the code is written. You can read the [specs](specs/) and the [rules the agents follow](AGENTS.md).

## Current limits and next steps

- Built for a single company. Multi-tenant isolation isn't there yet.
- Documents are split into fixed-size chunks with no overlap.
- Retrieval quality hasn't been formally evaluated. A judged question set is the next step.
- A keyword match alone can't qualify an excerpt yet; it also has to pass the similarity cutoff.
- No answer history or per-document access control.

More detail: [mission](mission.md) · [tech stack](tech-stack.md) · [roadmap](roadmap.md)
