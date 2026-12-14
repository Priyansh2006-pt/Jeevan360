# Jeevan360 — Project Status

> **Tagline**: *"Income changes. Protection shouldn't."*
> **Competition**: SBI Life IdeationX 3.0
> **Repository**: https://github.com/Priyansh2006-pt/Jeevan360

---

## Current Milestone: V5.0 — Jeevan360 Signature Visual Rebrand & Cinematic Experience (`feature/jeevan360-v4`)

- **Active Development Branch**: `feature/jeevan360-v4`
- **Production Baseline (`main`)**: `b557ff44a4316e2b04675586d0475036761baee0`
- **Supabase Project**: `jeevan360` (`ap-south-1` Mumbai, `ACTIVE_HEALTHY`)
- **Applied Migrations**: `0001_initial_schema.sql`, `0002_v4_hardening.sql`, `0003_v4_1_rls_lockdown.sql`

## V5.0 Completed Upgrades

- [x] **Custom Vector Brand Identity**: Geometric 360° arc + shield + life-energy pulse (`src/app/icon.svg`, `public/brand/jeevan360-symbol.svg`, `src/components/brand/jeevan360-logo.tsx`).
- [x] **Jeevan360 Signature Design System**: Obsidian (`#071914`), Deep Emerald (`#103D30`), Champagne Gold (`#D6B975`), Warm Ivory (`#F5F2E9`), Soft Mint (`#92E6BC`) + `Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`, and `Noto Sans Devanagari`.
- [x] **Cinematic Brand Entry & Public Landing Page (`/`)**: 1.8s skippable session-once `BrandIntro`, full-viewport Obsidian hero with procedural `AdaptiveWaveVisual` SVG, live inline APE 2.1 shock preview, 5 persona cards, insurer value strip, and direct Google/Email/Demo CTAs.
- [x] **Dedicated Workspace Route (`/workspace`)**: Supports `?persona=`, `?tab=`, `?judge=1` deep links, reimagined Command Center Overview (fewer competing cards, dominant primary action), dedicated **Mobile Bottom Navigation**, Before-vs-After Recovery Lab chart, and Keynote Judge Mode (chapter indices, Restart, Fullscreen).
- [x] **Redesigned Split-Screen Auth (`/login`)**: Animated brand mark, procedural financial wave visual, password visibility toggle, loading spinners, and `/workspace` redirect.
- [x] **Signature Motion System (`motion`)**: 10 reusable transform/opacity primitives (`StaggeredReveal`, `AnimatedNumber`, `PageTransition`, `BrandReveal`, `AnimatedProgress`, `InteractiveSpotlight`, `SmoothAccordion`, `BrandedSkeleton`, `AnimatedChartTransition`, `MagneticButton`) with full reduced-motion support.

## Remaining Manual Steps

- [ ] Configure Google Cloud OAuth Client ID & Secret in Supabase Dashboard for live Google Sign-In
- [ ] Merge `feature/jeevan360-v4` into `main` (requires explicit user approval) and deploy to Vercel
