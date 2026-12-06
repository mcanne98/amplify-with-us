/**
 * Central brand and site configuration. Update brand statements, public contact
 * addresses and the Academy destination here; components read from this file.
 */

function readAcademyUrl(): string | null {
  const raw = (process.env.ACADEMY_URL || '').trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export const site = {
  name: 'Amplify Intelligence',
  url: (process.env.SITE_URL || 'https://amplify-with-us.com').replace(/\/$/, ''),
  country: 'Canada',
  founder: 'Cedric Anne',
  positioning: 'Strategic advisory, technology transformation and professional enablement.',
  signature: 'Advise. Transform. Empower.',
  tagline: 'Intelligence that moves you forward.',
  supporting: 'The right direction. The right technology. The right capabilities.',
  closing: "Together, let's amplify what's possible.",
  philosophy: ['Technology is the enabler.', 'Intelligence is the advantage.', 'Business transformation is the outcome.'] as const,
  primaryCta: { label: 'Start a Conversation', href: '/contact' },
  secondaryCta: { label: 'Explore Our Services', href: '/services' },
  /**
   * External Amplify Academy platform. Set ACADEMY_URL (https only) at build time once the
   * platform is live; until then Academy links go to the on-site /academy information page.
   */
  academyUrl: readAcademyUrl(),
  /** Optional Cloudflare Turnstile site key (public). Enables bot verification on forms. */
  turnstileSiteKey: (process.env.PUBLIC_TURNSTILE_SITE_KEY || '').trim() || null,
  defaultDescription:
    'Amplify Intelligence helps businesses and leaders navigate complexity, transform through technology and build future-ready capabilities. Advise. Transform. Empower.',
  ogImage: '/og-image.png',
  logo: '/brand/ribbon-a-graphite.png',
} as const;

/** The only five approved public email addresses. */
export const emails = {
  advisory: 'advisory@amplify-with-us.com',
  consulting: 'consulting@amplify-with-us.com',
  academy: 'academy@amplify-with-us.com',
  founder: 'founder@amplify-with-us.com',
  billing: 'billing@amplify-with-us.com',
} as const;

/** Academy destination: the external platform when configured, otherwise the information page. */
export const academyHref = site.academyUrl ?? '/academy';
export const academyIsExternal = Boolean(site.academyUrl);

export const contactDirectory = [
  { title: 'Strategic Advisory & Leadership', description: 'Strategy, leadership and executive advisory.', email: emails.advisory },
  { title: 'Technology & Intelligent Transformation', description: 'Technology, modernization and intelligent solutions.', email: emails.consulting },
  { title: 'Academy & Enablement', description: 'Learning, education and professional development.', email: emails.academy },
  { title: 'Founder & Partnerships', description: 'Strategic relationships, collaboration and general inquiries.', email: emails.founder },
  { title: 'Billing & Accounts', description: 'Invoices, payments and financial inquiries.', email: emails.billing },
] as const;
