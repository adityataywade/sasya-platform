import { escapeHtml } from '../utils/html.js';
import { customerGreetingName } from '../utils/format.js';
import { simulationService } from '../services/simulation-service.js';

export function renderDesktopSidebar({ activeTab, user, profile }) {
  const displayName = customerGreetingName(user, profile);
  const initial = (displayName || 'C')[0].toUpperCase();

  const navItems = [
    {
      id: 'dashboard',
      route: 'dashboard',
      label: 'Overview',
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9"></rect><rect x="14" y="3" width="7" height="5"></rect><rect x="14" y="12" width="7" height="9"></rect><rect x="3" y="16" width="7" height="5"></rect></svg>`,
    },
    {
      id: 'robots',
      route: 'robots',
      label: 'My Robots',
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"></rect><circle cx="9" cy="9" r="2"></circle><circle cx="15" cy="9" r="2"></circle><path d="M9 15h6"></path><path d="M12 2v2"></path></svg>`,
    },
    {
      id: 'activity',
      route: 'activity',
      label: 'Activity',
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
    },
    {
      id: 'profile',
      route: 'profile',
      label: 'Profile',
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    },
  ];

  if (simulationService.isSimulationEnabled()) {
    navItems.push({
      id: 'simulation',
      route: 'simulation',
      label: 'Simulation Lab',
      badge: 'DEMO',
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>`,
    });
  }

  return `
    <aside class="desktop-sidebar" aria-label="Desktop primary navigation">
      <div class="sidebar-brand-container">
        <a href="#/dashboard" class="sidebar-brand-link">
          <div class="sidebar-brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M12 3a9 9 0 0 1 9 9"></path>
              <circle cx="12" cy="12" r="3" fill="currentColor"></circle>
            </svg>
          </div>
          <div>
            <div class="sidebar-brand-title">Sasya <span>Innovations</span></div>
            <div class="sidebar-brand-sub">Solar Robotics Console</div>
          </div>
        </a>
      </div>

      <div class="sidebar-status-banner">
        <span class="status-indicator-dot" aria-hidden="true"></span>
        <span class="status-indicator-text">System Live</span>
      </div>

      <nav class="sidebar-menu">
        ${navItems
          .map(
            (item) => `
          <a
            href="#/${item.route}"
            class="sidebar-link ${activeTab === item.id ? 'is-active' : ''}"
            data-route="${item.route}"
            aria-current="${activeTab === item.id ? 'page' : 'false'}"
          >
            <span class="sidebar-link-icon">${item.icon}</span>
            <span class="sidebar-link-label">${item.label}</span>
            ${item.badge ? `<span class="badge-sim-tag">${item.badge}</span>` : ''}
          </a>
        `
          )
          .join('')}
      </nav>

      <div class="sidebar-footer">
        <a href="#/profile" class="sidebar-user-card" title="Open profile settings">
          <div class="sidebar-user-avatar" aria-hidden="true">
            ${escapeHtml(initial)}
          </div>
          <div class="sidebar-user-meta">
            <span class="sidebar-user-name">${escapeHtml(displayName)}</span>
            <span class="sidebar-user-role">Customer Account</span>
          </div>
        </a>
      </div>
    </aside>
  `;
}
