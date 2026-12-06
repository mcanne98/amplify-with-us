import type { Inquiry } from './validation';
import type { Route } from './routing';

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

const BRAND = {
  graphite: '#191D26',
  green: '#B6ED79',
  mist: '#F1F2F5',
  slate: '#727986',
  carbon: '#343C49',
} as const;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTimestamp(date: Date): string {
  const toronto = new Intl.DateTimeFormat('en-CA', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/Toronto',
  }).format(date);
  return `${toronto} (Eastern) — ${date.toISOString()}`;
}

/** Notification sent to the Amplify Intelligence inbox for the routed service area. */
export function inquiryNotification(inquiry: Inquiry, route: Route, siteUrl: string, now = new Date()): EmailContent {
  const rows: Array<[string, string]> = [
    ['Inquiry category', route.category],
    ['Name', inquiry.name],
    ['Email', inquiry.email],
    ['Company or organization', inquiry.organization || '—'],
  ];
  if (inquiry.formId !== 'founder') rows.push(['Role', inquiry.role || '—']);
  rows.push([inquiry.formId === 'founder' ? 'Reason for connecting' : inquiry.formId === 'contact' ? 'Selected category' : 'Area of interest', inquiry.interest]);
  if (inquiry.invoice) rows.push(['Invoice reference', inquiry.invoice]);
  rows.push(['Source page', `${siteUrl}${inquiry.sourcePage}`]);
  rows.push(['Submitted', formatTimestamp(now)]);

  const text = [
    `New website inquiry — ${route.category}`,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    'Message:',
    inquiry.message,
    '',
    'Reply directly to this email to respond to the visitor.',
  ].join('\n');

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:${BRAND.mist};font-family:Arial,Helvetica,sans-serif;color:${BRAND.graphite}">
<table role="presentation" width="100%" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:8px;border-collapse:collapse">
<tr><td style="background:${BRAND.graphite};color:${BRAND.mist};padding:20px 24px;border-radius:8px 8px 0 0;font-size:16px"><strong>New website inquiry</strong> — ${escapeHtml(route.category)}</td></tr>
<tr><td style="padding:16px 24px"><table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">
${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:${BRAND.carbon};vertical-align:top;white-space:nowrap"><strong>${escapeHtml(k)}</strong></td><td style="padding:6px 0;vertical-align:top">${escapeHtml(v)}</td></tr>`).join('\n')}
</table>
<p style="margin:16px 0 6px;font-size:14px;color:${BRAND.carbon}"><strong>Message</strong></p>
<div style="white-space:pre-wrap;font-size:14px;line-height:1.6;background:${BRAND.mist};padding:12px 14px;border-radius:6px">${escapeHtml(inquiry.message)}</div>
<p style="margin:16px 0 0;font-size:12px;color:${BRAND.carbon}">Reply directly to this email to respond to the visitor.</p>
</td></tr></table></body></html>`;

  return { subject: route.subject, text, html };
}

/** Acknowledgment sent to the visitor. Contains no visitor-supplied text other than a first name. */
export function acknowledgment(firstName: string, siteUrl: string): EmailContent {
  // Keep the greeting short and plain so the template can't carry arbitrary content.
  const safeName = firstName.replace(/[^\p{L}\p{M}' .-]/gu, '').slice(0, 40).trim();
  const greeting = safeName ? `Hello ${safeName},` : 'Hello,';
  const paragraphs = [
    'Thank you for reaching out to Amplify Intelligence.',
    'We appreciate your interest and look forward to learning more about your goals, challenges and opportunities.',
    'Your inquiry has been received and directed to the appropriate service area. We will be in touch as soon as possible.',
    'We believe every meaningful transformation begins with a conversation, and we look forward to ours.',
  ];
  const text = [
    greeting,
    '',
    ...paragraphs.flatMap((p) => [p, '']),
    'Warm regards,',
    '',
    'Amplify Intelligence',
    '',
    'Advise. Transform. Empower.',
    '',
    'Intelligence that moves you forward.',
    '',
    'https://amplify-with-us.com',
  ].join('\n');

  const logo = `${siteUrl}/brand/ribbon-a-momentum-green.png`;
  const html = `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:24px;background:${BRAND.mist};font-family:Arial,Helvetica,sans-serif;color:${BRAND.graphite}">
<table role="presentation" width="100%" style="max-width:600px;margin:0 auto;border-collapse:collapse">
<tr><td style="background:${BRAND.graphite};padding:24px 28px;border-radius:8px 8px 0 0">
<img src="${logo}" width="56" height="42" alt="Amplify Intelligence Ribbon A logo" style="display:inline-block;vertical-align:middle;border:0">
<span style="display:inline-block;vertical-align:middle;margin-left:12px;color:${BRAND.mist};font-size:18px;font-weight:bold">Amplify Intelligence</span>
</td></tr>
<tr><td style="background:#ffffff;padding:28px;font-size:15px;line-height:1.65">
<p style="margin:0 0 16px">${escapeHtml(greeting)}</p>
${paragraphs.map((p) => `<p style="margin:0 0 16px">${escapeHtml(p)}</p>`).join('\n')}
<p style="margin:24px 0 4px">Warm regards,</p>
<p style="margin:0"><strong>Amplify Intelligence</strong></p>
</td></tr>
<tr><td style="background:${BRAND.carbon};color:${BRAND.mist};padding:20px 28px;border-radius:0 0 8px 8px;font-size:14px;line-height:1.6">
<strong style="color:${BRAND.green}">Advise. Transform. Empower.</strong><br>
Intelligence that moves you forward.<br>
<a href="https://amplify-with-us.com" style="color:${BRAND.mist}">amplify-with-us.com</a>
</td></tr></table></body></html>`;

  return { subject: 'Thank you for connecting with Amplify Intelligence', text, html };
}
