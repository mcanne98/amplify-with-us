import type { APIRoute } from 'astro';
import { site } from '../config/site';

const STATIC_ROUTES = ['/', '/about', '/services', '/services/advise', '/services/transform', '/services/empower', '/academy', '/contact', '/privacy', '/terms'];

export const GET: APIRoute = async () => {
  const urls = [
    ...STATIC_ROUTES.map((p) => ({ loc: `${site.url}${p === '/' ? '/' : p}` })),
    // Insights is hidden: when it is re-enabled, add '/insights' above and list published
    // articles here (see docs/CONTENT_GUIDE.md#insights).
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${'lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
