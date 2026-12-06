import { CONTACT_EMAIL } from '../data/site-config.js';
import { ABOUT_VALUES, ABOUT_JOURNEY } from '../data/company-pages.js';
import {
  renderEyebrow,
  renderButton,
  renderSectionHeading,
  renderStatusLabel,
  escapeHtml,
} from '../components/ui.js';
import { initScrollReveals } from '../animations/scroll-reveal.js';

export function renderAboutPage() {
  return `
    <section class="page-hero" aria-labelledby="about-hero-title">
      <div class="container about-hero-layout">
        <div>
          ${renderEyebrow('About Sasya Innovations', { dark: true })}
          <h1 class="display-hero" id="about-hero-title" style="margin-top: var(--space-3);">
            Curiosity with purpose.
          </h1>
          <p class="text-lead" style="margin-top: var(--space-4); max-width: 56ch; color: var(--ink-on-dark-muted);">
            Sasya Innovations is an early-stage solar robotics and connected-systems company building practical,
            maintainable hardware and software for renewable-energy care.
          </p>
        </div>
        <aside class="about-hero-quote">
          <span class="tech-label" style="color: var(--color-soft-green);">Guiding Ethos</span>
          <p>
            &ldquo;Smartly made, with love — built with curiosity, engineered with purpose.&rdquo;
          </p>
        </aside>
      </div>
    </section>

    <div id="about-page-root">
      <!-- Company Introduction -->
      <section class="section section--white" aria-labelledby="about-intro-title" data-reveal-group>
        <div class="container split-layout">
          <div data-reveal>
            ${renderEyebrow('01 / Who We Are')}
            <h2 class="heading-section" id="about-intro-title" style="margin-top: var(--space-3);">
              Practical robotics grounded in real site needs.
            </h2>
          </div>
          <div data-reveal>
            <p class="text-lead">
              Renewable energy infrastructure depends on consistent physical upkeep, yet maintenance on pitched
              rooftops and utility photovoltaic strings remains labor-intensive and water-dependent.
            </p>
            <p class="text-muted" style="margin-top: var(--space-4);">
              Sasya Innovations explores how lightweight mechanical engineering, embedded electronics, and transparent
              telemetry software can simplify solar care—starting with our flagship SCR Alpha A1 concept platform.
            </p>
          </div>
        </div>
      </section>

      <!-- Mission & Vision -->
      <section class="section section--cream" aria-labelledby="about-mv-title" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '02 / Mission & Vision',
              title: 'Direction built for longevity.',
            })}
          </div>
          <div class="mission-vision-split" id="about-mv-title">
            <article class="mission-panel" data-reveal>
              ${renderEyebrow('Our Mission')}
              <h3 class="heading-card">Make solar-care robotics understandable and field-ready.</h3>
              <p class="text-muted">
                Engineer dependable dry-sweep cleaning hardware paired with honest telemetry software so site operators
                and technicians can deploy, inspect, and maintain automated systems with confidence.
              </p>
            </article>
            <article class="vision-panel" data-reveal>
              ${renderEyebrow('Our Vision', { dark: true })}
              <h3 class="heading-card">Resilient renewable infrastructure powered by thoughtful automation.</h3>
              <p>
                Advance clean-energy resilience by uniting mechanical simplicity, water-conscious maintenance, and
                transparent machine diagnostics across distributed solar installations.
              </p>
            </article>
          </div>
        </div>
      </section>

      <!-- Engineering Philosophy & Innovation Approach -->
      <section class="section section--white" aria-labelledby="about-phil-title" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '03 / Engineering Philosophy & Approach',
              title: 'How we innovate without cutting corners.',
              intro:
                'Every concept begins as an engineering hypothesis, moves into physical prototyping, and earns trust only through verifiable testing.',
            })}
          </div>

          <div class="about-values-band" id="about-phil-title">
            ${ABOUT_VALUES.map(
              (val) => `
              <article class="about-value-col" data-reveal>
                <span class="about-value-num">${escapeHtml(val.code)}</span>
                <h3 class="heading-card">${escapeHtml(val.title)}</h3>
                <p class="text-muted">${escapeHtml(val.detail)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- Company Journey -->
      <section class="section section--navy" aria-labelledby="about-journey-title" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '04 / Company Journey',
              title: 'Measured progress from concept to validation.',
              dark: true,
            })}
          </div>

          <div class="journey-rail" id="about-journey-title">
            ${ABOUT_JOURNEY.map(
              (item) => `
              <article class="journey-rail-item" data-reveal>
                <span class="journey-rail-node ${item.statusKey === 'online' ? 'is-active' : ''}" aria-hidden="true"></span>
                <div class="journey-stage">
                  <span class="journey-stage-code">${escapeHtml(item.stage)}</span>
                  ${renderStatusLabel(item.statusKey, item.statusLabel, { dark: true })}
                </div>
                <div class="journey-body">
                  <h3>${escapeHtml(item.title)}</h3>
                  <p>${escapeHtml(item.detail)}</p>
                </div>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- Team (Verified Info Only) -->
      <section class="section section--cream" aria-labelledby="about-team-title" data-reveal-single>
        <div class="container">
          ${renderSectionHeading({
            eyebrow: '05 / Leadership & Collaboration',
            title: 'Founder-led engineering.',
            intro:
              'We publish only verified team details rather than placeholder profiles as Sasya builds its core engineering group.',
          })}

          <article class="team-verified-card" id="about-team-title">
            <img
              src="./assets/sasya.png"
              alt="Sasya Innovations emblem"
              class="team-seal-badge"
              width="84"
              height="84"
            />
            <div>
              <span class="tech-label" style="color: var(--color-green-accessible);">Founder &amp; Project Lead</span>
              <h3 class="heading-card" style="margin-top: var(--space-1);">Aditya Taywade · Sasya Innovations</h3>
              <p class="text-muted" style="margin-top: var(--space-2); max-width: 62ch;">
                Leading product architecture, SCR Alpha A1 prototype development, and connected telemetry integration.
                Collaborators interested in robotics, embedded electronics, or renewable operations can connect directly.
              </p>
              <div class="actions" style="margin-top: var(--space-4);">
                ${renderButton({
                  label: 'Contact Sasya',
                  href: '#/contact',
                  variant: 'primary',
                  size: 'sm',
                  arrow: '↗',
                })}
                ${renderButton({
                  label: 'Email directly',
                  href: `mailto:${CONTACT_EMAIL}`,
                  variant: 'outline',
                  size: 'sm',
                })}
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  `;
}

export function mountAboutPage() {
  return initScrollReveals(document.getElementById('about-page-root'));
}
