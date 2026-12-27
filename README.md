# SupportDesk

SupportDesk helps human support agents find reliable answers in company documents—and shows the sources so they can check the evidence before talking to a customer.

## Why it exists

When someone is on the phone or in chat, agents often need to dig through policies, FAQs, manuals, and product docs. That hunt takes time, and it’s easy to answer from memory instead of from what’s actually written down.

SupportDesk shortens that loop: ask a question, get an answer grounded in the company’s own documents, review the citations, then decide what to tell the customer. The system assists the agent; it does not message customers on its own.

## Who uses it

| Role | What they do |
|---|---|
| **Company Administrator** | Adds, replaces, and removes company documents. Can set an optional custom prompt for answer tone and hardness. |
| **Support Agent** | Asks questions and reviews generated answers with sources. Agents do not manage documents. |

That’s it for the initial product—no separate manager role.

## What’s here today

The **backend API is complete** for the initial single-company scope:

- Sign-in with email/password and JWT; administrators can add and remove support agents
- Document upload and processing (text extraction, chunking, embeddings)
- Only successfully processed documents are available for search and answers
- Agent Q&A with answers grounded in company docs, always-cited sources, and a clear “cannot answer” path when the docs don’t support a reply
- Admin custom prompt (appended to a fixed core prompt) for tone and hardness

The **frontend dashboard** is a React + Vite TypeScript SPA (`frontend/`) with the approved zinc + teal theme. Administrators use Documents, Agents, and Settings; support agents use Ask.

## How the pieces fit

```mermaid
flowchart LR
  admin[Administrator] -->|uploads docs| process[Process and embed]
  process --> ready[Ready knowledge]
  agent[Support Agent] -->|asks a question| retrieve[Retrieve relevant chunks]
  ready --> retrieve
  retrieve --> answer[Grounded answer with sources]
  retrieve --> cannot[Or insufficient evidence]
```

## Tech at a glance

**Backend:** TypeScript, Express, Prisma, PostgreSQL 16 with `pgvector` and ParadeDB `pg_search`, OpenAI embeddings/chat. Local Postgres via Docker.

**Frontend:** React + Vite TypeScript SPA (no SSR), shadcn-style UI, IBM Plex Sans. Internal dashboard—not a public SEO site. See [`frontend/README.md`](frontend/README.md).

## What’s in this repo

| Path | What it’s for |
|---|---|
| [`backend/`](backend/) | The runnable API—setup, env, endpoints, and examples live in [`backend/README.md`](backend/README.md) |
| [`frontend/`](frontend/) | SPA dashboard — setup in [`frontend/README.md`](frontend/README.md) |
| [`mission.md`](mission.md) | Product purpose, users, and scope |
| [`tech-stack.md`](tech-stack.md) | Approved technology and architecture constraints |
| [`roadmap.md`](roadmap.md) | Phases, progress, and what’s deferred |
| [`domain-discovery.md`](domain-discovery.md) | Agreed domain rules and open/deferred questions |
| [`specs/`](specs/) | Per-feature requirements, plans, and validation used while building |
| [`AGENTS.md`](AGENTS.md) / [`.cursor/rules/`](.cursor/rules/) | How this project expects AI-assisted work to run |

Work is specification-driven: substantial features get a `specs/<feature>/` package before implementation, then tests and code.

## Getting started

1. Bring up Postgres with Docker, then follow [`backend/README.md`](backend/README.md) (env, migrate, seed, `npm run dev`).
2. In another terminal, `cd frontend && npm install && npm run dev` (http://localhost:5173; proxies API to port 3000).

## What’s next

Finish P7-06 documentation sync, then review and merge. Multi-tenant isolation, finer-grained document access, and answer history remain later work. See [`roadmap.md`](roadmap.md).
