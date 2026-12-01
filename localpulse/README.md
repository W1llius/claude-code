# LocalPulse

**Your reputation. Your growth. · Jūsų reputacija. Jūsų augimas.**

LocalPulse is a reputation management SaaS for small and medium-sized Lithuanian businesses. It covers review import and management, AI reply drafts with human approval, branded review QR cards, monthly PDF reports, competitor tracking, Stripe subscriptions and an admin panel with a simple CRM.

Lithuanian is the default language and is served at `/`. English is served under `/en`.

- **Status of every feature:** [`docs/STATUS.md`](docs/STATUS.md)
- **Deployment (Supabase, Stripe, Resend, Vercel, domain):** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- **Manual testing checklist:** [`docs/TESTING_CHECKLIST.md`](docs/TESTING_CHECKLIST.md)

## Stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 15.5 (App Router, Server Actions), React 19, TypeScript 5.9 |
| UI | Tailwind CSS 4, shadcn-style components (Radix Slot + CVA), Lucide icons, Recharts |
| Data & auth | Supabase Postgres + Auth (`@supabase/ssr`), Row Level Security |
| Payments | Stripe Checkout, customer portal and webhooks |
| Email | Resend |
| AI | Anthropic Claude API (`@anthropic-ai/sdk`), server-side only |
| PDF / QR | `pdf-lib` with embedded DejaVu fonts for Lithuanian characters; `qrcode` + `jspdf` in the browser |
| Tests | Vitest |

## Quick start

```bash
cd localpulse
cp .env.example .env.local      # fill in at least the Supabase values
npm install
npm run dev                     # http://localhost:3000
```

Without any environment variables, the public website still works. Pages that need a missing service show a "not configured" notice instead of failing.

To enable accounts, apply the database migration:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push            # applies supabase/migrations/*.sql
```

Make yourself an administrator in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run check` | All of the above, in order |

## Project layout

```
src/
  app/
    [locale]/(marketing)/   public pages (home, features, pricing, how-it-works, audit, about, contact, legal)
    [locale]/(auth)/        login, register, forgot/reset password
    [locale]/onboarding/    multi-step business onboarding
    [locale]/dashboard/     customer dashboard (overview, reviews, QR, AI, reports, competitors, settings, subscription, support, account)
    [locale]/admin/         admin panel and CRM
    api/                    Stripe webhook, report PDFs, Google OAuth (feature-flagged)
    auth/                   Supabase auth callback and sign-out
  actions/                  server actions (each one validates input and checks authorization)
  lib/                      auth, validation, plans, metrics, reports, AI, billing, rate limiting, crypto
  i18n/                     LT/EN dictionaries (a test enforces identical keys)
  content/legal.ts          editable legal templates (LT/EN)
supabase/migrations/        schema, RLS policies, triggers and functions
tests/                      unit tests
```

## Security model (summary)

- **Tenant isolation:** every tenant table has RLS. Members can read their own business's data; only owners and managers can write; admins pass the `is_admin()` checks. Server code also scopes every query by business ID.
- **Server-side authorization:** every server action calls `authorizeBusiness()` or `authorizeAdmin()` before doing anything. Middleware redirects anonymous users away from protected routes.
- **Server-managed fields:**
  - A user cannot change their own `role`.
  - Only the server can set `stripe_customer_id`.
  - A reply can only be marked published after a person approves it. Database triggers enforce all three.
- **Secrets:** service-role, Stripe, Resend, Anthropic and Google secrets are used only in server-only modules. Google refresh tokens are stored AES-256-GCM encrypted.
- **Input validation:** Zod schemas on every form; URL and colour allow-lists; logo data URLs restricted to PNG, JPEG and WEBP; SVG output is escaped.
- **Rate limiting:** backed by Postgres (works across serverless instances) with an in-memory fallback. It covers login, registration, password reset, public forms, AI, checkout, CSV import and PDFs.
- **Stripe webhooks:** signatures are verified, events are processed idempotently (`stripe_events`), and a business is mapped through the server-stored customer ID.
- **Headers:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff` and Referrer-Policy. Sign-out is POST-only. Post-login redirects only go to relative paths.
- **Account deletion:** cancels Stripe subscriptions, deletes every business the user solely owns (cascading all of its data), then deletes the auth user.

## Honest-data principles built into the product

- The app has no fake testimonials, customer counts, ratings or guarantees. Dashboard metrics only come from reviews the customer imports, or from the official Google API once it is enabled. Each metric shows its source and date.
- Reports keep **actual data** (counted from reviews) separate from **estimates** (keyword-based themes), and label both.
- QR cards invite every customer to leave a review. There is no review gating, no incentive and no fake reviews.
- The AI never invents details, never asks for sensitive data, and for healthcare businesses never confirms that the reviewer is a patient. A person must approve every reply before it is published.
- The CRM is manual only. It respects opt-outs through a suppression list and has no mass-email feature.
