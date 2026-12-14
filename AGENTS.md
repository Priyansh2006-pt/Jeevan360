---
description: Permanent GitHub synchronization, quality verification, and product guardrail rules for Jeevan360.
---

# Permanent Project Rules — Jeevan360

Repository: `https://github.com/Priyansh2006-pt/Jeevan360`

## 1. GitHub Synchronization Workflow (Standing Rule)

After completing every meaningful feature, bug fix, UI upgrade, or development milestone:

1. **Review all changed files** (`git status`, `git diff`).
2. **Run verification checks**: relevant unit tests (`npm test`), linting (`npm run lint`), TypeScript type checking (`npx tsc --noEmit`), and production build (`npm run build`).
3. **Secret & artifact safety check**: Ensure no secrets, API keys, credentials, `.env*.local` files, `node_modules`, or `.next` build artifacts are staged or committed.
4. **Keep documentation current**: Update `README.md` and `PROJECT_STATUS.md` when architecture, features, or setup steps change.
5. **Commit automatically**: Create a clear, descriptive Git commit (Conventional Commits style preferred).
6. **Push automatically to the active development branch**: The user has granted standing approval for normal Git commits and pushes to **development branches** (e.g., `dev`, `feat/*`, `fix/*`) — do **not** ask repeatedly for routine development-branch push approval.
7. **Verify push success**: Confirm the pushed commit hash matches the remote branch (`git ls-remote origin <branch>`).
8. **Report clearly**: Provide the commit hash, branch name, summary of implemented changes, and verification/test results.

## 2. Hard Git Safety Guardrails (Never Violate)

- **Do NOT automatically merge into `main`** without explicit user approval.
- **Do NOT force push** (`git push --force` / `--force-with-lease`).
- **Do NOT delete branches** without explicit user approval.
- **Do NOT expose secrets** or commit `.env*.local` files.
- **Do NOT push changes with failing tests, type errors, or failed builds.**

## 3. Jeevan360 Product & Ethical Guardrails

- **Tagline**: *"Income changes. Protection shouldn't."*
- **Core Principle**: Change how the customer prepares for a premium—never the premium amount, due date, or insurance contract.
- **Essentials-First Math**: Essential household expenses and weekly buffer are always deducted before calculating affordable capacity (`cap%` of disposable surplus). Tight weeks recommend **₹0** with zero coercion.
- **Simulation-Only**: No real financial transactions, bank/UPI debits, auto-deductions, micro-loans, or guaranteed insurance coverage claims.
