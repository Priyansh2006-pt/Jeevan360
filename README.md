# Jeevan360

> **Income changes. Protection shouldn't.**
> An affordability-aware life insurance premium-readiness platform built for **SBI Life IdeationX 3.0**.

Jeevan360 helps irregular-income earners (delivery partners, cab drivers, freelancers, and small business owners) prepare voluntary contributions toward an upcoming life insurance premium—**without changing the premium amount, due date, or insurance contract**.

---

## Core Innovation: Adaptive Protection Engine (APE)

- **Essentials-first guardrails**: Weekly capacity is calculated as `floor(max(0, net_income - essentials - weekly_buffer) * cap% / 100)`.
- **Zero-surplus safety**: In difficult weeks where income does not exceed essentials + buffer, APE recommends **₹0** and recalculates remaining weeks.
- **Early shortfall warnings**: Flags projected funding gaps before the due date so users can adjust estimates or seek authorised insurer assistance.
- **Adaptive vs. Fixed comparison**: Demonstrates how proportional capacity-aware funding outperforms rigid equal-weekly targets during income volatility.
- **Non-destructive Income Shock Simulator**: Stress-test earnings drops or unexpected expenses before applying changes.

> **Disclaimer**: Concept demonstration only. Uses simulated financial and insurance data. Does not execute real financial transactions, automatic deductions, loans, or guarantee insurance coverage.

---

## Tech Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui-styled primitives, Recharts
- **Backend**: Next.js API Routes (`/api/cycles`, `/api/cycles/[id]`, `/api/cycles/[id]/records`, `/api/simulate`)
- **Engine**: Shared pure TypeScript APE module (`src/lib/ape/`) with Vitest unit tests
- **Database & Auth**: Supabase PostgreSQL (with Row Level Security) + Supabase Auth, plus zero-friction local **Demo Mode**
- **Deployment**: Vercel

---

## Getting Started

### 1. Run Locally (Instant Demo Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to explore the workspace immediately as Rahul Kumar (fictional delivery partner) with `localStorage` persistence.

### 2. Enable Supabase Cloud Persistence (Optional)

1. Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```
2. Run the SQL migration in `supabase/migrations/0001_initial_schema.sql` inside your Supabase SQL Editor.
3. Visit `/login` to create an account or sign in.

### 3. Run Tests & Production Build

```bash
npm test
npm run lint
npm run build
```
