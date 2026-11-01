import { renderDesktopSidebar } from './desktop-sidebar.js';
import { renderMobileHeader } from './mobile-header.js';
import { renderBottomNav } from './bottom-nav.js';
import { navigate } from '../app/router.js';

export function renderShell({ route, user, profile, content }) {
  const activeTab = route?.activeTab || null;

  return `
    <div class="portal-layout">
      ${renderDesktopSidebar({ activeTab, user, profile })}
      <div class="portal-main-wrapper">
        ${renderMobileHeader({ user, profile })}
        <main class="portal-main" id="main-content">
          <div class="page-content">
            ${content}
          </div>
        </main>
        ${renderBottomNav(activeTab)}
      </div>
    </div>
  `;
}

export function bindShell(root, onSignOut, onNavigate) {
  // Bind all navigation links with data-route (sidebar & mobile nav)
  root.querySelectorAll('[data-route]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetRoute = link.dataset.route;
      if (targetRoute) {
        if (typeof onNavigate === 'function') {
          onNavigate(targetRoute);
        } else {
          navigate(targetRoute);
        }
      }
    });
  });

  // Bind logout action buttons
  root.querySelectorAll('[data-action="sign-out"]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (typeof onSignOut === 'function') {
        await onSignOut();
      }
    });
  });
}
