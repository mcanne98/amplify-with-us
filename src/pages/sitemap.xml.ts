import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getPublishedInsights } from '../lib/insights';

const STATIC_ROUTES = ['/', '/about', '/services', '/services/advise', '/services/transform', '/services/empower', '/academy', '/insights', '/contact', '/privacy', '/terms'];

export const GET: APIRoute = async () => {
  const posts = await getPublishedInsights();
  const urls = [
    ...STATIC_ROUTES.map((p) => ({ loc: `${site.url}${p === '/' ? '/' : p}` })),
    ...posts.map((p) => ({ loc: `${site.url}/insights/${p.id}`, lastmod: (p.data.updatedDate ?? p.data.publishDate).toISOString().slice(0, 10) })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${'lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
