import { initScrollReveals } from './scroll-reveal.js';

/**
 * Combines lightweight CSS IntersectionObserver reveals with optional dynamic
 * GSAP ScrollTrigger controlled parallax for the Home product showcase stage.
 */
export function initHomeScrollAnimations(rootEl) {
  if (!rootEl) return () => {};

  const cleanupReveals = initScrollReveals(rootEl);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const isDesktop = window.matchMedia?.('(min-width: 960px)').matches ?? false;

  if (reducedMotion || !isDesktop) {
    return cleanupReveals;
  }

  let disposed = false;
  let gsapCtx = null;

  (async () => {
    try {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed) return;

      gsap.registerPlugin(ScrollTrigger);
      const stageEl = rootEl.querySelector('.product-stage');
      if (!stageEl) return;

      gsapCtx = gsap.context(() => {
        gsap.fromTo(
          stageEl,
          { y: 18 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: stageEl,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      }, rootEl);
    } catch {
      // Non-critical progressive enhancement
    }
  })();

  return () => {
    disposed = true;
    gsapCtx?.revert();
    cleanupReveals();
  };
}
