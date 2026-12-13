# Hardening and Review — Validation

> **Status:** Approved 2026-12-13

## 1. Acceptance criteria

| ID | Criterion | Maps to |
|---|---|---|
| AC-001 | Automated test(s) explicitly cover SCN-002 and pass. | P4-01 |
| AC-002 | Automated test(s) explicitly cover SCN-003 and pass. | P4-01 |
| AC-003 | Automated test(s) explicitly cover SCN-004 and pass. | P4-01 |
| AC-004 | Automated test(s) explicitly cover SCN-005 and pass. | P4-01 |
| AC-005 | Automated test(s) explicitly cover SCN-006 and pass. | P4-01 |
| AC-006 | Automated test(s) explicitly cover SCN-007 and pass. | P4-01 |
| AC-007 | README documents setup, env vars, endpoints, and example admin/agent flows. | P4-02 |
| AC-008 | Non-obvious core modules include minimal plain comments; no emoji/decorative commenting. | P4-02 |
| AC-009 | Full `npm test` remains green. | Regression |
| AC-010 | Stale tech-stack (or other) factual drift found in review is corrected. | P4-03 |
| AC-011 | Roadmap Phase 4 marked complete only after merge to `master`. | Process |

## 2. Test scenarios

| ID | Scenario | Expected |
|---|---|---|
| TS-001 | SCN-002 flow with READY doc + agent ask | Answer assistance succeeds with sources |
| TS-002 | SCN-003 agent document mutations | 403 |
| TS-003 | SCN-004 second admin replace/remove | Success |
| TS-004 | SCN-005 unsupported question / no evidence | `insufficient_evidence` (or equivalent) |
| TS-005 | SCN-006 supported question | `answered` + non-empty sources |
| TS-006 | SCN-007 PROCESSING/FAILED exclusion | Not cited |

## 3. Edge / failure cases

- Scenario suite must not depend on live OpenAI.
- README examples must not include real API keys.

## 4. Regression / integration checks

- Existing auth, agents, documents, and answers suites still pass.
- No schema migration unless a defect requires one (then human applies).

## 5. Definition of done

- Specs approved.
- AC-001–AC-010 met on `feature/hardening`.
- Human review and merge.
- AC-011 roadmap update on `master` after merge.
