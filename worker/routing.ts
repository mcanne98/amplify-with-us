import type { ContactCategory, FormId } from '../shared/forms';

/**
 * Server-side recipient routing. The only five approved public addresses.
 * Visitors choose a form/category from an allowlist; they can never supply a recipient.
 */
export const RECIPIENTS = {
  advisory: 'advisory@amplify-with-us.com',
  consulting: 'consulting@amplify-with-us.com',
  academy: 'academy@amplify-with-us.com',
  founder: 'founder@amplify-with-us.com',
  billing: 'billing@amplify-with-us.com',
} as const;

export interface Route {
  to: string;
  subject: string;
  /** Human-readable inquiry category for the notification email. */
  category: string;
}

const ROUTES = {
  advise: { to: RECIPIENTS.advisory, subject: '[Amplify Advisory] New Website Inquiry', category: 'Strategic Advisory & Leadership' },
  transform: { to: RECIPIENTS.consulting, subject: '[Amplify Consulting] New Website Inquiry', category: 'Technology & Intelligent Transformation' },
  empower: { to: RECIPIENTS.academy, subject: '[Amplify Academy] New Website Inquiry', category: 'Academy & Enablement' },
  academy: { to: RECIPIENTS.academy, subject: '[Amplify Academy] New Website Inquiry', category: 'Amplify Academy' },
  founder: { to: RECIPIENTS.founder, subject: '[Amplify Founder] New Connection', category: 'Founder & Partnerships' },
  billing: { to: RECIPIENTS.billing, subject: '[Amplify Billing] Accounts Inquiry', category: 'Billing & Accounts' },
  general: { to: RECIPIENTS.founder, subject: '[Amplify Founder] New Connection', category: 'General Inquiry' },
} as const satisfies Record<string, Route>;

export function resolveRoute(formId: FormId, category?: ContactCategory): Route {
  if (formId === 'contact') {
    if (!category || !(category in ROUTES)) throw new Error('Unknown contact category');
    return ROUTES[category];
  }
  return ROUTES[formId];
}
