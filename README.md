# Amplify Intelligence — amplify-with-us.com

Corporate website for **Amplify Intelligence**: strategic advisory, technology transformation and professional enablement.

**Advise. Transform. Empower.** — *Intelligence that moves you forward.*

## Technology stack

| Layer | Choice | Why |
|---|---|---|
| Site | [Astro](https://astro.build) 7 (static output) + TypeScript | Content-first, zero-JS-by-default pages, reusable components, strong SEO |
| Styling | Hand-written CSS with design tokens (`src/styles/global.css`) + scoped component styles | Exact Ribbon A palette, no utility framework dependency |
| Fonts | Plus Jakarta Sans Variable (OFL), self-hosted via `@fontsource-variable` | No third-party font requests; strict CSP |
| Runtime | Cloudflare Worker (`worker/`) + Workers Static Assets | Existing hosting; handles `/api/contact`, canonical redirects, security headers, robots.txt |
| Email | SMTP via the existing Zoho Mail service (`worker-mailer`, Cloudflare TCP sockets) | Reuses the domain's existing, authenticated mail provider; no DNS changes |
| Bot protection | Honeypot, origin check, rate limiting (Workers Rate Limiting binding), optional Cloudflare Turnstile | Layered, privacy-friendly |
| Tests | Vitest (Worker), `astro check`, content/link lint, axe-core and Lighthouse (manual) | See `docs/TESTING.md` |

The previous repository contained only a static "coming soon" page on Cloudflare Workers. Astro was chosen over Next.js because the site is content-led and the only server-side logic (contact forms) fits naturally in a small Worker on the existing Cloudflare deployment; Next.js on Workers would need an additional adapter layer for no benefit here.

## Repository structure

```text
src/
  config/        site.ts (brand, emails, Academy URL), navigation.ts, services.ts, about.ts, legal.ts
  components/    Header, Footer, BrandLogo, ServiceCard, ContactForm, TransformationJourney, ...
  layouts/       BaseLayout (SEO + JSON-LD), OfferingPage, LegalPage
  pages/         /, /about, /services, /services/{advise,transform,empower}, /academy, /insights,
                 /insights/[slug], /contact, /contact/{received,unsuccessful}, /privacy, /terms, 404, sitemap.xml
  content/insights/   Markdown articles (none published yet)
  scripts/       site.ts (reveal, year), contact-form.ts, analytics.ts
  styles/        global.css (design tokens)
shared/forms.ts  Form options, limits and messages shared by the site and the Worker (no addresses)
worker/          index.ts (entry), contact.ts, validation.ts, routing.ts (recipients), templates.ts, mailer.ts, headers.ts
public/brand/    Ribbon A variants (PNG + WebP), favicons, og-image.png
design/source/   Approved source materials (palette sheet, explore-our-services.html)
scripts/         extract-logos.mjs, build-brand-images.mjs, lint-content.mjs, dev-smtp-sink.mjs
tests/           Worker unit tests
docs/            BRAND_GUIDELINES, CONTENT_GUIDE, CONTACT_FORMS, DEPLOYMENT, TESTING
```

## Local development

Requires Node.js 22.23.4 or later (`.node-version` pins 24 for Cloudflare builds).

```bash
npm install
npm run dev          # Astro dev server (pages only; /api/contact is not available)
npm run preview      # production build served by the real Worker via `wrangler dev`
```

To exercise the contact forms locally end to end, run the SMTP capture server and point the Worker at it (see `docs/TESTING.md`):

```bash
node scripts/dev-smtp-sink.mjs 2525
npx wrangler dev --local-upstream 127.0.0.1:8787
```

## Quality checks

```bash
npm run verify       # content lint + astro check + worker typecheck + unit tests + build
npm run build && npm run lint   # lint again with the internal link check over dist/
```

## Environment

See `.env.example`. Summary:

- **Build-time:** `SITE_URL`, `ACADEMY_URL` (optional), `PUBLIC_TURNSTILE_SITE_KEY` (optional).
- **Worker vars** (`wrangler.jsonc`): `SITE_URL`, `SMTP_HOST`, `SMTP_PORT`, `CONTACT_FROM_NAME`, plus `CONTACT_FROM_EMAIL` once confirmed.
- **Worker secrets** (`wrangler secret put`): `SMTP_USER`, `SMTP_PASSWORD`, `TURNSTILE_SECRET_KEY` (optional).

Never commit credentials. `.dev.vars` and `.env*` files are git-ignored.

## Deployment

Pushes to `main` are built and deployed by Cloudflare Workers Builds (`npx wrangler deploy`, which runs `npm run build` first). Custom domains `amplify-with-us.com` and `www.amplify-with-us.com` are attached from `wrangler.jsonc`; the Worker redirects `www` and HTTP to `https://amplify-with-us.com`. Full workflow, launch checklist and rollback: `docs/DEPLOYMENT.md`.

## Documentation

- [Brand guidelines](docs/BRAND_GUIDELINES.md): logo, palette, typography, accessible colour use
- [Content guide](docs/CONTENT_GUIDE.md): editing copy, services, Academy, Insights, analytics
- [Contact forms](docs/CONTACT_FORMS.md): architecture, routing, email provider, security
- [Deployment](docs/DEPLOYMENT.md): environments, secrets, domains, DNS precautions, rollback
- [Testing](docs/TESTING.md): automated and manual test procedures, latest results
