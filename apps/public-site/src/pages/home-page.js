import {
  CONTACT_EMAIL,
  SCR_ALPHA_SUMMARY,
} from '../data/site-config.js';
import {
  INTRO_PILLARS,
  ENGINEERING_DISCIPLINES,
  WORKFLOW_STEPS,
  VALIDATED_ITEMS,
  PLANNED_ITEMS,
  RND_TRACKS,
  PHILOSOPHY_PILLARS,
} from '../data/home-content.js';
import {
  renderEyebrow,
  renderButton,
  renderSectionHeading,
  renderStatusLabel,
  escapeHtml,
} from '../components/ui.js';
import { renderCinematicHero, mountCinematicHero } from '../components/hero-3d.js';
import { initHomeScrollAnimations } from '../animations/home-scroll.js';

function renderScrBlueprintSvg() {
  return `
    <svg viewBox="0 0 680 390" fill="none" xmlns="http://www.w3.org/2000/svg" class="product-blueprint-svg" role="img" aria-label="SCR Alpha A1 concept engineering elevation diagram">
      <defs>
        <pattern id="bpGrid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(167,216,142,0.08)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="680" height="390" rx="8" fill="#0D1A29"/>
      <rect width="680" height="390" rx="8" fill="url(#bpGrid)"/>

      <!-- Solar PV String Plane -->
      <rect x="70" y="96" width="540" height="205" rx="4" fill="#13334F" stroke="#3E6182" stroke-width="2"/>
      <line x1="178" y1="96" x2="178" y2="301" stroke="#2D4F70" stroke-width="1.5"/>
      <line x1="286" y1="96" x2="286" y2="301" stroke="#2D4F70" stroke-width="1.5"/>
      <line x1="394" y1="96" x2="394" y2="301" stroke="#2D4F70" stroke-width="1.5"/>
      <line x1="502" y1="96" x2="502" y2="301" stroke="#2D4F70" stroke-width="1.5"/>

      <!-- Cleaned vs Uncleaned Zone Indicator -->
      <rect x="72" y="98" width="245" height="201" fill="rgba(76,168,61,0.10)"/>
      <text x="90" y="122" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="11">SWEPT ZONE</text>
      <text x="488" y="122" fill="#B6C6D6" font-family="JetBrains Mono, monospace" font-size="11">SOILED PV</text>

      <!-- Perimeter Guide Rails -->
      <rect x="64" y="88" width="552" height="10" rx="2" fill="#9FB0C1"/>
      <rect x="64" y="299" width="552" height="10" rx="2" fill="#9FB0C1"/>

      <!-- SCR Alpha A1 Gantry Bridge -->
      <rect x="304" y="74" width="76" height="248" rx="6" fill="#101F30" stroke="#C5D0DA" stroke-width="2"/>
      <!-- Helical Brush Core -->
      <rect x="294" y="106" width="16" height="184" rx="4" fill="#4CA83D"/>
      <line x1="294" y1="126" x2="310" y2="142" stroke="#A7D88E" stroke-width="2"/>
      <line x1="294" y1="166" x2="310" y2="182" stroke="#A7D88E" stroke-width="2"/>
      <line x1="294" y1="206" x2="310" y2="222" stroke="#A7D88E" stroke-width="2"/>
      <line x1="294" y1="246" x2="310" y2="262" stroke="#A7D88E" stroke-width="2"/>

      <!-- Telemetry Enclosure -->
      <rect x="314" y="114" width="56" height="66" rx="4" fill="#243D58" stroke="#A7D88E" stroke-width="1.5"/>
      <rect x="326" y="126" width="32" height="5" rx="2" fill="#A7D88E"/>

      <!-- Auxiliary PV Deck -->
      <rect x="316" y="198" width="52" height="82" rx="3" fill="#163E5E" stroke="#9FB0C1" stroke-width="1.5"/>
      <line x1="342" y1="198" x2="342" y2="280" stroke="#5A83A8" stroke-width="1"/>
      <line x1="316" y1="239" x2="368" y2="239" stroke="#5A83A8" stroke-width="1"/>

      <!-- Dual Edge Rollers -->
      <circle cx="322" cy="88" r="10" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
      <circle cx="362" cy="88" r="10" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
      <circle cx="322" cy="308" r="10" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>
      <circle cx="362" cy="308" r="10" fill="#1E2F40" stroke="#4CA83D" stroke-width="3"/>

      <!-- Callout Badges -->
      <g font-family="JetBrains Mono, monospace" font-size="11">
        <line x1="380" y1="145" x2="438" y2="145" stroke="#A7D88E" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="442" cy="145" r="11" fill="#243D58" stroke="#A7D88E" stroke-width="1.2"/>
        <text x="436" y="149" fill="#FFFFFF">01</text>

        <line x1="368" y1="238" x2="438" y2="238" stroke="#A7D88E" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="442" cy="238" r="11" fill="#243D58" stroke="#A7D88E" stroke-width="1.2"/>
        <text x="436" y="242" fill="#FFFFFF">02</text>

        <line x1="294" y1="195" x2="236" y2="195" stroke="#A7D88E" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="225" cy="195" r="11" fill="#243D58" stroke="#A7D88E" stroke-width="1.2"/>
        <text x="219" y="199" fill="#FFFFFF">03</text>

        <line x1="362" y1="318" x2="438" y2="338" stroke="#A7D88E" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="442" cy="338" r="11" fill="#243D58" stroke="#A7D88E" stroke-width="1.2"/>
        <text x="436" y="342" fill="#FFFFFF">04</text>
      </g>
    </svg>
  `;
}

export function renderHomePage() {
  return `
    <!-- SECTION 1: CINEMATIC 3D HERO -->
    ${renderCinematicHero()}

    <div id="home-sections-root">
      <!-- SECTION 2: INTRODUCTION -->
      <section class="section section--white" aria-labelledby="home-intro-heading" data-reveal-group>
        <div class="container">
          <div class="home-intro-grid">
            <div data-reveal>
              ${renderEyebrow('01 / Sasya Innovations')}
              <h2 class="heading-section home-intro-headline" id="home-intro-heading">
                Technology designed for a cleaner energy future.
              </h2>
            </div>
            <div class="home-intro-copy" data-reveal>
              <p>
                Sasya Innovations brings mechanical robotics, embedded electronics, renewable energy, and connected
                software together to solve practical solar plant maintenance challenges.
              </p>
              <p>
                From automated dry-sweep array robotics to real-time telemetry and fleet portals, our systems are
                built to keep photovoltaic installations productive, inspectable, and reliable.
              </p>
            </div>
          </div>

          <div class="home-pillars-strip">
            ${INTRO_PILLARS.map(
              (item) => `
              <div class="home-pillar-item" data-reveal>
                <span class="home-pillar-code">${escapeHtml(item.code)}</span>
                <strong>${escapeHtml(item.label)}</strong>
                <span>${escapeHtml(item.detail)}</span>
              </div>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 3: FEATURED PRODUCT (SCR ALPHA A1) -->
      <section class="section section--cream" aria-labelledby="home-product-heading" data-reveal-group>
        <div class="container home-product-layout">
          <div class="product-stage" data-reveal>
            <div class="product-stage-bar">
              <span class="tech-label" style="color: var(--color-soft-green);" id="stage-caption">
                CONCEPT RENDER · CAD PENDING
              </span>
              <div class="product-stage-tabs" role="tablist" aria-label="Product visual mode">
                <button
                  type="button"
                  class="stage-tab-btn is-active"
                  role="tab"
                  aria-selected="true"
                  data-stage-tab="blueprint"
                >
                  Concept Render
                </button>
                <button
                  type="button"
                  class="stage-tab-btn"
                  role="tab"
                  aria-selected="false"
                  data-stage-tab="video"
                >
                  Prototype Video
                </button>
              </div>
            </div>

            <div class="product-stage-viewport">
              <div class="product-blueprint-panel" id="stage-panel-blueprint" role="tabpanel">
                ${renderScrBlueprintSvg()}
                <div class="product-blueprint-legend">
                  <span><b>01</b> Telemetry Box</span>
                  <span><b>02</b> Auxiliary PV Deck</span>
                  <span><b>03</b> Helical Brush</span>
                  <span><b>04</b> Edge Rollers</span>
                </div>
              </div>

              <div class="product-video-panel" id="stage-panel-video" role="tabpanel" hidden>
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
          </div>

          <div class="home-product-details" data-reveal>
            <div class="home-product-header">
              ${renderEyebrow('02 / Featured Product')}
              ${renderStatusLabel(SCR_ALPHA_SUMMARY.statusKey, 'R&D Validation · SCR-001')}
            </div>
            <h2 class="heading-section" id="home-product-heading">SCR Alpha A1</h2>
            <p class="text-lead">
              ${escapeHtml(SCR_ALPHA_SUMMARY.summary)} Built around a lightweight gantry frame and waterless rotary
              sweep architecture, the platform is currently undergoing engineering validation before commercial release.
            </p>
            <dl class="home-product-specs">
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
                label: 'Explore SCR Alpha A1',
                href: '#/products',
                variant: 'primary',
                arrow: '↗',
              })}
              ${renderButton({
                label: 'Estimate project fit',
                href: '#/products?section=estimate',
                variant: 'outline',
              })}
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 4: OUR ENGINEERING APPROACH -->
      <section class="section section--navy" aria-labelledby="home-engineering-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '03 / Engineering Approach',
              title: 'Four disciplines. One connected machine.',
              intro:
                'Autonomous solar maintenance succeeds only when structural mechanics, embedded control, motion logic, and cloud telemetry are engineered together.',
              dark: true,
              actionHtml: renderButton({
                label: 'Explore R&D Lab',
                href: '#/rnd',
                variant: 'on-dark',
                arrow: '↗',
              }),
            })}
          </div>

          <div class="engineering-matrix">
            ${ENGINEERING_DISCIPLINES.map(
              (item) => `
              <article class="engineering-cell" data-reveal>
                <span class="engineering-cell-code">${escapeHtml(item.code)}</span>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.summary)}</p>
                <div class="engineering-cell-focus">Focus: ${escapeHtml(item.focus)}</div>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 5: HOW THE CONCEPT WORKS -->
      <section class="section section--white" aria-labelledby="home-workflow-heading" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '04 / Concept Workflow',
              title: 'How the solar-care cycle works.',
              intro:
                'A transparent view of the proposed operating sequence—explicitly separating field-tested prototype behavior from upcoming engineering milestones.',
            })}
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

          <div class="maturity-comparison" data-reveal>
            <div class="maturity-panel maturity-panel--validated">
              ${renderEyebrow('Validated & Observable Today')}
              <h3>Proven in prototype &amp; platform builds</h3>
              <ul class="maturity-list">
                ${VALIDATED_ITEMS.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
              </ul>
            </div>
            <div class="maturity-panel maturity-panel--planned">
              ${renderEyebrow('Planned & Active R&D')}
              <h3>Under engineering development</h3>
              <ul class="maturity-list">
                ${PLANNED_ITEMS.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 6: RESEARCH & DEVELOPMENT -->
      <section class="section section--cream" aria-labelledby="home-rnd-heading" data-reveal-group>
        <div class="container rnd-showcase-layout">
          <div data-reveal>
            ${renderEyebrow('05 / Research & Development')}
            <h2 class="heading-section" id="home-rnd-heading" style="margin-top: var(--space-3);">
              Built in the lab. Proven in the field.
            </h2>
            <p class="text-lead" style="margin-top: var(--space-4);">
              Our R&amp;D program pairs embedded microcontroller validation with strict telemetry contracts and
              digital-twin simulation so software and hardware evolve in lockstep.
            </p>
            <div class="actions">
              ${renderButton({
                label: 'Read R&D Architecture',
                href: '#/rnd',
                variant: 'primary',
                arrow: '↗',
              })}
            </div>
          </div>

          <div class="rnd-tracks-ledger" data-reveal>
            ${RND_TRACKS.map(
              (item) => `
              <article class="rnd-track-row">
                <span class="rnd-track-meta">${escapeHtml(item.track)}</span>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.detail)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 7: OUR PHILOSOPHY -->
      <section class="section section--navy" aria-labelledby="home-philosophy-heading" data-reveal-group>
        <div class="container">
          <div class="philosophy-header" data-reveal>
            <div class="proof-number">01</div>
            <div class="philosophy-statement">
              ${renderEyebrow('06 / Our Philosophy', { dark: true })}
              <h2 id="home-philosophy-heading">Build carefully. Test relentlessly. Share honestly.</h2>
              <p>
                Industrial robotics earns trust when engineering claims match field reality. Every iteration at Sasya
                is guided by measurable safety, durability, and openness about what remains in testing.
              </p>
              <div class="actions">
                ${renderButton({
                  label: 'About Sasya Innovations',
                  href: '#/about',
                  variant: 'on-dark',
                  arrow: '↗',
                })}
              </div>
            </div>
          </div>

          <div class="philosophy-pillars">
            ${PHILOSOPHY_PILLARS.map(
              (pillar) => `
              <article class="philosophy-pillar" data-reveal>
                <span>${escapeHtml(pillar.number)}</span>
                <h3>${escapeHtml(pillar.title)}</h3>
                <p>${escapeHtml(pillar.body)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 8: FINAL CTA -->
      <section class="section section--white" aria-labelledby="home-cta-heading" data-reveal-single>
        <div class="container">
          <div class="final-cta-box">
            <div class="final-cta-copy">
              ${renderEyebrow('07 / Next Step')}
              <h2 class="heading-section" id="home-cta-heading">
                Explore SCR Alpha A1 or start an engineering conversation.
              </h2>
              <p>
                Whether you operate solar installations, build clean-energy infrastructure, or want to collaborate on
                R&amp;D, we welcome thoughtful discussions.
              </p>
            </div>
            <div class="final-cta-actions">
              <div class="final-cta-buttons">
                ${renderButton({
                  label: 'Explore SCR Alpha A1',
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
 * Mounts Home page interactive systems (3D Hero, Product Stage tab toggle, GSAP ScrollTrigger)
 * and returns a single cleanup handle for hash navigation.
 */
export function mountHomePage() {
  const heroCleanup = mountCinematicHero();
  const sectionsRoot = document.getElementById('home-sections-root');
  const scrollCleanup = initHomeScrollAnimations(sectionsRoot);

  // Interactive Concept Render <-> Prototype Video switcher (Section 3)
  const stageTabs = document.querySelectorAll('[data-stage-tab]');
  const blueprintPanel = document.getElementById('stage-panel-blueprint');
  const videoPanel = document.getElementById('stage-panel-video');
  const captionEl = document.getElementById('stage-caption');
  const videoEl = document.getElementById('home-prototype-video');

  const stageController = new AbortController();
  stageTabs.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const mode = btn.getAttribute('data-stage-tab');
        const showVideo = mode === 'video';

        stageTabs.forEach((tab) => {
          const active = tab === btn;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', String(active));
        });

        if (blueprintPanel) blueprintPanel.hidden = showVideo;
        if (videoPanel) videoPanel.hidden = !showVideo;
        if (captionEl) {
          captionEl.textContent = showVideo
            ? 'FIELD PROTOTYPE CLIP · SCR-001'
            : 'CONCEPT RENDER · CAD PENDING';
        }

        if (videoEl) {
          if (showVideo) {
            videoEl.play().catch(() => {});
          } else {
            videoEl.pause();
          }
        }
      },
      { signal: stageController.signal }
    );
  });

  return () => {
    stageController.abort();
    if (videoEl) {
      videoEl.pause();
      videoEl.innerHTML = '';
      videoEl.removeAttribute('src');
      videoEl.load();
    }
    scrollCleanup();
    heroCleanup();
  };
}
