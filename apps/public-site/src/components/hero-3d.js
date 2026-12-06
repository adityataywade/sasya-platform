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
          <span class="tech-label">Initializing 3D Solar Stage</span>
        </div>
        <div class="hero-fallback" id="hero-3d-fallback" hidden aria-hidden="true">
          <svg viewBox="0 0 640 380" fill="none" xmlns="http://www.w3.org/2000/svg" class="hero-fallback-svg">
            <rect x="40" y="130" width="560" height="170" rx="4" fill="#17304A" stroke="#2D4966" stroke-width="2"/>
            <line x1="150" y1="130" x2="150" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <line x1="260" y1="130" x2="260" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <line x1="370" y1="130" x2="370" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <line x1="480" y1="130" x2="480" y2="300" stroke="#2D4966" stroke-width="1.5"/>
            <rect x="295" y="116" width="68" height="198" rx="4" fill="#101F30" stroke="#4CA83D" stroke-width="2"/>
            <rect x="307" y="156" width="44" height="62" rx="2" fill="#243D58" stroke="#A7D88E" stroke-width="1.5"/>
            <circle cx="329" cy="122" r="8" fill="#4CA83D"/>
            <circle cx="329" cy="308" r="8" fill="#4CA83D"/>
          </svg>
        </div>
      </div>

      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="container hero-cinematic-content">
        <div class="hero-cinematic-copy" id="hero-cinematic-copy">
          <div class="hero-innovation-row" data-hero-anim>
            ${renderEyebrow('Sasya Innovations · Autonomous Solar Robotics', { dark: true })}
          </div>
          <h1 class="display-hero hero-cinematic-title" data-hero-anim>
            Waterless robotics for cleaner solar arrays.
          </h1>
          <p class="hero-cinematic-lead" data-hero-anim>
            We engineer SCR Alpha A1—an autonomous dry-sweep cleaning robot and connected telemetry platform built to keep photovoltaic installations productive without wash water.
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
            SCR Alpha A1 · Interactive 3D Concept Model (Prototype SCR-001 under R&amp;D validation)
          </p>
        </div>
      </div>

      <div class="hero-hud-bar">
        <div class="container hero-hud-inner">
          <dl class="hero-hud-specs">
            <div class="hero-hud-item">
              <dt>CHASSIS</dt>
              <dd>6063 Extruded Aluminum</dd>
            </div>
            <div class="hero-hud-item">
              <dt>SWEEP</dt>
              <dd>Waterless Helical Microfiber</dd>
            </div>
            <div class="hero-hud-item">
              <dt>CONTROL</dt>
              <dd>ESP8266 → ESP32-S3</dd>
            </div>
            <div class="hero-hud-item">
              <dt>STAGE</dt>
              <dd>R&amp;D Validation</dd>
            </div>
          </dl>
          <a href="#home-problem-section" class="hero-scroll-cue" id="hero-scroll-cue">
            <span class="hero-scroll-line" aria-hidden="true"></span>
            <span>Scroll to inspect</span>
          </a>
        </div>
      </div>
    </section>
  `;
}

/**
 * Registers the Hero 3D scene into the shared Home WebGL manager, runs CSS staggered
 * entrance choreography, and returns a clean unmount handle.
 */
export function mountCinematicHero({ webglManager = null, webglManagerPromise = null } = {}) {
  const heroEl = document.getElementById('hero-cinematic');
  const stageEl = document.getElementById('hero-3d-stage');
  const loaderEl = document.getElementById('hero-3d-loader');
  const fallbackEl = document.getElementById('hero-3d-fallback');
  const scrollCue = document.getElementById('hero-scroll-cue');
  if (!heroEl || !stageEl) return () => {};

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const abortController = new AbortController();
  let unregisterView = null;
  let loaderTimer = null;
  let watchdogTimer = null;
  let disposed = false;

  heroEl.querySelectorAll('[data-hero-anim]').forEach((el, index) => {
    el.style.setProperty('--hero-delay', `${index * 70}ms`);
  });
  heroEl.classList.add('is-hero-ready');

  scrollCue?.addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      document.getElementById('home-problem-section')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    { signal: abortController.signal }
  );

  const hideLoader = (immediate = false) => {
    if (!loaderEl) return;
    loaderEl.classList.add('is-hidden');
    if (immediate) {
      loaderEl.hidden = true;
      return;
    }
    clearTimeout(loaderTimer);
    loaderTimer = setTimeout(() => {
      if (loaderEl && !disposed) loaderEl.hidden = true;
    }, 320);
  };

  const showFallback = () => {
    if (disposed) return;
    clearTimeout(watchdogTimer);
    heroEl.classList.remove('is-webgl-ready');
    heroEl.classList.add('is-webgl-fallback');
    hideLoader(true);
    if (fallbackEl) {
      fallbackEl.hidden = false;
      fallbackEl.removeAttribute('aria-hidden');
    }
  };

  watchdogTimer = setTimeout(() => {
    if (!disposed && !unregisterView) {
      showFallback();
    }
  }, 6000);

  (async () => {
    let resolvedManager = webglManager;
    if (!resolvedManager && webglManagerPromise) {
      try {
        resolvedManager = await webglManagerPromise;
      } catch {
        resolvedManager = null;
      }
    }

    if (disposed) return;
    if (!resolvedManager) {
      showFallback();
      return;
    }

    try {
      const { createHeroSceneSetup } = await import('../three/hero-scene.js');
      if (disposed) return;

      const heroSetup = createHeroSceneSetup(stageEl, {
        sharedEnv: resolvedManager.sharedEnv,
        reducedMotion,
      });
      unregisterView = resolvedManager.registerView('hero', heroSetup);
      resolvedManager.requestRender();

      clearTimeout(watchdogTimer);
      heroEl.classList.remove('is-webgl-fallback');
      heroEl.classList.add('is-webgl-ready');
      if (fallbackEl) fallbackEl.hidden = true;
      hideLoader(false);
    } catch {
      showFallback();
    }
  })();

  return () => {
    disposed = true;
    abortController.abort();
    clearTimeout(loaderTimer);
    clearTimeout(watchdogTimer);
    unregisterView?.();
    unregisterView = null;
  };
}
