/** Site-wide enhancements: reveal-on-scroll, current year, analytics hooks. */
import { initAnalytics } from './analytics';

document.documentElement.classList.add('js');

const yearEl = document.querySelectorAll<HTMLElement>('[data-year]');
yearEl.forEach((el) => (el.textContent = String(new Date().getFullYear())));

const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal]');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

initAnalytics();
