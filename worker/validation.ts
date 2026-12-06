import {
  CONTACT_CATEGORIES,
  FORM_IDS,
  FORM_OPTIONS,
  HONEYPOT_FIELD,
  LIMITS,
  type ContactCategory,
  type FormId,
} from '../shared/forms';

export interface Inquiry {
  formId: FormId;
  category?: ContactCategory;
  firstName: string;
  lastName: string;
  /** Display name: full name, or first + last. */
  name: string;
  email: string;
  organization: string;
  role: string;
  interest: string;
  invoice: string;
  message: string;
  sourcePage: string;
}

export type ValidationResult =
  | { ok: true; inquiry: Inquiry }
  | { ok: false; spam: boolean; errors: Record<string, string> };

type Raw = Record<string, unknown>;

// Pragmatic address check: one @, no whitespace/control/quote/angle characters, dotted domain.
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
// Any control character, including CR/LF (header injection) in single-line fields.
const CONTROL_RE = /[\u0000-\u001F\u007F\u2028\u2029]/;
const MESSAGE_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const SOURCE_RE = /^\/[A-Za-z0-9\-/]{0,100}$/;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

function singleLine(raw: Raw, key: string, max: number, required: boolean, label: string, errors: Record<string, string>): string {
  const value = str(raw[key]).trim();
  if (!value) {
    if (required) errors[key] = `Please enter your ${label}.`;
    return '';
  }
  if (CONTROL_RE.test(value)) {
    errors[key] = `Please remove line breaks or special characters from your ${label}.`;
    return '';
  }
  if (value.length > max) {
    errors[key] = `Please keep your ${label} under ${max} characters.`;
    return '';
  }
  return value;
}

export function isValidEmail(value: string): boolean {
  return value.length <= LIMITS.email && EMAIL_RE.test(value) && !value.includes('..');
}

export function validateInquiry(raw: Raw): ValidationResult {
  const errors: Record<string, string> = {};

  // Honeypot: filled only by bots. Report as spam without revealing why.
  if (str(raw[HONEYPOT_FIELD]).trim() !== '') return { ok: false, spam: true, errors: {} };

  const formId = str(raw.formId) as FormId;
  if (!FORM_IDS.includes(formId)) return { ok: false, spam: true, errors: { form: 'Unknown form.' } };

  const isFounder = formId === 'founder';
  let firstName = '';
  let lastName = '';
  let name = '';
  if (isFounder) {
    name = singleLine(raw, 'fullName', LIMITS.name * 2, true, 'full name', errors);
  } else {
    firstName = singleLine(raw, 'firstName', LIMITS.name, true, 'first name', errors);
    lastName = singleLine(raw, 'lastName', LIMITS.name, true, 'last name', errors);
    name = `${firstName} ${lastName}`.trim();
  }

  const email = singleLine(raw, 'email', LIMITS.email, true, 'email address', errors);
  if (email && !isValidEmail(email)) errors.email = 'Please enter a valid email address.';

  const organization = singleLine(raw, 'organization', LIMITS.organization, false, 'organization', errors);
  const role = isFounder ? '' : singleLine(raw, 'role', LIMITS.role, false, 'job title or role', errors);

  const interest = str(raw.interest).trim();
  const allowed = FORM_OPTIONS[formId];
  if (!interest) {
    errors.interest = formId === 'contact' ? 'Please select an inquiry category.' : isFounder ? 'Please select a reason for connecting.' : 'Please select an area of interest.';
  } else if (!allowed.includes(interest)) {
    errors.interest = 'Please select one of the listed options.';
  }

  let category: ContactCategory | undefined;
  if (formId === 'contact' && allowed.includes(interest)) category = interest as ContactCategory;

  const invoice = category === 'billing' ? singleLine(raw, 'invoice', LIMITS.invoice, false, 'invoice reference', errors) : '';

  const message = str(raw.message).replace(/\r\n?/g, '\n').replace(MESSAGE_CONTROL_RE, '').trim();
  if (!message) errors.message = 'Please enter a message.';
  else if (message.length < LIMITS.messageMin) errors.message = 'Please add a little more detail to your message.';
  else if (message.length > LIMITS.message) errors.message = `Please keep your message under ${LIMITS.message} characters.`;

  const privacy = raw.privacy;
  if (!(privacy === true || privacy === 'on' || privacy === 'true' || privacy === 'yes')) {
    errors.privacy = 'Please acknowledge the Privacy Policy to continue.';
  }

  const sourceRaw = str(raw.sourcePage);
  const sourcePage = SOURCE_RE.test(sourceRaw) ? sourceRaw : '/';

  if (Object.keys(errors).length) return { ok: false, spam: false, errors };

  const interestLabel =
    formId === 'contact' ? (CONTACT_CATEGORIES.find((c) => c.value === interest)?.label ?? interest) : interest;

  return {
    ok: true,
    inquiry: { formId, category, firstName, lastName, name, email, organization, role, interest: interestLabel, invoice, message, sourcePage },
  };
}
