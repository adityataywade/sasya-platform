import { escapeHtml } from '../utils/html.js';

export function renderNotFound(path = '') {
  return `
    <div class="page-intro">
      <p class="eyebrow">Navigation Error</p>
      <h1>Page Not Found</h1>
      <p>The screen requested does not exist or has been relocated.</p>
    </div>

    <section class="card empty-state">
      <div class="empty-state-icon" aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      </div>
      <h2>Invalid Location</h2>
      <p>The path <code>#/${escapeHtml(path)}</code> is not a valid route in the Sasya Customer Portal.</p>
      <div style="margin-top: var(--space-5);">
        <a href="#/dashboard" class="button button-primary">Return to Overview</a>
      </div>
    </section>
  `;
}
