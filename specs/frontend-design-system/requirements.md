# Frontend Design System — Requirements

> **Roadmap:** Phase 6 (`P6-01`–`P6-03`)  
> **Branch:** `feature/frontend-ux` (continues after Phase 5)  
> **Status:** Approved 2026-12-14  
> **Depends on:** Approved Phase 5 UX package (`specs/frontend-ux/requirements.md`)

> **Delivery:** Visual and component baseline for the React + Vite + shadcn SPA. No feature page implementation in this phase beyond what is needed to prove the system (optional thin shell).

## 1. Problem

Phase 5 fixed flows, sitemap, and page information arrangement. Before building screens, we need a single approved design system so the dashboard looks consistent: shadcn components, a monochromatic palette with one accent, typography, spacing, and responsive behaviour.

## 2. Scope

### In scope

- shadcn/ui as the component baseline (New York style, Tailwind CSS).
- Colour tokens: neutral monochrome scale + one accent + semantic status colours.
- Typography (font families and a small type scale).
- Spacing, radius, and layout density suitable for an internal dashboard.
- Breakpoints and responsive rules for the approved pages.
- Mapping tokens into shadcn CSS variables for the `frontend/` app.

### Out of scope

- Full page implementation (Phase 7).
- Dark mode (light theme only for initial delivery).
- Marketing/landing visuals or SEO layout.
- Custom illustration system or icon pack beyond what shadcn/lucide provides.

## 3. Component baseline (P6-01)

| Decision | Choice |
|---|---|
| Library | **shadcn/ui** |
| Style | **New York** (slightly tighter, dashboard-appropriate) |
| Icons | **lucide-react** (shadcn default) |
| Styling | **Tailwind CSS** + CSS variables (shadcn pattern) |
| App location | `frontend/` (scaffold when implementing; tokens documented here first) |

Preferred primitives for the approved IA: Button, Input, Label, Form patterns, Table, Badge, Dialog/AlertDialog, Card (sparingly — prefer page sections over card grids), Separator, Dropdown Menu, Sonner/toast if needed for errors, Skeleton for loading.

## 4. Colour system (P6-02)

Monochrome neutrals + **one accent**. No purple brand theme. Light mode only.

### 4.1 Neutrals (zinc family)

| Role | Intent | Approximate Tailwind anchor |
|---|---|---|
| Background | App canvas | `zinc-50` |
| Surface | Panels / inputs | `white` / `zinc-50` |
| Foreground | Primary text | `zinc-950` |
| Muted text | Secondary labels | `zinc-500` |
| Muted fill | Subtle backgrounds | `zinc-100` |
| Border | Dividers, input rings | `zinc-200` |
| Ring / focus | Focus visibility | accent at reduced opacity |

### 4.2 Accent (primary actions)

| Role | Choice | Rationale |
|---|---|---|
| Primary / accent | **Teal** (`teal-700` text on light; `teal-600` fills) | Calm, distinct from generic AI purple/indigo; readable on zinc neutrals; fits an internal “desk” tool |

Use accent for: primary buttons, active nav indicator, key links. Do **not** flood the UI with accent fills.

### 4.3 Semantic colours (status / feedback)

| Role | Use | Anchor |
|---|---|---|
| Success / READY | Document ready, positive confirmations | `emerald-700` / soft `emerald-50` bg |
| Warning / PROCESSING | In-progress processing | `amber-700` / soft `amber-50` bg |
| Danger / FAILED | Failures, destructive remove | `red-700` / soft `red-50` bg |
| Info (optional) | Neutral callouts | `zinc` or muted teal, not a second brand colour |

### 4.4 shadcn variable mapping (intent)

| shadcn token | Maps to |
|---|---|
| `--background` / `--foreground` | zinc canvas / zinc-950 |
| `--card` / `--popover` | white surfaces |
| `--primary` / `--primary-foreground` | teal accent / white |
| `--secondary` / `--muted` | zinc muted fills and text |
| `--destructive` | red danger |
| `--border` / `--input` / `--ring` | zinc borders; ring tinted with teal |

Exact OKLCH/HSL values to be set in `frontend` globals when scaffolding; this table is the approved intent.

## 5. Typography

Fonts must be **free to use** in this product (open license, no paid webfont subscription).

| Role | Family | License / source | Notes |
|---|---|---|---|
| UI sans | **IBM Plex Sans** | SIL OFL — free via [Google Fonts](https://fonts.google.com/specimen/IBM+Plex+Sans) / IBM | Clear, professional; not a paid font |
| Mono (optional) | **IBM Plex Mono** | SIL OFL — free via Google Fonts / IBM | IDs, short technical strings, excerpts if needed |

No Adobe Fonts, no commercial-only faces, no “free for personal use only” fonts.

### Type scale (Tailwind-oriented)

| Name | Size / weight | Use |
|---|---|---|
| Page title | `text-2xl` semibold | Documents, Agents, Ask |
| Section title | `text-lg` medium | Subheads within a page |
| Body | `text-sm` regular | Default dashboard density |
| Label | `text-sm` medium | Form labels |
| Helper / muted | `text-xs` or `text-sm` muted | Hints, timestamps, secondary meta |
| Answer body | `text-sm` or `text-base` | Agent answer text; comfortable reading |

## 6. Spacing, radius, density

| Token | Choice |
|---|---|
| Base unit | **4px** (Tailwind default scale) |
| Page padding | `p-4` (mobile) → `p-6` / `p-8` (md+) |
| Stack gap | `gap-4` default; `gap-6` between major sections |
| Radius | **shadcn default medium** (`rounded-md`) — restrained, not pill-heavy |
| Density | Comfortable compact: tables and forms use `text-sm`; avoid oversized marketing hero spacing |

## 7. Responsiveness

| Breakpoint | Tailwind | Layout expectation |
|---|---|---|
| Default | `< md` | Single column; collapsible or top nav; tables may scroll horizontally |
| `md` | `768px` | Side or persistent nav acceptable; two-column forms where useful |
| `lg` | `1024px` | Full dashboard chrome; document/agent tables usable without cramped columns |

Rules:

- All approved pages usable on a phone-width viewport (stack content; no horizontal page trap except wide tables).
- Primary actions remain reachable without hover-only affordances.
- Ask result (answer + sources) stacks: answer first, sources below on small screens.

## 8. Motion

Keep motion minimal and purposeful:

- Short fades/transitions on dialogs and toasts only.
- No decorative motion on lists or marketing-style transitions.
- Respect `prefers-reduced-motion` (disable non-essential animation).

## 9. Content and component rules (aligned with UX IA)

- Prefer **page sections + tables** over card grids for Documents and Agents.
- Destructive actions (remove agent/document) use confirm dialog + destructive button styling.
- Status badges use semantic colours in §4.3; labels match API statuses (`READY`, `PROCESSING`, `FAILED`).
- Insufficient-evidence and errors use clear text; do not style failures as success.

## 10. Assumptions

| ID | Assumption |
|---|---|
| ASM-DS-001 | Light theme only until a later decision adds dark mode. |
| ASM-DS-002 | Scaffolding `frontend/` with Vite + shadcn may happen at Phase 6 approval or at the start of Phase 7; tokens above are binding either way. |
| ASM-DS-003 | Lucide icons are sufficient; no custom icon font. |

## 11. Approval checklist

Approve or correct:

1. shadcn New York + lucide + Tailwind  
2. Zinc neutrals + **teal** accent + emerald/amber/red semantics  
3. Free fonts only: IBM Plex Sans (+ Mono optional), SIL OFL via Google Fonts  
4. 4px spacing, medium radius, compact dashboard density  
5. md/lg breakpoints as above; light theme only  

## 12. Approval record

Approved 2026-12-14:

1. shadcn New York + lucide + Tailwind  
2. Zinc neutrals + teal accent + emerald/amber/red semantics  
3. Free fonts only: IBM Plex Sans (+ Mono optional)  
4. 4px spacing, medium radius, compact dashboard density  
5. md/lg breakpoints; light theme only  
6. Wire theme at Phase 7 `frontend/` scaffold (not a separate product feature)
