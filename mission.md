# SupportDesk — Product Mission

> **Status:** Approved 2026-12-06; delivery scope clarified for frontend 2026-12-13  
> **Inputs:** Approved `domain-discovery.md` (DEC-010, 2026-12-06), `project-brief.md`  
> **Purpose:** Define product purpose, users, problem, scope, and principles for the initial simple scope.

## 1. Purpose

SupportDesk helps human customer-support agents find reliable answers in company documents while assisting customers.

It retrieves relevant company knowledge, generates an AI-assisted answer grounded in that knowledge, and shows supporting sources so the agent can review the evidence before responding to the customer.

## 2. Problem

Support agents often need to consult policies, manuals, FAQs, and other company documents while handling customer questions. Locating the right information and confirming that an answer is supported by an authoritative source takes time and increases the risk of unsupported replies.

SupportDesk reduces that friction by combining document retrieval with grounded answer assistance under human review.

## 3. Users

| Role | Responsibility in the initial product |
|---|---|
| **Company Administrator** | Adds, replaces, and removes company documents. Any administrator may replace or remove any company document. May set an optional custom prompt for answer tone and hardness. |
| **Support Agent** | Asks questions, reviews generated answers and cited sources, and remains responsible for the customer-facing response. Does not manage documents. |

There is no separate manager/team lead role in the initial product.

## 4. Initial scope

In scope for the simple initial product:

- Single-company deployment.
- Administrator-managed company documents.
- Company-wide availability of successfully processed documents to support agents.
- Document usability for search/answers only after processing succeeds.
- Agent question → retrieval → grounded generated answer with source citations.
- Clear cannot-answer behaviour when company documents do not support an answer (optional partial sources; no fabricated answer).
- Human-in-the-loop: agents evaluate answers; the system does not communicate with customers autonomously.
- Web dashboard (SPA) so administrators and support agents can perform the above workflows in a UI—not API-only.

## 5. Out of scope (initial)

- Fine-grained document access (agent-owned uploads, selective sharing, per-document grants/revokes).
- Multi-tenant operation across companies (future direction only).
- Manager/team lead role.
- Detailed membership/departure lifecycle rules.
- Answer feedback and query/answer history as required features.
- Autonomous customer-facing chat or agent replacement.

## 6. Product principles

1. **Human control** — SupportDesk assists agents; it does not replace them or speak to customers on its own.
2. **Company-grounded answers** — Generated answers must come only from company documents, not general AI knowledge outside those documents.
3. **Evidence first** — Successful answers always cite supporting sources; unsupported questions must not invent content.
4. **Simple initial access** — Admin-managed knowledge, company-wide for agents; evolve fine-grained control later.
5. **Ready knowledge only** — Incomplete or failed processing must not feed search or answers.
6. **Evolve deliberately** — Preserve a feasible path to multi-tenancy and finer access control without implementing them prematurely.

## 7. Success direction (lightweight)

For the initial product, success means a support agent can:

- Rely on admin-published company documents that are ready for use.
- Ask a customer-related question and receive either a grounded, cited answer or a clear cannot-answer outcome.
- Review sources before using the information with a customer.

Administrators and agents do this through the product dashboard; the backend API enforces auth, document readiness, grounding, and citations.

Detailed operational metrics may be refined later without changing this mission.

## 8. Relationship to other documents

- `domain-discovery.md` — authoritative domain decisions and deferred items.
- `tech-stack.md` — technology and architecture choices.
- `roadmap.md` — phased delivery of the initial scope.
- `specs/` — feature-level requirements, plans, and validation once roadmap items proceed.
