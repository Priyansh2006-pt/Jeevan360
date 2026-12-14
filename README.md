# Jeevan360

*Income changes. Protection shouldn't.*

Jeevan360 is a life insurance premium-readiness prototype built for **SBI Life IdeationX 3.0**. It is designed for people with irregular weekly earnings—delivery partners, cab drivers, home-based entrepreneurs, freelancers, and small shop owners—who can afford a policy over a month but struggle when a fixed due date lands on a slow week.

> We change how the customer prepares for a premium, not the premium amount, due date, or insurance contract.

---

## What It Does

- **Adaptive Protection Engine (`src/lib/ape/`)**: Deducts essential household expenses and an optional weekly cash buffer first, then caps voluntary suggestions at a user-selected share of disposable surplus (`cap%`). Tight weeks with no surplus recommend **₹0** and recalculate the remaining eligible weeks before the due date.
- **Deadline-Aware Planning & Benchmarks**: Excludes post-deadline weeks from due-date readiness, provides history-informed forecasts once 2+ weeks are recorded, and compares **Adaptive**, **Reactive Catch-Up**, and **Fixed** weekly saving strategies.
- **Protection Recovery Lab**: Lets users stress-test real shocks (income drops, medical bills, vehicle repairs, missed work weeks, seasonal dips) and shows mathematically verified recovery options without touching essentials.
- **Five Personas & Hindi Support**: Switch between Rahul (delivery), Asha (home entrepreneur), Imran (cab driver), Neha (freelancer), and Rajesh (shop owner), with English / हिन्दी (`EN` / `HI`) language toggling and `₹` (`en-IN`) formatting.
- **Smart Nudge Centre & 2-Minute Demo Mode**: Simulated WhatsApp-style weekly nudges and a 5-step guided walkthrough that runs in an isolated sandbox without modifying saved account data.
- **Insurer Intelligence View**: Reproducible 15-profile synthetic portfolio simulation with segment filters, macro shock testing, pilot impact modelling, and CSV report export.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, Motion
- **Backend & Auth**: Next.js Route Handlers, Supabase PostgreSQL, Supabase Auth (Google OAuth + Email/Password)
- **Testing & CI**: Vitest (`src/lib/ape/engine.test.ts`), ESLint, GitHub Actions (`.github/workflows/ci.yml`)

---

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                  # Public landing page
│   ├── workspace/page.tsx        # Customer & insurer workspace
│   ├── login/page.tsx            # Google & email auth
│   ├── auth/callback/route.ts    # OAuth callback handler
│   └── api/                      # Cycles, records & simulation routes
├── components/
│   ├── brand/                    # Custom SVG logo & mark
│   ├── landing/                  # Landing sections & intro
│   ├── dashboard/                # Overview & readiness ring
│   ├── planner/                  # Income tracker & benchmarks
│   ├── recovery/                 # Shock & recovery lab
│   ├── insurer/                  # Synthetic insurer dashboard
│   ├── nudges/                   # Simulated WhatsApp nudge drawer
│   └── judge/                    # 2-minute guided walkthrough
├── lib/
│   ├── ape/                      # Core Adaptive Protection Engine & tests
│   ├── i18n/                     # English / Hindi copy
│   ├── insurer/                  # Synthetic portfolio simulator
│   └── supabase/                 # SSR/browser clients & mappers
supabase/migrations/              # Schema, RLS lockdown & SQL RPCs
```

---

## Running Locally

### 1. Demo Mode (no keys required)

```bash
git clone https://github.com/Priyansh2006-pt/Jeevan360.git
cd Jeevan360
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or jump straight to [http://localhost:3000/workspace](http://localhost:3000/workspace)).

### 2. Cloud Sync & Google Sign-In (Supabase)

1. Copy `.env.example` to `.env.local` and fill in your Supabase URL and publishable/anon key:
   ```bash
   cp .env.example .env.local
   ```
2. Run the SQL migrations in `supabase/migrations/` (`0001`, `0002`, `0003`) in order.
   - Tables use SELECT-only RLS for authenticated users; all writes go through row-locked `SECURITY DEFINER` RPCs (`create_active_cycle`, `update_cycle_assumptions_and_weeks`, `record_week_contribution`, `undo_last_contribution`).
3. In Google Cloud Console, create a Web OAuth Client with:
   - Origin: `http://localhost:3000`
   - Redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. In Supabase Dashboard, enable the Google provider with your Client ID & Secret and add `http://localhost:3000/auth/callback` under **Authentication → URL Configuration → Redirect URLs**.

### 3. Checks

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

---

## Disclaimer

Independent student prototype created for SBI Life IdeationX 3.0. Not an official SBI Life product or endorsement. All financial, policy, notification, and insurer portfolio data are simulated. No real payments, bank/UPI debits, auto-deductions, loans, or coverage guarantees are implemented.
