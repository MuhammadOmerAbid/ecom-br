# Contributing to Decor Backend API

Thank you for investing your time in contributing to this project! Please read this guide before opening an issue or pull request.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Help](#getting-help)
- [Reporting Bugs](#reporting-bugs)
- [Suggesting Features](#suggesting-features)
- [Development Setup](#development-setup)
- [Branch Strategy](#branch-strategy)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Code Style](#code-style)
- [Testing](#testing)
- [Database Guidelines](#database-guidelines)

---

## Code of Conduct

This project follows our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you agree to uphold it. Report unacceptable behaviour to the project maintainer.

---

## Getting Help

- **Bug or unexpected behaviour** → [Open a bug report](https://github.com/your-org/ecom-br/issues/new?template=bug_report.md)
- **Feature idea** → [Open a feature request](https://github.com/your-org/ecom-br/issues/new?template=feature_request.md)
- **General question** → [Start a discussion](https://github.com/your-org/ecom-br/discussions)

---

## Reporting Bugs

Before submitting a bug:

1. Search [existing issues](https://github.com/your-org/ecom-br/issues) — it may already be reported.
2. Reproduce it on the latest `main` branch.
3. Use the [bug report template](https://github.com/your-org/ecom-br/issues/new?template=bug_report.md) and fill in every section.

**Include:**
- The exact API endpoint and HTTP method
- Request body / query parameters used
- Full error response and status code
- Steps to reproduce (minimal and exact)
- Node.js, npm, and PostgreSQL versions

---

## Suggesting Features

1. Check [open feature requests](https://github.com/your-org/ecom-br/issues?q=label%3Aenhancement) first.
2. Use the [feature request template](https://github.com/your-org/ecom-br/issues/new?template=feature_request.md).
3. Describe the **problem you are solving**, not just the solution you have in mind.

---

## Development Setup

### 1. Fork and clone

```bash
git clone https://github.com/your-org/ecom-br.git
cd ecom-br
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Fill in all required values — see README.md > Environment Variables
```

### 4. Set up the database

```bash
# Apply the schema to your local PostgreSQL instance
npx prisma migrate dev --name init

# Seed development data (admin user, sample categories)
npx prisma db seed
```

### 5. Start the dev server

```bash
npm run dev
# → http://localhost:3001
```

### 6. Set up the Stripe webhook listener (optional but recommended)

```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:3001/api/webhooks/stripe
```

### 7. Verify your setup

```bash
npm run typecheck   # Must pass with zero errors
npm run lint        # Must pass with zero errors
curl http://localhost:3001/api/products  # Should return JSON
```

---

## Branch Strategy

We use **trunk-based development** with short-lived feature branches off `main`.

| Branch pattern                         | Purpose                                      |
|----------------------------------------|----------------------------------------------|
| `main`                                 | Production — always deployable               |
| `dev`                                  | Staging — integration before merging to `main` |
| `feat/<ticket>-short-description`      | New feature                                  |
| `fix/<ticket>-short-description`       | Bug fix                                      |
| `chore/<description>`                  | Non-functional (deps, config, tooling)       |
| `db/<description>`                     | Database schema changes                      |
| `docs/<description>`                   | Documentation only                           |

**Rules:**
- Never commit directly to `main` or `dev`.
- Keep branches short-lived (ideally < 3 days).
- Rebase onto `dev` before opening a PR — do not merge `dev` into your branch.

```bash
git fetch origin
git rebase origin/dev
```

---

## Commit Messages

We follow the **[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)** specification.

### Format

```
<type>(<scope>): <short summary>

[optional body]

[optional footer(s)]
```

### Types

| Type       | When to use                                              |
|------------|----------------------------------------------------------|
| `feat`     | A new API endpoint or service capability                 |
| `fix`      | A bug fix                                                |
| `perf`     | A performance improvement                                |
| `refactor` | Code change that neither adds a feature nor fixes a bug  |
| `style`    | Formatting, whitespace — no logic change                 |
| `test`     | Adding or updating tests                                 |
| `docs`     | Documentation only                                       |
| `chore`    | Build process, dependency updates, config                |
| `ci`       | CI configuration changes                                 |
| `db`       | Prisma schema or migration changes                       |

### Scopes (for this repo)

`api`, `inventory`, `orders`, `cart`, `checkout`, `auth`, `payments`, `email`, `db`, `deps`, `config`

### Examples

```
feat(inventory): add row-level locking on stock decrement to prevent oversell
fix(orders): reinstate stock on cancellation before Stripe refund call
db: add reorder_qty column to InventoryRecord
perf(api): add index on orders.status for faster queue queries
chore(deps): upgrade Prisma to 5.14.0
```

### Rules

- **Summary line ≤ 72 characters**, imperative mood ("add", "fix", "update").
- **Breaking changes**: append `!` after type/scope and add a `BREAKING CHANGE:` footer.
- Reference issues in footer: `Closes #42`, `Fixes #17`.

---

## Pull Request Process

1. **Open an issue first** for non-trivial changes so the approach can be discussed.
2. **One concern per PR** — separate database schema changes from API logic where possible.
3. **Fill in the PR template** completely.
4. **Ensure CI passes** before requesting review.
5. **Self-review your diff** — check for debug logs, commented-out code, hardcoded values, and missing input validation.
6. **Request review** from a maintainer. At least one approval is required.
7. **Squash and merge** — the maintainer squashes commits to keep `main` history clean.

### PR Checklist (quick reference)

- [ ] Linked to an issue (`Closes #N`)
- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm run test` passes
- [ ] All new API routes have Zod input validation
- [ ] All new routes are protected by the correct role in `middleware.ts`
- [ ] Database changes have a corresponding Prisma migration
- [ ] No raw SQL queries added
- [ ] No secrets or credentials in code
- [ ] CHANGELOG.md updated under `[Unreleased]`

---

## Code Style

| Tool       | Config file           | Run                   |
|------------|-----------------------|-----------------------|
| ESLint     | `.eslintrc.json`      | `npm run lint`        |
| Prettier   | `.prettierrc`         | `npm run format`      |
| TypeScript | `tsconfig.json`       | `npm run typecheck`   |

**Key conventions:**
- Route handlers are thin — delegate all domain logic to the relevant `services/` module.
- Every route handler validates its request body with a Zod schema before accessing `req` data.
- Never access the Prisma client directly in route handlers — use service functions.
- Service functions are pure TypeScript — no HTTP concerns (no `Request`, no `Response`).
- No `any` types — use `unknown` and narrow, or define a proper interface.

---

## Testing

```bash
npm run test                # Run all tests
npm run test -- --watch     # Watch mode
npm run test -- --coverage  # With coverage report
```

- Unit test each service function in isolation (`services/*.test.ts`).
- Integration test API routes using a real test database (see `.env.test.example`).
- Never mock the Prisma client in integration tests — run against a real PostgreSQL instance.
- Test the Stripe webhook handler with the Stripe CLI event fixtures.

---

## Database Guidelines

- **All schema changes go through Prisma Migrate** — never alter tables with raw SQL.
- Create a descriptive migration name: `npx prisma migrate dev --name add_discount_categories`.
- Never edit an existing migration file that has already been applied to any environment.
- If a migration needs to be reversed, create a new migration that reverts the change.
- After adding a new model or field, regenerate the client: `npx prisma generate`.
- Avoid nullable columns where a sensible default exists — nullable signals optional, not "not yet set".
