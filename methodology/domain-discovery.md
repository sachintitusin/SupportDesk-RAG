# Domain Discovery Protocol

## 1. Purpose

This document defines a reusable, project-agnostic process for discovering and validating the domain of a software project.

Domain discovery is the collaborative process of understanding the problem space before committing to detailed product requirements, domain models, architecture, or implementation. It helps the team identify the people, concepts, workflows, rules, relationships, constraints, and exceptions that matter to the system.

This protocol describes **how discovery is conducted**. It does not prescribe the domain itself or require every project to explore the same categories.

## 2. Scope and guiding principles

### 2.1 Project-agnostic

Apply this protocol to the project at hand. Derive discovery areas from its brief, context, and emerging findings. Do not force irrelevant categories or questions onto a project.

### 2.2 Collaborative and human-directed

- The human owns product intent and approves consequential domain decisions.
- The agent facilitates discovery, identifies gaps and inconsistencies, and maintains the discovery record.
- The agent must not silently convert uncertainty into a business rule.
- Silence does not imply agreement.
- Ask the human to clarify or approve findings when their meaning or consequences are material.

### 2.3 Iterative, not exhaustive

Discover enough to establish a coherent and sufficiently reliable initial understanding of the domain. Do not attempt to enumerate every hypothetical future scenario before the project can proceed.

Defer details that are not necessary for the initial scope, provided the deferral and its implications are recorded.

### 2.4 Separate domain understanding from implementation design

During discovery, focus on the problem space and intended behaviour. Do not prematurely turn every concept into database tables, classes, aggregates, services, APIs, or infrastructure decisions.

Architecture and implementation implications may be recorded separately, but they must not be mistaken for domain facts.

### 2.5 Persistent source of truth

Record meaningful findings in the project's domain discovery record. Do not rely on chat history or agent memory as the only record.

## 3. Inputs and outputs

### 3.1 Inputs

At the start of discovery, inspect the available project context, which may include:

- Project brief or product description.
- Existing documentation and requirements.
- Existing application behaviour or code, if the project already exists.
- Known users, stakeholders, constraints, and business context.
- Explicitly stated assumptions and unresolved questions.

If no project brief exists, help the human establish a concise initial brief before or during context intake. Do not invent missing product intent.

### 3.2 Primary output

Maintain a project-specific **Domain Discovery Record**. Its location is defined by the project. It records:

- Discovery areas and their status.
- Findings, concepts, workflows, rules, relationships, and constraints.
- The status and rationale of each material finding.
- Open questions, assumptions, and deferred matters.
- Session checkpoints and next steps.
- Synthesis and consistency-review outcomes.
- Human validation and approval.

### 3.3 Downstream outputs

After discovery has reached its completion gate, the approved domain understanding can inform project foundation documents, such as:

- Product mission or product definition.
- Initial scope and roadmap.
- Architecture and technology decisions.
- Domain model and terminology.
- Feature requirements and specifications.

The exact documents depend on the project's methodology. Domain discovery does not automatically generate or finalize all of them.

## 4. Discovery lifecycle

Discovery proceeds through the stages below. Stages may overlap or be revisited when new information emerges, but the overall lifecycle must remain visible.

### Stage 1 — Context intake

1. Read the project brief and relevant existing documentation.
2. Inspect existing behaviour or code when needed to understand the current system.
3. Separate statements into:
   - Explicitly established context.
   - Human-stated intentions.
   - Existing system behaviour.
   - Assumptions or interpretations.
   - Unknowns.
4. Summarize the current understanding for the human.
5. Ask for correction where the brief is ambiguous or contradictory.

Do not treat every statement in a brief as a validated domain rule. A brief is an input to discovery, not a substitute for it.

**Exit condition:** The human confirms that the agent's understanding of the initial context is accurate enough to begin discovery.

### Stage 2 — Discovery planning

Identify the areas that appear relevant to understanding the project's domain. Derive them from the project context; do not use a mandatory universal checklist.

Potential areas, when relevant, include:

- People, roles, and external systems.
- Goals, problems, and expected outcomes.
- Core concepts and terminology.
- Business events and workflows.
- Ownership, responsibility, and access.
- Business rules and invariants.
- Relationships between concepts.
- State changes and lifecycles.
- Exceptions, failures, and recovery.
- Policies, constraints, and regulatory obligations.
- Information inputs, outputs, and sources.
- Boundaries with external systems or other domains.
- Known future directions that could affect foundational choices.

For each area, record:
- Why it matters to this project.
- What needs to be understood.
- Its initial priority.
- Its current status.
- Any dependencies on other areas.

Prioritize areas that are important to the initial product scope, carry significant risk, or influence foundational decisions. Do not prioritize speculative future features over current domain essentials.

**Exit condition:** The human agrees that the proposed discovery areas are a sensible starting plan. The plan may evolve as new information is found.

### Stage 3 — Interactive discovery

Conduct discovery as a focused conversation.

#### Questioning rules

- Ask **one primary question at a time**.
- Ask a follow-up only when the answer leaves a material ambiguity, contradiction, or consequential gap.
- Explain why a question matters when its purpose may not be obvious.
- Prefer concrete scenarios and examples over abstract or leading questions.
- Do not bundle several independent questions into one.
- Do not ask the human to decide technical implementation details when the underlying domain behaviour is not yet understood.
- Do not repeat questions already answered in the discovery record.
- Before asking, check whether the information is already available in the brief, record, or existing project context.
- When a topic is sufficiently understood, summarize the findings and ask the human to confirm or correct them rather than continuing to probe indefinitely.

#### Scenario-based exploration

Use realistic scenarios to reveal behaviour. A scenario may describe:
- Who is involved.
- What triggers the situation.
- What the person is trying to accomplish.
- What happens under normal conditions.
- What decisions or rules apply.
- What happens when something goes wrong.
- What information or authority is needed.

Scenarios are tools for understanding the domain, not a demand to enumerate every possible edge case.

#### Handling uncertainty

When an answer is incomplete:
1. Identify the specific uncertainty.
2. Decide whether it affects the initial scope or a foundational rule.
3. If material, ask a focused follow-up.
4. If not currently material, record it as unresolved or deferred with a reason.

**Exit condition:** The relevant discovery area has enough agreed understanding to satisfy its completion criteria, or its remaining issues have been explicitly recorded for later.

### Stage 4 — Finding capture

Record findings as they are established, not only at the end of a long session.

Use explicit statuses:

| Status | Meaning |
|---|---|
| **Agreed** | The human has explicitly confirmed the finding. |
| **Proposed** | The agent or another participant has suggested it; it is not yet approved. |
| **Assumption** | A temporary premise is being used because the answer is not yet known. State its basis and impact. |
| **Unresolved** | A material question or ambiguity remains open. |
| **Deferred** | The matter is intentionally postponed, with a reason and, where possible, a revisit trigger. |
| **Superseded** | A previous finding has been replaced. Preserve a reference to the replacement where useful. |

Do not upgrade a finding's status without evidence of explicit agreement. Record the source or rationale when useful.

Capture findings in the form that best suits the project. Useful information may include:
- Actors and responsibilities.
- Domain concepts and definitions.
- Relationships and boundaries.
- Workflows and business events.
- Business rules and invariants.
- Lifecycles and state transitions.
- Access, ownership, and authority.
- Constraints and policies.
- Exceptions and failure behaviour.
- Assumptions, unresolved questions, and deferred decisions.

Avoid filling every possible section merely to make the record look complete. Omit irrelevant sections or mark them not applicable.

### Stage 5 — Progress management

Maintain a visible progress tracker in the Domain Discovery Record.

#### 5.1 Track discovery areas

Each area should have:
- Name.
- Purpose or scope.
- Priority (for example: high, medium, low).
- Status.
- Completion criteria relevant to that area.
- Remaining material questions.
- A short note on what has been established.

Recommended area statuses:

| Status | Meaning |
|---|---|
| **Not started** | No meaningful discovery has occurred. |
| **In progress** | The area is actively being explored. |
| **Needs review** | Findings exist but need clarification or human confirmation. |
| **Complete** | The area meets its completion criteria and remaining matters are resolved or explicitly deferred. |
| **Deferred** | Deliberately postponed and not blocking the initial discovery outcome. |
| **Reopened** | New information means the area needs further discovery. |

#### 5.2 Track questions

Maintain a question register for material open questions. Each entry should include:
- A stable identifier.
- The question.
- The discovery area.
- Why it matters.
- Priority or impact.
- Status: open, answered, or deferred.
- The resulting finding or deferral rationale, when resolved.

Do not turn every conversational follow-up into a permanent tracked question. Track questions that represent meaningful gaps or decisions.

#### 5.3 Measure progress honestly

- Show area-level progress and outstanding high-impact questions.
- Do not invent precise completion percentages when there is no defensible denominator.
- If a percentage is displayed, explain how it is calculated and keep the calculation consistent.
- A large number of low-priority questions must not obscure that the important initial-scope questions are resolved.
- Deferred items must remain visible without being treated as blockers by default.

#### 5.4 Avoid endless discovery

Discovery is not an unlimited questionnaire. For each area:
1. Define what must be understood for the initial product scope.
2. Ask only questions that materially improve that understanding.
3. Stop when the area's completion criteria are met.
4. Record non-blocking unknowns as deferred or unresolved.
5. Reopen the area only when new evidence, requirements, or contradictions justify it.

The agent should tell the human what has been completed, what remains, and why the remaining work matters.

### Stage 6 — Session checkpoints

At the end of each discovery session, update the record and provide a concise checkpoint containing:

1. **Progress:** areas advanced or completed.
2. **Agreed findings:** material findings confirmed in the session.
3. **Open questions:** important questions still unresolved.
4. **Deferred items:** what was postponed and why.
5. **Changes:** updates made to the discovery record.
6. **Next step:** the next recommended area or question and why it is next.

A session may end at any time. The checkpoint must make it possible to resume without reconstructing the conversation.

Do not claim progress that has not been recorded. If no meaningful finding was established, say so and explain what remains unclear.

### Stage 7 — Domain synthesis

When the relevant discovery areas have been explored, organize the findings into a coherent view of the domain.

Synthesis should:
- Establish consistent terminology.
- Identify the important actors, concepts, relationships, and boundaries.
- Summarize core workflows and business events.
- Consolidate business rules and invariants.
- Describe relevant lifecycles and state transitions.
- Separate current-scope needs from future directions.
- Identify assumptions, unresolved questions, and deferred matters.
- Highlight possible architectural implications without prematurely treating them as architecture decisions.

Synthesis is an interpretation of the recorded findings. It must not silently create new agreed rules. Mark any new interpretation as proposed and seek human confirmation where material.

### Stage 8 — Consistency and completeness review

Review the synthesized domain understanding for internal coherence and sufficient coverage of the initial product scope.

Check for:
- Contradictory findings or rules.
- Inconsistent or ambiguous terminology.
- Missing actors, responsibilities, or authority.
- Unclear ownership or relationships.
- Incomplete or conflicting workflows.
- Rules that cannot all be true at the same time.
- Missing lifecycle transitions or terminal states where relevant.
- Unhandled high-impact exceptions or failure paths.
- Assumptions that materially affect the product.
- Unresolved questions that block foundational decisions.
- Future requirements that have accidentally been treated as current requirements.
- Domain findings that conflict with the project brief or observed existing behaviour.

Walk through representative scenarios from beginning to end. Include normal behaviour and the most consequential exceptions for the initial scope.

Classify each issue as:
- Blocking: must be resolved before domain approval.
- Non-blocking: can be explicitly deferred.
- Informational: should be documented but does not require a decision.

Do not manufacture certainty to pass the review. Record genuine gaps and explain their impact.

### Stage 9 — Human validation and approval

Present the synthesized domain understanding and review outcomes to the human.

The human should be able to:
- Correct inaccurate interpretations.
- Accept or reject proposed findings.
- Resolve blocking questions.
- Confirm which non-blocking items may be deferred.
- Confirm that the domain understanding is sufficient for the initial product scope.

Record the approval explicitly, including its scope and date if the project uses dated decision records.

Approval means the initial domain understanding is sufficiently coherent to inform the next project phase. It does not mean the domain is permanently complete or that all future requirements are known.

### Stage 10 — Handoff

After approval:
1. Identify which downstream project documents are required.
2. Use the approved domain record as an input to those documents.
3. Keep domain facts distinct from product strategy, technical choices, and implementation plans.
4. Cross-check downstream documents against the approved domain record.
5. Record any new domain questions discovered during the handoff.
6. Do not begin implementation until the project's required foundation and feature approval gates have been satisfied.

## 5. Completion criteria

Domain discovery is ready for human approval when all of the following are true:

- The project context and initial scope are understood well enough to guide discovery.
- Relevant discovery areas have been identified and tracked.
- Important initial-scope actors, concepts, workflows, relationships, and responsibilities are understood.
- Material business rules and invariants have been captured with explicit statuses.
- Important ownership, authority, and access questions have been addressed where relevant.
- Important lifecycles and state changes have been explored where relevant.
- Representative scenarios have been walked through.
- Contradictions and blocking ambiguities have been resolved.
- Remaining assumptions, unresolved questions, and deferred items are visible with their impact.
- The synthesis is consistent with the project brief or explains the differences.
- The human has explicitly approved the initial domain understanding.

These criteria are not a requirement to discover every conceivable detail. They establish a reasonable stopping point for the initial scope.

## 6. Changes after discovery

Domain understanding evolves as the project progresses.

When implementation, testing, user feedback, or new requirements reveal new domain information:

1. Identify the affected finding and discovery area.
2. Explain the new evidence or contradiction.
3. Ask for human confirmation if a material business decision is needed.
4. Update the discovery record and status.
5. Mark affected areas as **Reopened** when necessary.
6. Review downstream requirements, specifications, architecture, and tests for impact.
7. Preserve superseded decisions where history matters.

Do not reopen the entire discovery process for a localized change unless its implications genuinely affect the broader domain.

## 7. Agent operating checklist

Before asking a question:
- Have I checked the brief and discovery record?
- Is this question relevant to the initial scope or a consequential foundational choice?
- Is it the single most useful question to ask now?
- Can I explain why the answer matters?
- Could this matter instead be recorded and deferred?

After receiving an answer:
- What did the answer establish?
- Does it resolve the current question?
- Is a follow-up genuinely necessary?
- Which findings or statuses should change?
- Does the answer create a contradiction or affect another area?
- Can the area be marked complete?

At the end of a session:
- Is the discovery record up to date?
- Is the progress tracker accurate?
- Are open and deferred questions visible?
- Is there a clear next step?
- Can another session resume from the record alone?

## 8. Adaptation

This protocol is a default process, not a rigid ceremony. Scale its depth to the project's size, risk, complexity, and uncertainty.

A small project may need only a brief discovery record and a short review. A complex business system may need multiple discovery areas, detailed scenarios, and repeated validation.

Any adaptation that removes a control should preserve its purpose: accurate domain understanding, explicit human ownership of decisions, visible uncertainty, coherent findings, and a clear stopping point.
