import { CONTACT_EMAIL, SCR_ALPHA_SUMMARY } from '../data/site-config.js';
import {
  PRODUCT_VIEWER_PARTS,
  PRODUCT_COMPONENTS,
  PRODUCT_WORKFLOW,
  PRODUCT_BENEFITS,
  VALIDATION_STAGES,
  VERIFIED_ARCHITECTURE_SPECS,
  UNVALIDATED_RATING_SPECS,
} from '../data/product-scr-alpha.js';
import {
  renderEyebrow,
  renderButton,
  renderSectionHeading,
  renderStatusLabel,
  renderSpecBlock,
  renderEnquiryForm,
  bindEnquiryForm,
  cleanupVideoElement,
  escapeHtml,
} from '../components/ui.js';
import { initScrollReveals } from '../animations/scroll-reveal.js';
import { renderSolarPlanner, mountSolarPlanner } from '../components/solar-planner.js';

function renderProductConceptSvg() {
  return `
    <svg viewBox="0 0 600 320" fill="none" xmlns="http://www.w3.org/2000/svg" class="product-hero-svg" role="img" aria-label="SCR Alpha A1 concept mechanical diagram">
      <rect width="600" height="320" rx="4" fill="#0A1522"/>
      <rect x="44" y="76" width="512" height="172" rx="4" fill="#13334F" stroke="#365A7D" stroke-width="2"/>
      <line x1="146" y1="76" x2="146" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <line x1="248" y1="76" x2="248" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <line x1="350" y1="76" x2="350" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <line x1="452" y1="76" x2="452" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <rect x="40" y="68" width="520" height="9" rx="2" fill="#9FB0C1"/>
      <rect x="40" y="247" width="520" height="9" rx="2" fill="#9FB0C1"/>
      <rect x="262" y="56" width="76" height="212" rx="4" fill="#101F30" stroke="#C5D0DA" stroke-width="2"/>
      <rect x="252" y="84" width="16" height="156" rx="3" fill="#4CA83D"/>
      <rect x="272" y="92" width="56" height="58" rx="3" fill="#243D58" stroke="#A7D88E" stroke-width="1.5"/>
      <rect x="284" y="102" width="32" height="5" rx="2" fill="#A7D88E"/>
      <rect x="274" y="166" width="52" height="70" rx="3" fill="#163E5E" stroke="#9FB0C1" stroke-width="1.5"/>
      <circle cx="280" cy="68" r="9" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
      <circle cx="320" cy="68" r="9" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
      <circle cx="280" cy="255" r="9" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
      <circle cx="320" cy="255" r="9" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
    </svg>
  `;
}

export function renderProductsPage() {
  const defaultPart = PRODUCT_VIEWER_PARTS[0];

  return `
    <!-- SECTION 1: PRODUCT HERO -->
    <section class="product-hero" aria-labelledby="product-hero-title">
      <div class="container product-hero-grid">
        <div>
          <div class="product-hero-meta">
            ${renderEyebrow('Flagship Solar Robotics', { dark: true })}
            ${renderStatusLabel('pending', 'In Active R&D Validation', { dark: true })}
          </div>
          <h1 class="display-hero product-hero-title" id="product-hero-title">SCR Alpha A1</h1>
          <p class="product-hero-desc">
            An autonomous horizontal solar-panel cleaning robot concept engineered around waterless dry-sweep
            maintenance, lightweight perimeter-rail travel, and verifiable cloud telemetry.
          </p>
          <div class="actions">
            ${renderButton({
              label: 'Inspect 3D Concept',
              href: '#/products?section=product-viewer',
              variant: 'primary',
              size: 'lg',
              arrow: '↓',
            })}
            ${renderButton({
              label: 'Site Planner & Enquiry',
              href: '#/products?section=product-enquiry',
              variant: 'on-dark',
              size: 'lg',
            })}
          </div>
        </div>

        <aside class="product-hero-matrix" aria-label="SCR Alpha A1 architecture summary">
          <div class="product-hero-visual-bar">
            <span class="tech-label" style="color: var(--color-soft-green);">PLATFORM · ${escapeHtml(SCR_ALPHA_SUMMARY.code)}</span>
            <span class="tech-label" style="color: var(--ink-on-dark-muted);">PRE-COMMERCIAL R&amp;D</span>
          </div>
          <dl class="product-hero-spec-list">
            ${SCR_ALPHA_SUMMARY.highlights
              .map(
                (item, idx) => `
              <div class="product-hero-spec-row">
                <dt><span>0${idx + 1}</span> ${escapeHtml(item.label)}</dt>
                <dd>${escapeHtml(item.value)}</dd>
              </div>`
              )
              .join('')}
          </dl>
          <div class="product-hero-visual-foot">
            <span>Waterless Dry-Sweep Primary</span>
            <span>ESP8266 → ESP32-S3 R&amp;D</span>
          </div>
        </aside>
      </div>
    </section>

    <div id="products-page-root">
      <!-- SECTION 2: INTERACTIVE 3D VIEWER -->
      <section class="section section--white" id="product-viewer" aria-labelledby="viewer-heading">
        <div class="container">
          ${renderSectionHeading({
            eyebrow: '01 / Interactive 3D Inspector',
            title: 'Inspect the SCR Alpha A1 architecture.',
            intro:
              'Drag to orbit, explode the assembly into isolated subsystems, or jump to individual components. This is a conceptual engineering visualization while final CAD files remain under development.',
          })}

          <div class="viewer-shell">
            <div class="viewer-canvas-card">
              <div class="viewer-viewport" id="product-viewer-stage">
                <div class="viewer-loader" id="product-viewer-loader" role="status" aria-live="polite">
                  <span class="viewer-loader-pill tech-label">
                    <span class="hero-loader-dot" aria-hidden="true"></span>
                    Loading 3D Concept Inspector
                  </span>
                </div>
                <div class="viewer-fallback" id="product-viewer-fallback" hidden>
                  <div>
                    ${renderProductConceptSvg()}
                    <p style="margin-top: var(--space-3);">
                      WebGL 3D view is unavailable on this device. Showing static concept schematic.
                    </p>
                  </div>
                </div>
              </div>

              <div class="viewer-toolbar" role="toolbar" aria-label="3D viewer camera controls">
                <div class="viewer-toolbar-group">
                  <button type="button" class="viewer-ctrl-btn" id="viewer-zoom-in" aria-label="Zoom in">+ Zoom</button>
                  <button type="button" class="viewer-ctrl-btn" id="viewer-zoom-out" aria-label="Zoom out">- Zoom</button>
                  <button type="button" class="viewer-ctrl-btn" id="viewer-reset">Reset</button>
                </div>
                <div class="viewer-toolbar-group">
                  <button type="button" class="viewer-ctrl-btn" id="viewer-explode-toggle" aria-pressed="false">
                    Explode: Off
                  </button>
                  <button type="button" class="viewer-ctrl-btn" id="viewer-sweep-toggle" aria-pressed="true">
                    Sweep: On
                  </button>
                  <button type="button" class="viewer-ctrl-btn" id="viewer-wheel-toggle" aria-pressed="false">
                    Wheel Zoom: Off
                  </button>
                </div>
              </div>
            </div>

            <aside class="viewer-sidebar" aria-label="Subsystem inspection controls">
              <span class="tech-label" style="color: var(--color-green-accessible);">Subsystem Focus</span>
              <div class="viewer-part-list" role="tablist" aria-label="Select robot subsystem to focus">
                ${PRODUCT_VIEWER_PARTS.map(
                  (part, idx) => `
                  <button
                    type="button"
                    class="viewer-part-btn ${idx === 0 ? 'is-active' : ''}"
                    role="tab"
                    aria-selected="${idx === 0 ? 'true' : 'false'}"
                    data-viewer-part="${escapeHtml(part.id)}"
                  >
                    <span>${escapeHtml(part.label)}</span>
                    <span class="tech-label" style="font-size: 0.65rem;">0${idx + 1}</span>
                  </button>`
                ).join('')}
              </div>

              <div class="viewer-part-detail" id="viewer-part-detail" aria-live="polite">
                <span class="tech-label" id="viewer-part-badge" style="color: var(--color-green-accessible);">
                  ${escapeHtml(defaultPart.badge)}
                </span>
                <h3 id="viewer-part-title">${escapeHtml(defaultPart.title)}</h3>
                <p id="viewer-part-desc">${escapeHtml(defaultPart.description)}</p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <!-- SECTION 3: SUBSYSTEM ARCHITECTURE MATRIX -->
      <section class="section section--cream" aria-labelledby="components-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '02 / System Architecture',
              title: 'Verified & conceptual subsystems.',
              intro:
                'Documented mechanical, embedded, and conceptual components under engineering development at Sasya.',
            })}
          </div>

          <div class="subsystem-matrix" id="components-heading">
            ${PRODUCT_COMPONENTS.map(
              (sub) => `
              <article class="subsystem-cell" data-reveal>
                <div class="subsystem-card-top">
                  <span class="subsystem-code">${escapeHtml(sub.code)}</span>
                  ${renderStatusLabel(sub.statusKey, sub.statusLabel)}
                </div>
                <h3 class="heading-card">${escapeHtml(sub.title)}</h3>
                <p>${escapeHtml(sub.detail)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 4: CLEANING WORKFLOW & PROTOTYPE FOOTAGE -->
      <section class="section section--white" aria-labelledby="workflow-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '03 / Field Cycle',
              title: 'Cleaning workflow & SCR-001 prototype footage.',
              intro:
                'Contrasting tested early physical brush operation with proposed autonomous row traversal.',
            })}
          </div>

          <div class="workflow-split" id="workflow-heading">
            <div class="workflow-steps-stack" data-reveal>
              ${PRODUCT_WORKFLOW.map(
                (item) => `
                <article class="workflow-step-card">
                  <div class="workflow-step-card-head">
                    <span class="tech-label">Step ${escapeHtml(item.step)}</span>
                    ${renderStatusLabel(item.statusKey, item.maturity)}
                  </div>
                  <h3>${escapeHtml(item.title)}</h3>
                  <p>${escapeHtml(item.summary)}</p>
                </article>`
              ).join('')}
            </div>

            <figure class="prototype-media-card" style="margin: 0;" data-reveal>
              <video
                id="product-prototype-video"
                controls
                muted
                loop
                playsinline
                preload="metadata"
                aria-label="SCR Alpha A1 prototype field demonstration video"
              >
                <source src="./assets/slider video.mp4" type="video/mp4" />
                Your browser does not support HTML5 video playback.
              </video>
              <figcaption class="prototype-media-caption">
                <strong>SCR-001 Field Prototype Clip</strong>
                <span>Early physical test showing dry-sweep brush operation on a photovoltaic array. Automated closed-loop traversal remains in R&amp;D.</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <!-- SECTION 5: DESIGN INTENT & VALIDATION PIPELINE -->
      <section class="section section--navy" aria-labelledby="benefits-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '04 / Design Intent',
              title: 'Why this architecture matters.',
              intro:
                'Operational priorities guiding SCR Alpha A1—stated honestly without unverified numerical yield claims.',
              dark: true,
            })}
          </div>

          <div class="benefits-matrix" id="benefits-heading">
            ${PRODUCT_BENEFITS.map(
              (benefit) => `
              <article class="benefit-cell" data-reveal>
                <span>${escapeHtml(benefit.code)}</span>
                <h3>${escapeHtml(benefit.title)}</h3>
                <p>${escapeHtml(benefit.detail)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 6: ENGINEERING & VALIDATION -->
      <section class="section section--cream" aria-labelledby="validation-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '05 / Engineering Gates',
              title: 'From research to field validation.',
              intro:
                'Every subsystem clears physical and software gates before commercial availability is announced.',
            })}
          </div>

          <div class="validation-rail" id="validation-heading">
            ${VALIDATION_STAGES.map(
              (stage) => `
              <article class="validation-gate" data-reveal>
                <div class="subsystem-card-top">
                  <span class="validation-stage-num">${escapeHtml(stage.stage)}</span>
                  ${renderStatusLabel(stage.statusKey, stage.state)}
                </div>
                <h3>${escapeHtml(stage.name)}</h3>
                <p>${escapeHtml(stage.note)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 7: TECHNICAL INFORMATION -->
      <section class="section section--white" aria-labelledby="specs-heading" data-reveal-single>
        <div class="container">
          ${renderSectionHeading({
            eyebrow: '06 / Technical Information',
            title: 'Verified architecture & pending ratings.',
            intro:
              'Specifications not yet finalized through physical validation are explicitly marked Under development.',
          })}

          <div class="tech-specs-stack" id="specs-heading">
            ${renderSpecBlock({
              title: 'Documented Hardware & Software Architecture',
              badgeText: 'VERIFIED DESIGN BASELINE',
              items: VERIFIED_ARCHITECTURE_SPECS,
            })}
            ${renderSpecBlock({
              title: 'Physical & Performance Ratings',
              badgeText: 'PENDING FIELD VALIDATION',
              dark: true,
              items: UNVALIDATED_RATING_SPECS,
            })}
          </div>
        </div>
      </section>

      <!-- SECTION 8: INTERACTIVE SOLAR ROOF PLANNER & PROJECT ENQUIRY -->
      <section class="section section--cream" id="product-enquiry" aria-labelledby="enquiry-heading" data-reveal-single>
        <div class="container">
          ${renderSectionHeading({
            eyebrow: '07 / Interactive Solar Roof Planner & Enquiry',
            title: 'Design your rooftop array & estimate project fit.',
            intro:
              'Configure roof dimensions, place sample reference modules, account for obstacles, review installed capacity & preliminary cost assumptions, and attach your design directly to your Sasya enquiry.',
          })}

          <div id="enquiry-heading">
            ${renderSolarPlanner()}
          </div>

          <div class="enquiry-panel planner-enquiry-section-wrap" id="product-enquiry-panel">
            <div class="enquiry-panel-header">
              <strong>Submit Project &amp; SCR Alpha A1 Enquiry</strong>
              <span class="tech-label">DIRECT TEAM HANDOFF</span>
            </div>
            ${renderEnquiryForm({
              formId: 'product-enquiry-form',
              defaultCategory: 'Product enquiries',
              submitLabel: 'Send product enquiry',
            })}
          </div>
        </div>
      </section>
    </div>
  `;
}

/**
 * Mounts interactive 3D Product Viewer, Explode mode, subsystem highlight selectors,
 * prototype video disposal, preliminary planner calculation, and direct enquiry form handling.
 */
export function mountProductsPage() {
  const abortController = new AbortController();
  const { signal } = abortController;

  const scrollCleanup = initScrollReveals(document.getElementById('products-page-root'));
  const stageEl = document.getElementById('product-viewer-stage');
  const loaderEl = document.getElementById('product-viewer-loader');
  const fallbackEl = document.getElementById('product-viewer-fallback');
  const badgeEl = document.getElementById('viewer-part-badge');
  const titleEl = document.getElementById('viewer-part-title');
  const descEl = document.getElementById('viewer-part-desc');
  const explodeBtn = document.getElementById('viewer-explode-toggle');
  const sweepBtn = document.getElementById('viewer-sweep-toggle');
  const wheelBtn = document.getElementById('viewer-wheel-toggle');
  const zoomInBtn = document.getElementById('viewer-zoom-in');
  const zoomOutBtn = document.getElementById('viewer-zoom-out');
  const resetBtn = document.getElementById('viewer-reset');
  const partButtons = document.querySelectorAll('[data-viewer-part]');
  const videoEl = document.getElementById('product-prototype-video');

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let viewerHandle = null;
  let viewerStarted = false;
  let isDisposed = false;
  let explodeActive = false;
  let sweepActive = !reducedMotion;
  let wheelZoomActive = false;

  if (sweepBtn) {
    sweepBtn.setAttribute('aria-pressed', String(sweepActive));
    sweepBtn.textContent = sweepActive ? 'Sweep: On' : 'Sweep: Off';
  }

  const startViewer = async () => {
    if (viewerStarted || isDisposed || !stageEl) return;
    viewerStarted = true;
    try {
      const { mountProductViewer3D } = await import('../three/product-viewer.js');
      if (isDisposed) return;
      viewerHandle = await mountProductViewer3D(stageEl, {
        reducedMotion,
        onReady: () => {
          if (loaderEl) loaderEl.hidden = true;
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

  let observer = null;
  if (stageEl) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startViewer();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(stageEl);
  }

  partButtons.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const partId = btn.getAttribute('data-viewer-part');
        const part = PRODUCT_VIEWER_PARTS.find((p) => p.id === partId);
        if (!part) return;

        partButtons.forEach((item) => {
          const active = item === btn;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-selected', String(active));
        });

        if (badgeEl) badgeEl.textContent = part.badge;
        if (titleEl) titleEl.textContent = part.title;
        if (descEl) descEl.textContent = part.description;
        viewerHandle?.focusPart(part);
      },
      { signal }
    );
  });

  explodeBtn?.addEventListener(
    'click',
    () => {
      explodeActive = !explodeActive;
      explodeBtn.setAttribute('aria-pressed', String(explodeActive));
      explodeBtn.textContent = explodeActive ? 'Explode: On' : 'Explode: Off';
      viewerHandle?.setExploded(explodeActive);
    },
    { signal }
  );

  zoomInBtn?.addEventListener('click', () => viewerHandle?.zoomBy(0.84), { signal });
  zoomOutBtn?.addEventListener('click', () => viewerHandle?.zoomBy(1.18), { signal });
  resetBtn?.addEventListener(
    'click',
    () => {
      const overview = PRODUCT_VIEWER_PARTS[0];
      partButtons.forEach((item, idx) => {
        const active = idx === 0;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      if (badgeEl) badgeEl.textContent = overview.badge;
      if (titleEl) titleEl.textContent = overview.title;
      if (descEl) descEl.textContent = overview.description;
      explodeActive = false;
      if (explodeBtn) {
        explodeBtn.setAttribute('aria-pressed', 'false');
        explodeBtn.textContent = 'Explode: Off';
      }
      viewerHandle?.setExploded(false);
      viewerHandle?.resetCamera();
    },
    { signal }
  );

  sweepBtn?.addEventListener(
    'click',
    () => {
      if (reducedMotion) return;
      sweepActive = !sweepActive;
      sweepBtn.setAttribute('aria-pressed', String(sweepActive));
      sweepBtn.textContent = sweepActive ? 'Sweep: On' : 'Sweep: Off';
      viewerHandle?.setSweeping(sweepActive);
    },
    { signal }
  );

  wheelBtn?.addEventListener(
    'click',
    () => {
      wheelZoomActive = !wheelZoomActive;
      wheelBtn.setAttribute('aria-pressed', String(wheelZoomActive));
      wheelBtn.textContent = wheelZoomActive ? 'Wheel Zoom: On' : 'Wheel Zoom: Off';
      viewerHandle?.setWheelZoom(wheelZoomActive);
    },
    { signal }
  );

  // Interactive Solar Roof Planner -> Direct Enquiry Form handoff
  const enquiryForm = document.getElementById('product-enquiry-form');
  const unmountPlanner = mountSolarPlanner({
    onAttachToEnquiry: ({ state, activeSpec, metrics, summaryText }) => {
      const categoryField = enquiryForm?.querySelector('#product-enquiry-form-category');
      const siteTypeField = enquiryForm?.querySelector('#product-enquiry-form-site-type');
      const countField = enquiryForm?.querySelector('#product-enquiry-form-panel-count');
      const notesField = enquiryForm?.querySelector('#product-enquiry-form-array-notes');
      const messageField = enquiryForm?.querySelector('#product-enquiry-form-message');

      if (categoryField) {
        categoryField.value = 'Product enquiries';
        categoryField.dispatchEvent(new Event('change'));
      }
      if (siteTypeField) {
        siteTypeField.value =
          state.roof.roofTypeId === 'flat-rcc'
            ? 'Site planning / exploring'
            : 'Commercial / industrial rooftop';
      }
      if (countField && metrics.panelCount > 0) {
        countField.value = String(metrics.panelCount);
      }
      if (notesField) {
        notesField.value = `${state.roof.widthM}m × ${state.roof.lengthM}m roof, ${activeSpec.model} (${metrics.totalCapacityKw} kW), ${metrics.obstacleCount} obstacle(s)`;
      }
      if (messageField) {
        messageField.value = summaryText;
      }

      document
        .getElementById('product-enquiry-panel')
        ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      enquiryForm?.querySelector('#product-enquiry-form-name')?.focus({ preventScroll: true });
    },
  });

  const unbindProductForm = bindEnquiryForm(enquiryForm, CONTACT_EMAIL);

  return () => {
    isDisposed = true;
    abortController.abort();
    scrollCleanup();
    unmountPlanner();
    unbindProductForm();
    observer?.disconnect();
    viewerHandle?.destroy();
    cleanupVideoElement(videoEl);
  };
}
