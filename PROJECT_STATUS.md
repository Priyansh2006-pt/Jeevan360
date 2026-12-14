# Jeevan360 — Project Status

> **Tagline**: *"Income changes. Protection shouldn't."*
> **Competition**: SBI Life IdeationX 3.0
> **Repository**: https://github.com/Priyansh2006-pt/Jeevan360

---

## Current Milestone: V4.0 Hackathon Competition Edition (`feature/jeevan360-v4`)

- **Active Development Branch**: `feature/jeevan360-v4`
- **Production Baseline (`main`)**: `b557ff44a4316e2b04675586d0475036761baee0`
- **Supabase Project**: `jeevan360` (`ap-south-1` Mumbai, `ACTIVE_HEALTHY`)
- **Applied Migrations**:
  - `0001_initial_schema.sql` (`profiles`, `protection_cycles`, `cycle_weeks`, `contribution_records` + RLS)
  - `0002_v4_hardening.sql` (unique active-cycle index, assumption-lock trigger, transactional `FOR UPDATE` RPCs: `create_active_cycle`, `record_week_contribution`, `undo_last_contribution`)

## Implemented V4.0 Capabilities

- [x] **Engineering Excellence**: DB-level affordability guardrails & row-locked transactional RPCs, duplicate-active-cycle protection, open-redirect-hardened OAuth callback (`/auth/callback`), SSR session middleware (`src/middleware.ts`), guest vs. cloud data isolation, optimistic rollback + retry on cloud sync errors.
- [x] **APE Intelligence 2.0**: Deadline awareness (`daysUntilDue`, `deadlinePressure`), deterministic 3-band forecasting (`Conservative` / `Expected` / `Optimistic`), explainable recommendations, dynamic guardrail-safe recovery plans, and 3-way benchmarks (**Adaptive** vs. **Catch-Up** vs. **Fixed**).
- [x] **Obsidian-Emerald-Ivory-Gold Private-Banking UI**: Editorial warm-ivory canvas, obsidian-green hero & sidebar, champagne gold highlights, reduced-motion accessibility support, and asymmetric Bento layouts.
- [x] **5 Realistic Personas**: Rahul (Delivery partner), Asha (Home entrepreneur), Imran (Cab driver), Neha (Freelancer), Rajesh (Small business owner).
- [x] **Protection Recovery Lab**: 6 real-world shocks (40% income drop, ₹1,500 medical emergency, ₹1,200 vehicle repair, missed week ₹0, 25% seasonal slowdown, +30% festival peak) + custom sliders + before/after revised schedule.
- [x] **Jeevan360 Bharat Mode**: Instant English (`EN`) & Hindi (`हिन्दी`) switching with simplified terminology and Indian `₹` (`en-IN`) formatting.
- [x] **Smart Nudge Centre**: Slide-over drawer with simulated WhatsApp message previews, deadline reminders, shortfall alerts, and weekly suggestions.
- [x] **2-Minute Hackathon Judge Walkthrough**: No-login guided 6-step interactive presentation mode covering problem → APE → shock → recovery → Bharat Mode → Insurer value.
- [x] **Insurer Intelligence Dashboard**: Transparent 15-profile synthetic portfolio simulation with segment filters, macro shock slider, Concept Note §08 pilot impact modeller, risk tiers, and CSV report export.

## Pending Deployment Steps

- [ ] Configure Google Cloud OAuth Client ID/Secret in Supabase Dashboard
- [ ] Merge `feature/jeevan360-v4` into `main` (requires explicit user approval) and deploy to Vercel
