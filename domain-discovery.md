# SupportDesk — Domain Discovery Record

> **Status:** Initial domain understanding approved  

> **Purpose:** Persistent record of what has been discovered about the SupportDesk domain.  
> **Decision authority:** The human developer approves domain decisions.  
> **Protocol:** Follow [`methodology/domain-discovery.md`](methodology/domain-discovery.md) for the reusable discovery process.

This document records SupportDesk-specific findings. It is not the discovery methodology, a finished architecture, a database schema, or an implementation plan.

## 1. Record conventions

### 1.1 Finding statuses

| Status | Meaning |
|---|---|
| **Agreed** | Explicitly confirmed by the human developer |
| **Proposed** | Suggested but not yet accepted |
| **Assumption** | Temporarily presumed; requires confirmation or validation |
| **Unresolved** | Needs further discussion or a decision |
| **Deferred** | Intentionally postponed; record why and when it may need revisiting |
| **Superseded** | Replaced by a later agreed decision; retain history where useful |

Do not infer agreement from silence. A project-brief statement is context for discovery; it does not automatically become an agreed domain rule unless its status is explicitly established.

### 1.2 Relationship to the project brief

`project-brief.md` describes the intended product and known context. This record captures what has been established about the domain through discovery. If the brief contains an intention that is not yet sufficiently understood as a domain rule, retain that distinction here.

### 1.3 Progress conventions

Discovery areas and questions are tracked below. Progress is qualitative; do not invent a precise completion percentage. An area is complete only when its relevant initial-scope completion criteria are met and remaining material questions are resolved or explicitly deferred.

---

## 2. Discovery progress

### 2.1 Area tracker

| ID | Discovery area | Why it matters | Priority | Status | Current note |
|---|---|---|---|---|---|
| DA-01 | Product purpose and boundaries | Establishes the problem, intended outcome, and human/AI responsibilities | High | Complete | Product direction and key exclusions agreed; detailed metrics deferred as non-blocking |
| DA-02 | Actors and responsibilities | Establishes who uses and administers the system | High | Complete | Administrator and Support Agent only; manager and membership lifecycle deferred |
| DA-03 | Document contribution and management | Clarifies contribution, ownership, control, and lifecycle | High | Complete | Admin add/replace/remove agreed; archival/version edge cases deferred as non-blocking |
| DA-04 | Document access and sharing | Defines who can access which knowledge and who controls access | High | Complete | Company-wide admin-managed access agreed; fine-grained sharing deferred (FUT-002) |
| DA-05 | Document processing lifecycle | Determines when documents become usable and how failures are handled | Medium | Complete | Usable only after successful processing; detailed retry UX deferred |
| DA-06 | Agent search and answer workflow | Defines how agents use retrieved information and generated answers | High | Complete | Grounding, insufficient evidence, always-cite-sources agreed; feedback/history deferred |
| DA-07 | Domain rules, invariants, and exceptions | Establishes rules that must remain true across workflows | High | Complete | Initial-scope rules and invariants recorded; remaining exceptions deferred as non-blocking |
| DA-08 | Future organizational evolution | Identifies future directions that may affect foundational choices | Low | Deferred | Multi-tenancy and fine-grained access control deferred in detail |

### 2.2 Current stopping point

Initial domain understanding was **approved by the human developer on 2026-12-06**. Next step: align `project-brief.md` if still needed, then collaboratively create/finalize foundation documents (`mission.md`, `tech-stack.md`, `roadmap.md`).

### 2.3 Session checkpoints

| Session | Date | Progress / findings | Open items | Next step |
|---|---|---|---|---|
| Initial context discussion | 2026-12-03 | Established the initial single-company direction, future multi-tenant direction, human-in-the-loop support workflow, and document access direction | Ownership, sharing scope, authority to grant/revoke, administrative access, employee departure | Clarify document contribution versus ownership and control |
| Admin-managed company knowledge | 2026-12-03 | Agreed initial-scope model: only administrators add documents; documents are company-wide for support agents; any administrator may replace/remove any company document; fine-grained access deferred. Superseded earlier per-document contribution/sharing access direction for initial scope. | Employee departure (Q-005); manager role; problem/outcomes; processing lifecycle; agent search/answer workflow | Clarify membership/access when a person leaves the company |
| Simplify initial scope | 2026-12-03 | Deferred employee-departure / membership lifecycle rules (Q-005) to keep the initial product simple | Manager role; problem/outcomes; processing lifecycle; agent search/answer workflow | Confirm whether a manager/team lead role is needed in the initial scope |
| Initial roles closed | 2026-12-03 | Agreed initial roles are only Company Administrator and Support Agent; no separate manager/team lead in initial scope | Problem/outcomes; processing lifecycle; agent search/answer workflow | Explore agent search and answer workflow (DA-06) |
| Answer grounding | 2026-12-03 | Agreed generated answers must be based only on company documents, not general AI knowledge outside those documents | Insufficient-evidence behaviour; source visibility; processing availability; synthesis | Clarify behaviour when documents do not support an answer |
| Insufficient evidence | 2026-12-06 | Agreed: when documents cannot support an answer, SupportDesk clearly says it cannot answer from available documents and may show partial sources, with no fabricated answer | Source visibility with successful answers; processing availability; synthesis | Confirm supporting sources are always shown with a generated answer |
| Always cite sources | 2026-12-06 | Agreed: when an answer is produced, supporting company sources must always be cited/shown for agent review | Processing availability; synthesis | Clarify when uploaded documents become usable for search/answers |
| Processing availability | 2026-12-06 | Agreed: a document is usable for search/answers only after processing finishes successfully — not while processing or after failure | Synthesis and consistency review; detailed problem/outcomes (DA-01) may stay light/deferred | Run domain synthesis and consistency review for human approval |
| Synthesis and consistency review | 2026-12-06 | Synthesized initial domain; consistency review found no blockers; brief out of sync with DEC-004 noted as informational | Human approval of initial domain understanding; then align project brief and draft foundation docs | Human approves or corrects the synthesis |
| Domain approval | 2026-12-06 | Human approved the initial simple-scope domain understanding (synthesis §18.1 and review outcomes) | Foundation documents; brief alignment | Create/finalize mission.md, tech-stack.md, and roadmap.md with human review |
| Foundation drafts | 2026-12-06 | Drafted mission.md, tech-stack.md, roadmap.md; aligned project-brief.md | Human approval of the three foundation drafts; resolve open tech choices when ready | Human reviews and approves or corrects foundation documents |
| Foundation approved | 2026-12-06 | Mission, roadmap, and tech stack approved; backend TS/Express/Prisma/PostgreSQL + Vitest/Supertest; auth/LLM/frontend deferred | Phase 1 feature work | Begin Phase 1 (identity/roles) with branch + specs when authorized |

Add a checkpoint after each meaningful discovery session. A checkpoint should allow a future session to resume from this record without reconstructing chat history.

---

## 3. Initial product-domain understanding

### 3.1 Product direction

SupportDesk is intended to help human customer-support agents find reliable information in company documents while assisting customers.

A support agent should be able to search for a customer's question, retrieve relevant information from documents they are authorized to access, review an AI-generated response and its supporting sources, and use that information when responding to the customer.

The application assists human agents. It is not intended to autonomously replace them or communicate with customers without human involvement.

**Status:** Agreed initial product direction.

### 3.2 Problem statement and outcomes

**Status:** Deferred for detailed discovery; initial product direction is sufficient for the simple initial scope.

Detailed user pain points, operational metrics, and success measures are not blocking initial domain approval. Revisit when defining mission/roadmap success criteria if needed.

### 3.3 Product boundaries and exclusions

**Status:** Sufficient for initial simple scope (see synthesis).

Established boundaries for the initial scope:
- The human support agent remains responsible for the customer-facing response.
- SupportDesk does not autonomously communicate with customers.
- Fine-grained document access control (agent-owned uploads, selective sharing, per-document grants/revokes) is out of initial scope (FUT-002).
- Manager/team lead role, membership/departure lifecycle, answer feedback/history, and detailed processing-retry UX are out of initial discovery depth.

---

## 4. Actors and responsibilities

| Actor / concept | Current understanding | Status | Open questions |
|---|---|---|---|
| Company / organization | A company uses SupportDesk as its organizational workspace | Agreed concept | Membership, administration, lifecycle, and organizational boundaries |
| Support agent | A human who uses company documents for search and answer assistance while helping customers. In the initial scope, support agents do not add, replace, or remove documents. | Agreed for initial scope | Account/membership lifecycle; whether an administrator may also act as a support agent |
| Document contributor / uploader | In the initial scope, document contribution is an administrator capability | Agreed for initial scope | Future agent self-upload behaviour is deferred (see FUT-002) |
| Administrator (company / tenant admin) | A person who manages company knowledge: may add, replace, and remove company documents. Any administrator may replace or remove any company document. | Agreed for initial scope | How administrators are designated; whether they also use search/answer; non-document administrative duties |
| Manager / team lead | Not part of the initial product | Deferred | Out of initial scope; revisit only if team hierarchy becomes a product need |

---

## 5. Core workflows

Workflow descriptions are intentionally incomplete until explored and confirmed.

### 5.1 Document contribution and management

**Status:** Complete for initial scope (version/archive edge cases deferred).

Agreed for initial scope:
- Only a company administrator may add a document.
- Documents are company knowledge managed by administrators, not personally owned by support agents.
- Only administrators may replace or remove documents.
- If more than one administrator exists, any of them may replace or remove any company document.

Deferred as non-blocking for initial scope: detailed versioning semantics, archival versus hard delete, and processing-failure retry UX.

### 5.2 Document sharing and access

**Status:** Complete for initial scope (fine-grained model deferred).

Agreed for initial scope:
- Documents added by administrators are available company-wide to support agents in that company for search and answer assistance.
- There is no selective per-document sharing model in the initial scope.

Deferred: agent-owned uploads, visibility limited to the uploader, and other fine-grained access controls (FUT-002). Employee-departure access rules are deferred (Q-005).

### 5.3 Document processing

**Status:** Complete for initial scope (detailed retry UX deferred).

Agreed for initial scope:
- After an administrator uploads a document, it becomes usable for search and answer assistance only after processing finishes successfully.
- A document must not be used for search/answers while it is still processing, or if processing failed.

Still open / light for simple scope: detailed failure messaging, retry behaviour, and version-replacement during processing.

### 5.4 Agent information search and answer assistance

**Status:** Complete for initial scope (feedback/history deferred).

Agreed:
- Agents search for customer-related information, retrieve company document content, and review an AI-generated answer with supporting sources.
- Generated answers must be based only on the company's documents, not general AI knowledge outside those documents.
- When company documents do not contain enough information to answer: SupportDesk clearly states that it cannot answer from the available documents, may show any partial sources that were found, and must not fabricate an answer.
- When an answer is produced, supporting company sources must always be cited/shown for the agent to review.

Deferred: answer feedback, query/answer history, and special handling for conflicting/outdated sources beyond insufficient-evidence behaviour.

---

## 6. Ubiquitous language

| Term | Current meaning | Status | Notes |
|---|---|---|---|
| SupportDesk | The application being developed | Agreed | Human-in-the-loop support knowledge application |
| Organization / company | A company using SupportDesk | Agreed | Initially one company; future multi-tenant direction |
| Support agent | A human who uses SupportDesk to find information while assisting customers; does not manage documents in initial scope | Agreed | One of two initial roles |
| Document | A source of company information managed in SupportDesk | Agreed | Admin-managed company knowledge; usable after successful processing; company-wide for agents |
| Document contributor / uploader | A person who adds a document; initially an administrator | Agreed for initial scope | Does not imply exclusive personal ownership |
| Administrator / company admin / tenant admin | Person who manages company documents (add, replace, remove) | Agreed for initial scope | "Tenant admin" wording may appear in future multi-tenant context; initial deployment is one company |
| Document access / sharing | Authorization to use a document for search/answers | Agreed concept; initial model is company-wide | Fine-grained sharing deferred (FUT-002) |
| Document chunk | A segment of document content used in retrieval | Proposed | Implementation-oriented; not required as a business actor |
| Search query | An agent's request for information | Agreed concept | History requirements deferred |
| Retrieved source / supporting source | Document content selected as relevant and shown with or instead of an answer | Agreed | Always cited with successful answers; optional when evidence is insufficient |
| Generated answer | AI-produced response grounded only in company documents | Agreed | Must cite sources; must not use general AI knowledge outside company documents |

---

## 7. Candidate domain concepts

Listing a concept does not mean it must become a database table, class, entity, aggregate, value object, or service.

| Concept | Current understanding | Status | Open questions |
|---|---|---|---|
| Organization | Company boundary for users and company knowledge | Agreed concept | Membership, administration, lifecycle |
| User / support agent | Person who uses the application | Agreed concept | Roles, membership, account lifecycle |
| Document | Source of company information managed in SupportDesk | Agreed concept for initial scope | Versions, processing lifecycle, and metadata details remain open |
| Document permission / share | Represents authorization to access a document | Superseded for initial scope as a per-document sharing concept | Initial access is company-wide membership; fine-grained shares deferred (FUT-002) |
| Knowledge base | Not required as a separate concept for initial scope | Deferred / not needed initially | "Company documents" is sufficient; revisit if grouping becomes a product need |
| Document chunk | Extracted segment used for retrieval | Proposed | Implementation detail for processing/retrieval |
| Search query | Agent's request for information | Agreed concept | History deferred |
| Retrieved source | Content selected as relevant to a query | Agreed concept | Shown with answers / optional on insufficient evidence |
| Generated answer | AI-produced response grounded in retrieved company documents | Agreed concept | Grounding and citation rules agreed |

---

## 8. Ownership and relationships

### 8.1 Agreed direction

- The initial deployment serves one company.
- The product is intended to evolve towards a multi-tenant RAG system.
- For the initial scope, company documents are managed by administrators and are available to support agents in that company.
- Fine-grained access control is a later evolution, not part of the initial scope.

**Status:** Agreed direction for initial scope.

### 8.2 Relationships to investigate

- Organization and its members.
- Organization and its documents.
- Document and its contributing administrator.
- Document and company-wide authorized users (initial scope).
- Document and future fine-grained shares or permissions (deferred).
- Document and its versions.
- Document version and its extracted chunks.
- Search query and retrieved sources.
- Generated answer and its supporting sources.

These are discovery topics, not a finalized domain model.

### 8.3 Ownership versus access (initial scope)

Established for initial scope:
- Documents are company knowledge, not personally owned by support agents.
- Administrators contribute/upload documents.
- Support agents in the company can access those documents for search and answer assistance.
- Administrators can replace or remove documents; any administrator may do so for any company document.
- Selective sharing and revocation are out of initial scope.

Deferred:
- What happens to access when users or organizational memberships change (Q-005).

---

## 9. Business rules

| ID | Rule | Status | Rationale / notes |
|---|---|---|---|
| BR-001 | The initial SupportDesk deployment serves one company. | Agreed | Initial product scope |
| BR-002 | The product is intended to evolve towards a multi-tenant RAG system. | Agreed | Future direction, not a requirement to implement multi-tenancy immediately |
| BR-003 | Within a company, a person may only see documents they added themselves or documents shared with them. | Superseded for initial scope | Replaced by BR-004–BR-006 / DEC-004; retained as historical direction that may inform future fine-grained access (FUT-002) |
| BR-004 | Only a company administrator may add documents. | Agreed | Initial-scope contribution authority |
| BR-005 | Documents added by administrators are available to all support agents in that company for search and answer assistance. | Agreed | Initial-scope access model is company-wide, not per-document sharing |
| BR-006 | Only company administrators may replace or remove documents, and any company administrator may replace or remove any company document. | Agreed | Initial scope deliberately avoids finer control among administrators |
| BR-007 | Generated answers must be based only on the company's documents, not on general AI knowledge outside those documents. | Agreed | Keeps answers reviewable against company sources |
| BR-008 | When company documents do not contain enough information to answer, SupportDesk must clearly say it cannot answer from the available documents, may show partial sources if any were found, and must not fabricate an answer. | Agreed | Follows from company-only grounding; keeps the agent informed without inventing content |
| BR-009 | When SupportDesk produces a generated answer, it must always cite/show the supporting company sources for the agent to review. | Agreed | Human-in-the-loop review requires visible evidence |
| BR-010 | A document becomes usable for search and answer assistance only after processing finishes successfully; it must not be used while processing or if processing failed. | Agreed | Prevents incomplete or failed documents from entering answers |

Add rules only when their intended meaning is sufficiently clear. Split rules that combine independent behaviours.

---

## 10. Domain invariants

| ID | Invariant / rule direction | Scope | Status | Validation ideas |
|---|---|---|---|---|
| INV-001 | A person must not be able to access a document unless they added it themselves or have been granted access to it. | Historical / future fine-grained model | Superseded for initial scope | Retained for FUT-002; replaced by INV-003 for initial scope |
| INV-002 | A user's access to company information must not cross organizational boundaries in a future multi-tenant deployment. | Future multi-tenant direction | Proposed implication; requires explicit confirmation and detailed rules | Attempt cross-organization access through direct reads, search, and retrieval |
| INV-003 | In the initial scope, a support agent may access company documents for search and answer assistance only if they are a member of that company; only administrators may add, replace, or remove those documents. | Initial single-company scope | Agreed | Attempt agent upload/replace/delete; attempt access by a non-member; confirm any admin can replace/remove |
| INV-004 | A generated answer must not introduce information that is not supported by the company's documents. | Initial scope answer assistance | Agreed | Ask a question answerable only from general knowledge; expect no fabricated company-unsupported answer |
| INV-005 | A generated answer presented to an agent must include supporting company source citations. | Initial scope answer assistance | Agreed | Produce an answer path and confirm sources are always present with the answer |
| INV-006 | Only successfully processed documents may be used as sources for search and generated answers. | Initial scope document processing | Agreed | Query while a document is processing or after failure; confirm it is not retrieved or cited |

Distinguish business invariants from technical/security constraints. For example, "a person cannot access an unshared document" is a domain access rule; "authorization must be enforced server-side" is a technical/security requirement.

---

## 11. Constraints and assumptions

### 11.1 Constraints

| ID | Constraint / direction | Status | Notes |
|---|---|---|---|
| CON-001 | Initial product scope is a single company. | Agreed | In the initial scope, support agents in the company can access admin-managed company documents |
| CON-002 | Preserve a feasible path towards multi-tenant operation. | Agreed direction | Avoid unnecessary foundational choices that make evolution prohibitively difficult; do not implement full multi-tenancy prematurely |
| CON-003 | Fine-grained document access control is out of initial scope. | Agreed | Deferred to later evolution (FUT-002); do not implement selective sharing or agent-owned private docs in the initial product |

### 11.2 Assumptions

| ID | Assumption | Status | How it may be resolved |
|---|---|---|---|
| ASM-001 | The initial company will have multiple support agents using the application. | Assumption | Confirm during actor and workflow discovery |

---

## 12. Lifecycles and exceptions

### 12.1 Document lifecycle

**Status:** Partially established; enough for initial simple scope.

Agreed for initial scope:
- Administrators add, replace, or remove documents.
- After successful processing, documents are available company-wide to support agents for search and answers.
- Documents are not usable for search/answers while processing or after processing failure.

Deferred / light: detailed retry UX, archival versus hard delete, and version-replacement edge cases during processing.

### 12.2 User and membership lifecycle

**Status:** Partially established for initial scope; detailed lifecycle still deferred.

Agreed for initial product direction (Phase 1 specs, 2026-12-06):
- There is no separate Support Agent sign-up.
- Company Administrators can add and remove Support Agents.

Still deferred: invitation/accept flows, suspension states, automatic employee-departure rules, and broader membership edge cases (see Q-005). How the first administrator is bootstrapped remains an implementation/ops concern (seed/bootstrap), not a full membership product.

### 12.3 Exceptions and failure scenarios

**Status:** Partially established.

Agreed for insufficient evidence:
- Queries that cannot be answered from company documents: clear inability message, optional partial sources, no fabricated answer (BR-008).

Potential topics still open or deferrable:
- Invalid, corrupted, unsupported, or oversized documents.
- Failed extraction, chunking, or indexing.
- Documents changed or deleted while processing.
- LLM errors, unavailable services, or malformed output.
- Conflicting or outdated source information.

---

## 13. AI and RAG expectations

**Status:** Partially established.

Agreed:
- An agent should be able to retrieve relevant information from company documents and review an AI-generated answer with supporting sources.
- Generated answers must be grounded only in the company's documents; they must not rely on general AI knowledge outside those documents (BR-007 / DEC-006).
- Insufficient evidence: clear "cannot answer from available documents" message, optional partial sources, no fabricated answer (BR-008 / DEC-007).
- Successful answers always cite/show supporting company sources (BR-009 / DEC-008).

Topics deferred or later unless needed for simple scope:
- Answer feedback.
- Query and answer history.
- Conflicting or outdated source handling beyond insufficient-evidence behaviour.

---

## 14. Future considerations

| ID | Future direction | Status | Current implication |
|---|---|---|---|
| FUT-001 | Evolve from a single-company deployment to a multi-tenant RAG system. | Agreed direction | Avoid needless barriers to future organizational isolation; do not implement full multi-tenancy prematurely |
| FUT-002 | Add fine-grained access control, such as agents uploading their own documents and limiting visibility (for example to the uploader only) or other selective sharing. | Agreed future direction; out of initial scope | Initial design should not needlessly prevent this evolution; do not implement fine-grained access in the initial product |

---

## 15. Decision register

| ID | Decision | Status | Rationale | Date |
|---|---|---|---|---|
| DEC-001 | Start with a single-company deployment. | Agreed | Keep initial product scope focused | 2026-12-03 |
| DEC-002 | Preserve a future direction towards a multi-tenant RAG system. | Agreed | Intended product evolution | 2026-12-03 |
| DEC-003 | A person can access documents they added or that were shared with them. | Superseded for initial scope | Replaced by DEC-004; may inform FUT-002 | 2026-12-03 |
| DEC-004 | Initial-scope knowledge model: only administrators add company documents; those documents are available company-wide to support agents; any administrator may replace or remove any company document; fine-grained access is deferred. | Agreed | Simpler initial product; evolve access control later | 2026-12-03 |
| DEC-005 | Initial-scope roles are Company Administrator and Support Agent only; no separate manager/team lead role. | Agreed | Keep the initial app simple | 2026-12-03 |
| DEC-006 | Generated answers must be based only on company documents, not general AI knowledge outside those documents. | Agreed | Keep answers reviewable against company sources | 2026-12-03 |
| DEC-007 | When documents cannot support an answer, clearly say so, optionally show partial sources, and do not fabricate an answer. | Agreed | Consistent with company-only grounding for the simple initial app | 2026-12-06 |
| DEC-008 | When an answer is produced, supporting company sources must always be cited/shown. | Agreed | Agent must be able to review evidence with every answer | 2026-12-06 |
| DEC-009 | A document is usable for search/answers only after processing finishes successfully — not while processing or after failure. | Agreed | Keep retrieval limited to ready company knowledge | 2026-12-06 |
| DEC-010 | Approve the synthesized initial domain understanding for the simple product scope as recorded in §18. | Agreed | Human validation after synthesis and consistency review | 2026-12-06 |

---

## 16. Open question register

Priorities indicate importance to the initial domain understanding, not an obligation to answer every question immediately.

| ID | Question | Why it matters | Priority | Status |
|---|---|---|---|---|
| Q-001 | When a person uploads a document, do they become its owner/controller, or is the document company-owned with the uploader recorded only as contributor? | Determines ownership, deletion, editing, and sharing authority | High | Answered — for initial scope, documents are company knowledge managed by administrators (DEC-004); agent personal ownership deferred (FUT-002) |
| Q-002 | Can documents be shared with individuals, teams, departments, or the entire company? | Determines the access-sharing model | High | Deferred for initial scope — company-wide access only (BR-005); selective sharing postponed under FUT-002 |
| Q-003 | Who can grant and revoke document access? | Determines permission-management responsibilities | High | Deferred for initial scope — no per-document grant/revoke; administrators control availability by adding, replacing, or removing documents |
| Q-004 | Are there administrators or managers with broader access? | Affects roles and access rules | High | Answered for initial scope — Company Administrator and Support Agent only; no separate manager/team lead (DEC-005) |
| Q-007 | For the initial product, are Company Administrator and Support Agent the only roles needed? | Closes the initial actor model | High | Answered — yes; manager/team lead deferred |
| Q-005 | What happens to documents and shares when an employee leaves the company? | Affects ownership and membership lifecycle | High | Deferred for automatic/org departure rules — admin can remove Support Agents (no agent sign-up); document ownership remains admin-managed company knowledge |
| Q-006 | If multiple administrators exist, can any of them replace or remove any company document? | Determines control among administrators | High | Answered — yes; any administrator may replace or remove any company document (BR-006) |
| Q-008 | Must generated answers be based only on company documents, or may they also use general AI knowledge? | Defines grounding and trustworthiness of answers | High | Answered — company documents only (DEC-006 / BR-007) |
| Q-009 | What should happen when company documents do not contain enough information to answer? | Defines insufficient-evidence behaviour under company-only grounding | High | Answered — clear cannot-answer message, optional partial sources, no fabricated answer (DEC-007 / BR-008) |
| Q-010 | When a generated answer is produced, must supporting sources always be shown to the agent? | Defines reviewability of successful answers | High | Answered — yes; always cite/show sources (DEC-008 / BR-009) |
| Q-011 | When does an uploaded document become usable for search and answer assistance? | Defines processing availability for retrieval | Medium | Answered — only after processing finishes successfully; not while processing or after failure (DEC-009 / BR-010) |

Add stable IDs for new material questions. Mark questions answered or deferred rather than silently deleting them.

---

## 17. Scenario walkthroughs

Use scenarios to validate the discovered rules. The expected outcomes below are provisional where indicated.

| Scenario ID | Scenario | Expected outcome | Findings / required refinement | Status |
|---|---|---|---|---|
| SCN-001 | An agent attempts to access a document they neither added nor were shared. | Historical scenario under superseded DEC-003. | Superseded for initial scope by SCN-002–SCN-004. | Superseded |
| SCN-002 | A support agent in the company searches using admin-added company documents. | Agent can retrieve and use those documents for answer assistance. | Matches BR-005 / INV-003. | Agreed expected outcome for initial scope |
| SCN-003 | A support agent attempts to add, replace, or remove a company document. | Action is not permitted. | Matches BR-004 / BR-006. | Agreed expected outcome for initial scope |
| SCN-004 | A second company administrator replaces or removes a document originally added by another administrator. | Action is permitted. | Matches BR-006. | Agreed expected outcome for initial scope |
| SCN-005 | An agent asks a question that cannot be answered from company documents alone. | SupportDesk clearly says it cannot answer from available documents, may show partial sources if any, and does not fabricate an answer. | Matches BR-008 / DEC-007. | Agreed expected outcome for initial scope |
| SCN-006 | An agent receives a generated answer for a supported question. | The answer is accompanied by cited supporting company sources. | Matches BR-009 / DEC-008. | Agreed expected outcome for initial scope |
| SCN-007 | An agent searches while a newly uploaded document is still processing, or after its processing failed. | That document is not used for retrieval or cited in answers. | Matches BR-010 / INV-006. | Agreed expected outcome for initial scope |

Add scenarios for sharing, revocation, organization membership, processing, retrieval, and answer generation as those areas are discovered.

---

## 18. Synthesis and consistency review

**Review status:** Completed 2026-12-06  
**Human approval:** Approved 2026-12-06 — initial simple-scope domain understanding accepted

### 18.1 Synthesized initial domain (proposed for approval)

SupportDesk is a human-in-the-loop application that helps company support agents answer customer questions using company documents. It does not talk to customers on its own.

**Initial scope shape**
- One company (organization).
- Two roles only: **Company Administrator** and **Support Agent**.
- Administrators manage company documents (add, replace, remove). Any administrator may replace or remove any company document.
- Support agents do not manage documents; they search and review answers.
- Successfully processed admin-managed documents are available company-wide to support agents.
- Fine-grained access, manager roles, and membership/departure lifecycle rules are out of initial scope.

**Core workflows**
1. Administrator adds a document → processing runs → document becomes usable for search/answers only after successful processing.
2. Support agent asks a customer-related question → system retrieves from successfully processed company documents → returns either:
   - a generated answer grounded only in those documents, always with source citations; or
   - a clear cannot-answer message (optionally with partial sources), with no fabricated answer.

**Core rules / invariants for initial scope**
- BR-001–BR-002, BR-004–BR-010; INV-003–INV-006 (see registers above).
- Superseded for initial scope: BR-003, INV-001, DEC-003 (per-document contribution/sharing model).

**Future directions (not current requirements)**
- Multi-tenant RAG evolution (FUT-001 / DEC-002).
- Fine-grained access such as agent-owned uploads and selective visibility (FUT-002).

**Assumptions and deferred items**
- ASM-001: multiple support agents may use the app (assumption; non-blocking).
- Deferred: employee departure (Q-005), admin designation mechanics, whether an admin also searches, answer feedback/history, detailed processing retry UX, detailed success metrics, separate “knowledge base” concept.

This synthesis does not invent new business rules; it restates agreed findings. Architectural implications (for example keeping organization boundaries feasible for later multi-tenancy) are notes only, not architecture decisions.

### 18.2 Consistency and completeness checklist

- [x] Relevant actors and responsibilities are sufficiently clear for the initial scope.
- [x] Important user workflows have been walked through.
- [x] Terminology is consistent for initial-scope terms.
- [x] Domain concepts have clear meanings for initial scope.
- [x] Ownership and access are distinguished (company knowledge vs agent access vs admin control).
- [x] Important relationships have been examined for initial scope.
- [x] Business rules do not contradict one another for initial scope.
- [x] Invariants are precise, scoped, and testable where practical.
- [x] Important lifecycles and state transitions are coherent enough for initial scope.
- [x] Important exceptions and failure scenarios have been considered (insufficient evidence; processing not-ready/failed).
- [x] Assumptions and constraints are explicit.
- [x] Future directions are separated from current requirements.
- [x] Representative scenarios have been used to test the rules (SCN-002–SCN-007).
- [x] Blocking ambiguities are resolved; non-blocking unknowns are explicitly deferred.
- [x] The human developer has reviewed and approved the discovery output (2026-12-06).

### 18.3 Review findings

| ID | Finding | Classification | Impact / resolution |
|---|---|---|---|
| REV-001 | `project-brief.md` still describes the superseded per-document sharing access direction. | Informational — resolved 2026-12-06 | Brief aligned with approved domain after DEC-010. |
| REV-002 | Whether an administrator may also use search/answer is unspecified. | Non-blocking | Defer; does not change document or grounding rules. Resolve later if product UX needs it. |
| REV-003 | How administrators are designated/created is unspecified. | Non-blocking | Defer with membership/account administration. |
| REV-004 | INV-002 (cross-organization isolation) remains a proposed future implication. | Non-blocking | Confirm during multi-tenant design; preserve feasible isolation path under CON-002. |
| REV-005 | Detailed processing failure/retry and document version edge cases are light. | Non-blocking | Availability rule (BR-010) is enough for initial scope; expand when implementing processing UX. |
| REV-006 | No separate “knowledge base” concept is required initially. | Informational | Use company documents; revisit only if grouping becomes a product need. |

**Blocking issues:** none identified for approving the initial simple-scope domain understanding.

### 18.4 End-to-end scenario check

| Path | Result |
|---|---|
| Admin uploads → processing succeeds → agent asks supported question | Answer grounded in company docs with citations |
| Agent asks unsupported question | Cannot-answer message; optional partial sources; no fabrication |
| Agent tries to manage documents | Not permitted |
| Second admin replaces another admin’s document | Permitted |
| Agent searches while doc processing / after failure | That document not used |

No contradictions found among these paths and the agreed rules.

---

## 19. Handoff to project foundation

After the initial domain understanding has passed synthesis and consistency review and has been approved by the human developer, use it as an input to the required project foundation documents:

- `mission.md` — product purpose, problem, users, scope, and product principles.
- `tech-stack.md` — approved technology choices, architecture, and technical constraints.
- `roadmap.md` — development phases, features, dependencies, and progress.

**Handoff status (2026-12-06):** Foundation docs approved. Backend baseline: TypeScript, Express, Prisma, PostgreSQL; tests via `node:test` + Supertest (Vitest adjusted due to Windows Application Control). Auth approach approved and implemented on `feature/auth` (pending human review). Deferred: LLM/retrieval (Phase 3), frontend (later).

Cross-check those documents against this record. If drafting them exposes a missing or contradictory domain decision, return to discovery and update this record with human agreement.

Domain discovery establishes a coherent starting point for the initial product scope. It does not attempt to predict or finalize the entire future system.
