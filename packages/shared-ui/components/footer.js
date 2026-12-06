/**
 * Shared Footer Component — Sasya Innovations
 * Matches the dark navy footer from the reference screenshots
 */
import { getSasyaLogoSVG } from '../tokens.js';

export function createFooter({
  logoHref = '/',
  logoSrc = '',
  logoAlt = 'Sasya Innovations',
  exploreLinks = [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Products', href: '/products' },
    { label: 'Sasya R&D', href: '/rnd' },
  ],
  companyLinks = [
    { label: 'Contact', href: '/contact' },
    { label: 'Careers', href: '/careers' },
  ],
} = {}) {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.id = 'site-footer';

  const logoMark = logoSrc
    ? `<img src="${logoSrc}" alt="${logoAlt}" class="brand-logo-image" width="40" height="40" />`
    : getSasyaLogoSVG(40);

  footer.innerHTML = `
    <div class="footer-inner">
      <div class="footer-grid">
        <div class="footer-brand">
          <a href="${logoHref}" class="footer-logo" aria-label="Sasya Innovations Home">
            ${logoMark}
            <div class="footer-logo-text">
              <span class="footer-logo-brand"><span class="logo-green">Sasya</span> Innovations</span>
              <span class="footer-logo-tagline">Smartly Made, With Love</span>
            </div>
          </a>
          <p class="footer-motto">Smartly Made, With Love.</p>
          <p class="footer-motto">Built with curiosity.<br>Engineered with purpose.</p>
          <div class="footer-social-label">Connect with Sasya Innovations</div>
          <div class="footer-social" id="footer-social">
            <a href="https://www.instagram.com/aditya_taywade123" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="Instagram" title="Follow Sasya Innovations on Instagram">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
            </a>
            <a href="mailto:adityataywade.sasya@gmail.com" class="footer-social-link" aria-label="Email Sasya Innovations" title="Email Sasya Innovations">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            </a>
          </div>
        </div>

        <div class="footer-links-group">
          <h3 class="footer-heading">EXPLORE</h3>
          <ul class="footer-link-list">
            ${exploreLinks.map((item) => `<li><a href="${item.href}">${item.label}</a></li>`).join('')}
          </ul>
        </div>

        <div class="footer-links-group">
          <h3 class="footer-heading">COMPANY</h3>
          <ul class="footer-link-list">
            ${companyLinks.map((item) => `<li><a href="${item.href}">${item.label}</a></li>`).join('')}
          </ul>
        </div>

        <div class="footer-links-group">
          <h3 class="footer-heading">REACH US</h3>
          <div class="footer-contact-info">
            <p>Email: <a href="mailto:adityataywade.sasya@gmail.com">adityataywade.sasya@gmail.com</a></p>
            <p>Instagram: <a href="https://www.instagram.com/aditya_taywade123" target="_blank" rel="noopener noreferrer">@aditya_taywade123</a></p>
            <p>Location: <em>India · Solar Robotics R&amp;D</em></p>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <p>&copy; ${new Date().getFullYear()} Sasya Innovations. All rights reserved.</p>
        <p class="footer-bottom-note">SCR Alpha A1 — Autonomous Solar Care Platform</p>
      </div>
    </div>
  `;

  return footer;
}
