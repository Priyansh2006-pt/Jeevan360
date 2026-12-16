<div align="center">

<img src="./public/brand/jeevan360-symbol.svg" alt="Jeevan360 Logo" width="72" height="72" />

# Jeevan360

### *Income changes. Protection shouldn't.*

An affordability-aware life insurance premium-readiness platform built for India's irregular-income workforce — created for **SBI Life IdeationX 3.0**.

**[Live Demo](https://jeevan-360.vercel.app)** · **[Interactive Workspace](https://jeevan-360.vercel.app/workspace)** · **[2-Min Judge Walkthrough](https://jeevan-360.vercel.app/workspace?judge=1)** · **[Insurer View](https://jeevan-360.vercel.app/workspace?tab=insurer)**

[![Jeevan360 CI](https://github.com/Priyansh2006-pt/Jeevan360/actions/workflows/ci.yml/badge.svg)](https://github.com/Priyansh2006-pt/Jeevan360/actions/workflows/ci.yml)

</div>

---

## Product Preview

<p align="center">
  <img src="./docs/screenshots/landing.png" alt="Jeevan360 Flagship Landing Page" width="100%" />
</p>

| Customer Command Center | Insurer Intelligence Dashboard |
| :---: | :---: |
| <img src="./docs/screenshots/workspace.png" alt="Jeevan360 Customer Command Center" width="100%" /> | <img src="./docs/screenshots/insurer.png" alt="Jeevan360 Insurer Intelligence Dashboard" width="100%" /> |

---

> **Core Principle**
> *"We change how the customer prepares for a premium — never the premium amount, due date, or insurance contract."*

---

## Why Jeevan360?

Delivery partners, cab drivers, home-based entrepreneurs, freelancers, and small shop owners earn differently every week, while life insurance premiums follow fixed contractual due dates. Many households can afford a policy over a month, yet miss payments when a slow week or sudden expense hits right before the due date.

| Conventional Approach | Jeevan360 Approach |
| :--- | :--- |
| Fixed auto-debits & late due-date reminders | Voluntary, affordability-aware weekly set-asides before the due date |
| Rigid equal weekly/monthly targets | Proportional spread that pauses at **₹0** in tight weeks |
| Servicing only *after* a missed payment | Early shortfall warnings & verified recovery paths weeks ahead |
| Focus on payment collection | Focus on **household essentials first** and premium readiness |

### Illustrative Example (Rahul — Delivery Partner, ₹600/mo Policy)

| Week | Net Earnings | Essential Costs | 30% Safe Limit | Fixed Plan | Adaptive (APE) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Week 1** | ₹5,000 | ₹3,800 | ₹360 | ₹150 | **₹200** |
| **Week 2** *(slow week)* | ₹2,500 | ₹2,400 | ₹30 | ₹30 | **₹30** |
| **Week 3** *(peak week)* | ₹6,000 | ₹4,000 | ₹600 | ₹150 | **₹320** |
| **Week 4** | ₹3,500 | ₹3,200 | ₹90 | ₹90 | **₹50** |
| **Total at Due Date** | **₹17,000** | **₹13,400** | — | **₹420** *(₹180 gap)* | **₹600 (Ready)** |

*Illustrative example only. Contributions are voluntary; ₹600 is a fictional premium, not a product quotation.*

---

## Core Modules

| Module | Route | What You Can Try |
| :--- | :--- | :--- |
| **Landing Page** | [`/`](https://jeevan-360.vercel.app) | Custom geometric logo intro, animated income-to-reserve SVG, live interactive APE preview, and 5 persona entry cards |
| **Customer Overview** | [`/workspace`](https://jeevan-360.vercel.app/workspace) | Animated Readiness Ring, **APE 3.0 Protection Preference** selector (*Liquidity First*, *Balanced Protection*, *Premium Priority*), one-click Quick Record / Pause (`₹0`), and deterministic/history-informed outlook |
| **Income & Plan** | [`/workspace?tab=planner`](https://jeevan-360.vercel.app/workspace?tab=planner) | 4 preset scenarios, lockable assumptions after first record, editable weekly tracker, and 3-way comparison (**Adaptive** vs. **Catch-Up** vs. **Fixed**) |
| **Protection Recovery Lab** | [`/workspace?tab=recovery`](https://jeevan-360.vercel.app/workspace?tab=recovery) | 6 real-world shocks (*40% income drop*, *₹1,500 medical bill*, *₹1,200 vehicle repair*, *₹0 missed week*, *seasonal dip*, *festival peak*) + custom sliders + Before-vs-After chart |
| **Insurer Intelligence** | [`/workspace?tab=insurer`](https://jeevan-360.vercel.app/workspace?tab=insurer) | Reproducible 15-profile synthetic cohort engine, segment filters, macro shock slider, Concept Note §08 pilot impact modeller, and CSV export |
| **Protection Impact Lab** | [`/workspace?tab=impact`](https://jeevan-360.vercel.app/workspace?tab=impact) | Seeded synthetic benchmark engine (up to 10,000 policyholders in a Web Worker) comparing **6 causal strategies**, Liquidity–Readiness trade-off frontier, causal early-warning threshold sweep, multi-seed & stress regimes, cycle-consistent Business Impact Calculator, proposed RCT pilot design, and CSV/Markdown report exports |
| **2-Min Judge Keynote** | [`/workspace?judge=1`](https://jeevan-360.vercel.app/workspace?judge=1) | No-login 5-chapter interactive walkthrough running inside an isolated sandbox (never alters authenticated user data) |
| **Bharat Mode & Nudges** | Built into `/workspace` | Instant **English / हिन्दी** switching, Indian `₹` (`en-IN`) formatting, simulated WhatsApp nudge previews, and mobile bottom navigation |
| **Auth & Cloud Sync** | [`/login`](https://jeevan-360.vercel.app/login) | Google OAuth + Email/Password via Supabase Auth, plus frictionless Guest Demo Mode |

---

## Adaptive Protection Engine 3.0 (`src/lib/ape/` & `src/lib/pie/`)

All engine math is pure, deterministic TypeScript shared between the Customer Workspace and the Protection Impact Engine (`src/lib/ape/decision.ts`) — zero black-box AI claims.

1. **Essentials-First Weekly Capacity**
   $$\text{capacity}_i = \left\lfloor \frac{\max(0,\ \text{income}_i - \text{essentials}_i - \text{buffer}) \times \text{cap}}{100} \right\rfloor$$
2. **Customer-Selectable Protection Preferences (APE 3.0)**
   - **Liquidity First (Legacy APE)**: Pure proportional spread $A = \min(M, \lceil G \cdot C / (C + F) \rceil)$ preserving maximum early cash.
   - **Balanced Protection (Proposed Default)**: Adds a 15% safety buffer toward $M = \min(C, G)$ and completes the goal from Week 2 onward whenever affordable surplus covers $G$.
   - **Premium Priority**: Risk-aware front-loading scaled by remaining goal pressure and elapsed cycle fraction, completing immediately whenever $C \ge G$.
3. **Reproducible 10,000-Policyholder Causal Benchmark (`seed = 202603`, 14% weekly shock, 30% cap)**

| Strategy | Funding Readiness | Early Liquidity (W1–2) | Avg Shortfall | Cap Violations |
| :--- | :---: | :---: | :---: | :---: |
| Fixed Weekly Savings | 14.11% | 86.33% | ₹374.9 | 0.000% |
| Reactive Catch-Up | 45.26% | 85.61% | ₹227.0 | 0.000% |
| Legacy APE / Liquidity First | 49.75% | 83.94% | ₹186.3 | 0.000% |
| **APE 3.0 Balanced Protection** | **70.83%** | **80.70%** | **₹137.1** | **0.000%** |
| **APE 3.0 Premium Priority** | **75.16%** | **78.04%** | **₹116.9** | **0.000%** |
| Maximum Affordable | 78.16% | 75.44% | ₹103.3 | 0.000% |

*Synthetic simulation under strict zero-future-data leakage. Zero simulated cap violations do not prove real-world household affordability, and funding readiness is not proven policy persistency.*

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Next.js 15 App Router"]
        Landing["/ Landing Page"]
        Login["/login Google & Email Auth"]
        Workspace["/workspace Customer & Insurer Studio"]
        APE_Client["Shared APE Engine (src/lib/ape)"]
    end

    subgraph Server["Next.js Route Handlers & Middleware"]
        Middleware["src/middleware.ts (Session Refresh)"]
        OAuth["/auth/callback (Open-Redirect Guard)"]
        API["/api/cycles · /records · /simulate"]
        APE_Server["Server-Side APE Validation"]
    end

    subgraph Supabase["Supabase PostgreSQL (Mumbai ap-south-1)"]
        Auth["Supabase Auth (Google + Email)"]
        RPC["SECURITY DEFINER Row-Locked RPCs"]
        DB["PostgreSQL + SELECT-Only RLS"]
    end

    Landing --> Workspace
    Login --> Auth
    Auth --> OAuth
    Workspace --> APE_Client
    Workspace -->|Cloud Mode| API
    API --> APE_Server
    API --> RPC
    RPC --> DB
    Middleware --> Auth
```

---

## Database Security Model

Migrations in [`supabase/migrations/`](./supabase/migrations):

- **`0001_initial_schema.sql`** — Core tables (`profiles`, `protection_cycles`, `cycle_weeks`, `contribution_records`) with `CHECK` constraints and Row Level Security.
- **`0002_v4_hardening.sql`** — Unique partial index preventing duplicate active cycles per user, assumption-lock trigger after first recorded week, and row-locked (`FOR UPDATE`) transactional RPCs.
- **`0003_v4_1_rls_lockdown.sql`** — SELECT-only RLS policies on cycle/week/record tables for `authenticated` users; all mutations routed through `SECURITY DEFINER` RPCs (`create_active_cycle`, `update_cycle_assumptions_and_weeks`, `record_week_contribution`, `undo_last_contribution`) with explicit `auth.uid()` checks, fixed `search_path = public`, and `authenticated`-only grants.

---

## Running Locally

### Demo Mode (no environment variables required)

```bash
git clone https://github.com/Priyansh2006-pt/Jeevan360.git
cd Jeevan360
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/workspace](http://localhost:3000/workspace).

### With Supabase Cloud Sync & Google OAuth

1. Create `.env.local` from `.env.example` *(gitignored; never commit credentials)*:
   ```bash
   cp .env.example .env.local
   ```
   Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Apply migrations `0001`, `0002`, and `0003` from `supabase/migrations/` in order.
3. Configure Google Cloud Web OAuth Client (`https://<project-ref>.supabase.co/auth/v1/callback`) and enable Google in Supabase Auth Providers.
4. Add your app URLs (`/auth/callback` and `/**`) under Supabase **Authentication → URL Configuration → Redirect URLs**.

### Quality Checks & CI

```bash
npm run lint          # ESLint
npx tsc --noEmit      # Strict TypeScript check
npm test              # 21 Vitest unit, deadline, recovery, APE 3.0 & PIE tests
npm run build         # Next.js 15 production build
```

All four checks run automatically in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

---

## Reference Documents

- [`Jeevan360_Team_Concept_Note.pdf`](./Jeevan360_Team_Concept_Note.pdf) — Original SBI Life IdeationX 3.0 team concept note
- [`Jeevan360_Prototype_V2.html`](./Jeevan360_Prototype_V2.html) — Standalone V2 prototype baseline

---

## Disclaimer

Independent student prototype built for **SBI Life IdeationX 3.0**. Not an official SBI Life Insurance product or endorsement. All financial figures, customer personas, insurer cohorts, and WhatsApp nudges are simulated. No real financial transactions, bank/UPI debits, automatic deductions, micro-loans, policy issuance, or guaranteed insurance coverage are implemented.
