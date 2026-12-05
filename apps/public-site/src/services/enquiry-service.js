/**
 * Sasya Innovations Public Site — Enquiry Validation, Sanitization & Delivery Service
 *
 * Security notes:
 * - Never embeds private API keys in frontend JavaScript.
 * - Uses only an optional public HTTPS endpoint (VITE_ENQUIRY_ENDPOINT) when configured.
 * - Never fakes delivery success if the endpoint is missing or returns an error.
 */

export const ENQUIRY_CATEGORIES = [
  'General enquiries',
  'Product enquiries',
  'Business partnerships',
  'Engineering collaboration',
  'Careers enquiries',
];

export const INSTALLATION_TYPES = [
  'Ground-mounted solar array',
  'Commercial / industrial rooftop',
  'Residential rooftop',
  'Site planning / exploring',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEFAULT_MIN_HUMAN_DELAY_MS = 1200;
const DUPLICATE_COOLDOWN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 12_000;

/**
 * Strips control characters and normalizes whitespace.
 * Single-line mode also removes CR/LF to prevent email-header injection.
 */
export function sanitizeText(value = '', { singleLine = true, maxLength = 500 } = {}) {
  let clean = String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (singleLine) {
    clean = clean.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ');
  } else {
    clean = clean.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  }
  return clean.trim().slice(0, maxLength);
}

/**
 * Validates and sanitizes an enquiry submission payload.
 * Collects conditional installation fields ONLY when category === 'Product enquiries'.
 */
export function validateAndSanitizeEnquiry(raw = {}, options = {}) {
  const minHumanDelayMs = options.minHumanDelayMs ?? DEFAULT_MIN_HUMAN_DELAY_MS;
  const elapsedMs = typeof options.elapsedMs === 'number' ? options.elapsedMs : Infinity;

  const honeypot = sanitizeText(raw.honeypot || '', { singleLine: true, maxLength: 100 });
  if (honeypot.length > 0) {
    return {
      valid: false,
      isSpam: true,
      errors: { form: 'Submission could not be verified. Please contact us directly via email.' },
      data: null,
    };
  }

  if (elapsedMs < minHumanDelayMs) {
    return {
      valid: false,
      isSpam: true,
      errors: { form: 'Please review your details for a moment before submitting.' },
      data: null,
    };
  }

  const name = sanitizeText(raw.name, { singleLine: true, maxLength: 100 });
  const email = sanitizeText(raw.email, { singleLine: true, maxLength: 160 }).toLowerCase();
  const organization = sanitizeText(raw.organization, { singleLine: true, maxLength: 120 });
  const category = ENQUIRY_CATEGORIES.includes(raw.category) ? raw.category : '';
  const message = sanitizeText(raw.message, { singleLine: false, maxLength: 2500 });

  const errors = {};

  if (name.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!category) {
    errors.category = 'Please choose an enquiry category.';
  }
  if (message.length < 15) {
    errors.message = 'Please enter a message of at least 15 characters.';
  }

  let installation = null;
  if (category === 'Product enquiries') {
    const siteType = sanitizeText(raw.siteType || '', { singleLine: true, maxLength: 80 });
    const panelCountRaw = sanitizeText(raw.panelCount || '', { singleLine: true, maxLength: 12 });
    const arrayNotes = sanitizeText(raw.arrayNotes || '', { singleLine: true, maxLength: 240 });

    if (panelCountRaw) {
      const count = Number(panelCountRaw);
      if (!Number.isInteger(count) || count < 1 || count > 1000000) {
        errors.panelCount = 'Estimated panel count must be a whole number between 1 and 1,000,000.';
      }
    }

    installation = {
      siteType: INSTALLATION_TYPES.includes(siteType) ? siteType : '',
      panelCount: panelCountRaw ? Number(panelCountRaw) : null,
      arrayNotes,
    };
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, isSpam: false, errors, data: null };
  }

  return {
    valid: true,
    isSpam: false,
    errors: {},
    data: {
      name,
      email,
      organization,
      category,
      message,
      installation,
      submittedAt: new Date().toISOString(),
      source: 'sasya-public-site',
    },
  };
}

/**
 * Formats a clean mailto URL for verified manual email fallback.
 */
export function buildEnquiryMailto(recipientEmail, data) {
  const lines = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Organization: ${data.organization || 'Not specified'}`,
    `Category: ${data.category}`,
  ];

  if (data.installation) {
    if (data.installation.siteType) lines.push(`Installation setting: ${data.installation.siteType}`);
    if (data.installation.panelCount) lines.push(`Estimated panels: ${data.installation.panelCount}`);
    if (data.installation.arrayNotes) lines.push(`Array notes: ${data.installation.arrayNotes}`);
  }

  lines.push('', data.message);

  const subject = encodeURIComponent(`[Sasya Enquiry] ${data.category} — ${data.name}`);
  const body = encodeURIComponent(lines.join('\n'));
  return `mailto:${recipientEmail}?subject=${subject}&body=${body}`;
}

export function buildEnquirySummaryText(data) {
  const parts = [
    `Category: ${data.category}`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
  ];
  if (data.organization) parts.push(`Organization: ${data.organization}`);
  if (data.installation?.siteType) parts.push(`Installation: ${data.installation.siteType}`);
  if (data.installation?.panelCount) parts.push(`Estimated Panels: ${data.installation.panelCount}`);
  if (data.installation?.arrayNotes) parts.push(`Array Notes: ${data.installation.arrayNotes}`);
  parts.push('', data.message);
  return parts.join('\n');
}

/**
 * Stateful submission controller preventing concurrent or duplicate submissions.
 */
export function createEnquiryDispatcher({
  endpointUrl = '',
  recipientEmail = '',
  fetchImpl = typeof fetch === 'function' ? fetch : null,
  cooldownMs = DUPLICATE_COOLDOWN_MS,
} = {}) {
  let inFlight = false;
  let lastFingerprint = '';
  let lastSentAt = 0;

  const getFingerprint = (data) =>
    `${data.email}|${data.category}|${data.message.slice(0, 200)}`;

  return {
    isInFlight: () => inFlight,
    async submit(data, { now = Date.now() } = {}) {
      if (inFlight) {
        return {
          status: 'duplicate',
          message: 'Your enquiry is already being processed. Please wait a moment.',
        };
      }

      const fingerprint = getFingerprint(data);
      if (fingerprint === lastFingerprint && now - lastSentAt < cooldownMs) {
        return {
          status: 'duplicate',
          message: 'This enquiry was just submitted. Please wait before sending it again.',
        };
      }

      const mailtoHref = buildEnquiryMailto(recipientEmail, data);
      const summaryText = buildEnquirySummaryText(data);
      const trimmedEndpoint = String(endpointUrl || '').trim();

      if (!trimmedEndpoint) {
        lastFingerprint = fingerprint;
        lastSentAt = now;
        return {
          status: 'prepared',
          mailtoHref,
          summaryText,
          message:
            'Automated web delivery is not configured on this static deployment yet. Your enquiry is validated and ready to send via email.',
        };
      }

      if (!fetchImpl) {
        return {
          status: 'error',
          mailtoHref,
          summaryText,
          message: 'Network submission is unavailable in this browser. Use the direct email link below.',
        };
      }

      inFlight = true;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller
        ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
        : null;

      try {
        const response = await fetchImpl(trimmedEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(data),
          signal: controller?.signal,
        });

        let payload = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (!response.ok || payload?.ok === false) {
          return {
            status: 'error',
            httpStatus: response.status,
            mailtoHref,
            summaryText,
            message:
              payload?.error ||
              'We could not deliver your enquiry automatically right now. Please try again or use the direct email link below.',
          };
        }

        lastFingerprint = fingerprint;
        lastSentAt = now;

        return {
          status: 'delivered',
          referenceId: payload?.referenceId || '',
          mailtoHref,
          summaryText,
          message: 'Thank you. Your enquiry has been received by the Sasya Innovations team.',
        };
      } catch {
        return {
          status: 'error',
          mailtoHref,
          summaryText,
          message:
            'Delivery failed due to a network or server timeout. Your message has not been sent—please retry or open the prepared email below.',
        };
      } finally {
        if (timer) clearTimeout(timer);
        inFlight = false;
      }
    },
  };
}

