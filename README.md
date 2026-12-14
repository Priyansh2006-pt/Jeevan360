# Jeevan360 (V4.1 — SBI Life IdeationX 3.0)

> **Income changes. Protection shouldn't.**
> An affordability-aware life insurance premium-readiness platform for irregular-income earners.

Jeevan360 helps delivery partners, cab drivers, home-based entrepreneurs, freelancers, and small business owners prepare voluntary contributions toward an upcoming life insurance premium—**without altering the premium amount, due date, or insurance contract**.

---

## Key Capabilities (V4.1)

- **Deadline-Aware Adaptive Protection Engine (APE 2.1)** (`src/lib/ape/`):
  - Essentials-first capacity: `floor(max(0, net_income - essentials - weekly_buffer) * cap% / 100)`
  - Strict deadline enforcement: post-deadline weeks never inflate projected readiness at the due date (handles overdue, same-day, and partial-week deadlines)
  - Verified deficit-aware recovery math: recomputes the modified plan before claiming a shortfall can be closed
  - History-informed forecasting when ≥2 recorded weeks exist, clearly distinguished from user assumptions and deterministic stress bands (−20% / +15%)
  - 3-way benchmark comparison: **Adaptive (APE)** vs. **Reactive Catch-Up** vs. **Fixed Equal-Weekly**
- **5 Realistic Personas**: Rahul (Delivery partner), Asha (Home entrepreneur), Imran (Cab driver), Neha (Freelancer), Rajesh (Small business owner)
- **Protection Recovery Lab**: 6 real-world financial shock presets + custom income/expense sliders with non-destructive before/after projections
- **Jeevan360 Bharat Mode**: Instant **English / हिन्दी** language switching with `₹` (`en-IN`) formatting
- **Smart Nudge Centre**: Simulated WhatsApp notification previews, deadline reminders, and shortfall alerts
- **2-Minute Hackathon Judge Walkthrough**: No-login guided presentation running inside an isolated synthetic sandbox
- **Insurer Intelligence Dashboard**: Reproducible 15-profile synthetic portfolio simulation with Adaptive vs. Catch-Up vs. Fixed benchmarks, cohort filters, Concept Note §08 pilot modeller, and CSV export

> **Student Prototype Disclaimer**: Concept demonstration only. Uses simulated financial and insurance data. Does not execute real financial transactions, automatic deductions, micro-loans, or guarantee insurance coverage.

---

## Security & Database Architecture

- **Supabase PostgreSQL + Row Level Security (RLS)** (`supabase/migrations/`):
  - `0001_initial_schema.sql`: Core schema (`profiles`, `protection_cycles`, `cycle_weeks`, `contribution_records`) + RLS
  - `0002_v4_hardening.sql`: Partial unique active-cycle index, assumption-lock trigger, transactional `FOR UPDATE` RPCs
  - `0003_v4_1_rls_lockdown.sql`: SELECT-only RLS policies on cycle/week/record tables; all mutations routed through `SECURITY DEFINER` RPCs (`create_active_cycle`, `update_cycle_assumptions_and_weeks`, `record_week_contribution`, `undo_last_contribution`) with explicit `auth.uid()` ownership checks and `authenticated`-only grants
- **Google OAuth & Session Hardening**: Open-redirect protection in `/auth/callback` + SSR session middleware (`src/middleware.ts`)
- **Guest vs. Cloud Isolation**: Authenticated users never read or fall back silently to guest `localStorage`; Judge Mode runs in an isolated sandbox

---

## Local Setup & Running

### 1. Instant Demo Mode (Zero Configuration)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to explore immediately without signing in.

### 2. Enable Supabase Cloud Persistence & Google OAuth

1. Copy `.env.example` to `.env.local` *(gitignored; never commit credentials)*:
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Apply all three SQL migrations in order (`0001`, `0002`, `0003`) via Supabase SQL Editor or Supabase CLI.
3. **Google Cloud Console** → *APIs & Services → Credentials → Create OAuth Client ID (Web application)*:
   - **Authorized JavaScript origins**: `http://localhost:3000` (and your Vercel production URL)
   - **Authorized redirect URI**: `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
4. **Supabase Dashboard**:
   - *Authentication → Providers → Google*: Enable and paste your Google Client ID & Client Secret.
   - *Authentication → URL Configuration → Redirect URLs*: Add `http://localhost:3000/auth/callback` and `https://<YOUR_VERCEL_DOMAIN>/auth/callback`.

### 3. Verification & CI

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

GitHub Actions CI (`.github/workflows/ci.yml`) automatically runs lint, type checking, Vitest tests, and production build on pushes and PRs.
