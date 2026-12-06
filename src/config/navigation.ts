import { academyHref, academyIsExternal, emails } from './site';

export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
  children?: { label: string; href: string; description: string }[];
}

export const primaryNav: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  {
    label: 'Our Services',
    href: '/services',
    children: [
      { label: 'Advise', href: '/services/advise', description: 'Strategic Advisory & Leadership' },
      { label: 'Transform', href: '/services/transform', description: 'Technology & Intelligent Transformation' },
      { label: 'Empower', href: '/services/empower', description: 'Academy & Enablement' },
    ],
  },
  { label: 'Academy', href: academyHref, external: academyIsExternal },
  // Insights is hidden until it is ready to publish (see docs/CONTENT_GUIDE.md#insights).
  { label: 'Contact', href: '/contact' },
];

export const footerNav = {
  company: [
    { label: 'Home', href: '/' },
    { label: 'About Us', href: '/about' },
    { label: 'Our Services', href: '/services' },
    { label: 'Contact', href: '/contact' },
  ],
  services: [
    { label: 'Strategic Advisory & Leadership', href: '/services/advise' },
    { label: 'Technology & Intelligent Transformation', href: '/services/transform' },
    { label: 'Academy & Enablement', href: '/services/empower' },
  ],
  connect: [
    { label: 'Advisory inquiries', href: `mailto:${emails.advisory}` },
    { label: 'Consulting inquiries', href: `mailto:${emails.consulting}` },
    { label: 'Academy inquiries', href: `mailto:${emails.academy}` },
    { label: 'Founder inquiries', href: `mailto:${emails.founder}` },
    { label: 'Billing inquiries', href: `mailto:${emails.billing}` },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Use', href: '/terms' },
  ],
};
