# Implementation status

The code is complete for the MVP scope described below. "Verified" means it was exercised in this environment. Everything that talks to Supabase, Stripe, Resend, Anthropic or Google is implemented, but **could not be run end-to-end here because there are no credentials**. Run `docs/TESTING_CHECKLIST.md` once credentials are configured.

## Verified in this environment
- `npm run typecheck`, `npm run lint` and `npm test` (38 unit tests) pass, and `npm run build` succeeds.
- Production server smoke test:
  - All public pages return 200 in LT and EN.
  - Protected routes redirect to login.
  - `/lt/*` redirects to the canonical URL; unknown URLs return 404.
  - Sitemap, robots and the OG image are served.
  - Security headers are present.
  - At 375 px and 1280 px there is no horizontal overflow and no console errors.
- The audit form shows client-visible validation errors and a clear "not configured" message when Supabase is missing.
- The unit tests cover:
  - LT/EN dictionary parity;
  - validation;
  - metrics, CSV parsing, themes and report building;
  - AI prompt guardrails;
  - QR SVG escaping;
  - plan gates;
  - the rate limiter;
  - the live-payment guard;
  - token encryption and signed OAuth state;
  - RLS being enabled on every table in the migration.

## Implemented, needs external credentials to run
| Feature | Needs |
| --- | --- |
| Registration, email verification, login, password reset, logout, account deletion, protected routes, roles | Supabase project, migration applied, SMTP for auth emails |
| Optional Google sign-in | Google provider in Supabase + `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true` |
| Onboarding, dashboard, reviews, CSV import, QR designs, reports + PDF, competitors, support, admin panel and CRM | Supabase |
| Audit/contact forms, rate limiting, AI usage limits | `SUPABASE_SERVICE_ROLE_KEY` |
| Checkout, portal, plan changes, cancellations, webhook sync | Stripe keys, 3 price IDs, webhook secret, portal configuration |
| Transactional emails (audit confirmation, admin notifications, ticket replies) | Resend API key and a verified domain |
| AI reply drafts (LT/EN, 5 tones) | `ANTHROPIC_API_KEY` |
| Google Business Profile sync and publishing approved replies | Approved Google API access, OAuth client, `FEATURE_GOOGLE_BUSINESS_PROFILE=true`. **Off by default and never simulated.** |
| Live payments | Legal entity variables + `STRIPE_LIVE_PAYMENTS_ENABLED=true` + a verified Stripe account |

## Not implemented yet / known limitations
- **Team invitations:** `business_members` supports owner, manager and viewer roles, and RLS enforces them. There is no UI or email flow yet for inviting extra members, and no UI for promoting admins (use SQL).
- **Google location picker:** after the OAuth connection, the owner pastes the location resource name. Listing accounts and locations through the Account Management API is not built.
- **Scheduled monthly reports:** reports are generated on demand by the customer or an admin. Automatic generation and emailing on the 1st of each month (Vercel Cron) is not set up.
- **Data retention jobs:** the retention periods in the privacy policy (for example, deleting audit requests after 12 months and activity logs after 12 months) are documented but not automated. Add a scheduled SQL job (`pg_cron`) before launch.
- **Data export (GDPR portability):** there is no self-service export button yet. Handle requests manually from the database.
- **VAT / Stripe Tax:** checkout collects the address and VAT ID, but tax calculation is not configured.
- **Analytics:** deliberately none (no consent banner needed). Add privacy-friendly analytics only together with a consent mechanism.
- **CSP** uses `'unsafe-inline'` for scripts, because Next.js streaming inlines scripts without nonces. Nonce-based CSP would make every page dynamic.
- **Validation messages:** an empty required field shows "too short" rather than "required".
- **End-to-end tests:** there is no automated browser test suite against a real Supabase/Stripe stack. Use the manual checklist.
- **Legal templates** must be reviewed by a lawyer. Company details are intentionally left blank and render as visible placeholders.

## Pre-launch mode
Pre-launch mode is on automatically while `NEXT_PUBLIC_LEGAL_COMPANY_NAME`, `_COMPANY_CODE`, `_ADDRESS` and `_EMAIL` are not all set. While it is on:
- A mint banner on the public site and dashboard says the service is in testing and paid plans are not active yet.
- The legal pages name the controller as a natural person running the project, with the support email and phone, instead of showing placeholders. You can add your name with `NEXT_PUBLIC_LEGAL_OWNER_NAME`.
- The footer says business details will be published before payments are enabled.
- Live Stripe payments stay blocked. Test mode still works.

Pre-launch mode switches off by itself once all four legal variables are filled in.
