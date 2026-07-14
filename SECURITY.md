# Security Policy

## Supported Versions

| Version | Supported          |
|---------|--------------------|
| 1.x     | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

If you discover a security vulnerability in this project, please report it responsibly:

1. **Email** the maintainer directly at **m.omerabid1@gmail.com** with the subject line `[SECURITY] Decor API — <brief description>`.
2. Include the following in your report:
   - Description of the vulnerability
   - The affected API endpoint and HTTP method
   - Steps to reproduce (proof-of-concept if applicable)
   - Potential impact — data exposure, privilege escalation, etc.
   - Any suggested remediation
3. You will receive an acknowledgement within **48 hours**.
4. We aim to provide a resolution or mitigation plan within **7 days** for critical issues.

We will not take legal action against you for responsible disclosure, provided you:
- Give us reasonable time to respond before any public disclosure
- Do not exploit the vulnerability beyond what is necessary to demonstrate it
- Do not access, modify, or delete data that does not belong to you

## Security Architecture

### Authentication and Authorisation
- All sessions use signed JWTs issued by NextAuth.js (7-day expiry).
- Role validation (`CUSTOMER`, `STAFF`, `ADMIN`) is enforced server-side in `middleware.ts` on **every** protected API request — no client-side-only role checks exist in this codebase.
- Passwords are hashed with bcrypt at cost factor ≥ 12; plain-text passwords are never stored or logged.
- Authentication endpoints are rate-limited to 10 attempts per IP per 15 minutes.

### Payments and PCI Compliance
- No card data ever reaches this server. All card handling is delegated entirely to Stripe.
- Every incoming Stripe webhook event is verified with `stripe.webhooks.constructEvent()` using the webhook signing secret before any business logic runs. Unverified events are rejected with 400.
- Idempotency keys are used on all Stripe API calls to prevent duplicate charges on retries.

### Database
- All database access goes through the Prisma ORM with parameterised queries. There is no raw SQL in application code, eliminating SQL injection risk at the query level.
- The database connection string is stored only in environment variables and is never committed to source control.
- Inventory decrements are wrapped in PostgreSQL transactions with row-level locking (`SELECT FOR UPDATE`) to prevent race conditions.

### Input Validation
- All API request bodies are validated against Zod schemas at the route level before any service function is called.
- Validation errors return a 400 with a structured error body — internal details are never exposed.

### Transport and Infrastructure
- HTTPS enforced by Vercel; HTTP is automatically redirected.
- CORS is restricted to the storefront's own domain.
- All sensitive configuration (database URLs, Stripe keys, Cloudinary credentials, Resend API key) is managed in Vercel environment variables.

## Out of Scope

- Vulnerabilities in third-party services (Stripe, Cloudinary, Vercel, Resend, Neon/Supabase) — report to those vendors directly.
- Issues requiring physical access to infrastructure.
- Social engineering attacks.
- Denial of service attacks.
