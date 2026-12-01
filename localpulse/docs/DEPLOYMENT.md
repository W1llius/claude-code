# Deployment guide

Follow these steps in order: Supabase → Resend → Stripe (test mode) → Vercel → domain → go-live checklist.

## 1. Supabase

1. Create a project at supabase.com. Choose an **EU region** (for example Frankfurt) to keep data in the EU, as the privacy policy says.
2. **Database:** apply the migration.
   - With the CLI: `npx supabase link --project-ref <ref>`, then `npx supabase db push`.
   - Or paste `supabase/migrations/20261201000000_init.sql` into the SQL editor and run it.
3. **API keys:** under Project Settings → API, copy:
   - the project URL into `NEXT_PUBLIC_SUPABASE_URL`;
   - the anon/publishable key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`;
   - the service role key into `SUPABASE_SERVICE_ROLE_KEY`. Keep this key server-only.
4. **Authentication → URL configuration:**
   - Site URL: `https://yourdomain.lt`
   - Redirect URLs: `https://yourdomain.lt/auth/callback`, plus `http://localhost:3000/auth/callback` for development.
5. **Authentication → Providers → Email:** keep "Confirm email" turned on. This is how registration verifies the email address.
6. **Authentication → SMTP:** set up custom SMTP (Resend offers SMTP) so verification and password-reset emails come from your domain. The built-in sender has very low limits.
7. **Optional: Google sign-in.** Enable the Google provider with OAuth credentials from Google Cloud. Use `https://<ref>.supabase.co/auth/v1/callback` as the authorised redirect URI. Then set `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true`.
8. **First admin:** register through the site, then run:
   `update public.profiles set role = 'admin' where email = 'you@yourdomain.lt';`

## 2. Resend

1. Add and verify your sending domain (SPF and DKIM DNS records).
2. Create an API key and put it in `RESEND_API_KEY`.
3. Set `EMAIL_FROM="LocalPulse <noreply@yourdomain.lt>"` and `ADMIN_NOTIFICATION_EMAIL`.

If Resend is not configured, emails are skipped and logged. Forms still work.

## 3. Stripe

Work in **test mode** first.

1. **Products:** create three products, each with a monthly recurring EUR price:
   - Starter, €19
   - Growth, €49
   - Pro, €99

   Copy the price IDs into `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_GROWTH` and `STRIPE_PRICE_PRO`.
2. **Customer portal:** under Settings → Billing → Customer portal, enable:
   - invoice history;
   - payment method updates;
   - cancellation at the end of the billing period;
   - **subscription updates (switch plans)** between the three prices, with proration.
3. **Webhook:** under Developers → Webhooks → Add endpoint, use `https://yourdomain.lt/api/stripe/webhook`.
   - Subscribe it to these events:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `customer.subscription.paused`
     - `customer.subscription.resumed`
     - `invoice.paid`
     - `invoice.payment_failed`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
4. **Local testing:** run `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
5. **Tax:** Stripe Tax is not enabled in code. Decide with your accountant how to handle VAT: Stripe Tax, or tax rates on the prices. Checkout already collects the billing address and the customer's VAT ID.

**Live payments are blocked by design.** A `sk_live_` key is refused until both of these are true:
- `STRIPE_LIVE_PAYMENTS_ENABLED=true`
- the `NEXT_PUBLIC_LEGAL_COMPANY_NAME`, `_COMPANY_CODE`, `_ADDRESS` and `_EMAIL` values are filled in.

Only switch to live after your Stripe account is verified and the legal pages have been reviewed.

## 4. AI (Anthropic)

1. Create an API key at console.anthropic.com and put it in `ANTHROPIC_API_KEY`.
2. The default model is `claude-opus-5-5`. You can override it with `ANTHROPIC_MODEL`.
3. Requests send `fallbacks: "default"` (server-side refusal fallback, beta `server-side-fallback-2026-07-01`) and use low effort, because replies are short.

Usage limits per plan are enforced in Postgres (`consume_ai_draft`):

| Plan | AI drafts per month |
| --- | --- |
| No plan | 3 |
| Starter | 30 |
| Growth | 200 |
| Pro | 600 |

You can change these in `src/lib/plans.ts`.

## 5. Vercel

1. Import the Git repository and set **Root Directory** to `localpulse`. The framework is detected as Next.js.
2. Add every variable from `.env.example` under Project Settings → Environment Variables, for Production and Preview. Use Stripe **test** keys for Preview.
3. Deploy. Report PDFs need the bundled fonts in `assets/fonts`. They are traced into the function through `outputFileTracingIncludes` in `next.config.ts`.
4. **Node.js version:** 20 or newer.

## 6. Domain

1. In Vercel, go to Project → Settings → Domains and add `yourdomain.lt` and `www.yourdomain.lt`. Redirect `www` to the apex domain, or the other way round.
2. At your registrar (for example domreg.lt resellers), add:
   - an `A` record for `@` pointing to `76.76.21.21`;
   - a `CNAME` record for `www` pointing to `cname.vercel-dns.com`.

   Or delegate DNS to Vercel instead.
3. Wait for HTTPS to be issued. Then update:
   - `NEXT_PUBLIC_SITE_URL=https://yourdomain.lt`, and redeploy;
   - the Supabase Site URL and redirect URLs;
   - the Stripe webhook endpoint URL;
   - the Google OAuth redirect URIs, if used.
4. Add the Resend DNS records on the same domain.
5. Submit `https://yourdomain.lt/sitemap.xml` in Google Search Console.

## 7. Google Business Profile API (optional, behind a feature flag)

Only enable this after Google has approved your project for the Business Profile APIs.

1. In Google Cloud, request Business Profile API access and enable the relevant APIs.
2. **OAuth consent screen:** request the scope `https://www.googleapis.com/auth/business.manage`. Complete Google verification for that sensitive scope.
3. **OAuth client:** create a Web OAuth client with the redirect URI `https://yourdomain.lt/api/google/oauth/callback`.
4. Set:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `TOKEN_ENCRYPTION_KEY` (32+ random characters, e.g. from `openssl rand -base64 48`)
   - `FEATURE_GOOGLE_BUSINESS_PROFILE=true`
5. The owner connects Google under Business settings, then enters the location resource name (`accounts/{id}/locations/{id}`), syncs reviews, and can publish replies that have already been approved.

## 8. Go-live checklist

- [ ] Legal entity variables are filled in and `NEXT_PUBLIC_LEGAL_LAST_UPDATED` is set.
- [ ] A lawyer has reviewed the privacy policy, terms, cookie policy and subscription policy (`src/content/legal.ts`).
- [ ] Data processing agreements are in place with Supabase, Vercel, Stripe, Resend and Anthropic.
- [ ] The Stripe account is verified, live prices and the live webhook are created, and `STRIPE_LIVE_PAYMENTS_ENABLED=true`.
- [ ] Supabase Point-in-Time Recovery or backups are enabled. Backup retention is 30 days or less, to match the privacy policy.
- [ ] `docs/TESTING_CHECKLIST.md` has been run against production.
