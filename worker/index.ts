import { handleContact } from './contact';
import type { Env } from './env';
import { canonicalHost, robotsTxt, withSecurityHeaders } from './headers';

// Only the default handler may be exported from the Worker entry module.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const host = canonicalHost(env);

    // Canonical domain: https://amplify-with-us.com (www and plain HTTP redirect permanently).
    if (url.host === `www.${host}` || (url.host === host && url.protocol === 'http:')) {
      const target = new URL(url.pathname + url.search, `https://${host}`);
      return new Response(null, { status: 301, headers: { location: target.toString() } });
    }

    if (url.pathname === '/api/contact') {
      return withSecurityHeaders(await handleContact(request, env), url, env);
    }
    if (url.pathname.startsWith('/api/')) {
      return withSecurityHeaders(new Response('Not found', { status: 404 }), url, env);
    }
    if (url.pathname === '/robots.txt') {
      return withSecurityHeaders(robotsTxt(url, env), url, env);
    }

    return withSecurityHeaders(await env.ASSETS.fetch(request), url, env);
  },
} satisfies ExportedHandler<Env>;
