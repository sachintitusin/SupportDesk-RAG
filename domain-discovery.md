# SupportDesk — Domain Discovery

> **Status:** In progress  
> **Purpose:** Persistent working record of the product domain, discovered through iterative discussion with the human developer.  
> **Ownership:** The human developer approves domain decisions. AI agents may facilitate discovery, identify issues, and propose refinements, but must not silently turn proposals or assumptions into agreed requirements.

---

## 1. How to use this document

This document is the starting point for understanding the SupportDesk product domain. It is not a finished architecture, database schema, or implementation plan.

Domain discovery is conducted iteratively and conversationally:

1. The agent asks focused questions about the product and its workflows.
2. The human explains the intended behaviour and context.
3. The agent identifies relevant actors, concepts, relationships, rules, invariants, assumptions, constraints, lifecycle considerations, and open questions.
4. The agent summarizes the findings and highlights ambiguities or potential conflicts.
5. The human confirms, corrects, or rejects the proposed findings.
6. Agreed findings and their rationale are recorded here.
7. Discovery continues until there is enough understanding to conduct a domain synthesis and consistency review.

Do not infer agreement from silence. Do not present assumptions or proposals as approved rules.

### 1.1 Finding statuses

Use these statuses consistently:

| Status | Meaning |
|---|---|
| **Agreed** | Explicitly confirmed by the human developer |
| **Proposed** | Suggested but not yet accepted |
| **Assumption** | Temporarily presumed; requires confirmation or validation |
| **Unresolved** | Needs further discussion or a decision |
| **Superseded** | Replaced by a later agreed decision |

When a decision is superseded, retain a brief record of what changed and why rather than silently deleting important decision history.

---

## 2. Product context

### 2.1 Initial product understanding

SupportDesk is intended to help human customer-support agents find reliable information in company documents while they are assisting customers.

A support agent should be able to search for a customer's question, retrieve relevant information from authorized documents, review an AI-generated response and its supporting sources, and use that information when responding to the customer.

The application is intended to assist human agents, not autonomously replace them or communicate with customers without human involvement.

**Status:** Agreed as the initial product direction.

### 2.2 Problem statement

_To be explored and refined during discovery._

### 2.3 Intended outcomes

_To be explored and refined during discovery._

### 2.4 Product boundaries and exclusions

_To be explored and refined during discovery._

---

## 3. Actors and responsibilities

Record each actor, their goals, responsibilities, permissions, and relationship to the organization.

| Actor / role | Responsibilities and goals | Status | Notes |
|---|---|---|---|
| Company / organization | Uses SupportDesk as its organizational workspace | Agreed | Initial deployment serves one company; future direction includes multiple organizations |
| Support agent | Uses authorized company knowledge to assist customers | Agreed | Exact role and permission model remains to be discovered |
| Document contributor / uploader | Adds documents to SupportDesk | Agreed concept | Whether this is a distinct role or a capability available to agents is unresolved |
| Administrator | To be explored | Unresolved | Responsibilities and authority have not yet been defined |

_Add actors and refine responsibilities through discovery._

---

## 4. Core workflows

Capture workflows from the perspective of the people using the system. Include normal paths, alternative paths, and important failure scenarios.

### 4.1 Document contribution and management

_To be discovered._

Questions to explore include:

- Who can add documents?
- What document types are supported?
- Who can view, update, replace, archive, or delete a document?
- How is ownership established?
- What happens when a document is updated?

### 4.2 Document sharing and access

_To be discovered._

Questions to explore include:

- Can a document be shared with individual people, teams, departments, or the whole organization?
- Who can grant or revoke access?
- Can access be delegated?
- What happens to access when a person leaves the organization?
- How should search and retrieval respect document permissions?

### 4.3 Document processing

_To be discovered._

Questions to explore include:

- What processing states matter to users?
- What happens when extraction or indexing fails?
- Can a document be retried?
- When does a document become available for search?

### 4.4 Agent information search and answer assistance

_To be discovered._

Questions to explore include:

- How does an agent formulate a search?
- What should the agent see in the results?
- How are source passages and document references presented?
- What happens when no sufficiently relevant information is found?
- Can the agent refine a query or inspect source documents?

### 4.5 Other workflows

_To be discovered._

---

## 5. Ubiquitous language

Record agreed domain terms and their meanings. Avoid using the same term for different concepts or different terms for the same concept without an explicit reason.

| Term | Definition | Status | Notes |
|---|---|---|---|
| SupportDesk | The application being developed | Agreed | Human-in-the-loop support knowledge application |
| Organization / company | A company using SupportDesk | Agreed | Initially one company; future multi-tenant direction |
| Support agent | A human who uses SupportDesk to find information while assisting customers | Agreed | Detailed roles and permissions remain unresolved |
| Document | A source of company information contributed to SupportDesk | Proposed | Exact lifecycle, ownership and version semantics remain to be discovered |
| Document access / sharing | Permission for a person to access a document | Agreed concept | Exact sharing mechanisms and permission operations remain unresolved |

_Add and refine terms as the domain becomes clearer._

---

## 6. Domain concepts

This section records candidate concepts discovered through discussion. Listing a concept here does not automatically mean it must become a database table, class, entity, value object, aggregate, or service.

For each concept, discover:

- Its meaning and purpose.
- Whether it has identity or is value-defined.
- Who owns or controls it.
- Its lifecycle.
- Its relationships to other concepts.
- The rules governing its creation, modification, and deletion.

| Concept | Current understanding | Status | Open questions |
|---|---|---|---|
| Organization | Company boundary for users and company knowledge | Agreed concept | Membership, administration and lifecycle |
| User / support agent | Person who uses the application | Agreed concept | Roles, membership and account lifecycle |
| Document | Uploaded or contributed source of information | Proposed | Ownership, versions, lifecycle and metadata |
| Document permission / share | Represents a person's authorization to access a document | Agreed concept | Granting, revocation, scope and delegation |
| Knowledge base | Possible grouping or organizational structure for knowledge | Unresolved | Whether this concept is necessary and what it means |
| Document chunk | Extracted segment used for retrieval | Proposed | Relationship to document versions and processing |
| Search query | Agent's request for information | Proposed | Query lifecycle and history requirements |
| Retrieved source | Document content selected as relevant to a query | Proposed | Provenance and permission checks |
| Generated answer | AI-produced response grounded in retrieved information | Proposed | Review, source display and failure behaviour |

---

## 7. Ownership and relationships

Record the meaning of ownership separately from access permissions. A person being allowed to access a document does not necessarily mean that they own it.

### 7.1 Known direction

- The initial deployment serves one company.
- The product is intended to evolve towards a multi-tenant RAG system.
- Within a company, a person should only be able to see documents they added themselves or that have been shared with them.

**Status:** Agreed product direction.

### 7.2 Relationships to investigate

_To be refined through discovery. Do not treat this list as a finalized domain model._

- Organization and its members.
- Organization and its documents.
- Document and its contributor / owner.
- Document and its authorized users.
- Document and its shares or permissions.
- Document and its versions.
- Document version and its extracted chunks.
- Search query and retrieved sources.
- Generated answer and its supporting sources.

### 7.3 Ownership versus access

The discovery process must establish separately:

- Who owns a document.
- Who contributed or uploaded it.
- Who can access it.
- Who can modify or delete it.
- Who can share it and revoke sharing.
- What happens to ownership and access when users or organizational memberships change.

---

## 8. Business rules

Record explicit rules that govern business behaviour. Give each rule an identifier so it can be referenced from later specifications.

| ID | Rule | Status | Rationale / notes |
|---|---|---|---|
| BR-001 | The initial SupportDesk deployment serves one company. | Agreed | Initial product scope |
| BR-002 | The product is intended to evolve towards a multi-tenant RAG system. | Agreed | Future direction, not a requirement to implement multi-tenancy immediately |
| BR-003 | Within a company, a person may only see documents they added themselves or documents shared with them. | Agreed | Exact meaning of "see", sharing operations and exceptions require further discovery |

_Add rules only when their intended meaning is sufficiently clear. Split rules that combine multiple independent behaviours._

---

## 9. Domain invariants

Invariants are conditions that must remain true within the defined business scope. They are stronger than implementation preferences.

Do not label a rule an invariant until its scope and meaning are clear.

| ID | Invariant | Scope | Status | Validation ideas |
|---|---|---|---|---|
| INV-001 | A person must not be able to access a document unless they added it themselves or have been granted access to it. | Initial single-company scope; intended to remain relevant in multi-tenant direction | Agreed direction; precise semantics to be refined | Attempt access, search and retrieval as an unauthorized person |
| INV-002 | A user's access to company information must not cross organizational boundaries in a future multi-tenant deployment. | Future multi-tenant direction | Proposed implication of agreed direction; requires explicit confirmation and detailed rules | Attempt cross-organization access through direct reads, search and retrieval |

Distinguish business invariants from technical constraints. For example, "authorization must be checked server-side" is a technical/security constraint, while "a person cannot access an unshared document" is a domain access rule.

---

## 10. Lifecycle and state transitions

Discover the lifecycle of important concepts before finalizing their model.

### 10.1 Document lifecycle

_To be discovered._

Potential topics:

- Creation and upload.
- Processing and indexing.
- Availability for search.
- Update and version replacement.
- Sharing and permission changes.
- Archival and deletion.
- Processing failure and retry.

### 10.2 User and membership lifecycle

_To be discovered._

Potential topics:

- Invitation and joining.
- Role or permission changes.
- Suspension and deactivation.
- Leaving an organization.
- Ownership and access after departure.

### 10.3 Other lifecycles

_To be discovered._

---

## 11. Constraints

Record limitations that the product or its operating environment must respect.

| ID | Constraint | Status | Notes |
|---|---|---|---|
| CON-001 | Initial product scope is a single company. | Agreed | Does not mean every company member automatically has access to every document |
| CON-002 | The product should preserve a feasible path towards multi-tenant operation. | Agreed direction | Specific architecture and implementation constraints will be decided in the technical foundation |

_Add product, operational, legal, security, data, and technical constraints as they are discovered._

---

## 12. Assumptions

Record assumptions separately from agreed requirements. Each assumption should have an owner or a planned way to resolve it where practical.

| ID | Assumption | Status | How it may be resolved |
|---|---|---|---|
| ASM-001 | The initial company will have multiple support agents using the application. | Assumption | Confirm during actor and workflow discovery |

---

## 13. Exceptions and failure scenarios

Explore what should happen when normal workflows do not succeed.

_To be discovered._

Potential areas:

- Invalid, corrupted, unsupported, or oversized documents.
- Failed extraction, chunking, or indexing.
- Documents being changed or deleted while processing.
- Access being revoked while a user is searching.
- Queries with no relevant results.
- Conflicting or insufficient source information.
- LLM errors, unavailable services, or malformed output.
- A generated answer that cannot be adequately supported by sources.

---

## 14. AI and RAG expectations

Capture product-level expectations without prematurely deciding the implementation.

_To be discovered._

Topics include:

- What counts as a useful answer for an agent.
- How retrieved sources are displayed and inspected.
- How the system communicates uncertainty or insufficient evidence.
- Whether answers must be strictly grounded in authorized company documents.
- How document permissions affect retrieval.
- Whether agents can provide feedback on answers.
- Whether query and answer history is required.
- What the system must do when sources conflict or are outdated.

---

## 15. Future considerations

Record known future directions without treating them as current implementation requirements.

| ID | Future direction | Status | Current design implication |
|---|---|---|---|
| FUT-001 | Evolve from a single-company deployment to a multi-tenant RAG system. | Agreed direction | Avoid unnecessary assumptions that make organizational isolation prohibitively difficult later; do not implement the full multi-tenant feature prematurely |

---

## 16. Decision register

Record important decisions, their status, rationale, and date. Keep superseded decisions for traceability.

| ID | Decision | Status | Rationale | Date |
|---|---|---|---|---|
| DEC-001 | Start with a single-company deployment. | Agreed | Keep initial product scope focused | 2026-12-03 |
| DEC-002 | Preserve a future direction towards a multi-tenant RAG system. | Agreed | Intended product evolution | 2026-12-03 |
| DEC-003 | A person can access documents they added or that were shared with them. | Agreed direction; details unresolved | Document-level access should not be assumed from company membership alone | 2026-12-03 |

---

## 17. Unresolved questions

Maintain a prioritized list of questions that need answers before the domain can be considered sufficiently understood.

| ID | Question | Why it matters | Priority | Status |
|---|---|---|---|---|
| Q-001 | What does "added by themselves" mean for document ownership and control? | Determines ownership, deletion, editing and sharing rules | High | Open |
| Q-002 | Can agents share documents with individuals, teams, departments, or the entire company? | Determines the access-sharing model | High | Open |
| Q-003 | Who can grant and revoke document access? | Determines permission management responsibilities | High | Open |
| Q-004 | Are there administrators or managers with broader access? | Affects roles and access rules | High | Open |
| Q-005 | What happens to documents and shares when an employee leaves the company? | Affects ownership and membership lifecycle | High | Open |

_Add, prioritize, resolve, and close questions as discovery proceeds._

---

## 18. Domain synthesis and consistency review

This section is completed after sufficient initial discovery. It must not be treated as complete merely because the earlier sections contain entries.

### 18.1 Review checklist

- [ ] Actors and responsibilities are sufficiently clear for the agreed initial scope.
- [ ] Important user workflows have been walked through.
- [ ] Ubiquitous language is consistent.
- [ ] Domain concepts have clear meanings.
- [ ] Ownership and access are distinguished.
- [ ] Important relationships have been examined.
- [ ] Business rules do not contradict one another.
- [ ] Invariants are precise, scoped, and testable where practical.
- [ ] Important lifecycles and state transitions are coherent.
- [ ] Important exceptions and failure scenarios have been considered.
- [ ] Assumptions and constraints are explicit.
- [ ] Future directions are separated from current requirements.
- [ ] Realistic scenarios have been used to test the rules.
- [ ] Remaining unresolved questions are visible and understood.
- [ ] The human developer has reviewed and approved the discovery output.

### 18.2 Scenario walkthroughs

Record realistic scenarios and check whether the discovered rules produce the intended result.

| Scenario ID | Scenario | Expected outcome | Findings / required refinement | Status |
|---|---|---|---|---|
| SCN-001 | An agent attempts to access a document they neither added nor were shared. | Access is denied. | To validate against the detailed access model. | Proposed |

_Add scenarios for document sharing, revocation, organization membership, processing, retrieval, and answer generation._

### 18.3 Contradictions and refinements

Record each identified conflict, the affected rules, the agreed resolution, and the resulting document changes.

_To be completed during the consistency review._

### 18.4 Review outcome

- **Review status:** Not started
- **Outstanding issues:** To be determined
- **Human approval:** Pending
- **Approval date:** Not yet approved

---

## 19. Handoff to project foundation

This document is the primary domain input for the initial project foundation.

After discovery and consistency review are complete and approved, use this document to help create:

- `mission.md` — product purpose, problem, users, scope, and product principles.
- `tech-stack.md` — technical choices and architecture that support the agreed domain requirements.
- `roadmap.md` — implementation phases and features ordered by dependencies and value.

The foundation documents must remain consistent with this discovery record. If drafting them reveals a missing or contradictory domain decision, return to discovery, resolve it with the human developer, and update this document before proceeding.

**Domain discovery is not a commitment to predict the entire future system. Its purpose is to establish a coherent, sufficiently understood starting domain for deliberate and iterative engineering.**
