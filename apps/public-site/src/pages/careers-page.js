import { CONTACT_EMAIL } from '../data/site-config.js';
import { CAREERS_INTEREST_AREAS } from '../data/company-pages.js';
import {
  validateAndSanitizeEnquiry,
  createEnquiryDispatcher,
} from '../services/enquiry-service.js';
import {
  renderEyebrow,
  renderButton,
  renderSectionHeading,
  renderStatusLabel,
  escapeHtml,
} from '../components/ui.js';
import { initScrollReveals } from '../animations/scroll-reveal.js';

export function renderCareersPage() {
  return `
    <section class="page-hero page-hero--cream" aria-labelledby="careers-hero-title">
      <div class="container">
        ${renderEyebrow('Careers at Sasya')}
        <h1 class="display-hero" id="careers-hero-title" style="margin-top: var(--space-3); max-width: 18ch;">
          Build what matters.
        </h1>
        <p class="text-lead" style="margin-top: var(--space-4); max-width: 58ch;">
          We welcome conversations with engineers, tinkerers, and problem solvers who care deeply about
          robotics, embedded electronics, clean software, and renewable energy.
        </p>
        <div class="actions">
          ${renderButton({
            label: 'Submit expression of interest',
            href: '#/careers?section=careers-eoi',
            variant: 'primary',
            arrow: '↓',
          })}
          ${renderButton({
            label: 'Explore Sasya R&D',
            href: '#/rnd',
            variant: 'outline',
          })}
        </div>
      </div>
    </section>

    <div id="careers-page-root">
      <!-- Current Hiring Status (Honest) -->
      <section class="section section--white" aria-labelledby="careers-status-title" data-reveal-single>
        <div class="container">
          <div class="careers-status-banner">
            <div>
              <span class="tech-label" style="color: var(--color-green-accessible);">Current Hiring Status</span>
              <h2 class="heading-card" id="careers-status-title" style="margin-top: var(--space-1);">
                No published open positions at this time
              </h2>
              <p class="text-muted" style="margin-top: var(--space-1); max-width: 62ch;">
                Sasya Innovations is currently focused on SCR Alpha A1 R&amp;D validation. While we do not list
                formal openings today, you can share your background below for future engineering collaborations.
              </p>
            </div>
            ${renderStatusLabel('pending', 'Expressions of Interest Open')}
          </div>
        </div>
      </section>

      <!-- Areas of Interest -->
      <section class="section section--navy" aria-labelledby="careers-areas-title" data-reveal-group>
        <div class="container">
          <div data-reveal>
            ${renderSectionHeading({
              eyebrow: '01 / Disciplines',
              title: 'Areas of engineering & technology interest.',
              intro:
                'Where our ongoing R&D naturally intersects with mechanical, embedded, software, and field disciplines.',
              dark: true,
            })}
          </div>

          <div class="careers-areas-grid" id="careers-areas-title">
            ${CAREERS_INTEREST_AREAS.map(
              (area) => `
              <article class="careers-area-card" data-reveal>
                <span>${escapeHtml(area.code)}</span>
                <h3>${escapeHtml(area.title)}</h3>
                <p>${escapeHtml(area.focus)}</p>
              </article>`
            ).join('')}
          </div>
        </div>
      </section>

      <!-- Expression of Interest Form -->
      <section class="section section--cream" id="careers-eoi" aria-labelledby="careers-eoi-title" data-reveal-single>
        <div class="container careers-eoi-layout">
          <div>
            ${renderEyebrow('02 / Connect')}
            <h2 class="heading-section" id="careers-eoi-title" style="margin-top: var(--space-3);">
              Share an expression of interest.
            </h2>
            <p class="text-lead" style="margin-top: var(--space-4);">
              Tell us about what you enjoy building—whether hardware rigs, microcontroller firmware, or web
              telemetry interfaces.
            </p>
            <div class="careers-eoi-note">
              <strong>Transparent submission note:</strong> Preparing this form validates your details and generates a
              formatted email draft for <strong>${escapeHtml(CONTACT_EMAIL)}</strong> until a dedicated applicant system is deployed.
            </div>
          </div>

          <form class="enquiry-panel enquiry-form" id="careers-eoi-form" novalidate>
            <div class="honeypot-field" aria-hidden="true">
              <label for="eoi-website">Leave this field empty</label>
              <input id="eoi-website" name="website" type="text" tabindex="-1" autocomplete="off" />
            </div>
            <div class="form-grid">
              <div class="field">
                <label for="eoi-name">Full name <span class="required-mark" aria-hidden="true">*</span></label>
                <input id="eoi-name" name="name" type="text" autocomplete="name" maxlength="100" required />
              </div>
              <div class="field">
                <label for="eoi-email">Email address <span class="required-mark" aria-hidden="true">*</span></label>
                <input id="eoi-email" name="email" type="email" autocomplete="email" maxlength="160" required />
              </div>
              <div class="field">
                <label for="eoi-area">Primary area of interest</label>
                <select id="eoi-area" name="area">
                  ${CAREERS_INTEREST_AREAS.map(
                    (area) => `<option value="${escapeHtml(area.title)}">${escapeHtml(area.title)}</option>`
                  ).join('')}
                  <option value="General / Cross-Disciplinary">General / Cross-Disciplinary</option>
                </select>
              </div>
              <div class="field">
                <label for="eoi-link">Portfolio, GitHub, or LinkedIn <span class="field-optional">(optional)</span></label>
                <input id="eoi-link" name="link" type="url" maxlength="200" placeholder="https://" />
              </div>
              <div class="field full">
                <label for="eoi-note">What would you like to work on with Sasya? <span class="required-mark" aria-hidden="true">*</span></label>
                <textarea id="eoi-note" name="note" maxlength="2500" required></textarea>
              </div>
            </div>
            <div>
              ${renderButton({
                label: 'Submit expression of interest',
                type: 'submit',
                variant: 'primary',
                arrow: '↗',
                id: 'eoi-submit-btn',
              })}
            </div>
            <div id="eoi-status" class="notice" role="status" aria-live="polite" hidden></div>
          </form>
        </div>
      </section>
    </div>
  `;
}

export function mountCareersPage() {
  const abortController = new AbortController();
  const { signal } = abortController;
  const renderedAt = Date.now();

  const endpointUrl =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ENQUIRY_ENDPOINT) || '';
  const dispatcher = createEnquiryDispatcher({
    endpointUrl,
    recipientEmail: CONTACT_EMAIL,
  });

  const form = document.getElementById('careers-eoi-form');
  const submitBtn = document.getElementById('eoi-submit-btn');
  const statusEl = document.getElementById('eoi-status');
  const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

  form?.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      if (!statusEl || dispatcher.isInFlight()) return;

      const area = document.getElementById('eoi-area')?.value || '';
      const link = document.getElementById('eoi-link')?.value.trim() || '';
      const rawNote = document.getElementById('eoi-note')?.value.trim() || '';
      const composedMessage = `Area of Interest: ${area}\nPortfolio/Link: ${link || 'Not provided'}\n\n${rawNote}`;

      const validation = validateAndSanitizeEnquiry(
        {
          honeypot: document.getElementById('eoi-website')?.value || '',
          name: document.getElementById('eoi-name')?.value || '',
          email: document.getElementById('eoi-email')?.value || '',
          category: 'Careers enquiries',
          message: rawNote.length >= 15 ? composedMessage : rawNote,
        },
        { elapsedMs: Date.now() - renderedAt }
      );

      if (!validation.valid) {
        statusEl.hidden = false;
        statusEl.className = 'notice notice--error';
        statusEl.textContent =
          validation.errors.form ||
          validation.errors.name ||
          validation.errors.email ||
          validation.errors.message ||
          'Please check your details before submitting.';
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      const result = await dispatcher.submit(validation.data);

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }

      statusEl.hidden = false;
      if (result.status === 'delivered') {
        statusEl.className = 'notice notice--success';
        statusEl.innerHTML = `<strong>Expression of interest sent.</strong> ${escapeHtml(result.message)}`;
        form.reset();
      } else if (result.status === 'prepared') {
        statusEl.className = 'notice notice--warning';
        statusEl.innerHTML = `
          <div>${escapeHtml(result.message)}</div>
          <div class="notice-actions">
            <a class="btn btn-primary btn-sm" href="${escapeHtml(result.mailtoHref)}">Open prepared email ↗</a>
          </div>
        `;
      } else if (result.status === 'duplicate') {
        statusEl.className = 'notice notice--warning';
        statusEl.textContent = result.message;
      } else {
        statusEl.className = 'notice notice--error';
        statusEl.innerHTML = `
          <div><strong>Delivery failed:</strong> ${escapeHtml(result.message)}</div>
          ${
            result.mailtoHref
              ? `<div class="notice-actions"><a class="btn btn-outline btn-sm" href="${escapeHtml(result.mailtoHref)}">Send directly via email ↗</a></div>`
              : ''
          }
        `;
      }
    },
    { signal }
  );

  const scrollCleanup = initScrollReveals(document.getElementById('careers-page-root'));

  return () => {
    abortController.abort();
    scrollCleanup();
  };
}
