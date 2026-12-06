import type { Env } from './env';

export interface OutgoingEmail {
  to: string;
  replyTo?: { name?: string; email: string };
  subject: string;
  text: string;
  html: string;
}

export type SendEmail = (message: OutgoingEmail) => Promise<void>;

export class MailerNotConfiguredError extends Error {
  constructor() {
    super('SMTP delivery is not configured');
    this.name = 'MailerNotConfiguredError';
  }
}

export function isMailerConfigured(env: Env): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD && env.CONTACT_FROM_EMAIL);
}

/** Strip anything that could break out of a display-name header. */
export function safeDisplayName(name: string | undefined): string | undefined {
  if (!name) return undefined;
  const cleaned = name.replace(/[\r\n"<>\\,;:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return cleaned || undefined;
}

/**
 * Sends one message through the configured SMTP service (Zoho Mail by default) using
 * Cloudflare TCP sockets. The From address is always the authorised sender mailbox; the
 * visitor's validated address only ever appears in Reply-To.
 */
export function createSmtpSender(env: Env): SendEmail {
  return async (message) => {
    if (!isMailerConfigured(env)) throw new MailerNotConfiguredError();
    const port = Number(env.SMTP_PORT || '465');
    // Loaded lazily: the library imports `cloudflare:sockets`, available only in the Workers runtime.
    const { WorkerMailer } = await import('worker-mailer');
    await WorkerMailer.send(
      {
        host: env.SMTP_HOST!,
        port,
        secure: port === 465,
        startTls: port !== 465,
        credentials: { username: env.SMTP_USER!, password: env.SMTP_PASSWORD! },
        authType: ['plain', 'login'],
        socketTimeoutMs: 15000,
        responseTimeoutMs: 15000,
      },
      {
        from: { name: safeDisplayName(env.CONTACT_FROM_NAME) ?? 'Amplify Intelligence', email: env.CONTACT_FROM_EMAIL! },
        to: message.to,
        reply: message.replyTo ? { name: safeDisplayName(message.replyTo.name), email: message.replyTo.email } : undefined,
        subject: message.subject,
        text: message.text,
        html: message.html,
      },
    );
  };
}
