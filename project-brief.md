# SupportDesk — Project Brief

> **Document type:** Project context and product intent  
> **Status:** Aligned with approved initial domain understanding (2026-12-06)  
> **Purpose:** Explain what SupportDesk is intended to achieve. Domain rules are authoritative in `domain-discovery.md`.

## 1. Product overview

SupportDesk is an application intended to help customer-support teams find and use reliable information from company documents while assisting customers.

A support agent should be able to ask a question related to a customer's issue, retrieve relevant information from the company's documents, and review an AI-generated answer together with the supporting source material.

The agent remains responsible for evaluating the information and communicating with the customer. SupportDesk assists the human agent; it is not intended to autonomously replace the agent or communicate with customers without human involvement.

## 2. Problem context

Support agents may need to search across policies, terms and conditions, manuals, FAQs, and other company documents while handling customer questions. Finding the relevant information and confirming that an answer is supported by an authoritative source can take time.

SupportDesk aims to make this process more efficient by bringing document-based retrieval and AI-assisted answer generation into a workflow where the human agent can inspect the evidence.

Detailed operational metrics and success measures remain light for the simple initial scope and may be refined in `mission.md` / `roadmap.md`.

## 3. Intended users

The initial users are:

- **Company Administrator** — manages company documents (add, replace, remove).
- **Support Agent** — searches company documents and reviews generated answers with sources; does not manage documents in the initial scope.

There is no separate manager/team lead role in the initial product.

## 4. Initial product direction

The agreed product direction for the simple initial scope is:

- Begin with a deployment serving one company.
- Two roles only: Company Administrator and Support Agent.
- Only administrators add, replace, or remove company documents; any administrator may replace or remove any company document.
- Successfully processed admin-managed documents are available company-wide to support agents for search and answer assistance.
- Generated answers must be based only on company documents (not general AI knowledge outside those documents).
- When an answer is produced, supporting sources must always be cited.
- When documents cannot support an answer, clearly say so, optionally show partial sources, and do not fabricate an answer.
- A document is usable for search/answers only after processing finishes successfully.
- Keep the human support agent in control of the customer-facing response.

Authoritative detail lives in `domain-discovery.md` (DEC-004–DEC-010 and related rules).

## 5. Future direction

The product is intended to evolve towards a multi-tenant RAG system serving multiple companies, and later towards fine-grained access control (for example agent-owned uploads and selective visibility).

These are future directions, not requirements for the initial simple scope. Initial design decisions should avoid needlessly preventing that evolution, while remaining proportional to the current single-company, company-wide knowledge model.

## 6. Known product boundaries

- SupportDesk assists human support agents rather than autonomously handling customer conversations.
- Answers must be reviewable alongside supporting sources.
- Initial access is company-wide for successfully processed admin-managed documents; fine-grained sharing is out of initial scope.
- The initial product scope is one company.
- Manager role, full membership/departure lifecycle detail (beyond admin add/remove of agents), answer feedback/history, and detailed processing-retry UX are deferred.
- Support Agents do not self sign-up; administrators add and remove agents.

## 7. Existing implementation context

SupportDesk is not necessarily a greenfield project. The current implementation has been developed using a TypeScript backend stack, including Express, Prisma, and PostgreSQL, with PostgreSQL running in Docker during development.

The existing work has included document upload and persistence, document processing, text extraction, and chunking. The current Prisma domain includes document and document-chunk concepts, and a basic ingestion lifecycle has been implemented.

This section is a contextual summary, not an authoritative technical specification. The agent must inspect the repository and current technical documentation before relying on implementation details. The approved `tech-stack.md`, once created, will be the canonical technical reference.

## 8. Deferred and future topics

Tracked in `domain-discovery.md`, including:

- Fine-grained access control (FUT-002).
- Multi-tenant isolation detail (FUT-001 / INV-002).
- Employee departure / membership lifecycle (Q-005).
- Answer feedback and query history.
- Detailed processing failure/retry UX and version edge cases.

## 9. Relationship to other project documents

- `methodology/domain-discovery.md` defines the reusable process for discovering a project's domain.
- `domain-discovery.md` records SupportDesk-specific domain findings; the initial domain understanding was approved on 2026-12-06.
- `mission.md` will define the approved product mission, purpose, users, and scope.
- `tech-stack.md` will define approved technology and architecture decisions.
- `roadmap.md` will track development phases, dependencies, and overall progress.
- `specs/` will contain approved feature-specific requirements, plans, and validation criteria.

This brief may be refined as the product evolves. Changes to domain rules must be reflected in the domain discovery record and explicitly approved where consequential.
