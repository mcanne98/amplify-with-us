# amplify-with-us.com

Static website served by Cloudflare Workers (static assets).

- Site files live in `public/` — edit and push to `main`.
- Every push to `main` is built and deployed automatically by Cloudflare Workers Builds
  (deploy command: `npx wrangler deploy`).
- Domains `amplify-with-us.com` and `www.amplify-with-us.com` are attached via `wrangler.jsonc`.
