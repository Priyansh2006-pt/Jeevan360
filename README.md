<div align="center">

<img src="./public/brand/jeevan360-symbol.svg" alt="Jeevan360 Brand Mark" width="76" height="76" />

# Jeevan360

### *Income changes. Protection shouldn't.*

**An affordability-aware life insurance premium-readiness platform built for India's irregular-income workforce — crafted for SBI Life IdeationX 3.0.**

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-071914?style=flat-square&logo=next.js&logoColor=D6B975)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-103D30?style=flat-square&logo=typescript&logoColor=92E6BC)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-103D30?style=flat-square&logo=supabase&logoColor=92E6BC)](https://supabase.com/)
[![Vitest](https://img.shields.io/badge/Tests-13%2F13%20Passing-103D30?style=flat-square&logo=vitest&logoColor=D6B975)](./src/lib/ape/engine.test.ts)
[![CI](https://img.shields.io/badge/GitHub%20Actions-CI%20Ready-071914?style=flat-square&logo=githubactions&logoColor=D6B975)](./.github/workflows/ci.yml)

[Explore Architecture](#-system-architecture) · [APE 2.1 Math](#-adaptive-protection-engine-ape-21) · [Security Model](#-database--security-architecture) · [Quick Start](#-getting-started) · [Vercel Deploy](#-vercel-deployment)

</div>

---

> **Core Principle**
> *"We are changing how the customer prepares for a premium — never the premium amount, due date, or insurance contract."*

---

## The Problem & Our Innovation

Delivery partners, cab drivers, home-based entrepreneurs, freelancers, and small shop owners earn different amounts every week, while life insurance premiums follow fixed contractual due dates. A household may afford a policy across the month yet struggle to arrange the full lump sum on due day.

| Conventional Approach | Jeevan360 Proposal |
| :--- | :--- |
| Scheduled auto-debit & reactive due-date reminders | Voluntary, affordability-aware weekly preparation before the due date |
| Fixed weekly/monthly savings goals | Income-aware proportional spread that pauses at **₹0** in tight weeks |
| Customer servicing only *after* a missed payment | Early shortfall alerts & verified recovery paths weeks in advance |
| Focus on payment collection | Focus on **essential-expense protection** and premium readiness |

---

## Flagship Capabilities (V5 — Jeevan360 Signature)

- **Cinematic Product Landing Page (`/`) & Brand Entry**: 1.8s skippable session-once Obsidian intro, procedural income-to-reserve SVG illustration, live inline APE 2.1 shock preview, and zero-login demo entry.
- **Reimagined Customer Command Center (`/workspace`)**: Unified Obsidian hero with animated SVG Readiness Ring, one dominant primary APE action per week, and dedicated **Mobile Bottom Navigation**.
- **Deadline-Aware Adaptive Protection Engine (APE 2.1)**: Constrains all forecasts to eligible weeks before the due date (overdue, same-day, and partial-week aware), produces history-informed forecasts when ≥2 weeks are recorded, and compares **Adaptive** vs. **Reactive Catch-Up** vs. **Fixed Equal-Weekly** benchmarks.
- **Protection Recovery Lab**: 6 real-world financial shock presets (*40% income drop*, *₹1,500 medical emergency*, *₹1,200 vehicle repair*, *missed work week ₹0*, *25% seasonal dip*, *+30% festival peak*) + custom sliders + live Before-vs-After chart + mathematically verified deficit-aware recovery options.
- **Five Realistic Personas of Bharat**: Instant switching between **Rahul** (Delivery partner, Pune), **Asha** (Home entrepreneur, Jaipur), **Imran** (Cab driver, Mumbai), **Neha** (Freelancer, Bengaluru), and **Rajesh** (Small business owner, Indore).
- **Jeevan360 Bharat Mode (`EN` / `हिन्दी`)**: Instant English & Devanagari Hindi switching with Indian `₹` (`en-IN`) formatting and plain-language explanations.
- **Smart Nudge Centre**: Simulated WhatsApp message previews, deadline reminders, and early shortfall alerts (zero real messages sent).
- **2-Minute Hackathon Judge Keynote**: No-login guided 5-chapter walkthrough (`Problem → APE → Income Shock → Verified Recovery → Insurer Value`) running in an isolated synthetic sandbox that never alters authenticated user data.
- **Enterprise Insurer Intelligence Dashboard**: Reproducible 15-profile synthetic cohort engine with segment filters, macro shock slider, Adaptive vs. Catch-Up vs. Fixed comparison, Concept Note §08 pilot impact modeller, and downloadable CSV reports.

---

## Adaptive Protection Engine (APE 2.1)

All engine calculations live in a pure, deterministic, zero-dependency TypeScript module ([`src/lib/ape/engine.ts`](./src/lib/ape/engine.ts)) shared between client previews and authoritative server/DB validation.

1. **Essentials-First Weekly Affordable Capacity**
   $$\text{capacity}_i = \left\lfloor \frac{\max(0,\ \text{income}_i - \text{essentials}_i - \text{buffer}) \times \text{cap}}{100} \right\rfloor$$
   - Essential household expenses and weekly cash buffer are deducted *first*.
   - Tight weeks with zero surplus automatically recommend **₹0** — protecting household essentials while transparently flagging any resulting shortfall.
2. **Deadline-Constrained Proportional Allocation**
   - Unrecorded weeks falling after `dueDate` contribute **₹0** to projected readiness at the due date.
   - Remaining premium goal is distributed proportionally across eligible weeks' capacities (`Math.min(c, remaining, Math.ceil(remaining * c / futureCapacity))`), recalculating dynamically after every recorded week.
3. **Verified Deficit-Aware Recovery Math**
   - Before suggesting an extra-income recovery path, APE accounts for existing weekly deficits, essentials, buffers, cap%, and remaining eligible weeks — then **recomputes the modified plan** to verify gap closure (`verifiedResolvesGap`). If a shortfall cannot be closed affordably before the due date, it states so clearly and recommends early authorised servicing.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Frontend["Next.js 15 App Router · Jeevan360 Signature"]
        Landing["/ Landing Page + BrandIntro"]
        Login["/login Split-Screen Auth (Google + Email)"]
        Workspace["/workspace Command Center + Recovery Lab + Insurer Intel"]
        APE_C["Shared APE 2.1 Engine (src/lib/ape)"]
    end

    subgraph Server["Next.js API Routes + SSR Middleware"]
        Middleware["src/middleware.ts (Session Refresh)"]
        OAuth["/auth/callback (Open-Redirect Hardened)"]
        API["/api/cycles · /api/cycles/[id] · /records · /simulate"]
        APE_S["Authoritative APE 2.1 Validation"]
    end

    subgraph Supabase["Supabase Platform (ap-south-1 Mumbai)"]
        Auth["Supabase Auth (Google OAuth + Email)"]
        RPC["SECURITY DEFINER Row-Locked RPCs"]
        DB["PostgreSQL + SELECT-Only RLS"]
    end

    Landing --> Workspace
    Login --> Auth
    Auth --> OAuth
    Workspace --> APE_C
    Workspace -->|Authenticated Mode| API
    API --> APE_S
    API --> RPC
    RPC --> DB
    Middleware --> Auth
```

---

## Database & Security Architecture

Three versioned SQL migrations live in [`supabase/migrations/`](./supabase/migrations):

1. [`0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql) — `profiles`, `protection_cycles`, `cycle_weeks`, and `contribution_records` tables with strict `CHECK` guardrails and Row Level Security (RLS).
2. [`0002_v4_hardening.sql`](./supabase/migrations/0002_v4_hardening.sql) — Partial unique index (`idx_one_active_cycle_per_user`) preventing duplicate active cycles under concurrency, assumption-lock trigger after first recorded week, and transactional `FOR UPDATE` RPCs.
3. [`0003_v4_1_rls_lockdown.sql`](./supabase/migrations/0003_v4_1_rls_lockdown.sql) — Replaces permissive `FOR ALL` direct-write RLS policies with **SELECT-only** policies for `authenticated` users. All writes flow exclusively through `SECURITY DEFINER` RPCs (`create_active_cycle`, `update_cycle_assumptions_and_weeks`, `record_week_contribution`, `undo_last_contribution`) with fixed `search_path = public`, explicit `auth.uid()` ownership checks, `REVOKE ALL FROM PUBLIC`, and `GRANT EXECUTE TO authenticated`.

---

## Getting Started

### 1. Run Locally in Instant Demo Mode (Zero Setup)

```bash
git clone https://github.com/Priyansh2006-pt/Jeevan360.git
cd Jeevan360
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the flagship landing page, [http://localhost:3000/workspace](http://localhost:3000/workspace) for the interactive workspace, or [http://localhost:3000/workspace?judge=1](http://localhost:3000/workspace?judge=1) for the 2-minute Judge Keynote.

### 2. Enable Supabase Cloud Persistence & Google OAuth

1. Copy `.env.example` to `.env.local` *(gitignored — never commit secrets)*:
   ```bash
   cp .env.example .env.local
   ```
   Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Apply migrations `0001`, `0002`, and `0003` from [`supabase/migrations/`](./supabase/migrations) in order.
3. **Google Cloud Console** → *Google Auth Platform → Clients → Create Web OAuth Client*:
   - **Authorized JavaScript origin**: `http://localhost:3000`
   - **Authorized redirect URI**: `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
   - Publish the OAuth consent screen (or add test users under *Audience*).
4. **Supabase Dashboard**:
   - *Authentication → Providers → Google*: Enable and paste your Google Client ID & Secret.
   - *Authentication → URL Configuration → Redirect URLs*: Add `http://localhost:3000/auth/callback`.

---

## Vercel Deployment

1. Import `Priyansh2006-pt/Jeevan360` in Vercel.
2. Add Environment Variables: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Add `https://<your-vercel-domain>/auth/callback` to Supabase Redirect URLs and `https://<your-vercel-domain>` to Google Cloud Authorized JavaScript origins.

---

## Verification & Quality Gates

```bash
npm run lint          # ESLint validation
npx tsc --noEmit      # Strict TypeScript check
npm test              # 13 Vitest unit, deadline, recovery & security tests
npm run build         # Next.js 15 production build
```

Automated CI runs all four gates on every push and pull request via [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

---

## Reference Artifacts & Project Status

- Original Concept Note: [`Jeevan360_Team_Concept_Note.pdf`](./Jeevan360_Team_Concept_Note.pdf)
- V2 Reference Prototype: [`Jeevan360_Prototype_V2.html`](./Jeevan360_Prototype_V2.html)
- Live Milestone Tracker: [`PROJECT_STATUS.md`](./PROJECT_STATUS.md)

---

## Ethical & Student Prototype Disclaimer

> **Independent student prototype built for SBI Life IdeationX 3.0.** Not an official SBI Life Insurance product or endorsement. All financial figures, customer personas, insurer cohorts, and WhatsApp nudges are **simulated**. Jeevan360 does **not** perform real financial transactions, bank/UPI debits, automatic deductions, micro-loans, policy issuance, or guarantee insurance coverage. Production deployment requires insurer, regulated banking partner, data-protection, and IRDAI regulatory review.
