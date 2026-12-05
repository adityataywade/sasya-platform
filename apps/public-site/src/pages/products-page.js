import { CONTACT_EMAIL } from '../data/site-config.js';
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
  escapeHtml,
} from '../components/ui.js';

function renderProductConceptSvg() {
  return `
    <svg viewBox="0 0 600 320" fill="none" xmlns="http://www.w3.org/2000/svg" class="product-hero-svg" role="img" aria-label="SCR Alpha A1 concept mechanical diagram">
      <rect width="600" height="320" rx="6" fill="#0D1A29"/>
      <rect x="44" y="76" width="512" height="172" rx="4" fill="#13334F" stroke="#365A7D" stroke-width="2"/>
      <line x1="146" y1="76" x2="146" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <line x1="248" y1="76" x2="248" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <line x1="350" y1="76" x2="350" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <line x1="452" y1="76" x2="452" y2="248" stroke="#294A6B" stroke-width="1.5"/>
      <rect x="40" y="68" width="520" height="9" rx="2" fill="#9FB0C1"/>
      <rect x="40" y="247" width="520" height="9" rx="2" fill="#9FB0C1"/>
      <rect x="262" y="56" width="76" height="212" rx="6" fill="#101F30" stroke="#C5D0DA" stroke-width="2"/>
      <rect x="252" y="84" width="16" height="156" rx="4" fill="#4CA83D"/>
      <rect x="272" y="92" width="56" height="58" rx="4" fill="#243D58" stroke="#A7D88E" stroke-width="1.5"/>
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
              label: 'Enquire about SCR Alpha A1',
              href: '#/products?section=product-enquiry',
              variant: 'primary',
              size: 'lg',
              arrow: '↗',
            })}
            ${renderButton({
              label: 'Inspect 3D Concept',
              href: '#/products?section=product-viewer',
              variant: 'on-dark',
              size: 'lg',
            })}
          </div>
        </div>

        <aside class="product-hero-visual" aria-label="SCR Alpha A1 concept overview">
          <div class="product-hero-visual-bar">
            <span class="tech-label" style="color: var(--color-soft-green);">PLATFORM · SCR-001 PROTOTYPE</span>
            <span class="tech-label" style="color: var(--ink-on-dark-muted);">DRY-SWEEP CONCEPT</span>
          </div>
          <div class="product-hero-visual-body">
            ${renderProductConceptSvg()}
            <div class="product-hero-visual-foot">
              <span>6063 Aluminum Gantry · Edge Rollers</span>
              <span>Pre-Commercial Validation</span>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- SECTION 2: INTERACTIVE 3D VIEWER -->
    <section class="section section--white" id="product-viewer" aria-labelledby="viewer-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '01 / Interactive 3D Concept',
          title: 'Inspect the SCR Alpha A1 architecture.',
          intro:
            'Explore the conceptual mechanical layout in 3D. Drag to rotate, inspect individual subsystems, or zoom using controls. This is an engineering concept visualization while final CAD files remain under development.',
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
                <button type="button" class="viewer-ctrl-btn" id="viewer-reset">Reset Camera</button>
              </div>
              <div class="viewer-toolbar-group">
                <button type="button" class="viewer-ctrl-btn" id="viewer-sweep-toggle" aria-pressed="true">
                  Sweep Motion: On
                </button>
                <button type="button" class="viewer-ctrl-btn" id="viewer-wheel-toggle" aria-pressed="false">
                  Wheel Zoom: Off
                </button>
              </div>
            </div>
          </div>

          <aside class="viewer-sidebar" aria-label="Subsystem inspection controls">
            <span class="tech-label" style="color: var(--color-green-accessible);">Component Highlights</span>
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

    <!-- SECTION 3: PRODUCT COMPONENTS -->
    <section class="section section--cream" aria-labelledby="components-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '02 / System Architecture',
          title: 'Verified & conceptual subsystems.',
          intro:
            'Only documented mechanical, embedded, and conceptual components under engineering work at Sasya are listed below.',
        })}

        <div class="subsystem-grid">
          ${PRODUCT_COMPONENTS.map(
            (sub) => `
            <article class="subsystem-card">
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

    <!-- SECTION 4: CLEANING WORKFLOW -->
    <section class="section section--white" aria-labelledby="workflow-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '03 / Intended Process',
          title: 'Cleaning workflow & prototype footage.',
          intro:
            'Step-by-step operating sequence contrasting tested early prototype rotation with proposed autonomous array operation.',
        })}

        <div class="workflow-split">
          <div class="workflow-steps-stack">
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

          <figure class="prototype-media-card" style="margin: 0;">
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

    <!-- SECTION 5: PRODUCT BENEFITS -->
    <section class="section section--navy" aria-labelledby="benefits-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '04 / Design Intent',
          title: 'Why this architecture matters.',
          intro:
            'Intended operational advantages guiding the design of SCR Alpha A1—stated honestly without unverified numerical yield claims.',
          dark: true,
        })}

        <div class="benefits-grid">
          ${PRODUCT_BENEFITS.map(
            (benefit) => `
            <article class="benefit-item">
              <span>${escapeHtml(benefit.code)}</span>
              <h3>${escapeHtml(benefit.title)}</h3>
              <p>${escapeHtml(benefit.detail)}</p>
            </article>`
          ).join('')}
        </div>
      </div>
    </section>

    <!-- SECTION 6: ENGINEERING & VALIDATION -->
    <section class="section section--cream" aria-labelledby="validation-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '05 / Engineering Process',
          title: 'From research to field validation.',
          intro:
            'Every subsystem progresses through disciplined engineering gates before commercial claims are published.',
        })}

        <div class="validation-pipeline">
          ${VALIDATION_STAGES.map(
            (stage) => `
            <article class="validation-stage">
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
    <section class="section section--white" aria-labelledby="specs-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '06 / Technical Information',
          title: 'Verified architecture & pending ratings.',
          intro:
            'Specifications not yet finalized through physical validation are explicitly marked Under development.',
        })}

        <div class="tech-specs-stack">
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

    <!-- SECTION 8: ENQUIRY & NON-BINDING PLANNING ESTIMATOR -->
    <section class="section section--cream" id="product-enquiry" aria-labelledby="enquiry-heading">
      <div class="container">
        ${renderSectionHeading({
          eyebrow: '07 / Project Planning & Enquiry',
          title: 'Discuss SCR Alpha A1 for your site.',
          intro:
            'Explore a preliminary planning figure based on your solar array dimensions, or send a direct enquiry to the Sasya engineering team.',
        })}

        <div class="product-enquiry-grid">
          <form class="enquiry-panel" id="estimate-form">
            <div class="enquiry-panel-header">
              <strong>Preliminary Site Planner</strong>
              <span class="tech-label">NON-BINDING ESTIMATE · INR</span>
            </div>
            <div class="form-grid">
              <div class="field">
                <label for="panel-length">Panel length (m)</label>
                <input id="panel-length" type="number" min="0.5" step="0.1" value="2" required />
              </div>
              <div class="field">
                <label for="panel-width">Panel width (m)</label>
                <input id="panel-width" type="number" min="0.5" step="0.1" value="1" required />
              </div>
              <div class="field">
                <label for="panel-count">Number of panels</label>
                <input id="panel-count" type="number" min="1" step="1" value="100" required />
              </div>
              <div class="field">
                <label for="installation">Installation setting</label>
                <select id="installation">
                  <option value="1">Standard ground / accessible roof</option>
                  <option value="1.12">Complex roof access (+12%)</option>
                  <option value="1.2">High-angle / specialist access (+20%)</option>
                </select>
              </div>
              <div class="field full">
                <label for="cleaning-system">Cleaning configuration concept</label>
                <select id="cleaning-system">
                  <option value="0">Dry-sweep microfiber roller concept</option>
                  <option value="35000">Add water recovery module (+₹35,000)</option>
                  <option value="18000">Heavy-soiling dual brush concept (+₹18,000)</option>
                </select>
              </div>
            </div>

            <div class="estimate-total" id="estimate">
              <span class="tech-label">Preliminary planning figure · <span id="estimate-area">200 m²</span></span>
              <strong id="estimate-total">₹2,64,000</strong>
              <small>Early-stage budgetary guidance only — NOT a confirmed commercial quotation.</small>
            </div>

            ${renderButton({
              label: 'Attach configuration to enquiry',
              type: 'submit',
              variant: 'outline',
              arrow: '→',
            })}

            <div class="estimate-disclaimer">
              SCR Alpha A1 is currently in R&amp;D validation and is not commercially shipped yet. Final feasibility
              and pricing require site review and validated specifications.
            </div>
          </form>

          <div class="enquiry-panel">
            <div class="enquiry-panel-header">
              <strong>Product Enquiry</strong>
              <span class="tech-label">DIRECT TEAM HANDOFF</span>
            </div>
            ${renderEnquiryForm({
              formId: 'product-enquiry-form',
              defaultCategory: 'Product enquiries',
              submitLabel: 'Send product enquiry',
            })}
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Mounts interactive 3D Product Viewer, subsystem highlight selectors, prototype video disposal,
 * preliminary planner calculation, and direct enquiry form handling.
 */
export function mountProductsPage() {
  const abortController = new AbortController();
  const { signal } = abortController;

  const stageEl = document.getElementById('product-viewer-stage');
  const loaderEl = document.getElementById('product-viewer-loader');
  const fallbackEl = document.getElementById('product-viewer-fallback');
  const badgeEl = document.getElementById('viewer-part-badge');
  const titleEl = document.getElementById('viewer-part-title');
  const descEl = document.getElementById('viewer-part-desc');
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
  let sweepActive = !reducedMotion;
  let wheelZoomActive = false;

  if (sweepBtn) {
    sweepBtn.setAttribute('aria-pressed', String(sweepActive));
    sweepBtn.textContent = sweepActive ? 'Sweep Motion: On' : 'Sweep Motion: Off';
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
      { rootMargin: '180px' }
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
      sweepBtn.textContent = sweepActive ? 'Sweep Motion: On' : 'Sweep Motion: Off';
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

  // Preliminary Planning Estimator -> Direct Enquiry Form handoff
  const estimateForm = document.getElementById('estimate-form');
  const enquiryForm = document.getElementById('product-enquiry-form');
  const totalEl = document.getElementById('estimate-total');
  const areaEl = document.getElementById('estimate-area');
  const inputs = ['panel-length', 'panel-width', 'panel-count', 'installation', 'cleaning-system'].map((id) =>
    document.getElementById(id)
  );

  const compute = () => {
    const length = Number(inputs[0]?.value) || 0;
    const width = Number(inputs[1]?.value) || 0;
    const panels = Number(inputs[2]?.value) || 0;
    const multiplier = Number(inputs[3]?.value) || 1;
    const modulePrice = Number(inputs[4]?.value) || 0;
    const area = Math.max(0, length * width * panels);
    const estimate = Math.max(
      150000,
      Math.round(((180000 + area * 420 + modulePrice) * multiplier) / 1000) * 1000
    );
    if (areaEl) areaEl.textContent = `${Math.round(area).toLocaleString('en-IN')} m²`;
    if (totalEl) totalEl.textContent = `₹${estimate.toLocaleString('en-IN')}`;
    return { length, width, panels, area, estimate };
  };

  inputs.forEach((input) => input?.addEventListener('input', compute, { signal }));

  estimateForm?.addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      const { length, width, panels, area, estimate } = compute();
      const settingLabel = inputs[3]?.selectedOptions?.[0]?.textContent || '';
      const systemLabel = inputs[4]?.selectedOptions?.[0]?.textContent || '';

      const countField = enquiryForm?.querySelector('#product-enquiry-form-panel-count');
      const notesField = enquiryForm?.querySelector('#product-enquiry-form-array-notes');
      const messageField = enquiryForm?.querySelector('#product-enquiry-form-message');

      if (countField) countField.value = String(panels);
      if (notesField) notesField.value = `${length}m x ${width}m panels (~${Math.round(area)} m²), ${settingLabel}`;
      if (messageField) {
        messageField.value =
          `Preliminary SCR Alpha A1 site planning details (non-binding estimate):\n` +
          `- Array: ${panels} panels (${length}m x ${width}m = ${Math.round(area)} m²)\n` +
          `- Setting: ${settingLabel}\n` +
          `- Configuration: ${systemLabel}\n` +
          `- Preliminary planning figure: ₹${estimate.toLocaleString('en-IN')}\n\n` +
          `Please share current R&D timelines and feasibility feedback.`;
        messageField.focus();
      }
    },
    { signal }
  );

  compute();
  const unbindProductForm = bindEnquiryForm(enquiryForm, CONTACT_EMAIL);

  return () => {
    isDisposed = true;
    abortController.abort();
    unbindProductForm();
    observer?.disconnect();
    viewerHandle?.destroy();
    if (videoEl) {
      videoEl.pause();
      videoEl.innerHTML = '';
      videoEl.removeAttribute('src');
      videoEl.load();
    }
  };
}

