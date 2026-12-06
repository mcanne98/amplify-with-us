/**
 * Analytics hooks — provider-agnostic and OFF by default.
 *
 * Elements with `data-track="<event>"` (and optional `data-track-label`) dispatch an
 * `amplify:track` CustomEvent on click. Contact forms dispatch `<formId>_inquiry_submitted`
 * on confirmed success. Event details never include names, emails or message content.
 *
 * To enable a provider later, add a listener (see docs/CONTENT_GUIDE.md#analytics), update
 * the Content-Security-Policy in worker/index.ts and the Privacy Policy, and obtain any
 * consent required.
 */
export interface TrackDetail {
  event: string;
  label?: string;
  path: string;
}

export function track(event: string, label?: string): void {
  const detail: TrackDetail = { event, label, path: location.pathname };
  window.dispatchEvent(new CustomEvent<TrackDetail>('amplify:track', { detail }));
}

export function initAnalytics(): void {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-track]');
    if (el?.dataset.track) track(el.dataset.track, el.dataset.trackLabel);
  });
}
