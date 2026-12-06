# Testing

## Automated

```bash
npm run lint     # brand/content lint; with dist/ present also checks every internal link and asset
npm run check    # astro check (pages/components) + tsc for the Worker
npm test         # Vitest: Worker routing, validation, templates, handler, entry (redirects/headers/robots)
npm run build    # production build
npm run verify   # all of the above in sequence
```

## Local end-to-end (real SMTP protocol, no real email sent)

1. `node scripts/dev-smtp-sink.mjs 2525` — captures messages to `.smtp-sink/*.eml`.
2. Create `.dev.vars` (git-ignored):

   ```text
   SMTP_HOST=127.0.0.1
   SMTP_PORT=2525
   SMTP_USER=dev
   SMTP_PASSWORD=dev
   CONTACT_FROM_EMAIL=founder@amplify-with-us.com
   ```

3. `npx wrangler dev --port 8787 --local-upstream 127.0.0.1:8787` and open `http://127.0.0.1:8787`.
4. Submit each form; check the sink output for recipient, subject, Reply-To and content.

## Accessibility and performance (manual)

- **axe-core** (devDependency): load `node_modules/axe-core/axe.min.js` into a page from the local server, run `axe.run()` with tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice`.
- **Lighthouse:** `npx lighthouse http://127.0.0.1:8787/ --preset=desktop` (and without `--preset` for mobile). On local/preview hosts the SEO score is reduced by design, because those hosts are `noindex`.
- **Keyboard:** Tab through header (skip link → nav → Services toggle → CTA), open/close the Services submenu with Enter/Escape, operate the mobile menu, complete a form using only the keyboard.

Automated tools do not establish WCAG conformance; a manual review with a screen reader (VoiceOver/NVDA) is recommended before launch.

## Production email delivery test

After secrets are configured and a deployment is live, submit one inquiry through **each** form below using a real inbox you control as the visitor address, and record the results:

| Form | Expected recipient | Received? | Reply-To correct? | Acknowledgment (if Turnstile on) |
|---|---|---|---|---|
| Advise (`/services/advise`) | advisory@ | | | |
| Transform (`/services/transform`) | consulting@ | | | |
| Empower (`/services/empower`) | academy@ | | | |
| Academy (`/academy`) | academy@ | | | |
| Founder (`/about`) | founder@ | | | |
| Contact → Billing & Accounts | billing@ | | | |
| Contact → General Inquiry | founder@ | | | |

Also check SPF/DKIM/DMARC pass in the received message headers, and that messages are not in spam.

## Results — 6 December 2026 (local, branch `feature/amplify-intelligence-website`)

| Check | Result |
|---|---|
| Unit tests (Vitest) | 38/38 passed |
| `astro check` | 0 errors, 0 warnings |
| Worker `tsc` | 0 errors |
| Content lint + internal link check | passed |
| Production build | 14 pages built; only warning: Insights collection is empty (expected) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Route status (local Worker) | All 13 routes 200; unknown path 404 with custom page; `/robots.txt` disallow on non-production host |
| Security headers | CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP present; `X-Robots-Tag: noindex` on non-production host; no inline scripts/styles in build |
| Form routing via local SMTP sink | 11/11 routes delivered to the expected address with the expected subject; From = sender, Reply-To = visitor; invoice reference only on billing |
| Abuse controls (local) | Honeypot → 400 nothing sent; foreign Origin → rejected; burst → 429 after 5/min; SMTP down → 502 and error UI with inputs preserved |
| Browser UI (desktop 1366 px, mobile 375 px) | Validation summary and inline errors; success panel only after server confirmation; mobile menu open/close; Services submenu keyboard + Escape |
| axe-core 4.14.1 | 0 violations on /, /about, /services, /services/advise, /services/transform, /services/empower, /academy, /insights, /contact, /privacy, 404 |
| Lighthouse 13.7.0 (/, /services/advise, /contact; mobile + desktop) | Performance 100, Accessibility 100, Best Practices 100; SEO 69 only because local hosts are noindex; LCP 1.1 s, CLS 0, TBT 50 ms (home, mobile) |
| Real email delivery (Zoho) | **Not yet tested** — requires SMTP credentials (see CONTACT_FORMS.md) |
| Production deployment | **Not performed** — awaiting launch approvals |
