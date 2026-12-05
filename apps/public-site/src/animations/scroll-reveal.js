/**
 * Lightweight CSS + IntersectionObserver section reveal controller.
 * Avoids heavy JS animation overhead where CSS transitions are sufficient,
 * honors prefers-reduced-motion, and disconnects cleanly on route change.
 */
export function initScrollReveals(rootEl) {
  if (!rootEl) return () => {};

  const targets = rootEl.querySelectorAll('[data-reveal], [data-reveal-single]');
  if (!targets.length) return () => {};

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  if (reducedMotion || typeof IntersectionObserver === 'undefined') {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return () => {};
  }

  document.documentElement.classList.add('has-reveal-observer');

  // Assign subtle stagger index within each reveal group
  rootEl.querySelectorAll('[data-reveal-group]').forEach((group) => {
    group.querySelectorAll('[data-reveal]').forEach((item, index) => {
      item.style.setProperty('--reveal-delay', `${Math.min(index, 5) * 55}ms`);
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
  );

  targets.forEach((el) => observer.observe(el));

  return () => observer.disconnect();
}
