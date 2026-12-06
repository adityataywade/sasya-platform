import { CONTACT_EMAIL } from '../data/site-config.js';
import { ENQUIRY_CATEGORIES } from '../services/enquiry-service.js';
import {
  renderEyebrow,
  renderEnquiryForm,
  bindEnquiryForm,
  escapeHtml,
} from '../components/ui.js';
import { initScrollReveals } from '../animations/scroll-reveal.js';

const CATEGORY_DESCRIPTIONS = {
  'General enquiries': 'Questions about Sasya Innovations, company updates, or media requests.',
  'Product enquiries': 'SCR Alpha A1 concept discussions, site dimensions, and R&D timelines.',
  'Business partnerships': 'Solar EPCs, commercial asset owners, and pilot site collaboration.',
  'Engineering collaboration': 'Hardware, embedded firmware, and renewable-energy R&D exchange.',
  'Careers enquiries': 'Expressions of interest across robotics, electronics, and software.',
};

export function renderContactPage(draft = {}) {
  const defaultCategory = draft.category || 'General enquiries';

  return `
    <section class="page-hero" aria-labelledby="contact-hero-title">
      <div class="container">
        ${renderEyebrow('Contact Sasya Innovations', { dark: true })}
        <h1 class="display-hero" id="contact-hero-title" style="margin-top: var(--space-3); max-width: 18ch;">
          Start a conversation.
        </h1>
        <p class="text-lead" style="margin-top: var(--space-4); max-width: 56ch; color: var(--ink-on-dark-muted);">
          Reach out for general questions, SCR Alpha A1 product discussions, business partnerships,
          engineering collaboration, or careers enquiries.
        </p>
      </div>
    </section>

    <div id="contact-page-root">
      <section class="section section--cream" aria-labelledby="contact-form-heading" data-reveal-group>
        <div class="container contact-layout">
          <aside class="contact-sidebar" aria-label="Verified channels and enquiry topics" data-reveal>
            <div class="contact-channels-card">
              <span class="tech-label" style="color: var(--color-soft-green);">Verified Contact Details</span>
              <dl style="margin: 0; display: grid; gap: var(--space-3);">
                <div class="contact-channel-item">
                  <dt>Email</dt>
                  <dd class="contact-email-row">
                    <a href="mailto:${escapeHtml(CONTACT_EMAIL)}">${escapeHtml(CONTACT_EMAIL)}</a>
                    <button type="button" class="contact-copy-btn" id="copy-contact-email" aria-label="Copy email address">
                      Copy
                    </button>
                  </dd>
                </div>
                <div class="contact-channel-item">
                  <dt>Instagram</dt>
                  <dd>
                    <a href="https://www.instagram.com/aditya_taywade123" target="_blank" rel="noopener noreferrer">
                      @aditya_taywade123 ↗
                    </a>
                  </dd>
                </div>
                <div class="contact-channel-item">
                  <dt>Operations Focus</dt>
                  <dd>India · Solar Robotics &amp; Telemetry R&amp;D</dd>
                </div>
              </dl>
            </div>

            <div class="card">
              <span class="tech-label" style="color: var(--color-green-accessible);">Choose Enquiry Topic</span>
              <div class="contact-topics-list" style="margin-top: var(--space-3);" role="group" aria-label="Enquiry category quick select">
                ${ENQUIRY_CATEGORIES.map(
                  (cat) => `
                  <button
                    type="button"
                    class="contact-topic-btn ${cat === defaultCategory ? 'is-active' : ''}"
                    data-select-category="${escapeHtml(cat)}"
                  >
                    <span>${escapeHtml(cat)}</span>
                    <span aria-hidden="true">→</span>
                  </button>`
                ).join('')}
              </div>
              <p class="text-muted" id="contact-topic-hint" style="margin-top: var(--space-3); font-size: 0.88rem;">
                ${escapeHtml(CATEGORY_DESCRIPTIONS[defaultCategory] || '')}
              </p>
            </div>
          </aside>

          <div class="enquiry-panel" data-reveal>
            <div class="enquiry-panel-header">
              <h2 class="heading-card" id="contact-form-heading">Send an enquiry</h2>
              <span class="tech-label">VALIDATED FORM</span>
            </div>
            ${renderEnquiryForm({
              formId: 'contact-form',
              defaultCategory,
              defaultMessage: draft.message || '',
              defaultSiteType: draft.siteType || '',
              defaultPanelCount: draft.panelCount || '',
              defaultArrayNotes: draft.arrayNotes || '',
              submitLabel: 'Send enquiry',
            })}
          </div>
        </div>
      </section>
    </div>
  `;
}

export function mountContactPage() {
  const abortController = new AbortController();
  const { signal } = abortController;

  const scrollCleanup = initScrollReveals(document.getElementById('contact-page-root'));
  const form = document.getElementById('contact-form');
  const unbindForm = bindEnquiryForm(form, CONTACT_EMAIL);

  const copyEmailBtn = document.getElementById('copy-contact-email');
  copyEmailBtn?.addEventListener(
    'click',
    async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
        copyEmailBtn.textContent = 'Copied';
        setTimeout(() => {
          copyEmailBtn.textContent = 'Copy';
        }, 2000);
      } catch {
        copyEmailBtn.textContent = 'Unavailable';
      }
    },
    { signal }
  );

  const categorySelect = document.getElementById('contact-form-category');
  const topicButtons = document.querySelectorAll('[data-select-category]');
  const topicHint = document.getElementById('contact-topic-hint');

  const syncTopicButtons = (cat) => {
    topicButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-select-category') === cat);
    });
    if (topicHint && CATEGORY_DESCRIPTIONS[cat]) {
      topicHint.textContent = CATEGORY_DESCRIPTIONS[cat];
    }
  };

  topicButtons.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const cat = btn.getAttribute('data-select-category');
        if (!cat || !categorySelect) return;
        categorySelect.value = cat;
        categorySelect.dispatchEvent(new Event('change'));
        syncTopicButtons(cat);
        document.getElementById('contact-form-name')?.focus();
      },
      { signal }
    );
  });

  categorySelect?.addEventListener(
    'change',
    () => syncTopicButtons(categorySelect.value),
    { signal }
  );

  return () => {
    abortController.abort();
    scrollCleanup();
    unbindForm();
  };
}
