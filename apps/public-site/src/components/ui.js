/**
 * Sasya Innovations Public Site — Reusable Design System Component Builders
 * Reuses @sasya/shared-ui icons/badges where practical without duplicating portal logic.
 */
import { createStatusBadge, ICONS } from '@sasya/shared-ui';
import {
  ENQUIRY_CATEGORIES,
  INSTALLATION_TYPES,
  validateAndSanitizeEnquiry,
  createEnquiryDispatcher,
} from '../services/enquiry-service.js';

/**
 * Escapes HTML special characters for safe template interpolation.
 * @param {string} value
 */
export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders an eyebrow label with optional dark-surface styling.
 */
export function renderEyebrow(text, { dark = false } = {}) {
  return `<span class="eyebrow ${dark ? 'eyebrow--dark' : ''}">${escapeHtml(text)}</span>`;
}

/**
 * Renders a reusable button or link CTA.
 */
export function renderButton({
  label,
  href = '',
  type = 'button',
  variant = 'primary',
  size = '',
  arrow = '',
  id = '',
} = {}) {
  const classes = ['btn', `btn-${variant}`, size ? `btn-${size}` : ''].filter(Boolean).join(' ');
  const idAttr = id ? ` id="${escapeHtml(id)}"` : '';
  const arrowMarkup = arrow ? `<span class="btn-arrow" aria-hidden="true">${escapeHtml(arrow)}</span>` : '';

  if (href) {
    return `<a class="${classes}" href="${escapeHtml(href)}"${idAttr}>${escapeHtml(label)}${arrowMarkup}</a>`;
  }
  return `<button class="${classes}" type="${escapeHtml(type)}"${idAttr}>${escapeHtml(label)}${arrowMarkup}</button>`;
}

/**
 * Renders a section heading block (standard or split layout).
 */
export function renderSectionHeading({
  eyebrow = '',
  title = '',
  intro = '',
  dark = false,
  actionHtml = '',
} = {}) {
  const eyebrowHtml = eyebrow ? renderEyebrow(eyebrow, { dark }) : '';
  const introHtml = intro ? `<p class="text-lead">${escapeHtml(intro)}</p>` : '';

  if (actionHtml) {
    return `
      <div class="section-heading section-heading--split">
        <div class="section-heading-copy">
          ${eyebrowHtml}
          <h2 class="heading-section">${escapeHtml(title)}</h2>
          ${introHtml}
        </div>
        <div>${actionHtml}</div>
      </div>
    `;
  }

  return `
    <div class="section-heading">
      ${eyebrowHtml}
      <h2 class="heading-section">${escapeHtml(title)}</h2>
      ${introHtml}
    </div>
  `;
}

/**
 * Renders a status label reusing @sasya/shared-ui status badge taxonomy.
 */
export function renderStatusLabel(statusKey, customLabel, { dark = false } = {}) {
  const badge = createStatusBadge(statusKey, customLabel);
  badge.classList.add('status-label');
  if (statusKey === 'online' || statusKey === 'healthy' || statusKey === 'active') {
    badge.classList.add('status-label--active');
  } else if (statusKey === 'warning') {
    badge.classList.add('status-label--warning');
  }
  if (dark) {
    badge.classList.add('status-label--dark');
  }
  return badge.outerHTML;
}

/**
 * Renders a feature card with shared SVG icon, index label, copy, and link.
 */
export function renderFeatureCard({
  iconKey = 'robot',
  index = '',
  title = '',
  description = '',
  linkLabel = '',
  linkHref = '',
} = {}) {
  const iconSvg = ICONS[iconKey] || ICONS.robot;
  return `
    <article class="feature-card">
      <div class="feature-card-top">
        <div class="feature-icon" aria-hidden="true">${iconSvg}</div>
        ${index ? `<span class="feature-index">${escapeHtml(index)}</span>` : ''}
      </div>
      <h3 class="heading-card">${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      ${
        linkLabel && linkHref
          ? `<a class="text-link" href="${escapeHtml(linkHref)}">${escapeHtml(linkLabel)} <span aria-hidden="true">&rarr;</span></a>`
          : ''
      }
    </article>
  `;
}

/**
 * Renders a structured product card with status badge, key metrics, and CTA.
 */
export function renderProductCard({
  eyebrow = '',
  name = '',
  statusKey = 'pending',
  statusLabel = 'In Development',
  summary = '',
  highlights = [],
  ctaLabel = '',
  ctaHref = '',
  dark = false,
} = {}) {
  return `
    <article class="product-card ${dark ? 'product-card--dark' : ''}">
      <div class="product-card-header">
        <div>
          ${eyebrow ? renderEyebrow(eyebrow, { dark }) : ''}
          <h3 class="product-card-title">${escapeHtml(name)}</h3>
        </div>
        ${renderStatusLabel(statusKey, statusLabel, { dark })}
      </div>
      <p class="product-card-summary">${escapeHtml(summary)}</p>
      ${
        highlights.length > 0
          ? `<dl class="product-card-highlights">
              ${highlights
                .map(
                  (item) => `
                  <div class="product-card-metric">
                    <dt>${escapeHtml(item.label)}</dt>
                    <dd>${escapeHtml(item.value)}</dd>
                  </div>`
                )
                .join('')}
            </dl>`
          : ''
      }
      ${
        ctaLabel && ctaHref
          ? `<div>${renderButton({
              label: ctaLabel,
              href: ctaHref,
              variant: dark ? 'on-dark' : 'primary',
              arrow: '↗',
            })}</div>`
          : ''
      }
    </article>
  `;
}

/**
 * Renders a technical specification grid block.
 */
export function renderSpecBlock({
  title = 'Technical Architecture',
  badgeText = '',
  items = [],
  dark = false,
} = {}) {
  return `
    <div class="spec-block ${dark ? 'spec-block--dark' : ''}">
      <div class="spec-block-header">
        <span class="spec-block-title">${escapeHtml(title)}</span>
        ${badgeText ? `<span class="tech-label">${escapeHtml(badgeText)}</span>` : ''}
      </div>
      <dl class="spec-list">
        ${items
          .map(
            (item) => `
            <div class="spec-item">
              <dt>${escapeHtml(item.label)}</dt>
              <dd class="tabular-nums">${escapeHtml(item.value)}</dd>
              ${item.note ? `<span class="spec-item-note">${escapeHtml(item.note)}</span>` : ''}
            </div>`
          )
          .join('')}
      </dl>
    </div>
  `;
}

/**
 * Renders an accessible enquiry form with optional organization, all 5 categories,
 * conditional product installation fields, and honeypot spam protection.
 */
export function renderEnquiryForm({
  formId = 'contact-form',
  defaultCategory = 'General enquiries',
  defaultMessage = '',
  defaultSiteType = '',
  defaultPanelCount = '',
  defaultArrayNotes = '',
  submitLabel = 'Send enquiry',
} = {}) {
  const showInstall = defaultCategory === 'Product enquiries';

  return `
    <form id="${escapeHtml(formId)}" class="enquiry-form" novalidate>
      <div class="honeypot-field" aria-hidden="true">
        <label for="${escapeHtml(formId)}-website">Leave this field empty</label>
        <input id="${escapeHtml(formId)}-website" name="website" type="text" tabindex="-1" autocomplete="off" />
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="${escapeHtml(formId)}-name">Full name <span class="required-mark" aria-hidden="true">*</span></label>
          <input
            id="${escapeHtml(formId)}-name"
            name="name"
            type="text"
            autocomplete="name"
            maxlength="100"
            required
            aria-describedby="${escapeHtml(formId)}-name-err"
          />
          <span class="field-error" id="${escapeHtml(formId)}-name-err" hidden></span>
        </div>

        <div class="field">
          <label for="${escapeHtml(formId)}-email">Email address <span class="required-mark" aria-hidden="true">*</span></label>
          <input
            id="${escapeHtml(formId)}-email"
            name="email"
            type="email"
            autocomplete="email"
            maxlength="160"
            required
            aria-describedby="${escapeHtml(formId)}-email-err"
          />
          <span class="field-error" id="${escapeHtml(formId)}-email-err" hidden></span>
        </div>

        <div class="field">
          <label for="${escapeHtml(formId)}-org">Organization <span class="field-optional">(optional)</span></label>
          <input
            id="${escapeHtml(formId)}-org"
            name="organization"
            type="text"
            autocomplete="organization"
            maxlength="120"
          />
        </div>

        <div class="field">
          <label for="${escapeHtml(formId)}-category">Enquiry category <span class="required-mark" aria-hidden="true">*</span></label>
          <select
            id="${escapeHtml(formId)}-category"
            name="category"
            aria-describedby="${escapeHtml(formId)}-category-err"
          >
            ${ENQUIRY_CATEGORIES.map(
              (opt) =>
                `<option value="${escapeHtml(opt)}" ${opt === defaultCategory ? 'selected' : ''}>${escapeHtml(opt)}</option>`
            ).join('')}
          </select>
          <span class="field-error" id="${escapeHtml(formId)}-category-err" hidden></span>
        </div>

        <fieldset
          class="field full conditional-fieldset"
          id="${escapeHtml(formId)}-install-fieldset"
          ${showInstall ? '' : 'hidden disabled'}
        >
          <legend class="tech-label">Optional Solar Installation Details</legend>
          <div class="form-grid">
            <div class="field">
              <label for="${escapeHtml(formId)}-site-type">Installation setting</label>
              <select id="${escapeHtml(formId)}-site-type" name="siteType">
                <option value="">Select setting (optional)</option>
                ${INSTALLATION_TYPES.map(
                  (t) =>
                    `<option value="${escapeHtml(t)}" ${t === defaultSiteType ? 'selected' : ''}>${escapeHtml(t)}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label for="${escapeHtml(formId)}-panel-count">Estimated panel count</label>
              <input
                id="${escapeHtml(formId)}-panel-count"
                name="panelCount"
                type="number"
                min="1"
                max="1000000"
                step="1"
                value="${escapeHtml(defaultPanelCount)}"
                aria-describedby="${escapeHtml(formId)}-panel-count-err"
              />
              <span class="field-error" id="${escapeHtml(formId)}-panel-count-err" hidden></span>
            </div>
            <div class="field full">
              <label for="${escapeHtml(formId)}-array-notes">Panel dimensions or site notes</label>
              <input
                id="${escapeHtml(formId)}-array-notes"
                name="arrayNotes"
                type="text"
                maxlength="240"
                placeholder="e.g. 2m x 1m modules, row tilt, access notes"
                value="${escapeHtml(defaultArrayNotes)}"
              />
            </div>
          </div>
        </fieldset>

        <div class="field full">
          <label for="${escapeHtml(formId)}-message">Message <span class="required-mark" aria-hidden="true">*</span></label>
          <textarea
            id="${escapeHtml(formId)}-message"
            name="message"
            maxlength="2500"
            required
            aria-describedby="${escapeHtml(formId)}-message-err"
          >${escapeHtml(defaultMessage)}</textarea>
          <span class="field-error" id="${escapeHtml(formId)}-message-err" hidden></span>
        </div>
      </div>

      <div class="form-submit-row">
        ${renderButton({
          label: submitLabel,
          type: 'submit',
          variant: 'primary',
          arrow: '↗',
          id: `${formId}-submit`,
        })}
        <span class="form-privacy-note">We collect only the details needed to respond to your enquiry.</span>
      </div>

      <div id="${escapeHtml(formId)}-status" class="notice" role="status" aria-live="polite" hidden></div>
    </form>
  `;
}

/**
 * Binds validation, conditional installation toggle, loading state, duplicate prevention,
 * and honest delivery/fallback handling for an enquiry form.
 */
export function bindEnquiryForm(form, recipientEmail, { endpointUrl = '' } = {}) {
  if (!form) return () => {};

  const formId = form.id || 'contact-form';
  const renderedAt = Date.now();
  const abortController = new AbortController();
  const { signal } = abortController;

  const resolvedEndpoint =
    endpointUrl ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ENQUIRY_ENDPOINT) ||
    '';

  const dispatcher = createEnquiryDispatcher({
    endpointUrl: resolvedEndpoint,
    recipientEmail,
  });

  const categorySelect = form.querySelector(`#${formId}-category`);
  const installFieldset = form.querySelector(`#${formId}-install-fieldset`);
  const submitBtn = form.querySelector(`#${formId}-submit`);
  const statusEl = form.querySelector(`#${formId}-status`);
  const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

  const fieldMap = {
    name: form.querySelector(`#${formId}-name`),
    email: form.querySelector(`#${formId}-email`),
    panelCount: form.querySelector(`#${formId}-panel-count`),
    message: form.querySelector(`#${formId}-message`),
  };

  const syncInstallVisibility = () => {
    if (!categorySelect || !installFieldset) return;
    const isProduct = categorySelect.value === 'Product enquiries';
    installFieldset.hidden = !isProduct;
    installFieldset.disabled = !isProduct;
  };

  const clearErrors = () => {
    Object.entries(fieldMap).forEach(([key, input]) => {
      if (!input) return;
      input.removeAttribute('aria-invalid');
      input.classList.remove('is-invalid');
      const errEl = form.querySelector(`#${formId}-${key === 'panelCount' ? 'panel-count' : key}-err`);
      if (errEl) {
        errEl.hidden = true;
        errEl.textContent = '';
      }
    });
  };

  const showFieldErrors = (errors) => {
    let firstInvalid = null;
    Object.entries(errors).forEach(([key, msg]) => {
      const input = fieldMap[key];
      if (!input) return;
      if (!firstInvalid) firstInvalid = input;
      input.setAttribute('aria-invalid', 'true');
      input.classList.add('is-invalid');
      const errEl = form.querySelector(`#${formId}-${key === 'panelCount' ? 'panel-count' : key}-err`);
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = msg;
      }
    });
    firstInvalid?.focus();
  };

  categorySelect?.addEventListener('change', syncInstallVisibility, { signal });
  syncInstallVisibility();

  form.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      if (!statusEl || dispatcher.isInFlight()) return;

      clearErrors();
      statusEl.hidden = true;

      const rawPayload = {
        honeypot: form.querySelector(`#${formId}-website`)?.value || '',
        name: fieldMap.name?.value || '',
        email: fieldMap.email?.value || '',
        organization: form.querySelector(`#${formId}-org`)?.value || '',
        category: categorySelect?.value || '',
        siteType: form.querySelector(`#${formId}-site-type`)?.value || '',
        panelCount: fieldMap.panelCount?.value || '',
        arrayNotes: form.querySelector(`#${formId}-array-notes`)?.value || '',
        message: fieldMap.message?.value || '',
      };

      const validation = validateAndSanitizeEnquiry(rawPayload, {
        elapsedMs: Date.now() - renderedAt,
      });

      if (!validation.valid) {
        showFieldErrors(validation.errors);
        statusEl.hidden = false;
        statusEl.className = 'notice notice--error';
        statusEl.textContent =
          validation.errors.form || 'Please review the highlighted fields before submitting.';
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting enquiry...';
      }

      const result = await dispatcher.submit(validation.data);

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }

      statusEl.hidden = false;

      if (result.status === 'delivered') {
        statusEl.className = 'notice notice--success';
        statusEl.innerHTML = `<strong>Enquiry sent.</strong> ${escapeHtml(result.message)}`;
        form.reset();
        syncInstallVisibility();
        return;
      }

      if (result.status === 'prepared') {
        statusEl.className = 'notice notice--warning';
        statusEl.innerHTML = `
          <div>${escapeHtml(result.message)}</div>
          <div class="notice-actions">
            <a class="btn btn-primary btn-sm" href="${escapeHtml(result.mailtoHref)}">Open prepared email ↗</a>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-summary>Copy summary</button>
          </div>
        `;
        const copyBtn = statusEl.querySelector('[data-copy-summary]');
        copyBtn?.addEventListener(
          'click',
          async () => {
            try {
              await navigator.clipboard.writeText(result.summaryText);
              copyBtn.textContent = 'Copied';
            } catch {
              copyBtn.textContent = 'Copy unavailable';
            }
          },
          { signal }
        );
        return;
      }

      if (result.status === 'duplicate') {
        statusEl.className = 'notice notice--warning';
        statusEl.textContent = result.message;
        return;
      }

      statusEl.className = 'notice notice--error';
      statusEl.innerHTML = `
        <div><strong>Delivery failed:</strong> ${escapeHtml(result.message)}</div>
        ${
          result.mailtoHref
            ? `<div class="notice-actions"><a class="btn btn-outline btn-sm" href="${escapeHtml(result.mailtoHref)}">Send directly via email ↗</a></div>`
            : ''
        }
      `;
    },
    { signal }
  );

  return () => abortController.abort();
}

