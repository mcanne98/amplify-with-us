import { describe, expect, it, vi } from 'vitest';
import { handleContact, MAX_BODY_BYTES } from '../worker/contact';
import type { Env, RateLimiter } from '../worker/env';
import worker from '../worker/index';
import { CONTENT_SECURITY_POLICY } from '../worker/headers';
import { safeDisplayName, type OutgoingEmail } from '../worker/mailer';
import { RECIPIENTS, resolveRoute } from '../worker/routing';
import { acknowledgment, escapeHtml, inquiryNotification } from '../worker/templates';
import { validateInquiry } from '../worker/validation';
import { CONTACT_CATEGORIES, MESSAGES } from '../shared/forms';

const ORIGIN = 'https://amplify-with-us.com';

const baseEnv = (over: Partial<Env> = {}): Env =>
  ({
    ASSETS: { fetch: async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }) } as unknown as Fetcher,
    SITE_URL: ORIGIN,
    ...over,
  }) as Env;

const service = (over: Record<string, unknown> = {}) => ({
  formId: 'advise',
  firstName: 'Jordan',
  lastName: 'Lee',
  email: 'jordan@example.com',
  organization: 'Example Co',
  role: 'COO',
  interest: 'Strategic Roadmaps',
  message: 'We would like to discuss a technology roadmap.',
  privacy: true,
  website: '',
  sourcePage: '/services/advise',
  ...over,
});

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', origin: ORIGIN, 'cf-connecting-ip': '203.0.113.9', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const capture = () => {
  const sent: OutgoingEmail[] = [];
  return { sent, send: async (m: OutgoingEmail) => void sent.push(m) };
};

describe('routing', () => {
  it('routes each offering and contact category to the approved address', () => {
    expect(resolveRoute('advise').to).toBe('advisory@amplify-with-us.com');
    expect(resolveRoute('transform').to).toBe('consulting@amplify-with-us.com');
    expect(resolveRoute('empower').to).toBe('academy@amplify-with-us.com');
    expect(resolveRoute('academy').to).toBe('academy@amplify-with-us.com');
    expect(resolveRoute('founder').to).toBe('founder@amplify-with-us.com');
    expect(resolveRoute('contact', 'billing').to).toBe('billing@amplify-with-us.com');
    expect(resolveRoute('contact', 'general').to).toBe('founder@amplify-with-us.com');
    expect(resolveRoute('contact', 'advise').to).toBe('advisory@amplify-with-us.com');
    expect(resolveRoute('contact', 'transform').to).toBe('consulting@amplify-with-us.com');
    expect(resolveRoute('contact', 'empower').to).toBe('academy@amplify-with-us.com');
    expect(resolveRoute('contact', 'founder').to).toBe('founder@amplify-with-us.com');
  });

  it('uses the approved subject lines', () => {
    expect(resolveRoute('advise').subject).toBe('[Amplify Advisory] New Website Inquiry');
    expect(resolveRoute('transform').subject).toBe('[Amplify Consulting] New Website Inquiry');
    expect(resolveRoute('empower').subject).toBe('[Amplify Academy] New Website Inquiry');
    expect(resolveRoute('founder').subject).toBe('[Amplify Founder] New Connection');
    expect(resolveRoute('contact', 'billing').subject).toBe('[Amplify Billing] Accounts Inquiry');
  });

  it('only knows the five approved addresses', () => {
    expect(Object.values(RECIPIENTS).sort()).toEqual(
      ['academy', 'advisory', 'billing', 'consulting', 'founder'].map((p) => `${p}@amplify-with-us.com`),
    );
  });

  it('covers every contact category', () => {
    for (const c of CONTACT_CATEGORIES) expect(() => resolveRoute('contact', c.value)).not.toThrow();
  });
});

describe('validation', () => {
  it('accepts a complete service inquiry', () => {
    const r = validateInquiry(service());
    expect(r.ok).toBe(true);
  });

  it('reports required fields', () => {
    const r = validateInquiry({ formId: 'advise' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['email', 'firstName', 'interest', 'lastName', 'message', 'privacy']);
  });

  it('rejects options outside the allowlist', () => {
    const r = validateInquiry(service({ interest: 'attacker@example.com' }));
    expect(r.ok).toBe(false);
  });

  it('treats a filled honeypot as spam', () => {
    const r = validateInquiry(service({ website: 'http://spam.example' }));
    expect(r).toMatchObject({ ok: false, spam: true });
  });

  it('rejects unknown forms', () => {
    expect(validateInquiry(service({ formId: 'other' }))).toMatchObject({ ok: false, spam: true });
  });

  it('blocks header injection in single-line fields', () => {
    const r = validateInquiry(service({ email: 'a@example.com\r\nBcc: victim@example.com' }));
    expect(r.ok).toBe(false);
    const r2 = validateInquiry(service({ firstName: 'Jo\nBcc: x@example.com' }));
    expect(r2.ok).toBe(false);
  });

  it('rejects invalid email addresses', () => {
    for (const email of ['plainaddress', 'a@b', 'a@@example.com', 'a b@example.com', '"q"@example.com', 'a..b@example.com']) {
      expect(validateInquiry(service({ email })).ok, email).toBe(false);
    }
  });

  it('enforces length limits', () => {
    expect(validateInquiry(service({ message: 'x'.repeat(5001) })).ok).toBe(false);
    expect(validateInquiry(service({ firstName: 'x'.repeat(81) })).ok).toBe(false);
  });

  it('requires the privacy acknowledgment', () => {
    expect(validateInquiry(service({ privacy: false })).ok).toBe(false);
  });

  it('validates founder inquiries with full name and reason', () => {
    const r = validateInquiry({ formId: 'founder', fullName: 'Sam Rivera', email: 'sam@example.com', interest: 'Media Inquiries', message: 'Interview request for an article.', privacy: 'on' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.inquiry.name).toBe('Sam Rivera');
  });

  it('keeps invoice references only for billing inquiries', () => {
    const billing = validateInquiry(service({ formId: 'contact', interest: 'billing', invoice: 'INV-1001' }));
    expect(billing.ok && billing.inquiry.invoice).toBe('INV-1001');
    const general = validateInquiry(service({ formId: 'contact', interest: 'general', invoice: 'INV-1001' }));
    expect(general.ok && general.inquiry.invoice).toBe('');
  });

  it('falls back to / for unexpected source pages', () => {
    const r = validateInquiry(service({ sourcePage: 'https://evil.example/' }));
    expect(r.ok && r.inquiry.sourcePage).toBe('/');
  });
});

describe('templates', () => {
  it('escapes visitor content in the HTML notification', () => {
    const r = validateInquiry(service({ message: '<script>alert(1)</script> hello there', organization: '<b>x</b>' }));
    if (!r.ok) throw new Error('expected valid');
    const email = inquiryNotification(r.inquiry, resolveRoute('advise'), ORIGIN, new Date('2026-12-06T15:00:00Z'));
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
    expect(email.text).toContain('Source page: https://amplify-with-us.com/services/advise');
    expect(email.text).toContain('Area of interest: Strategic Roadmaps');
    expect(email.text).toContain('2026-12-06T15:00:00.000Z');
  });

  it('builds the approved acknowledgment', () => {
    const ack = acknowledgment('Jordan', ORIGIN);
    expect(ack.subject).toBe('Thank you for connecting with Amplify Intelligence');
    expect(ack.text.startsWith('Hello Jordan,')).toBe(true);
    expect(ack.text).toContain('Advise. Transform. Empower.');
    expect(ack.text).toContain('Intelligence that moves you forward.');
    expect(ack.html).toContain('/brand/ribbon-a-momentum-green.png');
  });

  it('strips links and markup from the acknowledgment name', () => {
    const ack = acknowledgment('<a href=x>http://spam.example</a>', ORIGIN);
    expect(ack.text).not.toContain('http://spam');
    expect(ack.html).not.toContain('<a href=x>');
  });

  it('escapeHtml covers the five special characters', () => {
    expect(escapeHtml(`<>&"'`)).toBe('&lt;&gt;&amp;&quot;&#39;');
  });

  it('sanitises display names for headers', () => {
    expect(safeDisplayName('Eve\r\nBcc: x@y.com "<>"')).toBe('Eve Bcc x@y.com');
  });
});

describe('handleContact', () => {
  it('delivers to the routed address with Reply-To set to the visitor', async () => {
    const { sent, send } = capture();
    const res = await handleContact(post(service()), baseEnv(), { send });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, code: 'ok' });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('advisory@amplify-with-us.com');
    expect(sent[0].replyTo?.email).toBe('jordan@example.com');
  });

  it('does not report success when email delivery is not configured', async () => {
    const res = await handleContact(post(service()), baseEnv());
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, code: 'unavailable' });
  });

  it('reports delivery failures as recoverable errors', async () => {
    const res = await handleContact(post(service()), baseEnv(), { send: async () => { throw new Error('smtp down'); } });
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ ok: false, code: 'delivery_failed' });
  });

  it('rejects cross-origin and origin-less requests', async () => {
    const { sent, send } = capture();
    expect((await handleContact(post(service(), { origin: 'https://evil.example' }), baseEnv(), { send })).status).toBe(403);
    const noOrigin = post(service());
    noOrigin.headers.delete('origin');
    expect((await handleContact(noOrigin, baseEnv(), { send })).status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it('rejects oversized bodies', async () => {
    const res = await handleContact(post(service({ message: 'x'.repeat(MAX_BODY_BYTES) })), baseEnv(), { send: capture().send });
    expect(res.status).toBe(400);
  });

  it('rejects non-POST methods', async () => {
    const res = await handleContact(new Request(`${ORIGIN}/api/contact`), baseEnv());
    expect(res.status).toBe(405);
  });

  it('applies the per-IP rate limit', async () => {
    const limiter: RateLimiter = { limit: vi.fn(async () => ({ success: false })) };
    const { sent, send } = capture();
    const res = await handleContact(post(service()), baseEnv({ CONTACT_IP_LIMITER: limiter }), { send });
    expect(res.status).toBe(429);
    expect(sent).toHaveLength(0);
  });

  it('silently rejects honeypot submissions without sending', async () => {
    const { sent, send } = capture();
    const res = await handleContact(post(service({ website: 'x' })), baseEnv(), { send });
    expect(res.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it('returns field errors for invalid input', async () => {
    const res = await handleContact(post(service({ email: 'nope' })), baseEnv(), { send: capture().send });
    expect(res.status).toBe(422);
    const json = (await res.json()) as { errors: Record<string, string> };
    expect(json.errors.email).toBeTruthy();
  });

  it('requires a valid Turnstile token when configured, then sends an acknowledgment', async () => {
    const { sent, send } = capture();
    const env = baseEnv({ TURNSTILE_SECRET_KEY: 'test-secret' });
    const bad = await handleContact(post(service()), env, { send, verifyTurnstile: async () => false });
    expect(bad.status).toBe(400);
    expect(sent).toHaveLength(0);

    const ok = await handleContact(post(service({ 'cf-turnstile-response': 'token' })), env, { send, verifyTurnstile: async (t) => t === 'token' });
    expect(ok.status).toBe(200);
    expect(sent.map((m) => m.to)).toEqual(['advisory@amplify-with-us.com', 'jordan@example.com']);
    expect(sent[1].subject).toBe('Thank you for connecting with Amplify Intelligence');
  });

  it('does not send acknowledgments without bot verification', async () => {
    const { sent, send } = capture();
    await handleContact(post(service()), baseEnv(), { send });
    expect(sent).toHaveLength(1);
  });

  it('still succeeds when only the acknowledgment fails', async () => {
    let n = 0;
    const res = await handleContact(post(service()), baseEnv({ TURNSTILE_SECRET_KEY: 's' }), {
      verifyTurnstile: async () => true,
      send: async () => { if (n++ > 0) throw new Error('ack failed'); },
    });
    expect(res.status).toBe(200);
  });

  it('supports no-JavaScript form posts with redirects', async () => {
    const body = new URLSearchParams({ formId: 'founder', fullName: 'Sam Rivera', email: 'sam@example.com', interest: 'General Inquiry', message: 'Hello from a plain form post.', privacy: 'on' });
    const req = new Request(`${ORIGIN}/api/contact`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body });
    const { sent, send } = capture();
    const res = await handleContact(req, baseEnv(), { send });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/contact/received');
    expect(sent[0].to).toBe('founder@amplify-with-us.com');
  });
});

describe('worker entry', () => {
  it('redirects www and http to the canonical https origin', async () => {
    const www = await worker.fetch(new Request('https://www.amplify-with-us.com/about?x=1'), baseEnv());
    expect(www.status).toBe(301);
    expect(www.headers.get('location')).toBe('https://amplify-with-us.com/about?x=1');
    const http = await worker.fetch(new Request('http://amplify-with-us.com/'), baseEnv());
    expect(http.headers.get('location')).toBe('https://amplify-with-us.com/');
  });

  it('adds security headers and allows indexing only on the canonical host', async () => {
    const prod = await worker.fetch(new Request('https://amplify-with-us.com/'), baseEnv());
    expect(prod.headers.get('content-security-policy')).toBe(CONTENT_SECURITY_POLICY);
    expect(prod.headers.get('strict-transport-security')).toContain('max-age=');
    expect(prod.headers.get('x-robots-tag')).toBeNull();
    const preview = await worker.fetch(new Request('https://amplify-with-us.example.workers.dev/'), baseEnv());
    expect(preview.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  });

  it('serves environment-aware robots.txt', async () => {
    const prod = await (await worker.fetch(new Request('https://amplify-with-us.com/robots.txt'), baseEnv())).text();
    expect(prod).toContain('Sitemap: https://amplify-with-us.com/sitemap.xml');
    const preview = await (await worker.fetch(new Request('https://preview.example.workers.dev/robots.txt'), baseEnv())).text();
    expect(preview).toContain('Disallow: /');
  });
});

describe('copy', () => {
  it('uses the approved success and error messages', () => {
    expect(MESSAGES.success).toBe('Thank you for connecting with Amplify Intelligence. Your inquiry has been received, and we look forward to continuing the conversation.');
    expect(MESSAGES.error).toBe('We were unable to submit your inquiry at this time. Please try again or contact us directly using the email address provided.');
  });
});
