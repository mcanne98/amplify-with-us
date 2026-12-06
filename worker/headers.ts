import type { Env } from './env';

export const CANONICAL_HOST = 'amplify-with-us.com';

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  'frame-src https://challenges.cloudflare.com',
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy': CONTENT_SECURITY_POLICY,
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'cross-origin-opener-policy': 'same-origin',
};

export function canonicalHost(env: Env): string {
  try {
    return new URL(env.SITE_URL || `https://${CANONICAL_HOST}`).host;
  } catch {
    return CANONICAL_HOST;
  }
}

/** Production is only the canonical host; every other host (workers.dev, previews, localhost) is noindex. */
export function isProductionHost(url: URL, env: Env): boolean {
  return url.host === canonicalHost(env);
}

export function robotsTxt(url: URL, env: Env): Response {
  const body = isProductionHost(url, env)
    ? `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${canonicalHost(env)}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

export function withSecurityHeaders(response: Response, url: URL, env: Env): Response {
  const res = new Response(response.body, response);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  if (url.protocol === 'https:') res.headers.set('strict-transport-security', 'max-age=31536000');
  if (!isProductionHost(url, env)) res.headers.set('x-robots-tag', 'noindex, nofollow');
  if (url.pathname.startsWith('/_astro/') && res.status === 200) {
    res.headers.set('cache-control', 'public, max-age=31536000, immutable');
  } else if ((url.pathname.startsWith('/brand/') || url.pathname.startsWith('/fonts/')) && res.status === 200) {
    res.headers.set('cache-control', 'public, max-age=86400');
  }
  return res;
}

