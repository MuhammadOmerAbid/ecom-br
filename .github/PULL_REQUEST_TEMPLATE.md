## Summary

<!-- One or two sentences describing what this PR does and why. -->

Closes #<!-- issue number -->

## Type of Change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature / new API endpoint
- [ ] Breaking change (changes existing API contract or DB schema)
- [ ] Performance improvement
- [ ] Refactor (no functional change)
- [ ] Database schema change (includes Prisma migration)
- [ ] Documentation update
- [ ] Dependency update
- [ ] CI / tooling change

## Changes Made

<!-- Bullet-point list of the specific changes in this PR. -->

-
-
-

## API Contract Changes

<!-- If this PR adds or modifies API endpoints, document the change here. Delete if not applicable. -->

```
METHOD /api/...
Auth: ...
Request: { ... }
Response: { ... }
```

## Database Changes

- [ ] No schema changes
- [ ] Schema changed — Prisma migration included (`prisma/migrations/...`)
- [ ] Seed data updated

## Testing

- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm run lint` passes with zero errors
- [ ] `npm run test` passes (including integration tests against a real DB)
- [ ] New endpoint tested manually with correct auth roles
- [ ] Stripe webhook handler tested with Stripe CLI fixtures (if payment-related)
- [ ] Stock decrement / inventory changes verified to be atomic (if inventory-related)

## Checklist

- [ ] All new routes have Zod input validation
- [ ] All new routes have correct role protection in `middleware.ts`
- [ ] Business logic is in `services/`, not in route handlers
- [ ] No raw SQL queries added
- [ ] No hardcoded secrets, credentials, or environment values
- [ ] No `console.log` left in production code
- [ ] Error responses use structured JSON — no stack traces exposed to clients
- [ ] CHANGELOG.md updated under `[Unreleased]`
- [ ] PR title follows Conventional Commits format (e.g. `feat(inventory): add bulk CSV import endpoint`)

## Notes for Reviewer

<!-- Anything the reviewer should pay attention to, decisions made, or trade-offs. -->
