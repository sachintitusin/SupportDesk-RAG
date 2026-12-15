# Admin custom prompt configuration — Requirements

> **Roadmap:** New item (post–Phase 7) — proposed; add to `roadmap.md` after merge  
> **Branch:** `feature/admin-config` (backend); frontend deferred to `feature/admin-config-fe`  
> **Status:** Approved 2026-12-15  
> **Delivery:** Backend API only on this branch

## 1. Problem

Companies want to tune answer **hardness**, **tone**, and related response style (for example how to describe related-but-not-exact document content). Today the entire answer system prompt is hard-coded, so they cannot adjust that without a code change.

They must **not** be able to change the product’s response format, turn the assistant into a general-purpose tool (coding, unrelated tasks), or remove safety / grounding constraints.

## 2. Scope

### In scope (`feature/admin-config`)

- A **fixed SupportDesk core system prompt** (code-owned) that always applies on ask. It enforces at least:
  - JSON response shapes only (`answered` / `insufficient_evidence` as today)
  - Answers only from provided company document excerpts (information retrieval for support — not general-purpose use such as coding or unrelated tasks)
  - Refusal / safe handling for violent, explicit, or otherwise inappropriate asks and replies
  - Baseline company-grounded / insufficient-evidence behaviour aligned with BR-007 / BR-008
- A company-wide **custom prompt**: free-text that is **appended** to the core (tone, hardness, phrasing preferences). Admins cannot replace or edit the core. (Product name: custom prompt; it is additive, not a full system-prompt replacement.)
- Admin-only API to get/save/reset the **custom prompt** only (core is never returned to clients).
- Ask builds system message as **core + custom prompt** (custom prompt may be empty); composition happens only on the server.

### Out of scope on this branch

- Administrator Settings **UI** (nav, page, client) — deferred to `feature/admin-config-fe`.
- Letting admins view, edit, or override the core prompt text (API).
- Letting admins change response JSON field names or status values.
- Prompt version history, drafts, multiple named prompts.
- Preview / “test ask” from Settings.
- Agent visibility or edit of settings.
- Configuring embedding/chat models, top‑k, or similarity from Settings.
- Multi-tenant isolation beyond the current single-company deployment.
- Classifier/moderation APIs beyond prompt-level guardrails in the core (unless later approved).

## 3. Agreed feature decisions (2026-12-15)

| Decision | Choice |
|---|---|
| Delivery split | Backend on `feature/admin-config`; frontend on `feature/admin-config-fe` |
| Edit model | **Custom prompt only** — admins do **not** replace the full system prompt (**supersedes** earlier “full free-form” choice) |
| Naming | Admin-facing / API: **custom prompt** (`customPrompt`); internal composed message remains the chat **system prompt** (core + custom) |
| Core prompt | Fixed in product code; always applied; not editable via Settings |
| Core must enforce | JSON format contract; document-excerpt IR only (no general-purpose / coding use); safety against violent, explicit, inappropriate asks/replies; grounding baseline |
| Custom prompt may control | Hardness, tone, and how responses should be phrased (within core constraints) |
| Conflict rule | If custom prompt conflicts with core, **core wins** |
| Empty custom prompt | **Allowed** — means none; ask uses core only |
| Reset | Immediately clears custom prompt in storage; API returns empty `customPrompt` |
| Access | Administrators only; agents forbidden |
| Core visibility | Core is **not** returned by the Settings API |
| Scope of setting | One deployment-wide custom prompt; last successful admin save wins |

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | An authenticated Administrator can retrieve the current custom prompt text only (not the core prompt). |
| FR-002 | An authenticated Administrator can save a custom prompt (trimmed; may be empty); subsequent agent asks use system message = core + custom prompt. |
| FR-003 | An authenticated Administrator can reset the custom prompt; reset clears it immediately; returned value is empty; asks use core only. |
| FR-004 | Saving a custom prompt longer than the configured maximum length is rejected; the previously stored value remains unchanged. |
| FR-005 | Support Agents receive forbidden on all settings configuration routes. |
| FR-006 | Unauthenticated callers receive unauthorized on those routes. |
| FR-007 | The core prompt is never returned by the Settings API, never persisted as admin-editable content, and cannot be changed through Settings. |
| FR-008 | On every ask, the server composes the chat system message from the current core constant plus the stored custom prompt; it does not send the custom prompt alone. |
| FR-009 | *(Deferred to `feature/admin-config-fe`)* Administrator UI: custom prompt field only, Save, Reset; core not shown. |
| FR-010 | *(Deferred to `feature/admin-config-fe`)* Agents have no Settings nav / route. |
| FR-011 | Settings responses never include password hashes, API keys, the core prompt, or other secrets. |
| FR-012 | The core prompt text (server-side only) instructs the model to keep the required JSON shapes, stay within company-document IR, refuse general-purpose / out-of-scope tasks, and refuse or safely decline violent, explicit, or inappropriate content — and that the company custom prompt must not override those rules. |

## 5. Domain rules and invariants

| ID | Rule | Notes |
|---|---|---|
| DR-001 | Only administrators may view or change the custom prompt. | Admin-managed configuration |
| DR-002 | Response format and product safety/scope rules are owned by SupportDesk (core), not by the custom prompt. | Supersedes free-form replacement |
| DR-003 | Generated answers remain based on retrieved company document excerpts; ask is not a general-purpose assistant. | Strengthens BR-007 for this feature |
| DR-004 | Ask still retrieves only `READY` chunks and supplies those excerpts to the model. | BR-010 |
| DR-005 | Successful answers still return supporting sources; insufficient-evidence may return partial sources. | BR-009 / BR-008 |
| DR-006 | Authorization for settings is enforced on the server. | TECH-004 |

## 6. Assumptions

| ID | Assumption |
|---|---|
| ASM-C01 | Single-row (or equivalent) persisted custom prompt is enough for the current single-company product. |
| ASM-C02 | Custom prompt max length proposed at **5 000** characters; exact limit in plan/README. |
| ASM-C03 | Reset does not require a confirmation dialog in the later UI (API resets immediately). |
| ASM-C04 | Prompt-level guardrails in the core are the v1 safety mechanism; no separate moderation API required for this feature. |
| ASM-C05 | Frontend Settings (later branch) uses existing design system / AppShell patterns. |
| ASM-C06 | Composition order: core first, then a clear delimiter, then custom prompt. |

## 7. Constraints

- Prisma schema/migration files may be authored; applying migrations requires explicit human approval (TECH-007).
- Do not weaken server-side role checks.
- Do not expose an API that accepts a full replacement system prompt.
- Do not implement the Settings UI on `feature/admin-config`.

## 8. Approval record

Approved 2026-12-15 by the human developer (backend-only delivery on this branch; frontend deferred). Naming updated to **custom prompt** on the same date.
