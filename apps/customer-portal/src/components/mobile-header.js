import { escapeHtml } from '../utils/html.js';
import { customerGreetingName } from '../utils/format.js';

export function renderMobileHeader({ user, profile }) {
  const displayName = customerGreetingName(user, profile);
  const initial = (displayName || 'C')[0].toUpperCase();

  return `
    <header class="mobile-header" aria-label="Mobile application header">
      <div class="mobile-brand-group">
        <a href="#/dashboard" class="mobile-brand-link">
          <span class="mobile-brand-title">Sasya <span>Innovations</span></span>
        </a>
        <span class="mobile-portal-badge">Customer</span>
      </div>

      <div class="mobile-header-right">
        <div class="live-pulse-badge" title="Live telemetry stream active" aria-label="Connected to equipment">
          <span class="pulse-dot" aria-hidden="true"></span>
          <span class="pulse-label">Live</span>
        </div>
        <a href="#/profile" class="mobile-avatar-btn" aria-label="Open profile settings" title="${escapeHtml(displayName)}">
          <span>${escapeHtml(initial)}</span>
        </a>
      </div>
    </header>
  `;
}
