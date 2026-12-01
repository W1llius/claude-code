# Testing checklist

Automated checks run with `npm run check`: typecheck, lint, 38 unit tests and the production build. Use the list below for manual end-to-end testing, with Stripe in **test mode** and two separate user accounts (A and B).

## Public website
- [ ] `/` and `/en` load. The hero headline, subtitle and CTA match the brief. The language switcher keeps you on the same page.
- [ ] Every nav and footer link works: features, how it works, pricing, about, contact, audit and the four legal pages, in LT and EN.
- [ ] At 375 px width there is no horizontal scrolling and the mobile menu opens.
- [ ] Legal pages show highlighted placeholders until the `NEXT_PUBLIC_LEGAL_*` variables are set.
- [ ] Audit form:
  - [ ] Empty submit shows field errors.
  - [ ] A valid submit shows the success message.
  - [ ] The row appears in Admin → Audit requests.
  - [ ] The confirmation and admin emails arrive (if Resend is set up).
  - [ ] The 6th submit within an hour is rate-limited.
- [ ] Contact form creates a ticket in Admin → Support tickets.
- [ ] `/sitemap.xml`, `/robots.txt` and `/og.png` load. `/lt/pricing` redirects to `/pricing`. An unknown URL shows the 404 page.
- [ ] Only the necessary-cookie notice is shown, and it does not come back after you dismiss it.

## Authentication
- [ ] Registration with a weak password is rejected. Registration without accepting the terms is rejected.
- [ ] Registration sends a verification email. The link lands on `/onboarding`.
- [ ] Logging in before verifying shows the "confirm your email" message. A wrong password shows a generic error.
- [ ] Forgot password: the email arrives, the link opens `/reset-password`, and the new password works.
- [ ] Logging out works. Visiting `/dashboard` while logged out redirects to `/login?next=…`, and logging in returns you there.
- [ ] Google login works (only if enabled).

## Onboarding and business
- [ ] All 9 steps. Required steps block "Next" when empty. An invalid Google URL sends you back to that step.
- [ ] "Continue without a plan" finishes onboarding and opens the dashboard with an empty state.
- [ ] Choosing a plan redirects to Stripe Checkout (test card `4242 4242 4242 4242`). After paying, the subscription page shows the plan as active once the webhook has arrived.
- [ ] Settings:
  - [ ] Editing the business saves.
  - [ ] The location limit is enforced: no plan / Starter / Growth = 1, Pro = 3.
  - [ ] The healthcare checkbox saves.

## Reviews and AI
- [ ] Adding a manual review works. Future dates and ratings outside 1–5 are rejected.
- [ ] CSV import works. Importing the same file again does not create duplicates. The result shows imported/skipped counts.
- [ ] Filters work: stars, status, from/to date, text search, clear, and pagination when there are more than 50 reviews.
- [ ] Generating an AI draft:
  - [ ] It is saved as an unapproved "Draft".
  - [ ] The usage counter goes up.
  - [ ] The plan limit stops further drafts.
  - [ ] For a healthcare business, the draft does not mention patients or treatment.
- [ ] Editing an approved draft sends it back to "Draft". Only an approved reply can be marked published.
- [ ] Copy-to-clipboard works.
- [ ] The AI assistant's free-text draft works and nothing is saved.

## QR codes
- [ ] The code is generated from the review link.
- [ ] Template, colours, logo (an oversized or SVG logo is rejected) and headlines update the preview.
- [ ] PNG, SVG and PDF downloads open correctly and the code scans with a phone.
- [ ] Print shows only the card.
- [ ] Saving, loading and deleting designs work.

## Reports and competitors
- [ ] Generating last month's report creates it. The PDF downloads in LT and EN with Lithuanian characters intact. Actual data and estimates are labelled, and the source line is shown.
- [ ] Competitors shows the upgrade prompt on Starter/Growth. On Pro you can add and delete records, and your own row is computed.

## Billing
- [ ] Manage subscription opens the Stripe portal. Switching plans updates the plan (webhook). Cancelling shows "Subscription ends" on the date.
- [ ] With a `sk_live_` key and `STRIPE_LIVE_PAYMENTS_ENABLED` not set to `true`, the dashboard shows the "live payments not enabled" warning and no checkout is possible.
- [ ] A webhook with an invalid signature gets 400. Re-sending the same event is ignored.

## Security and isolation (two accounts)
- [ ] As B, opening `/dashboard/reviews/<A's review id>` returns 404.
- [ ] As B, `/api/reports/<A's report id>/pdf` returns 404.
- [ ] As B, using A's ID in any form (hidden `id` fields) has no effect.
- [ ] In the Supabase SQL editor, impersonating B (`set request.jwt.claims …`), `select * from reviews` returns only B's rows.
- [ ] A non-admin opening `/admin` is redirected to `/dashboard`.
- [ ] `update profiles set role='admin'` run as the user through the API fails.
- [ ] Response headers include the CSP, HSTS and `X-Frame-Options: DENY`.
- [ ] Deleting an account:
  - [ ] cancels the Stripe subscription;
  - [ ] removes the business and all of its rows;
  - [ ] the user can no longer log in.

## Admin
- [ ] Overview stats and MRR (active subscriptions × list price).
- [ ] Users, businesses and subscriptions lists.
- [ ] Audit request status and notes. Ticket reply, optionally emailed to the customer.
- [ ] Leads CRM:
  - [ ] Create, edit and delete leads.
  - [ ] Opting a lead out adds its email to the suppression list and hides "Write email".
  - [ ] Setting a suppressed email to "Contacted" is blocked.
  - [ ] Overdue follow-ups are highlighted.
- [ ] A service task assigned to a business appears in that customer's Support page.
- [ ] A manual report for a business shows up in the customer's Reports list as "Prepared by our team".
- [ ] The audit log lists the admin actions above.
