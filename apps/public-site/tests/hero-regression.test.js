import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderHomePage } from '../src/pages/home-page.js';
import { renderCinematicHero } from '../src/components/hero-3d.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(testDir, '../src');

if (!globalThis.document) {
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
}

test('renderCinematicHero outputs complete hero copy, CTAs, HUD strip, loader, and fallback', () => {
  const html = renderCinematicHero();
  assert.match(html, /id="hero-cinematic"/);
  assert.match(html, /id="hero-3d-stage"/);
  assert.match(html, /id="hero-3d-loader"/);
  assert.match(html, /id="hero-3d-fallback"/);
  assert.match(html, /Waterless robotics for cleaner solar arrays\./);
  assert.match(html, /autonomous dry-sweep cleaning robot/i);
  assert.match(html, /Explore SCR Alpha A1/);
  assert.match(html, /Discover Sasya/);
  assert.match(html, /hero-hud-bar/);
  assert.match(html, /href="#\/products"/);
  assert.match(html, /href="#\/about"/);
});

test('renderHomePage renders hero, comparison slider, 3D showcase, and excludes inside-engineering', () => {
  const html = renderHomePage();
  assert.ok(html.includes('id="hero-cinematic"'), 'Hero must exist in rendered home markup');
  assert.ok(html.includes('id="pv-compare-slider"'), 'Before/After PV comparison slider must exist');
  assert.ok(html.includes('id="home-showcase-stage"'), 'Interactive Home 3D showcase stage must exist');
  assert.ok(!html.includes('id="inside-engineering"'), 'Inside the Engineering section must be removed');
});

test('components.css keeps hero copy visible by default and enforces [hidden] on loader/fallback', () => {
  const css = fs.readFileSync(path.join(srcDir, 'styles/components.css'), 'utf8');
  const animBlock = css.match(/\.hero-cinematic\s+\[data-hero-anim\]\s*\{[\s\S]*?\}/)?.[0] || '';
  assert.ok(!/opacity:\s*0\b/.test(animBlock), 'Hero anim blocks must not default to opacity: 0');
  assert.match(css, /\.hero-loader\[hidden\],\s*\.hero-fallback\[hidden\]\s*\{\s*display:\s*none;/);
});
