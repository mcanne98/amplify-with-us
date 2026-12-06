import { emails, site } from '../config/site';

export interface Crumb {
  name: string;
  href: string;
}

export const absolute = (path: string) => new URL(path, `${site.url}/`).toString().replace(/\/$/, path === '/' ? '/' : '');

export const organizationLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${site.url}/#organization`,
  name: site.name,
  url: `${site.url}/`,
  logo: absolute(site.logo),
  slogan: site.tagline,
  description: site.positioning,
  email: emails.founder,
  founder: { '@type': 'Person', name: site.founder },
  areaServed: { '@type': 'Country', name: site.country },
  contactPoint: [
    { '@type': 'ContactPoint', contactType: 'Strategic Advisory & Leadership', email: emails.advisory },
    { '@type': 'ContactPoint', contactType: 'Technology & Intelligent Transformation', email: emails.consulting },
    { '@type': 'ContactPoint', contactType: 'Academy & Enablement', email: emails.academy },
    { '@type': 'ContactPoint', contactType: 'Founder & Partnerships', email: emails.founder },
    { '@type': 'ContactPoint', contactType: 'Billing & Accounts', email: emails.billing },
  ],
});

export const websiteLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  name: site.name,
  url: `${site.url}/`,
  publisher: { '@id': `${site.url}/#organization` },
  inLanguage: 'en-CA',
});

export const breadcrumbLd = (items: Crumb[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absolute(c.href) })),
});

export const serviceLd = (o: { name: string; description: string; serviceType: string; path: string; capabilities: string[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: o.name,
  description: o.description,
  serviceType: o.serviceType,
  url: absolute(o.path),
  provider: { '@id': `${site.url}/#organization` },
  areaServed: { '@type': 'Country', name: site.country },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: o.name,
    itemListElement: o.capabilities.map((c) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: c } })),
  },
});

/** Serialise JSON-LD safely for inclusion in a <script> element. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Normalised route path for the current page ("/", "/about", "/services/advise"). */
export function routePath(url: URL): string {
  const p = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
  return p || '/';
}
