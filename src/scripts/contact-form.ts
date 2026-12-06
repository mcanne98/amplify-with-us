/**
 * Progressive enhancement for contact forms: inline validation, accessible error
 * messaging, submission states and confirmed-success handling. The success state is
 * shown only when the server confirms the SMTP service accepted the inquiry.
 */
import { track } from './analytics';

type Messages = { success: string; error: string; rateLimited: string; rejected: string };
type ApiResponse = { ok: boolean; code: string; errors?: Record<string, string> };

declare global {
  interface Window {
    turnstile?: { reset: (el?: Element | string) => void };
  }
}

const EMAIL_RE = /^[^\s@"<>()[\]\\,;:]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

function fieldLabel(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const label = el.labels?.[0]?.textContent ?? el.name;
  return label.replace(/\*|\(optional.*?\)/g, '').trim();
}

function validateField(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const value = el.type === 'checkbox' ? '' : el.value.trim();
  const name = fieldLabel(el);
  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    return el.required && !el.checked ? 'Please acknowledge the Privacy Policy to continue.' : '';
  }
  if (el.required && !value) {
    return el instanceof HTMLSelectElement ? `Please select an option for “${name}”.` : `Please enter your ${name.toLowerCase()}.`;
  }
  if (!value) return '';
  if (el.type === 'email' && !EMAIL_RE.test(value)) return 'Please enter a valid email address, such as name@company.com.';
  const min = Number(el.getAttribute('minlength') || 0);
  if (min && value.length < min) return 'Please add a little more detail to your message.';
  const max = Number(el.getAttribute('maxlength') || 0);
  if (max && value.length > max) return `Please keep this under ${max} characters.`;
  if (el.type !== 'textarea' && el.tagName !== 'TEXTAREA' && /[\r\n]/.test(value)) return 'Please remove line breaks.';
  return '';
}

function init(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form || form.dataset.enhanced) return;
  form.dataset.enhanced = 'true';
  form.noValidate = true;

  const messages = JSON.parse(form.dataset.messages || '{}') as Messages;
  const fallback = form.dataset.fallbackEmail || '';
  const formId = form.dataset.formId || 'contact';
  const summary = form.querySelector<HTMLElement>('[data-error-summary]')!;
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]')!;
  const success = root.querySelector<HTMLElement>('[data-success]')!;
  const originalLabel = submitLabel.textContent || '';
  const controls = () =>
    Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input:not([type=hidden]):not([tabindex="-1"]), select, textarea')).filter(
      (el) => !el.closest('[hidden]') && !el.closest('.cf-turnstile'),
    );

  // Billing-only invoice field on the central contact form.
  const category = form.querySelector<HTMLSelectElement>('[data-category-select]');
  const billing = form.querySelector<HTMLElement>('[data-billing-only]');
  if (category && billing) {
    const sync = () => {
      billing.hidden = category.value !== 'billing';
    };
    category.addEventListener('change', sync);
    const preset = new URLSearchParams(location.search).get('topic');
    if (preset && Array.from(category.options).some((o) => o.value === preset)) category.value = preset;
    sync();
  }

  const setError = (name: string, message: string) => {
    const el = form.querySelector<HTMLElement>(`[name="${name}"]`);
    const out = form.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
    if (el) {
      if (message) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }
    if (out) out.textContent = message;
  };

  const showSummary = (html: string | null) => {
    if (!html) {
      summary.hidden = true;
      summary.innerHTML = '';
      return;
    }
    summary.innerHTML = html;
    summary.hidden = false;
    summary.focus();
  };

  const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const contactLine = fallback ? ` <a href="mailto:${escape(fallback)}">${escape(fallback)}</a>` : '';

  controls().forEach((el) => {
    const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur';
    el.addEventListener(evt, () => {
      if (el.getAttribute('aria-invalid') === 'true' || el.value) setError(el.name, validateField(el));
    });
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') setError(el.name, validateField(el));
    });
  });

  const setBusy = (busy: boolean) => {
    submit.disabled = busy;
    form.setAttribute('aria-busy', String(busy));
    submitLabel.textContent = busy ? 'Sending…' : originalLabel;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    status.removeAttribute('data-state');

    const errors: Array<{ el: HTMLElement; msg: string }> = [];
    for (const el of controls()) {
      const msg = validateField(el);
      setError(el.name, msg);
      if (msg) errors.push({ el, msg });
    }
    if (errors.length) {
      const items = errors.map((e) => `<li><a href="#${e.el.id}">${escape(e.msg)}</a></li>`).join('');
      showSummary(`<p><strong>Please correct ${errors.length === 1 ? 'the following field' : `the following ${errors.length} fields`}:</strong></p><ul>${items}</ul>`);
      return;
    }
    showSummary(null);

    const data: Record<string, string | boolean> = {};
    new FormData(form).forEach((v, k) => {
      if (typeof v === 'string') data[k] = v;
    });
    data.privacy = (form.querySelector<HTMLInputElement>('[name="privacy"]')?.checked ?? false) as boolean;

    setBusy(true);
    status.textContent = 'Sending your inquiry…';
    let result: ApiResponse | null = null;
    let httpStatus = 0;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(data),
        credentials: 'same-origin',
      });
      httpStatus = res.status;
      result = (await res.json().catch(() => null)) as ApiResponse | null;
    } catch {
      result = null;
    }
    setBusy(false);

    if (result?.ok && httpStatus === 200) {
      status.textContent = '';
      form.hidden = true;
      success.hidden = false;
      success.focus();
      track(`${formId}_inquiry_submitted`);
      return;
    }

    if (result?.code === 'validation' && result.errors) {
      const entries = Object.entries(result.errors);
      for (const [name, msg] of entries) setError(name, msg);
      const items = entries
        .map(([name, msg]) => {
          const el = form.querySelector<HTMLElement>(`[name="${name}"]`);
          return el ? `<li><a href="#${el.id}">${escape(msg)}</a></li>` : `<li>${escape(msg)}</li>`;
        })
        .join('');
      showSummary(`<p><strong>Please review the following:</strong></p><ul>${items}</ul>`);
      return;
    }

    const message = result?.code === 'rate_limited' ? messages.rateLimited : result?.code === 'rejected' ? messages.rejected : messages.error;
    showSummary(`<p>${escape(message)}${contactLine}</p>`);
    status.textContent = '';
    if (window.turnstile) window.turnstile.reset(form.querySelector('.cf-turnstile') ?? undefined);
  });
}

document.querySelectorAll<HTMLElement>('[data-contact-form-root]').forEach(init);
