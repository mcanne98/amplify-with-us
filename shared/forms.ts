/**
 * Contact form definitions shared by the website (rendering) and the Worker
 * (server-side validation). This file must never contain recipient email
 * addresses: routing lives only in worker/routing.ts.
 */

export type FormId = 'advise' | 'transform' | 'empower' | 'academy' | 'founder' | 'contact';

/** Inquiry categories for the central contact form (/contact). */
export const CONTACT_CATEGORIES = [
  { value: 'advise', label: 'Strategic Advisory & Leadership' },
  { value: 'transform', label: 'Technology & Intelligent Transformation' },
  { value: 'empower', label: 'Academy & Enablement' },
  { value: 'founder', label: 'Founder & Partnerships' },
  { value: 'billing', label: 'Billing & Accounts' },
  { value: 'general', label: 'General Inquiry' },
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number]['value'];

export const ADVISE_INTERESTS = [
  'Business & Technology Strategy',
  'Strategic Roadmaps',
  'Fractional CIO/CTO Leadership',
  'Executive Advisory',
  'Leadership Mentoring',
  'Governance & Risk Management',
  'Other',
] as const;

export const TRANSFORM_INTERESTS = [
  'Technology Modernization',
  'Solution Architecture',
  'Cloud Strategy & Integration',
  'Digital Transformation',
  'Artificial Intelligence',
  'Intelligent Automation',
  'Data & Business Intelligence',
  'Other',
] as const;

export const EMPOWER_INTERESTS = [
  'Individual Learning',
  'Professional Development',
  'Corporate Learning Programs',
  'Leadership Education',
  'Workforce Enablement',
  'Academy Partnerships',
  'Other',
] as const;

export const FOUNDER_REASONS = [
  'Strategic Partnership',
  'Business Collaboration',
  'Speaking & Thought Leadership',
  'Media Inquiries',
  'General Inquiry',
] as const;

/** Field length limits enforced in the browser and on the server. */
export const LIMITS = {
  name: 80,
  email: 254,
  organization: 120,
  role: 120,
  invoice: 60,
  message: 5000,
  messageMin: 10,
} as const;

/** Name of the hidden honeypot input. Humans never see or fill it. */
export const HONEYPOT_FIELD = 'website';

/** Allowed "area of interest" / "reason" options per form. */
export const FORM_OPTIONS: Record<FormId, readonly string[]> = {
  advise: ADVISE_INTERESTS,
  transform: TRANSFORM_INTERESTS,
  empower: EMPOWER_INTERESTS,
  academy: EMPOWER_INTERESTS,
  founder: FOUNDER_REASONS,
  contact: CONTACT_CATEGORIES.map((c) => c.value),
};

export const FORM_IDS = Object.keys(FORM_OPTIONS) as FormId[];

export const MESSAGES = {
  success:
    'Thank you for connecting with Amplify Intelligence. Your inquiry has been received, and we look forward to continuing the conversation.',
  error:
    'We were unable to submit your inquiry at this time. Please try again or contact us directly using the email address provided.',
  rateLimited:
    'We have received several submissions from your connection in a short time. Please wait a minute and try again, or contact us directly using the email address provided.',
  rejected:
    'We could not verify this submission. Please refresh the page and try again, or contact us directly using the email address provided.',
  privacy: 'I acknowledge the Privacy Policy and agree to be contacted regarding this inquiry.',
} as const;
