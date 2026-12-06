import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/home.css';
import './styles/products.css';
import './styles/solar-planner.css';
import './styles/company-pages.css';
import './styles/contact.css';

import {
  createHeader,
  createFooter,
  createMobileMenu,
  initMobileMenu,
} from '@sasya/shared-ui';

import {
  NAV_ITEMS,
  FOOTER_CONFIG,
} from './data/site-config.js';

import { renderHomePage, mountHomePage } from './pages/home-page.js';
import { renderProductsPage, mountProductsPage } from './pages/products-page.js';
import { renderAboutPage, mountAboutPage } from './pages/about-page.js';
import { renderRndPage, mountRndPage } from './pages/rnd-page.js';
import { renderCareersPage, mountCareersPage } from './pages/careers-page.js';
import { renderContactPage, mountContactPage } from './pages/contact-page.js';

let activePageCleanup = null;

const syncHeaderScroll = () => {
  const header = document.getElementById('site-header');
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 12);
};

window.addEventListener('scroll', syncHeaderScroll, { passive: true });

const pageConfigs = {
  home: {
    title: 'Sasya Innovations — Autonomous Solar Robotics',
    description:
      'Sasya Innovations develops intelligent robotics and connected telemetry systems for solar energy care, led by SCR Alpha A1.',
  },
  about: {
    title: 'About Sasya Innovations — Engineering & Philosophy',
    description:
      'Learn about Sasya Innovations’ mission, vision, engineering philosophy, and journey building renewable-energy robotics.',
  },
  products: {
    title: 'SCR Alpha A1 — Solar-Panel Cleaning Robot | Sasya Innovations',
    description:
      'Explore SCR Alpha A1 (prototype SCR-001): interactive 3D concept viewer, dry-sweep architecture, validation status, and planning estimator.',
  },
  rnd: {
    title: 'Sasya R&D — Embedded Systems & Connected Telemetry',
    description:
      'Inside Sasya R&D: solar automation mechanics, ESP8266/ESP32-S3 control architecture, telemetry contracts, and engineering validation.',
  },
  careers: {
    title: 'Careers — Sasya Innovations',
    description:
      'Explore engineering areas of interest and submit an expression of interest to collaborate with Sasya Innovations.',
  },
  contact: {
    title: 'Contact — Sasya Innovations',
    description:
      'Connect with Sasya Innovations for general, product, partnership, engineering collaboration, or careers enquiries.',
  },
};

function syncDocumentSeo(page) {
  document.title = page.title;
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) descMeta.setAttribute('content', page.description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', page.title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', page.description);
}

function parseRoute() {
  const rawHash = location.hash || '#/';
  if (!rawHash.startsWith('#/')) {
    return { key: 'home', section: rawHash.slice(1) };
  }
  const [pathPart, queryPart = ''] = rawHash.slice(2).split('?');
  const key = pathPart.replace(/^\/+|\/+$/g, '') || 'home';
  const params = new URLSearchParams(queryPart);
  return { key: pageConfigs[key] ? key : 'home', section: params.get('section') || '' };
}

function render() {
  activePageCleanup?.();
  activePageCleanup = null;

  const { key, section } = parseRoute();
  const page = pageConfigs[key];
  syncDocumentSeo(page);

  const app = document.querySelector('#app');
  if (!app) return;

  app.className = 'public-site-app';
  app.innerHTML = '';

  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.className = 'skip-link';
  skipLink.textContent = 'Skip to main content';

  const header = createHeader({
    currentPage: key,
    navItems: NAV_ITEMS,
    logoHref: '#/',
    logoSrc: './assets/sasya.png',
  });

  const main = document.createElement('main');
  main.id = 'main-content';
  main.className = 'page-transition';
  main.tabIndex = -1;

  if (key === 'home') {
    main.innerHTML = renderHomePage();
  } else if (key === 'products') {
    main.innerHTML = renderProductsPage();
  } else if (key === 'about') {
    main.innerHTML = renderAboutPage();
  } else if (key === 'rnd') {
    main.innerHTML = renderRndPage();
  } else if (key === 'careers') {
    main.innerHTML = renderCareersPage();
  } else if (key === 'contact') {
    main.innerHTML = renderContactPage();
  }

  const footer = createFooter(FOOTER_CONFIG);
  const mobileMenu = createMobileMenu({
    currentPage: key,
    navItems: NAV_ITEMS,
    logoHref: '#/',
    logoSrc: './assets/sasya.png',
  });

  app.append(skipLink, header, main, footer, mobileMenu);
  initMobileMenu();
  syncHeaderScroll();

  if (key === 'home') {
    activePageCleanup = mountHomePage();
  } else if (key === 'products') {
    activePageCleanup = mountProductsPage();
  } else if (key === 'about') {
    activePageCleanup = mountAboutPage();
  } else if (key === 'rnd') {
    activePageCleanup = mountRndPage();
  } else if (key === 'careers') {
    activePageCleanup = mountCareersPage();
  } else if (key === 'contact') {
    activePageCleanup = mountContactPage();
  }

  if (section) {
    requestAnimationFrame(() => {
      const targetEl = document.getElementById(section);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (hashNavigated) {
      main.focus({ preventScroll: true });
    }
  }
}

let hashNavigated = false;
window.addEventListener('hashchange', () => {
  hashNavigated = true;
  render();
});
render();
