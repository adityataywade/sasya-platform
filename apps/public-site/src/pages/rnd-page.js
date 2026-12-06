import { RND_DOMAINS, RND_VALIDATION_MATRIX } from '../data/company-pages.js';
import {
  renderEyebrow,
  renderButton,
  renderSectionHeading,
  renderStatusLabel,
  escapeHtml,
} from '../components/ui.js';
import { initScrollReveals } from '../animations/scroll-reveal.js';

const DIAGRAM_NODES = {
  field: {
    badge: '01 · PHYSICAL LAYER',
    title: 'Solar Array & Dry-Sweep Mechanics',
    description:
      'Gantry rails engage module perimeter framing while helical microfiber brushing sweeps surface dust without glass point-loading.',
  },
  embedded: {
    badge: '02 · EMBEDDED CONTROL (EXPERIMENTAL → PLANNED)',
    title: 'ESP8266 Prototype → ESP32-S3 Architecture',
    description:
      'Onboard microcontroller polls ultrasonic distance and environmental sensors, manages PWM actuation, and respects physical E-stop interlocks.',
  },
  telemetry: {
    badge: '03 · TELEMETRY CONTRACT',
    title: 'Structured Data Validation & Safety',
    description:
      'Telemetry packets follow a strict contract where missing sensors remain null and stale updates (>5 min) automatically lock remote controls.',
  },
  software: {
    badge: '04 · CONNECTED SOFTWARE',
    title: 'Operational Digital Twin & Simulation',
    description:
      'Web portals visualize machine position, cycle states, and synthetic 1 Hz simulation runs for pre-deployment verification.',
  },
};

function renderRndArchitectureDiagram() {
  return `
    <svg viewBox="0 0 760 250" fill="none" xmlns="http://www.w3.org/2000/svg" class="rnd-diagram-svg" role="img" aria-label="Interactive Sasya R&D system flow from field robotics to connected telemetry software">
      <rect width="760" height="250" rx="4" fill="#0A1522"/>
      <!-- Connecting Lines -->
      <line x1="175" y1="125" x2="215" y2="125" stroke="#4CA83D" stroke-width="2" stroke-dasharray="4 4" class="rnd-svg-link" data-svg-link="0"/>
      <line x1="365" y1="125" x2="405" y2="125" stroke="#4CA83D" stroke-width="2" stroke-dasharray="4 4" class="rnd-svg-link" data-svg-link="1"/>
      <line x1="555" y1="125" x2="595" y2="125" stroke="#A7D88E" stroke-width="2" stroke-dasharray="4 4" class="rnd-svg-link" data-svg-link="2"/>

      <!-- Node 1: Field Hardware -->
      <g class="rnd-svg-node is-active" data-svg-node="field" tabindex="0" role="button" aria-label="Inspect 01 Field layer">
        <rect x="25" y="55" width="150" height="140" rx="4" fill="#162B40" stroke="#4CA83D" stroke-width="1.8"/>
        <text x="42" y="84" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="11">01 · FIELD</text>
        <text x="42" y="110" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="600">SCR Alpha A1</text>
        <text x="42" y="132" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">6063 Gantry</text>
        <text x="42" y="150" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">Helical Brush</text>
        <text x="42" y="176" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="10">PROTOTYPE</text>
      </g>

      <!-- Node 2: Embedded -->
      <g class="rnd-svg-node" data-svg-node="embedded" tabindex="0" role="button" aria-label="Inspect 02 Embedded layer">
        <rect x="215" y="55" width="150" height="140" rx="4" fill="#162B40" stroke="#2D4966" stroke-width="1.5"/>
        <text x="232" y="84" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="11">02 · EMBEDDED</text>
        <text x="232" y="110" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="600">ESP8266 / S3</text>
        <text x="232" y="132" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">Ultrasonic + DHT22</text>
        <text x="232" y="150" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">Physical E-Stop</text>
        <text x="232" y="176" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="10">EXPERIMENTAL</text>
      </g>

      <!-- Node 3: Telemetry Contract -->
      <g class="rnd-svg-node" data-svg-node="telemetry" tabindex="0" role="button" aria-label="Inspect 03 Telemetry layer">
        <rect x="405" y="55" width="150" height="140" rx="4" fill="#162B40" stroke="#2D4966" stroke-width="1.5"/>
        <text x="422" y="84" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="11">03 · TELEMETRY</text>
        <text x="422" y="110" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="600">Schema v1</text>
        <text x="422" y="132" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">Null-safe fields</text>
        <text x="422" y="150" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">&gt;5m Stale Freeze</text>
        <text x="422" y="176" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="10">VALIDATED</text>
      </g>

      <!-- Node 4: Connected Software -->
      <g class="rnd-svg-node" data-svg-node="software" tabindex="0" role="button" aria-label="Inspect 04 Software layer">
        <rect x="595" y="55" width="140" height="140" rx="4" fill="#162B40" stroke="#2D4966" stroke-width="1.5"/>
        <text x="612" y="84" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="11">04 · SOFTWARE</text>
        <text x="612" y="110" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="600">Digital Twin</text>
        <text x="612" y="132" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">Cycle Control</text>
        <text x="612" y="150" fill="#B6C6D6" font-family="Inter, sans-serif" font-size="12">1 Hz Simulator</text>
        <text x="612" y="176" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="10">ACTIVE</text>
      </g>
    </svg>
  `;
}

export function renderRndPage() {
  const defaultNode = DIAGRAM_NODES.field;

  return `
    <section class="page-hero" aria-labelledby="rnd-hero-title">
      <div class="container">
        ${renderEyebrow('Sasya Research & Development', { dark: true })}
        <h1 class="display-hero" id="rnd-hero-title" style="margin-top: var(--space-3); max-width: 18ch;">
          Connected hardware and software engineering.
        </h1>
        <p class="text-lead" style="margin-top: var(--space-4); max-width: 58ch; color: var(--ink-on-dark-muted);">
          Our R&amp;D lab investigates solar automation mechanics, ESP8266/ESP32-S3 embedded control, sensor validation,
          and digital-twin telemetry—openly distinguishing experimental work from proven components.
        </p>
        <div class="actions">
          ${renderButton({
            label: 'Inspect SCR Alpha A1',
            href: '#/products',
            variant: 'primary',
            arrow: '↗',
          })}
          ${renderButton({
            label: 'Discuss R&D collaboration',
            href: '#/contact',
            variant: 'on-dark',
          })}
        </div>
      </div>
    </section>

    <div id="rnd-page-root">
      <!-- System Concept Flow Diagram -->
      <section class="section section--white" aria-labelledby="rnd-arch-title" data-reveal-single>
        <div class="container">
          ${renderSectionHeading({
            eyebrow: '01 / System Concept Flow',
            title: 'From photovoltaic surface to operational visibility.',
            intro:
              'Click any layer or node below to inspect how field mechanics, embedded safety, and validated telemetry connect.',
          })}

          <div class="rnd-diagram-card" id="rnd-arch-title">
            <div class="rnd-diagram-bar">
              <span class="tech-label" style="color: var(--color-soft-green);">INTERACTIVE ARCHITECTURE FLOW</span>
              <div class="product-stage-tabs" role="tablist" aria-label="Architecture layer inspector">
                <button type="button" class="stage-tab-btn is-active" role="tab" aria-selected="true" data-rnd-node="field">01 Field</button>
                <button type="button" class="stage-tab-btn" role="tab" aria-selected="false" data-rnd-node="embedded">02 Embedded</button>
                <button type="button" class="stage-tab-btn" role="tab" aria-selected="false" data-rnd-node="telemetry">03 Telemetry</button>
                <button type="button" class="stage-tab-btn" role="tab" aria-selected="false" data-rnd-node="software">04 Software</button>
              </div>
            </div>
            <div class="rnd-diagram-body">
              ${renderRndArchitectureDiagram()}
              <div style="margin-top: var(--space-5); padding-top: var(--space-4); border-top: 1px solid var(--border-dark);" aria-live="polite">
                <span class="tech-label" id="rnd-node-badge" style="color: var(--color-soft-green);">${escapeHtml(defaultNode.badge)}</span>
                <h3 id="rnd-node-title" style="color: var(--color-white); margin-top: var(--space-1);">${escapeHtml(defaultNode.title)}</h3>
                <p id="rnd-node-desc" style="color: var(--ink-on-dark-muted); margin-top: var(--space-2); max-width: 70ch;">
                  ${escapeHtml(defaultNode.description)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Six R&D Focus Areas -->
      <section class="section section--cream" aria-labelledby="rnd-domains-title" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '02 / Engineering Focus',
              title: 'Core research & development pillars.',
              intro:
                'Each discipline carries an explicit status badge separating prototype-tested elements from experimental or planned R&D.',
            })}
          </div>

          <div class="rnd-domain-matrix" id="rnd-domains-title">
            ${RND_DOMAINS.map(
              (domain) => `
              <article class="rnd-domain-cell" data-reveal>
                <div class="rnd-domain-head">
                  <span class="subsystem-code">${escapeHtml(domain.code)}</span>
                  ${renderStatusLabel(domain.statusKey, domain.statusLabel)}
                </div>
                <h3 class="heading-card">${escapeHtml(domain.title)}</h3>
                <p>${escapeHtml(domain.summary)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- Engineering Validation Ledger -->
      <section class="section section--navy" aria-labelledby="rnd-validation-title" data-reveal-single>
        <div class="container">
          ${renderSectionHeading({
            eyebrow: '03 / Validation Status',
            title: 'Experimental vs. validated engineering ledger.',
            intro:
              'Clear tracking across hardware prototypes, firmware experiments, and connected software contracts.',
            dark: true,
          })}

          <div class="rnd-validation-table" id="rnd-validation-title">
            ${RND_VALIDATION_MATRIX.map(
              (row) => `
              <div class="rnd-validation-row">
                <strong>${escapeHtml(row.area)}</strong>
                <div>${renderStatusLabel(row.statusKey, row.classification, { dark: true })}</div>
                <p>${escapeHtml(row.note)}</p>
              </div>`
            ).join('')}
          </div>
        </div>
      </section>
    </div>
  `;
}

export function mountRndPage() {
  const abortController = new AbortController();
  const { signal } = abortController;

  const buttons = document.querySelectorAll('[data-rnd-node]');
  const svgNodes = document.querySelectorAll('[data-svg-node]');
  const svgLinks = document.querySelectorAll('[data-svg-link]');
  const badgeEl = document.getElementById('rnd-node-badge');
  const titleEl = document.getElementById('rnd-node-title');
  const descEl = document.getElementById('rnd-node-desc');

  const nodeOrder = ['field', 'embedded', 'telemetry', 'software'];

  const selectNode = (key) => {
    const info = DIAGRAM_NODES[key];
    if (!info) return;
    const activeIdx = nodeOrder.indexOf(key);

    buttons.forEach((b) => {
      const active = b.getAttribute('data-rnd-node') === key;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });

    svgNodes.forEach((node) => {
      const active = node.getAttribute('data-svg-node') === key;
      node.classList.toggle('is-active', active);
      const rect = node.querySelector('rect');
      if (rect) {
        rect.setAttribute('stroke', active ? '#4CA83D' : '#2D4966');
        rect.setAttribute('stroke-width', active ? '2' : '1.5');
        rect.setAttribute('fill', active ? '#1D3854' : '#162B40');
      }
    });

    svgLinks.forEach((link, idx) => {
      const lit = idx < activeIdx;
      link.setAttribute('stroke', lit ? '#A7D88E' : '#365A7D');
      link.classList.toggle('is-lit', lit);
    });

    if (badgeEl) badgeEl.textContent = info.badge;
    if (titleEl) titleEl.textContent = info.title;
    if (descEl) descEl.textContent = info.description;
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => selectNode(btn.getAttribute('data-rnd-node')), { signal });
  });

  svgNodes.forEach((node) => {
    const key = node.getAttribute('data-svg-node');
    node.addEventListener('click', () => selectNode(key), { signal });
    node.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectNode(key);
        }
      },
      { signal }
    );
  });

  selectNode('field');
  const scrollCleanup = initScrollReveals(document.getElementById('rnd-page-root'));

  return () => {
    abortController.abort();
    scrollCleanup();
  };
}
