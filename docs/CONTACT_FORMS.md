# Contact forms and email delivery

## Overview

```text
Browser form (ContactForm.astro)
  └─ POST /api/contact  (JSON from JavaScript, or urlencoded without JavaScript)
       └─ Worker: worker/contact.ts
            1. method + Origin check (same-origin / canonical / ALLOWED_ORIGINS)
            2. per-IP rate limit (CONTACT_IP_LIMITER: 5 per 60 s)
            3. body size limit (16 KB) and content-type allowlist
            4. validation (worker/validation.ts): honeypot, allowlisted form + option, lengths,
               email format, no line breaks or control characters in single-line fields
            5. Turnstile verification (only when TURNSTILE_SECRET_KEY is set)
            6. route lookup (worker/routing.ts): formId/category → approved address + subject
            7. SMTP send of the notification (worker/mailer.ts → Zoho Mail)
            8. acknowledgment email to the visitor (only if Turnstile verified; 1 per address per 60 s)
       ◂─ 200 {ok:true} only after the SMTP server accepted the notification
```

The success message is displayed only after a `200` response, which the Worker returns only after the SMTP server accepts the notification. Any other outcome shows the approved error message with the relevant email address, and the visitor's input is preserved.

## Forms and routing

| Form | Page | `formId` | Recipient | Subject |
|---|---|---|---|---|
| Advise | `/services/advise` | `advise` | advisory@amplify-with-us.com | [Amplify Advisory] New Website Inquiry |
| Transform | `/services/transform` | `transform` | consulting@amplify-with-us.com | [Amplify Consulting] New Website Inquiry |
| Empower | `/services/empower` | `empower` | academy@amplify-with-us.com | [Amplify Academy] New Website Inquiry |
| Academy interest | `/academy` | `academy` | academy@amplify-with-us.com | [Amplify Academy] New Website Inquiry |
| Founder | `/about#connect` | `founder` | founder@amplify-with-us.com | [Amplify Founder] New Connection |
| Central: Strategic Advisory & Leadership | `/contact` | `contact` + `advise` | advisory@ | [Amplify Advisory] … |
| Central: Technology & Intelligent Transformation | `/contact` | `contact` + `transform` | consulting@ | [Amplify Consulting] … |
| Central: Academy & Enablement | `/contact` | `contact` + `empower` | academy@ | [Amplify Academy] … |
| Central: Founder & Partnerships | `/contact` | `contact` + `founder` | founder@ | [Amplify Founder] New Connection |
| Central: Billing & Accounts | `/contact` | `contact` + `billing` | billing@amplify-with-us.com | [Amplify Billing] Accounts Inquiry |
| Central: General Inquiry | `/contact` | `contact` + `general` | founder@ | [Amplify Founder] New Connection |

Recipients exist **only** in `worker/routing.ts`. The browser sends a form id and a category from an allowlist; it can never supply an address. Options for each form live in `shared/forms.ts` and are validated on the server against the same lists. `/contact?topic=billing` (or any category value) preselects a category.

### Fields

- **Service forms** (Advise, Transform, Empower, Academy): first name*, last name*, email*, company or organization, job title or role, area of interest*, message*, privacy acknowledgment*.
- **Founder form:** full name*, email*, organization, reason for connecting*, message*, privacy acknowledgment*.
- **Central form:** first name*, last name*, email*, company or organization, job title or role, inquiry category*, message*, privacy acknowledgment*; an optional **invoice reference** appears when *Billing & Accounts* is selected. *Deviation from the brief:* billing inquiries use first and last name instead of a single "full name" field, so the central form stays one consistent form. No payment information is requested, and a hint warns visitors not to include any.

Hidden fields: `formId`, `sourcePage` (validated as a site path), honeypot `website`.

### Notification email

Includes the inquiry category, name, email, organization, role, selected option, invoice reference (billing only), message, source page URL and timestamp (Eastern and UTC). Plain-text and HTML parts are sent; all visitor content is HTML-escaped. `From` is the authorised sender (`CONTACT_FROM_EMAIL`), `Reply-To` is the visitor's validated address, so replying from the inbox reaches the visitor directly.

### Acknowledgment email

Subject "Thank you for connecting with Amplify Intelligence", with the approved body, brand colours and the Momentum Green Ribbon A (loaded from `https://amplify-with-us.com/brand/ribbon-a-momentum-green.png`), plus a plain-text alternative. To prevent abuse (sending mail to arbitrary addresses), it is sent **only** when:

1. Turnstile is configured and the submission passed verification, and
2. the address has not received an acknowledgment in the last 60 s (`ACK_EMAIL_LIMITER`).

Its only visitor-derived content is the first name, stripped to letters, spaces, apostrophes, periods and hyphens and truncated to 40 characters. A failed acknowledgment never turns a delivered inquiry into an error.

**Until Turnstile is configured, acknowledgments are not sent.**

## Email provider: Zoho Mail (existing)

The domain's MX and SPF records point to Zoho Mail (Canada data centre, `zohocloud.ca`). The Worker sends through Zoho's authenticated SMTP, so messages pass the existing SPF/DKIM alignment and **no DNS changes are required**.

### One-time setup (requires the account owner)

1. **Choose the sender mailbox.** Zoho only lets an account send as its own address or its configured aliases. Pick the mailbox that holds the website aliases (for example `founder@amplify-with-us.com`), and confirm the five approved addresses are delivered (as mailboxes, aliases or group addresses) to an inbox someone monitors.
2. **Enable SMTP access** for that mailbox (Zoho Mail → Settings → Mail Accounts → IMAP/POP/SMTP) and, if two-factor authentication is on, create an **application-specific password** (Zoho Accounts → Security → App Passwords). Do not use the normal login password.
3. **Confirm the SMTP host** shown in Zoho for the account. Organisation accounts in the Canadian data centre normally use `smtppro.zohocloud.ca` on port 465 (SSL). Change `SMTP_HOST` / `SMTP_PORT` in `wrangler.jsonc` if Zoho shows a different host.
4. **Set the sender address** in `wrangler.jsonc` `vars` (`"CONTACT_FROM_EMAIL": "<sender mailbox or alias>"`). Use one of the five approved addresses: no new public address should be created for this. Do not set it only in the dashboard: `wrangler deploy` replaces dashboard variables with those in `wrangler.jsonc`.
5. **Store secrets** (only the account owner types these):

   ```bash
   npx wrangler secret put SMTP_USER       # the Zoho mailbox address
   npx wrangler secret put SMTP_PASSWORD   # the application-specific password
   ```

6. **Optional but recommended — Turnstile:** create a Turnstile widget for `amplify-with-us.com` in the Cloudflare dashboard, add `PUBLIC_TURNSTILE_SITE_KEY` as a *build* variable in Workers Builds, store `npx wrangler secret put TURNSTILE_SECRET_KEY`, and redeploy. This enables the widget, server verification and acknowledgment emails.
7. Run the production delivery test in `docs/TESTING.md#production-email-delivery-test` and record the results.

If Zoho SMTP cannot be used, the sending logic is isolated in `worker/mailer.ts` (`SendEmail` interface), so a transactional provider (for example Zoho ZeptoMail or Cloudflare Email Service) can be swapped in. Those providers require DNS verification records; follow `docs/DEPLOYMENT.md#dns-precautions`.

## Behaviour when not configured

If `SMTP_USER`, `SMTP_PASSWORD` or `CONTACT_FROM_EMAIL` is missing, `/api/contact` returns `503 unavailable`. Visitors then see the error message with the direct email address, so the site never claims an inquiry was received when it was not.

## Response codes

| Status | `code` | Visitor sees |
|---|---|---|
| 200 | `ok` | Success message |
| 422 | `validation` | Field-level errors + summary |
| 429 | `rate_limited` | "Please wait a minute…" + direct address |
| 400 | `rejected` / `bad_request` | Verification message + direct address |
| 403 | `rejected` (bad origin) | Same |
| 502 | `delivery_failed` | Approved error message + direct address |
| 503 | `unavailable` | Approved error message + direct address |

Without JavaScript, the form posts natively and the Worker redirects (303) to `/contact/received` or `/contact/unsuccessful`.

## Security and privacy controls

- No recipient input; allowlisted form ids and options; server-side validation of every field.
- Header injection blocked: CR/LF/control characters rejected in single-line fields; display names sanitised; `From` is fixed; subjects are constants.
- HTML injection blocked: all visitor content escaped in the HTML email; the site never renders submitted content.
- CSRF: requests must carry an allowed `Origin`; JSON requests require a non-simple content type.
- Abuse: honeypot, per-IP rate limiting, optional Turnstile, 16 KB body limit, field length limits.
- Secrets only in Worker secrets; nothing sensitive in the client bundle (verified by `npm run lint`, which also scans `dist/`).
- **No storage:** submissions are not written to any database or log. Logs record only form id and outcome (e.g. `{"event":"contact_form","formId":"advise","outcome":"ok"}`), never names, addresses or messages.
