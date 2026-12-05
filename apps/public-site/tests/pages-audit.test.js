import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { NAV_ITEMS } from '../src/data/site-config.js';

// Minimal DOM element stub so shared-ui createStatusBadge can render HTML in Node tests
globalThis.document = {
  createElement(tag) {
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      textContent: '',
      attrs: {},
      classList: {
        _set: new Set(),
        add(...names) {
          names.forEach((n) => this._set.add(n));
          el.className = Array.from(this._set).join(' ');
        },
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
      },
      get outerHTML() {
        const cls = el.className || Array.from(this.classList._set).join(' ');
        const attrStr = Object.entries(this.attrs)
          .map(([k, v]) => ` ${k}="${v}"`)
          .join('');
        return `<${tag} class="${cls}"${attrStr}>${el.textContent}</${tag}>`;
      },
    };
    return el;
  },
};

import { renderHomePage } from '../src/pages/home-page.js';
import { renderAboutPage } from '../src/pages/about-page.js';
import { renderProductsPage } from '../src/pages/products-page.js';
import { renderRndPage } from '../src/pages/rnd-page.js';
import { renderCareersPage } from '../src/pages/careers-page.js';
import { renderContactPage } from '../src/pages/contact-page.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, '..');

const PAGE_RENDERERS = [
  { id: 'home', render: renderHomePage },
  { id: 'about', render: renderAboutPage },
  { id: 'products', render: renderProductsPage },
  { id: 'rnd', render: renderRndPage },
  { id: 'careers', render: renderCareersPage },
  { id: 'contact', render: renderContactPage },
];

test('navigation defines all six canonical public routes', () => {
  assert.deepEqual(
    NAV_ITEMS.map((item) => item.id),
    ['home', 'about', 'products', 'rnd', 'careers', 'contact']
  );
  NAV_ITEMS.forEach((item) => {
    assert.match(item.href, /^#\//);
  });
});

for (const { id, render } of PAGE_RENDERERS) {
  test(`page "${id}" renders valid single-h1 HTML with clean links and zero leaked internals`, () => {
    const html = render();
    assert.ok(html.length > 400, `${id} HTML unexpectedly short`);

    const h1Matches = html.match(/<h1\b/gi) || [];
    assert.equal(h1Matches.length, 1, `${id} must contain exactly one <h1>`);

    // No empty placeholder href="#" links
    assert.equal(/href=["']#["']/i.test(html), false, `${id} contains dead href="#"`);

    // No un-hashed root links in page bodies
    assert.equal(/href=["']\/[a-z]/i.test(html), false, `${id} contains un-hashed root link`);

    // Ensure no confidential internal DB/Firebase strings leak into public pages
    for (const forbidden of ['firebaseio', 'robotCommands', 'AIza', 'VITE_FIREBASE']) {
      assert.equal(html.includes(forbidden), false, `${id} leaked ${forbidden}`);
    }
  });
}

test('index.html includes SEO, Open Graph, Twitter, and JSON-LD metadata', () => {
  const indexHtml = fs.readFileSync(path.join(appRoot, 'index.html'), 'utf8');
  assert.match(indexHtml, /name="description"/);
  assert.match(indexHtml, /property="og:title"/);
  assert.match(indexHtml, /property="og:description"/);
  assert.match(indexHtml, /name="twitter:card"/);
  assert.match(indexHtml, /application\/ld\+json/);
});

test('robots.txt and sitemap.xml exist in public/', () => {
  const robots = fs.readFileSync(path.join(appRoot, 'public', 'robots.txt'), 'utf8');
  const sitemap = fs.readFileSync(path.join(appRoot, 'public', 'sitemap.xml'), 'utf8');
  assert.match(robots, /User-agent:/);
  assert.match(sitemap, /<urlset/);
});
