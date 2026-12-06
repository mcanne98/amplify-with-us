import type { Env } from './env';
import { createSmtpSender, isMailerConfigured, type SendEmail } from './mailer';
import { resolveRoute } from './routing';
import { acknowledgment, inquiryNotification } from './templates';
import { validateInquiry } from './validation';

export const MAX_BODY_BYTES = 16 * 1024;

export type ContactCode = 'ok' | 'validation' | 'rate_limited' | 'rejected' | 'unavailable' | 'delivery_failed' | 'bad_request';

export type VerifyTurnstile = (token: string, ip: string | null, secret: string) => Promise<boolean>;

export interface ContactDeps {
  send?: SendEmail;
  verifyTurnstile?: VerifyTurnstile;
  now?: () => Date;
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

export const verifyTurnstileToken: VerifyTurnstile = async (token, ip, secret) => {
  if (!token || token.length > 2048) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
};

function canonicalOrigin(env: Env): string {
  return (env.SITE_URL || 'https://amplify-with-us.com').replace(/\/$/, '');
}

export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const allowed = new Set<string>([new URL(request.url).origin]);
  const canonical = canonicalOrigin(env);
  allowed.add(canonical);
  allowed.add(canonical.replace('://', '://www.'));
  for (const extra of (env.ALLOWED_ORIGINS || '').split(',')) if (extra.trim()) allowed.add(extra.trim().replace(/\/$/, ''));
  return allowed.has(origin);
}

function log(formId: string, outcome: ContactCode | 'ack_sent' | 'ack_failed' | 'ack_skipped') {
  // Never log names, addresses or message content.
  console.log(JSON.stringify({ event: 'contact_form', formId, outcome }));
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get('content-length') || '0');
  if (declared > MAX_BODY_BYTES) return null;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return null;
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  try {
    if (type === 'application/json') {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
    }
    if (type === 'application/x-www-form-urlencoded') {
      return Object.fromEntries(new URLSearchParams(raw));
    }
  } catch {
    return null;
  }
  return null;
}

export async function handleContact(request: Request, env: Env, deps: ContactDeps = {}): Promise<Response> {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const respond = (status: number, code: ContactCode, errors?: Record<string, string>) => {
    if (wantsJson) return new Response(JSON.stringify({ ok: code === 'ok', code, errors }), { status, headers: JSON_HEADERS });
    // No-JavaScript fallback: send the visitor to a static confirmation or error page.
    const page = code === 'ok' ? '/contact/received' : '/contact/unsuccessful';
    return new Response(null, { status: 303, headers: { location: page, 'cache-control': 'no-store' } });
  };

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, code: 'bad_request' }), { status: 405, headers: { ...JSON_HEADERS, allow: 'POST' } });
  }
  if (!isAllowedOrigin(request, env)) {
    log('unknown', 'rejected');
    return respond(403, 'rejected');
  }

  const ip = request.headers.get('cf-connecting-ip');
  if (env.CONTACT_IP_LIMITER) {
    const { success } = await env.CONTACT_IP_LIMITER.limit({ key: `ip:${ip ?? 'unknown'}` });
    if (!success) {
      log('unknown', 'rate_limited');
      return respond(429, 'rate_limited');
    }
  }

  const body = await readBody(request);
  if (!body) return respond(400, 'bad_request');

  const result = validateInquiry(body);
  if (!result.ok) {
    const formId = typeof body.formId === 'string' ? body.formId.slice(0, 20) : 'unknown';
    if (result.spam) {
      log(formId, 'rejected');
      return respond(400, 'rejected');
    }
    log(formId, 'validation');
    return respond(422, 'validation', result.errors);
  }
  const { inquiry } = result;

  let humanVerified = false;
  if (env.TURNSTILE_SECRET_KEY) {
    const verify = deps.verifyTurnstile ?? verifyTurnstileToken;
    const token = typeof body['cf-turnstile-response'] === 'string' ? (body['cf-turnstile-response'] as string) : '';
    humanVerified = await verify(token, ip, env.TURNSTILE_SECRET_KEY).catch(() => false);
    if (!humanVerified) {
      log(inquiry.formId, 'rejected');
      return respond(400, 'rejected');
    }
  }

  if (!deps.send && !isMailerConfigured(env)) {
    log(inquiry.formId, 'unavailable');
    return respond(503, 'unavailable');
  }
  const send = deps.send ?? createSmtpSender(env);
  const siteUrl = canonicalOrigin(env);
  const route = resolveRoute(inquiry.formId, inquiry.category);
  const notification = inquiryNotification(inquiry, route, siteUrl, deps.now?.() ?? new Date());

  try {
    await send({
      to: route.to,
      replyTo: { name: inquiry.name, email: inquiry.email },
      subject: notification.subject,
      text: notification.text,
      html: notification.html,
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'contact_form', formId: inquiry.formId, outcome: 'delivery_failed', error: err instanceof Error ? err.name : 'unknown' }));
    return respond(502, 'delivery_failed');
  }
  log(inquiry.formId, 'ok');

  // Acknowledgment: only for submissions verified as human (Turnstile), at most one per
  // address per minute, and with fixed content, so it cannot be used to send unsolicited mail.
  if (humanVerified) {
    const limiter = env.ACK_EMAIL_LIMITER;
    const allowed = limiter ? (await limiter.limit({ key: `ack:${inquiry.email.toLowerCase()}` })).success : true;
    if (allowed) {
      const ack = acknowledgment(inquiry.firstName || inquiry.name.split(' ')[0] || '', siteUrl);
      try {
        await send({ to: inquiry.email, replyTo: { name: 'Amplify Intelligence', email: route.to }, ...ack });
        log(inquiry.formId, 'ack_sent');
      } catch {
        log(inquiry.formId, 'ack_failed');
      }
    } else {
      log(inquiry.formId, 'ack_skipped');
    }
  }

  return respond(200, 'ok');
}
