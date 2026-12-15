# Frontend Design System — Plan

> **Status:** Approved 2026-12-14  
> **Depends on:** This feature’s `requirements.md`; approved Phase 5 UX package

## 1. Approach (plain language)

Phase 6 is mostly a **decision document**: we agree the look (colours, fonts, spacing, which shadcn pieces to use).

We are **not** building the real Documents / Agents / Ask screens in Phase 6.

When we later create the `frontend/` app (Phase 7), “using the design system” simply means:

1. Install Tailwind + shadcn.
2. Put the approved colours into the theme CSS variables (so buttons, inputs, and badges pick them up automatically).
3. Load the free fonts (IBM Plex) in the app.
4. Use the agreed spacing and components while building each page.

That step — wiring the approved choices into the real app files — is what the earlier draft called “apply tokens.” It is ordinary theme setup, not a separate product feature.

**Recommendation:** finish Phase 6 when you approve this spec; create `frontend/` and wire the theme at the **start of Phase 7**, then build pages in batches.

## 2. After approval

1. Mark Phase 6 complete in `roadmap.md` and note the locked choices in `tech-stack.md`.
2. Start Phase 7: scaffold `frontend/` (Vite + React + TS + Tailwind + shadcn).
3. Set theme CSS / Tailwind to match the approved neutrals, teal accent, status colours, fonts, and spacing.
4. Implement pages per the approved sitemap (auth → documents → agents → ask).

## 3. Out of scope for this plan

- Feature UI implementation (Phase 7).
- Backend changes.
