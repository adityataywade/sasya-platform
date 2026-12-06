import {
  CONTACT_EMAIL,
  SCR_ALPHA_SUMMARY,
} from '../data/site-config.js';
import {
  PROBLEM_LEDGER,
  WORKFLOW_STEPS,
  VALIDATED_ITEMS,
  PLANNED_ITEMS,
  TECH_STACK_LAYERS,
  PHILOSOPHY_PILLARS,
} from '../data/home-content.js';
import { PRODUCT_VIEWER_PARTS } from '../data/product-scr-alpha.js';
import {
  renderEyebrow,
  renderButton,
  renderSectionHeading,
  renderStatusLabel,
  cleanupVideoElement,
  escapeHtml,
} from '../components/ui.js';
import { renderCinematicHero, mountCinematicHero } from '../components/hero-3d.js';
import { initHomeScrollAnimations } from '../animations/home-scroll.js';

function renderBeforeAfterPvSvg(mode = 'soiled') {
  const isSoiled = mode === 'soiled';
  const cellFill = isSoiled ? '#1D3349' : '#0F2E49';
  const glassTint = isSoiled ? 'rgba(194, 171, 130, 0.34)' : 'rgba(76, 168, 61, 0.06)';
  return `
    <svg viewBox="0 0 600 340" fill="none" xmlns="http://www.w3.org/2000/svg" class="pv-compare-svg" aria-hidden="true">
      <rect width="600" height="340" fill="#0A1522"/>
      <!-- Aluminum Perimeter Frame -->
      <rect x="24" y="24" width="552" height="292" rx="4" fill="${cellFill}" stroke="#9FB0C1" stroke-width="4"/>
      <!-- Solar Cell Grid (6x4) -->
      ${[0, 1, 2, 3, 4, 5]
        .map((c) =>
          [0, 1, 2, 3]
            .map((r) => {
              const x = 36 + c * 88;
              const y = 36 + r * 68;
              return `
                <rect x="${x}" y="${y}" width="82" height="62" rx="2" fill="${isSoiled ? '#1A344D' : '#123A5C'}" stroke="${isSoiled ? 'rgba(165,186,204,0.22)' : 'rgba(167,216,142,0.34)'}" stroke-width="1"/>
                <line x1="${x + 27}" y1="${y}" x2="${x + 27}" y2="${y + 62}" stroke="rgba(190,220,240,0.18)" stroke-width="1"/>
                <line x1="${x + 55}" y1="${y}" x2="${x + 55}" y2="${y + 62}" stroke="rgba(190,220,240,0.18)" stroke-width="1"/>
              `;
            })
            .join('')
        )
        .join('')}
      <rect x="28" y="28" width="544" height="284" fill="${glassTint}"/>
      ${
        isSoiled
          ? `<g fill="rgba(216, 192, 148, 0.28)">
              <circle cx="96" cy="84" r="24"/>
              <circle cx="218" cy="146" r="34"/>
              <circle cx="384" cy="96" r="28"/>
              <circle cx="472" cy="212" r="42"/>
              <circle cx="164" cy="248" r="30"/>
              <circle cx="310" cy="236" r="26"/>
            </g>`
          : `<path d="M40 50L560 50" stroke="rgba(167,216,142,0.25)" stroke-width="1"/>
             <path d="M40 290L560 290" stroke="rgba(167,216,142,0.25)" stroke-width="1"/>`
      }
    </svg>
  `;
}

export function renderHomePage() {
  const defaultPart = PRODUCT_VIEWER_PARTS[0];

  return `
    <div class="home-webgl-host" id="home-webgl-host" aria-hidden="true"></div>

    <!-- CHAPTER 1: CINEMATIC 3D HERO -->
    ${renderCinematicHero()}

    <div id="home-sections-root">
      <!-- CHAPTER 2: THE SOILING PROBLEM & BEFORE/AFTER DRY-SWEEP COMPARISON -->
      <section class="section section--cream" id="home-problem-section" aria-labelledby="home-problem-heading" data-reveal-group>
        <div class="container problem-split-layout">
          <div class="problem-visual-col" data-reveal>
            ${renderEyebrow('01 / The Solar Maintenance Problem')}
            <h2 class="heading-section" id="home-problem-heading" style="margin-top: var(--space-3);">
              Dust degrades output. Water and crews don&rsquo;t scale.
            </h2>

            <div class="pv-compare-card" style="--wipe: 52%;">
              <div class="pv-compare-bar">
                <span class="tech-label" style="color: var(--color-soft-green);">Conceptual Surface Comparison</span>
                <span class="tech-label" id="pv-compare-readout" style="color: var(--ink-on-dark-muted);">52% Swept</span>
              </div>
              <div class="pv-compare-stage" id="pv-compare-stage">
                <div class="pv-compare-layer pv-compare-layer--soiled">
                  ${renderBeforeAfterPvSvg('soiled')}
                  <span class="pv-compare-tag pv-compare-tag--right">SOILED PV FILM</span>
                </div>
                <div class="pv-compare-layer pv-compare-layer--clean">
                  ${renderBeforeAfterPvSvg('clean')}
                  <span class="pv-compare-tag pv-compare-tag--left">DRY-SWEPT ARRAY</span>
                </div>
                <div class="pv-compare-divider" aria-hidden="true">
                  <span class="pv-compare-knob">↔</span>
                </div>
                <input
                  type="range"
                  id="pv-compare-slider"
                  class="pv-compare-range"
                  min="10"
                  max="90"
                  value="52"
                  aria-label="Compare soiled photovoltaic panel against dry-swept surface"
                />
              </div>
            </div>
          </div>

          <div class="problem-ledger" data-reveal>
            ${PROBLEM_LEDGER.map(
              (row) => `
              <article class="problem-ledger-row">
                <span class="problem-ledger-code">${escapeHtml(row.code)}</span>
                <h3>${escapeHtml(row.title)}</h3>
                <p>${escapeHtml(row.detail)}</p>
              </article>`
            ).join('')}
            <div class="problem-ledger-foot">
              <p class="text-muted">
                Sasya Innovations unites mechanical robotics, embedded electronics, and connected telemetry to keep distributed arrays inspectable and productive.
              </p>
              ${renderButton({
                label: 'Read engineering philosophy',
                href: '#/about',
                variant: 'outline',
                size: 'sm',
                arrow: '→',
              })}
            </div>
          </div>
        </div>
      </section>

      <!-- CHAPTER 3: INTERACTIVE SCR ALPHA A1 HARDWARE CONSOLE (SHARED WEBGL CONTEXT) -->
      <section class="section section--navy-cutout" id="home-showcase-section" aria-labelledby="home-product-heading">
        <div class="container showcase-shell-wrap">
          <div class="showcase-header-bar">
            <div>
              <div class="showcase-eyebrow-row">
                ${renderEyebrow('02 / Flagship Platform', { dark: true })}
                ${renderStatusLabel(SCR_ALPHA_SUMMARY.statusKey, 'R&D Validation · SCR-001', { dark: true })}
              </div>
              <h2 class="heading-section" id="home-product-heading" style="color: var(--color-white); margin-top: var(--space-3);">
                SCR Alpha A1 Architecture
              </h2>
            </div>

            <div class="showcase-mode-controls">
              <div class="product-stage-tabs" role="tablist" aria-label="Product visual mode">
                <button
                  type="button"
                  class="stage-tab-btn is-active"
                  role="tab"
                  aria-selected="true"
                  data-stage-tab="3d"
                >
                  Interactive 3D
                </button>
                <button
                  type="button"
                  class="stage-tab-btn"
                  role="tab"
                  aria-selected="false"
                  data-stage-tab="video"
                >
                  Prototype Clip
                </button>
              </div>
              <button
                type="button"
                class="stage-tab-btn"
                id="home-showcase-explode"
                aria-pressed="false"
              >
                Explode Assembly
              </button>
            </div>
          </div>

          <div class="showcase-console-grid">
            <div class="showcase-viewport-wrap">
              <div class="showcase-stage-viewport" id="home-showcase-stage">
                <div class="showcase-stage-hint tech-label" id="showcase-drag-hint">
                  Drag to orbit · Select subsystem →
                </div>
                <div class="showcase-fallback" id="home-showcase-fallback" hidden>
                  ${renderBeforeAfterPvSvg('clean')}
                  <span class="tech-label">Interactive 3D unavailable — switch to Prototype Clip or visit Products</span>
                </div>
              </div>

              <div class="showcase-video-panel" id="stage-panel-video" hidden>
                <video
                  id="home-prototype-video"
                  class="product-stage-video"
                  controls
                  muted
                  loop
                  playsinline
                  preload="none"
                  aria-label="SCR Alpha A1 early field prototype demonstration video"
                >
                  <source src="./assets/slider video.mp4" type="video/mp4" />
                  Your browser does not support HTML5 video playback.
                </video>
              </div>
            </div>

            <aside class="showcase-controls-rail" aria-label="SCR Alpha A1 subsystems">
              <div class="showcase-part-tabs" role="tablist" aria-label="Select subsystem">
                ${PRODUCT_VIEWER_PARTS.map(
                  (part, idx) => `
                  <button
                    type="button"
                    class="showcase-part-btn ${idx === 0 ? 'is-active' : ''}"
                    role="tab"
                    aria-selected="${idx === 0 ? 'true' : 'false'}"
                    data-showcase-part="${escapeHtml(part.id)}"
                  >
                    <span class="showcase-part-index">0${idx + 1}</span>
                    <span>${escapeHtml(part.label)}</span>
                  </button>`
                ).join('')}
              </div>

              <div class="showcase-part-readout" aria-live="polite">
                <span class="tech-label" id="home-part-badge" style="color: var(--color-soft-green);">
                  ${escapeHtml(defaultPart.badge)}
                </span>
                <h3 id="home-part-title">${escapeHtml(defaultPart.title)}</h3>
                <p id="home-part-desc">${escapeHtml(defaultPart.description)}</p>
              </div>

              <dl class="showcase-spec-strip">
                ${SCR_ALPHA_SUMMARY.highlights
                  .map(
                    (item) => `
                    <div>
                      <dt>${escapeHtml(item.label)}</dt>
                      <dd>${escapeHtml(item.value)}</dd>
                    </div>`
                  )
                  .join('')}
              </dl>

              <div class="actions" style="margin-top: var(--space-2);">
                ${renderButton({
                  label: 'Full 3D Inspector',
                  href: '#/products',
                  variant: 'primary',
                  arrow: '↗',
                })}
                ${renderButton({
                  label: 'Site Planner',
                  href: '#/products?section=product-enquiry',
                  variant: 'on-dark',
                })}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <!-- CHAPTER 4: HOW THE DRY-SWEEP CYCLE WORKS & ENGINEERING HONESTY -->
      <section class="section section--white" id="home-cycle-section" aria-labelledby="home-workflow-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '03 / Operating Sequence',
              title: 'How the dry-sweep cycle works.',
              intro:
                'Every stage explicitly separates physical SCR-001 prototype behavior from active R&D integration.',
            })}
          </div>

          <div class="cycle-rail-wrap">
            <div class="cycle-rail-track" aria-hidden="true">
              <div class="cycle-rail-progress" id="cycle-progress-line"></div>
            </div>

            <div class="workflow-timeline">
              ${WORKFLOW_STEPS.map(
                (item) => `
                <article class="workflow-step" data-reveal>
                  <div class="workflow-step-top">
                    <span class="workflow-num">${escapeHtml(item.step)}</span>
                    ${renderStatusLabel(
                      item.status.includes('Tested') || item.status.includes('Validated') ? 'online' : 'pending',
                      item.status
                    )}
                  </div>
                  <h3>${escapeHtml(item.phase)}</h3>
                  <p>${escapeHtml(item.detail)}</p>
                </article>`
              ).join('')}
            </div>
          </div>

          <div class="maturity-comparison" data-reveal>
            <div class="maturity-panel maturity-panel--validated">
              ${renderEyebrow('Proven in Prototype & Platform Builds')}
              <h3>Observable Today</h3>
              <ul class="maturity-list">
                ${VALIDATED_ITEMS.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
              </ul>
            </div>
            <div class="maturity-panel maturity-panel--planned">
              ${renderEyebrow('Active R&D Milestones')}
              <h3>Under Engineering Development</h3>
              <ul class="maturity-list">
                ${PLANNED_ITEMS.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- CHAPTER 5: FULL-STACK TECHNOLOGY & COMPANY PHILOSOPHY -->
      <section class="section section--navy" id="home-tech-section" aria-labelledby="home-philosophy-heading" data-reveal-group>
        <div class="container tech-philosophy-grid">
          <div class="philosophy-col" data-reveal>
            <div class="proof-number">01</div>
            ${renderEyebrow('04 / Philosophy & Stack', { dark: true })}
            <h2 class="heading-section" id="home-philosophy-heading" style="color: var(--color-white); margin-top: var(--space-3);">
              Build carefully. Test relentlessly. Share honestly.
            </h2>
            <p class="text-lead" style="margin-top: var(--space-4);">
              Solar robotics earns long-term trust when mechanical simplicity, embedded safety, and cloud telemetry are engineered together without exaggerated claims.
            </p>

            <div class="philosophy-compact-list">
              ${PHILOSOPHY_PILLARS.map(
                (pillar) => `
                <div class="philosophy-compact-item">
                  <span>${escapeHtml(pillar.number)}</span>
                  <div>
                    <strong>${escapeHtml(pillar.title)}</strong>
                    <p>${escapeHtml(pillar.body)}</p>
                  </div>
                </div>`
              ).join('')}
            </div>

            <div class="actions">
              ${renderButton({
                label: 'Explore R&D Lab',
                href: '#/rnd',
                variant: 'primary',
                arrow: '↗',
              })}
              ${renderButton({
                label: 'About Sasya',
                href: '#/about',
                variant: 'on-dark',
              })}
            </div>
          </div>

          <div class="tech-stack-blueprint" aria-label="Four-layer Sasya engineering architecture">
            ${TECH_STACK_LAYERS.map(
              (item) => `
              <article class="stack-layer-row">
                <div class="stack-layer-head">
                  <span class="rnd-track-meta">${escapeHtml(item.layer)}</span>
                  ${renderStatusLabel(item.statusKey, item.status, { dark: true })}
                </div>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.detail)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- CHAPTER 6: COLLABORATION & NEXT STEP CTA -->
      <section class="section section--cream" id="home-cta-section" aria-labelledby="home-cta-heading" data-reveal-single>
        <div class="container">
          <div class="final-cta-box">
            <div class="final-cta-copy">
              ${renderEyebrow('05 / Connect & Collaborate')}
              <h2 class="heading-section" id="home-cta-heading">
                Explore SCR Alpha A1 or start an engineering conversation.
              </h2>
              <p>
                Whether you operate solar arrays, develop clean-energy infrastructure, or want to collaborate on robotics and telemetry R&amp;D, connect directly with our engineering team.
              </p>
            </div>
            <div class="final-cta-actions">
              <div class="final-cta-buttons">
                ${renderButton({
                  label: 'Inspect SCR Alpha A1',
                  href: '#/products',
                  variant: 'primary',
                  size: 'lg',
                  arrow: '↗',
                })}
                ${renderButton({
                  label: 'Contact Sasya',
                  href: '#/contact',
                  variant: 'secondary',
                  size: 'lg',
                })}
              </div>
              <span class="final-cta-email">
                Direct email: <a href="mailto:${escapeHtml(CONTACT_EMAIL)}">${escapeHtml(CONTACT_EMAIL)}</a>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

/**
 * Mounts Home page interactive systems:
 * - Single shared WebGL manager hosting both 'hero' and 'showcase' views
 * - Interactive Soiled vs. Dry-Swept comparison slider
 * - Subsystem camera focus, Explode Assembly toggle, and Prototype Video toggle
 * - GSAP + ScrollTrigger desktop storytelling
 */
export function mountHomePage() {
  const canvasHost = document.getElementById('home-webgl-host');
  const sectionsRoot = document.getElementById('home-sections-root');
  const showcaseSection = document.getElementById('home-showcase-section');
  const showcaseStage = document.getElementById('home-showcase-stage');
  const showcaseFallback = document.getElementById('home-showcase-fallback');
  const scrollCleanup = initHomeScrollAnimations(sectionsRoot);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const pageController = new AbortController();
  const { signal } = pageController;

  // Before / After PV Comparison Slider (Chapter 2)
  const compareCard = document.querySelector('.pv-compare-card');
  const compareSlider = document.getElementById('pv-compare-slider');
  const compareReadout = document.getElementById('pv-compare-readout');
  compareSlider?.addEventListener(
    'input',
    () => {
      const pct = Number(compareSlider.value);
      compareCard?.style.setProperty('--wipe', `${pct}%`);
      if (compareReadout) compareReadout.textContent = `${pct}% Swept`;
    },
    { signal }
  );

  let webglManager = null;
  let showcaseHandle = null;
  let unregisterShowcase = null;
  let disposed = false;

  const showShowcaseFallback = () => {
    showcaseSection?.classList.remove('is-webgl-ready');
    if (showcaseFallback) showcaseFallback.hidden = false;
  };

  const webglManagerPromise = (async () => {
    try {
      const { createHomeWebGLManager } = await import('../three/home-webgl-manager.js');
      if (disposed || !canvasHost) return null;

      webglManager = createHomeWebGLManager(canvasHost, {
        reducedMotion,
        onError: () => {
          const heroEl = document.getElementById('hero-cinematic');
          heroEl?.classList.remove('is-webgl-ready');
          heroEl?.classList.add('is-webgl-fallback');
          const loaderEl = document.getElementById('hero-3d-loader');
          if (loaderEl) loaderEl.hidden = true;
          document.getElementById('hero-3d-fallback')?.removeAttribute('hidden');
          showShowcaseFallback();
        },
      });
      if (disposed) {
        webglManager?.destroy();
        webglManager = null;
      }
      return webglManager;
    } catch {
      showShowcaseFallback();
      return null;
    }
  })();

  const heroCleanup = mountCinematicHero({ webglManagerPromise });

  // Mount second 3D view ('showcase') lazily into the same WebGL manager
  (async () => {
    const manager = await webglManagerPromise;
    if (disposed || !manager || !showcaseStage) {
      if (!disposed) showShowcaseFallback();
      return;
    }
    try {
      const { createHomeShowcaseSceneSetup } = await import('../three/home-showcase-scene.js');
      if (disposed) return;
      showcaseHandle = createHomeShowcaseSceneSetup(showcaseStage, {
        sharedEnv: manager.sharedEnv,
        reducedMotion,
      });
      unregisterShowcase = manager.registerView('showcase', showcaseHandle);
      showcaseSection?.classList.add('is-webgl-ready');
      if (showcaseFallback) showcaseFallback.hidden = true;
      manager.requestRender();
    } catch {
      showShowcaseFallback();
    }
  })();

  // Interactive 3D <-> Prototype Video Mode + Explode + Subsystem Focus (Chapter 3)
  const stageTabs = document.querySelectorAll('[data-stage-tab]');
  const videoPanel = document.getElementById('stage-panel-video');
  const videoEl = document.getElementById('home-prototype-video');
  const explodeBtn = document.getElementById('home-showcase-explode');
  const partBtns = document.querySelectorAll('[data-showcase-part]');
  const partBadge = document.getElementById('home-part-badge');
  const partTitle = document.getElementById('home-part-title');
  const partDesc = document.getElementById('home-part-desc');
  let isExploded = false;

  stageTabs.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const showVideo = btn.getAttribute('data-stage-tab') === 'video';
        stageTabs.forEach((tab) => {
          const active = tab === btn;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', String(active));
        });

        showcaseSection?.classList.toggle('is-video-active', showVideo);
        if (videoPanel) videoPanel.hidden = !showVideo;
        if (explodeBtn) explodeBtn.disabled = showVideo;

        if (videoEl) {
          if (showVideo) videoEl.play().catch(() => {});
          else videoEl.pause();
        }
      },
      { signal }
    );
  });

  explodeBtn?.addEventListener(
    'click',
    () => {
      isExploded = !isExploded;
      explodeBtn.setAttribute('aria-pressed', String(isExploded));
      explodeBtn.classList.toggle('is-active', isExploded);
      explodeBtn.textContent = isExploded ? 'Assemble View' : 'Explode Assembly';
      showcaseHandle?.setExploded(isExploded);
      webglManager?.requestRender();
    },
    { signal }
  );

  partBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const partId = btn.getAttribute('data-showcase-part');
        const part = PRODUCT_VIEWER_PARTS.find((p) => p.id === partId);
        if (!part) return;

        partBtns.forEach((item) => {
          const active = item === btn;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-selected', String(active));
        });

        if (partBadge) partBadge.textContent = part.badge;
        if (partTitle) partTitle.textContent = part.title;
        if (partDesc) partDesc.textContent = part.description;

        showcaseHandle?.setPartFocus(part);
        webglManager?.requestRender();
      },
      { signal }
    );
  });

  return () => {
    disposed = true;
    pageController.abort();
    cleanupVideoElement(videoEl);
    scrollCleanup();
    unregisterShowcase?.();
    heroCleanup();
    webglManager?.destroy();
  };
}
