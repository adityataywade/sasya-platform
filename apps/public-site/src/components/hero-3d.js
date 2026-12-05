import { renderButton, renderEyebrow } from './ui.js';

/**
 * Renders the Home page cinematic 3D hero markup.
 */
export function renderCinematicHero() {
  return `
    <section class="hero-cinematic" id="hero-cinematic" aria-label="Sasya Innovations SCR Alpha A1 3D Hero">
      <div class="hero-3d-stage" id="hero-3d-stage">
        <div class="hero-loader" id="hero-3d-loader" role="status" aria-live="polite">
          <span class="hero-loader-dot" aria-hidden="true"></span>
          <span class="tech-label">Loading 3D Concept Stage</span>
        </div>
        <div class="hero-fallback" id="hero-3d-fallback" hidden aria-hidden="true">
          <svg viewBox="0 0 640 380" fill="none" xmlns="http://www.w3.org/2000/svg" class="hero-fallback-svg">
            <rect x="40" y="130" width="560" height="170" rx="8" fill="#17304A" stroke="#2D4966" stroke-width="2"/>
            <line x1="150" y1="130" x2="150" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <line x1="260" y1="130" x2="260" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <line x1="370" y1="130" x2="370" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <line x1="480" y1="130" x2="480" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <rect x="295" y="116" width="68" height="198" rx="6" fill="#101F30" stroke="#4CA83D" stroke-width="2"/>
            <rect x="307" y="156" width="44" height="62" rx="4" fill="#243D58" stroke="#A7D88E" stroke-width="1.5"/>
            <circle cx="329" cy="122" r="8" fill="#4CA83D"/>
            <circle cx="329" cy="308" r="8" fill="#4CA83D"/>
          </svg>
        </div>
      </div>

      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="container hero-cinematic-content">
        <div class="hero-cinematic-copy" id="hero-cinematic-copy">
          <div class="hero-innovation-row" data-hero-anim>
            ${renderEyebrow('Sasya Innovations · Solar Robotics R&D', { dark: true })}
          </div>
          <h1 class="display-hero hero-cinematic-title" data-hero-anim>
            Engineering a Cleaner Energy Future.
          </h1>
          <p class="hero-cinematic-lead" data-hero-anim>
            We are developing intelligent robotics and connected systems to advance solar energy care.
          </p>
          <div class="actions hero-cinematic-actions" data-hero-anim>
            ${renderButton({
              label: 'Explore SCR Alpha A1',
              href: '#/products',
              variant: 'primary',
              size: 'lg',
              arrow: '↗',
            })}
            ${renderButton({
              label: 'Discover Sasya',
              href: '#/about',
              variant: 'on-dark',
              size: 'lg',
            })}
          </div>
          <p class="hero-concept-note" data-hero-anim>
            <span class="hero-concept-dot" aria-hidden="true"></span>
            SCR Alpha A1 · Interactive 3D Concept Model (Hardware under R&amp;D validation)
          </p>
        </div>
      </div>
    </section>
  `;
}

/**
 * Lazy-loads the Three.js scene when the hero enters the viewport, runs GSAP entrance
 * choreography, and returns a deterministic cleanup handle for route changes.
 */
export function mountCinematicHero() {
  const heroEl = document.getElementById('hero-cinematic');
  const stageEl = document.getElementById('hero-3d-stage');
  const loaderEl = document.getElementById('hero-3d-loader');
  const fallbackEl = document.getElementById('hero-3d-fallback');
  if (!heroEl || !stageEl) return () => {};

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let sceneHandle = null;
  let disposed = false;
  let hasStartedLoading = false;

  // CSS-driven staggered entrance (no JS animation library needed for hero copy)
  heroEl.querySelectorAll('[data-hero-anim]').forEach((el, index) => {
    el.style.setProperty('--hero-delay', `${index * 70}ms`);
  });
  if (reducedMotion) {
    heroEl.classList.add('is-hero-ready');
  } else {
    requestAnimationFrame(() => heroEl.classList.add('is-hero-ready'));
  }

  const activate3D = async () => {
    if (hasStartedLoading || disposed) return;
    hasStartedLoading = true;

    try {
      const { mountHero3D } = await import('../three/hero-scene.js');
      if (disposed) return;

      sceneHandle = await mountHero3D(stageEl, {
        reducedMotion,
        onReady: () => {
          if (loaderEl) {
            loaderEl.classList.add('is-hidden');
            setTimeout(() => {
              if (loaderEl && !disposed) loaderEl.hidden = true;
            }, 320);
          }
        },
        onError: () => {
          if (loaderEl) loaderEl.hidden = true;
          if (fallbackEl) fallbackEl.hidden = false;
        },
      });
    } catch {
      if (loaderEl) loaderEl.hidden = true;
      if (fallbackEl) fallbackEl.hidden = false;
    }
  };

  // Lazy-load trigger via IntersectionObserver so 3D bundle never loads off-screen
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        activate3D();
      }
    },
    { rootMargin: '120px' }
  );
  observer.observe(heroEl);

  return () => {
    disposed = true;
    observer.disconnect();
    sceneHandle?.destroy();
  };
}

