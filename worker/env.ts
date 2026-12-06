export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  ASSETS: Fetcher;
  CONTACT_IP_LIMITER?: RateLimiter;
  ACK_EMAIL_LIMITER?: RateLimiter;

  /** Canonical origin, e.g. https://amplify-with-us.com */
  SITE_URL?: string;

  /** SMTP delivery (existing Zoho Mail service by default). */
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string; // secret
  SMTP_PASSWORD?: string; // secret
  /** Authorised sender mailbox or alias on the SMTP account. */
  CONTACT_FROM_EMAIL?: string;
  CONTACT_FROM_NAME?: string;

  /** Cloudflare Turnstile secret (optional; enables bot verification and acknowledgments). */
  TURNSTILE_SECRET_KEY?: string; // secret

  /** Extra allowed origins for /api/contact, comma separated (e.g. a preview URL). */
  ALLOWED_ORIGINS?: string;
}
