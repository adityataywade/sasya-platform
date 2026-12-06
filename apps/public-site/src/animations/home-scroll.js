import { initScrollReveals } from './scroll-reveal.js';

/**
 * Orchestrates Home page scroll storytelling:
 * - Lightweight IntersectionObserver reveals across all devices
 * - Desktop GSAP + ScrollTrigger choreography for Hero HUD exit,
 *   Problem Ledger stagger, Cycle progress rail scrub, and Tech Stack entrance.
 */
export function initHomeScrollAnimations(rootEl) {
  if (!rootEl) return () => {};

  const cleanupReveals = initScrollReveals(rootEl);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const isDesktop = window.matchMedia?.('(min-width: 860px)').matches ?? false;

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

      gsapCtx = gsap.context(() => {
        // 1. Subtle Hero HUD fade & copy drift on scroll out
        const heroEl = document.getElementById('hero-cinematic');
        const heroCopy = document.getElementById('hero-cinematic-copy');
        if (heroEl && heroCopy) {
          gsap.to(heroCopy, {
            y: -28,
            opacity: 0.45,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.4,
            },
          });
        }

        // 2. Chapter 4 — Dry-Sweep Cycle horizontal progress rail draw
        const cycleTrack = rootEl.querySelector('#cycle-progress-line');
        const cycleSection = rootEl.querySelector('#home-cycle-section');
        if (cycleTrack && cycleSection) {
          gsap.fromTo(
            cycleTrack,
            { scaleX: 0.08 },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: cycleSection,
                start: 'top 72%',
                end: 'center 42%',
                scrub: 0.5,
              },
            }
          );
        }

        // 3. Chapter 5 — Full-Stack layer stagger
        const stackLayers = rootEl.querySelectorAll('.stack-layer-row');
        const stackWrap = rootEl.querySelector('.tech-stack-blueprint');
        if (stackLayers.length && stackWrap) {
          gsap.from(stackLayers, {
            x: 24,
            opacity: 0,
            duration: 0.55,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: stackWrap,
              start: 'top 80%',
              once: true,
            },
          });
        }
      }, rootEl);
      ScrollTrigger.refresh();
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
