# Jeevan360 — Project Status

> **Tagline**: *"Income changes. Protection shouldn't."*
> **Competition**: SBI Life IdeationX 3.0
> **Repository**: https://github.com/Priyansh2006-pt/Jeevan360

---

## Current Milestone: V4.1 External Audit Corrections & Polish (`feature/jeevan360-v4`)

- **Active Development Branch**: `feature/jeevan360-v4`
- **Production Baseline (`main`)**: `b557ff44a4316e2b04675586d0475036761baee0`
- **Supabase Project**: `jeevan360` (`ap-south-1` Mumbai, `ACTIVE_HEALTHY`)
- **Applied Migrations**:
  - `0001_initial_schema.sql`
  - `0002_v4_hardening.sql`
  - `0003_v4_1_rls_lockdown.sql` (SELECT-only RLS + `SECURITY DEFINER` RPCs with explicit `auth.uid()` checks and `authenticated`-only grants)

## V4.1 Audit Fixes Completed

- [x] **P0.1 Deadline-Aware APE 2.1**: Overdue, same-day, and partial-week deadlines strictly constrain adaptive, fixed, catch-up, and forecast-band calculations so post-deadline weeks never count toward due-date readiness.
- [x] **P0.2 Database Security Lockdown**: Dropped direct-write RLS policies; all mutations flow exclusively through row-locked `SECURITY DEFINER` RPCs (`create_active_cycle`, `update_cycle_assumptions_and_weeks`, `record_week_contribution`, `undo_last_contribution`).
- [x] **P0.3 Verified Deficit-Aware Recovery Math**: Recomputes resulting APE plan accounting for existing deficits, essentials, buffers, cap%, and eligible weeks before claiming gap closure; removed misleading "pausing is completely safe" phrasing.
- [x] **P0.4 Cloud Concurrency & Isolation**: Serialized PATCH queue with monotonic version check, rapid-click duplicate-recording guard, authoritative DB reloads, explicit cloud-init error handling (no silent fallback to guest demo), and sandboxed Judge Mode.
- [x] **P1 Forecasting & Insurer Credibility**: History-informed forecasting when ≥2 weeks are recorded, explicit forecast source labels (`deterministic_stress` / `user_assumptions` / `history_informed`), and Catch-Up benchmark added to Insurer Intelligence Dashboard.
- [x] **P2 Login UI & Design System**: Upgraded `/login` to the V4 Obsidian-Emerald-Ivory-Gold visual system.
- [x] **P3 CI & Docs**: Added `.github/workflows/ci.yml` and updated `README.md` with exact Google Cloud OAuth + Supabase configuration steps.

## Remaining Blockers / Manual Configuration

- [ ] Add Google Cloud OAuth Client ID & Secret in Supabase Dashboard to test live Google Sign-In end-to-end
- [ ] Merge `feature/jeevan360-v4` into `main` (requires explicit user approval) and deploy to Vercel
