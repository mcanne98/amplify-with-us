# Content guide

Content is kept in typed configuration files so copy can be updated without touching layout code. After any change run `npm run verify`.

| What | Where |
|---|---|
| Brand statements, CTAs, default meta description | `src/config/site.ts` |
| Public email addresses and contact directory | `src/config/site.ts` (`emails`, `contactDirectory`) |
| Primary and footer navigation | `src/config/navigation.ts` |
| Offerings, capabilities, outcomes, service contact copy, service SEO | `src/config/services.ts` |
| Homepage card summaries/buttons | `src/config/services.ts` (`offeringCards`) |
| Homepage sections | `src/pages/index.astro` |
| Our story, purpose/vision/mission, values, founder message | `src/config/about.ts` |
| Form options and messages | `shared/forms.ts` |
| Legal pages | `src/pages/privacy.astro`, `src/pages/terms.astro`, `src/config/legal.ts` |
| Page titles and descriptions | Each page's `<BaseLayout title=… description=…>` |

## Governance rules

- Keep exactly **three offerings** and **eight capabilities** (Strategy, Leadership, Advisory; Technology, Digital Transformation, Intelligence & Automation; Academy, Enablement). Do not put "AI" in offering titles.
- Do not add client names, testimonials, case studies, metrics, certifications, awards, partners, logos, biographies, office locations, phone numbers or guarantees unless they are verified and approved.
- Outcomes are presented as **intended** outcomes (the outcomes section includes a disclaimer).
- Only the five approved addresses may appear. The founder's personal alias must never appear; `npm run lint` enforces both.
- Do not describe Academy platform features (courses, enrolment, accounts, progress tracking) as available until they are live.

## Founder message

`src/config/about.ts → founderMessage`. The text is the approved draft from the brief and **must be confirmed by the founder before launch** (set `approvedForPublication: true` once confirmed). A photograph can be added later by setting `photo` to an approved image path and rendering it in `FounderMessage.astro`; do not use a generated portrait.

## Academy

- Until the Academy platform is live, `ACADEMY_URL` stays unset. All "Explore the Academy" buttons and the Academy navigation item go to `/academy`, an information page with an inquiry form routed to academy@amplify-with-us.com.
- When the platform launches, set the **build variable** `ACADEMY_URL=https://…` in Workers Builds and redeploy. Navigation and buttons then open the platform in a new tab, and `/academy` keeps its content but adds a link to the platform. Only HTTPS URLs are accepted.

## Insights

> **Currently hidden (not ready to publish).** The pages are kept in `src/pages/_insights.astro` and `src/pages/_insights/[slug].astro`; Astro does not build files whose names start with `_`, so `/insights` returns 404 and nothing links to it.
>
> **To publish Insights:**
> 1. `git mv src/pages/_insights.astro src/pages/insights.astro` and `git mv src/pages/_insights src/pages/insights`.
> 2. Add `{ label: 'Insights', href: '/insights' }` back to `primaryNav` (before Contact) and `footerNav.company` in `src/config/navigation.ts`.
> 3. In `src/pages/sitemap.xml.ts`, add `'/insights'` to `STATIC_ROUTES` and add published articles from `getPublishedInsights()` (see the comment there).
> 4. Run `npm run verify && npm run lint`.

Articles are Markdown files in `src/content/insights/` (schema in `src/content.config.ts`):

```markdown
---
title: "Article title (≤110 chars)"
description: "Summary used for cards and meta description (≤200 chars)"
category: "Strategy & Leadership"   # or Technology & Transformation | Intelligence & Automation | Learning & Enablement | Emerging Trends
publishDate: 2027-01-15
updatedDate: 2027-02-01              # optional
author: "Cedric Anne"
authorApproved: true                 # the named author approved this attribution
relatedOffering: advise              # optional: advise | transform | empower
image: ./images/article-cover.jpg    # optional, stored next to the article
imageAlt: "Description of the image"
draft: false
---

Article body in Markdown.
```

An article is published only when `draft: false` **and** `authorApproved: true`. Published articles automatically get a page at `/insights/<file-name>`, a card on `/insights`, sitemap entry, Article structured data, reading time, share links (LinkedIn and email) and related articles by category. With no published articles, `/insights` shows an introductory page; no empty cards or dates are shown.

Do not publish invented research or fabricated citations, or attribute articles to the founder without authorization. To preview drafts locally: `INSIGHTS_PREVIEW=1 npm run dev`.

## SEO

Each page sets a unique title and description. `BaseLayout` adds canonical URL, Open Graph/Twitter tags, Organization JSON-LD (all pages), WebSite (home), BreadcrumbList (inner pages); offering pages add Service JSON-LD and articles add Article JSON-LD. The sitemap is generated at `/sitemap.xml` (update `STATIC_ROUTES` in `src/pages/sitemap.xml.ts` when adding a page). `robots.txt` is served by the Worker: production allows indexing; any other host (workers.dev, previews, localhost) is disallowed and sends `X-Robots-Tag: noindex`.

## Analytics

No analytics provider is active and no tracking identifiers exist. CTAs carry `data-track` attributes (`cta_click`, `service_card_click`, `academy_click`), and forms emit `<formId>_inquiry_submitted` after a confirmed success, as `amplify:track` browser events. Event details contain only the event name, a label and the page path, never form content, names or email addresses.

To enable analytics later:

1. Choose a provider and confirm privacy requirements (consent under PIPEDA/CASL as applicable; cookie-less options such as Cloudflare Web Analytics minimise this).
2. Add a listener in `src/scripts/analytics.ts`, e.g. `window.addEventListener('amplify:track', (e) => provider.track(e.detail.event, …))`.
3. Allow the provider's script and endpoint in the Content-Security-Policy in `worker/headers.ts` (`script-src`, `connect-src`).
4. Update the "Cookies and analytics" section of the Privacy Policy before deploying.
