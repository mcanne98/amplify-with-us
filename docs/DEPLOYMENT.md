# Deployment

## Hosting

- **Provider:** Cloudflare Workers with Static Assets (Worker `amplify-with-us`), the existing platform.
- **CI/CD:** Cloudflare Workers Builds is connected to `github.com/mcanne98/amplify-with-us`. Every push to `main` is built and deployed to production with `npx wrangler deploy`. Wrangler runs `npm run build` first (`build.command` in `wrangler.jsonc`). Node version comes from `.node-version` (24).
- **Domains:** `amplify-with-us.com` and `www.amplify-with-us.com` are attached as Worker custom domains in `wrangler.jsonc`. Cloudflare creates and manages their DNS records and certificates.
- **Canonical:** `https://amplify-with-us.com`. The Worker 301-redirects `www.` and plain HTTP to it.

> ⚠️ Because `main` deploys straight to production, merge to `main` **only** when the launch checklist below is complete.

## Environments

| Environment | How | Indexing |
|---|---|---|
| Local | `npm run preview` / `wrangler dev --local-upstream 127.0.0.1:8787` | noindex |
| Preview | Workers Builds preview build of a non-production branch (enable "Builds for non-production branches" in Worker → Settings → Builds), or `npx wrangler versions upload` (gives a preview URL without deploying) | noindex (`X-Robots-Tag` + robots.txt disallow on any non-canonical host) |
| Production | Merge to `main` | Indexed |

To submit forms from a preview URL, add it to `ALLOWED_ORIGINS` (same-origin requests are always allowed, so this is usually unnecessary).

## Configuration

| Name | Kind | Where to set | Required |
|---|---|---|---|
| `SITE_URL` | build + runtime var | default in code/`wrangler.jsonc` | no |
| `ACADEMY_URL` | build var | Workers Builds → Build variables | when Academy launches |
| `PUBLIC_TURNSTILE_SITE_KEY` | build var | Workers Builds → Build variables | recommended |
| `SMTP_HOST`, `SMTP_PORT`, `CONTACT_FROM_NAME` | runtime var | `wrangler.jsonc` `vars` | yes (defaults provided) |
| `CONTACT_FROM_EMAIL` | runtime var | `wrangler.jsonc` `vars` (not the dashboard: deploys overwrite dashboard vars) | **yes** |
| `SMTP_USER`, `SMTP_PASSWORD` | secret | `npx wrangler secret put …` | **yes** |
| `TURNSTILE_SECRET_KEY` | secret | `npx wrangler secret put …` | recommended |
| `ALLOWED_ORIGINS` | runtime var | `wrangler.jsonc` `vars` | no |

Rate limiting uses the Workers Rate Limiting bindings declared in `wrangler.jsonc` (`CONTACT_IP_LIMITER`, `ACK_EMAIL_LIMITER`); no extra setup is needed.

## Launch checklist

Complete in order. Items marked 👤 need the founder or account owner.

1. `npm ci && npm run verify && npm run lint` all pass on the release branch.
2. Preview deployment created; all pages reviewed on desktop and mobile.
3. 👤 Zoho SMTP configured and secrets stored (`docs/CONTACT_FORMS.md#one-time-setup-requires-the-account-owner`).
4. 👤 Turnstile configured (recommended; required for acknowledgment emails).
5. Production email test completed for every form (`docs/TESTING.md`) and recorded.
6. 👤 Founder approves the founder message and About content (`src/config/about.ts`).
7. 👤 Founder **and qualified legal counsel** approve the Privacy Policy and Terms of Use; then set `reviewed: true` and `lastUpdated` in `src/config/legal.ts`.
8. 👤 Approve the interim extracted logo, or supply original Ribbon A artwork (`docs/BRAND_GUIDELINES.md`).
9. Merge to `main` → Workers Builds deploys.
10. Production smoke test: every route returns 200 over HTTPS; `http://` and `www.` redirect 301 to `https://amplify-with-us.com`; certificate valid; `robots.txt` allows indexing and lists the sitemap; `/sitemap.xml` loads; one live form submission per recipient arrives.
11. Confirm company email still sends and receives normally (MX/SPF/DKIM/DMARC unchanged).
12. Optionally submit the sitemap in Google Search Console / Bing Webmaster Tools (requires a DNS TXT or meta verification; add only the record they request).

## DNS precautions

The website requires **no DNS changes**: the custom domains were already attached by the existing Worker configuration and are managed by Cloudflare.

The domain's email runs on Zoho Mail (MX `mx.zohocloud.ca`, `mx2…`, `mx3…`; SPF `v=spf1 include:zohocloud.ca ~all`; DMARC `p=none`). When changing anything in DNS:

- Never delete or edit MX, SPF (`TXT v=spf1`), DKIM (`*._domainkey`), DMARC (`_dmarc`) or Zoho verification records.
- Never add a second SPF record. If a new sending service is ever added, merge its `include:` into the existing record.
- Domain-verification TXT records for new services can be added alongside existing records.
- Record any DNS change and its purpose in this file.

## Rollback

The Worker keeps previous versions, so a bad deploy can be rolled back in seconds:

- **Dashboard:** Workers & Pages → `amplify-with-us` → Deployments → choose the previous version → *Rollback*.
- **CLI:** `npx wrangler deployments list` then `npx wrangler rollback <version-id>` (requires Cloudflare login).
- **Git:** `git revert <merge-commit>` and push to `main` for a durable fix. The pre-redesign site is commit `b102d74`.

Rolling back the Worker does not affect secrets, DNS or email.

## Troubleshooting

| Symptom | Check |
|---|---|
| Forms always show the error message | `npx wrangler tail` shows `outcome: "unavailable"` → secrets or `CONTACT_FROM_EMAIL` missing; `delivery_failed` → SMTP host/port/app password wrong, SMTP access disabled, or sender not allowed for that mailbox |
| `rejected` on every submission | Turnstile keys mismatched (site key vs secret) or the domain is not listed on the widget; or the request `Origin` is not the site |
| Build fails in Workers Builds | Node version (`.node-version`), `npm ci` lockfile drift, or `astro check` errors; reproduce with `npm ci && npm run build` |
| Redirect loop locally | Run `wrangler dev` with `--local-upstream 127.0.0.1:8787` (Wrangler otherwise rewrites the host to the production domain) |
| Site indexed from workers.dev | Should not happen: non-canonical hosts send `X-Robots-Tag: noindex`; confirm `SITE_URL` is correct |
