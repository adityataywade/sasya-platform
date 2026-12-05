import { simulationService } from '../services/simulation-service.js';

export function renderBottomNav(activeTab) {
  const items = [
    {
      id: 'dashboard',
      route: 'dashboard',
      label: 'Overview',
      icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9"></rect><rect x="14" y="3" width="7" height="5"></rect><rect x="14" y="12" width="7" height="9"></rect><rect x="3" y="16" width="7" height="5"></rect></svg>`,
    },
    {
      id: 'robots',
      route: 'robots',
      label: 'Equipment',
      icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"></rect><circle cx="9" cy="9" r="2"></circle><circle cx="15" cy="9" r="2"></circle><path d="M9 15h6"></path><path d="M12 2v2"></path></svg>`,
    },
    {
      id: 'activity',
      route: 'activity',
      label: 'Activity',
      icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
    },
    {
      id: 'profile',
      route: 'profile',
      label: 'Profile',
      icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    },
  ];

  if (simulationService.isSimulationEnabled()) {
    items.push({
      id: 'simulation',
      route: 'simulation',
      label: 'Sim Lab',
      icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>`,
    });
  }

  return `
    <nav class="bottom-nav" aria-label="Mobile primary navigation">
      ${items
        .map(
          (item) => `
        <a
          href="#/${item.route}"
          class="nav-item ${activeTab === item.id ? 'is-active' : ''}"
          data-route="${item.route}"
          aria-current="${activeTab === item.id ? 'page' : 'false'}"
        >
          <span class="nav-item-icon">${item.icon}</span>
          <span class="nav-item-label">${item.label}</span>
        </a>
      `
        )
        .join('')}
    </nav>
  `;
}
