# Sasya Innovations — Public Website Master Plan (`PUBLIC_WEBSITE_MASTER_PLAN.md`)

**Phase 1: Deep Audit & Development Architecture**  
**Scope:** `apps/public-site/` (Strictly isolated from Customer, Partner, and Admin portals)  
**Featured Product:** SCR Alpha A1 (Prototype Unit ID: `SCR-001`) — Autonomous Solar-Panel Cleaning Robot  

---

## 1. Existing Architecture Audit

### 1.1 Monorepo & Workspace Structure
- **Monorepo Root (`package.json`)**: npm workspaces (`packages/*`, `apps/*`), Node.js `>=18.0.0`, `"type": "module"`.
- **Workspace Applications**:
  - `apps/public-site` (`@sasya/public-site`) — Public marketing website, deployed to `/`
  - `apps/customer-portal` (`@sasya/customer-portal`) — Customer fleet & digital twin portal, deployed to `/customer/`
  - `apps/partner-portal` (`@sasya/partner-portal`) — Field partner setup/maintenance portal, deployed to `/partner/`
  - `apps/admin-portal` (`@sasya/admin-portal`) — Fleet admin hub, deployed to `/admin/`
- **Public Site Dependencies (`apps/public-site/package.json`)**:
  - Runtime: `@sasya/shared-ui` (`1.0.0`)
  - Dev: `vite` (`^6.0.0`, currently resolving to `vite v6.4.4`)
  - Zero third-party runtime packages (`three`, `gsap`, router libraries, etc. are not installed).

### 1.2 Build & Deployment Pipeline
- **Vite Configuration (`apps/public-site/vite.config.js`)**:
  - `base: './'` (relative asset paths for subpath-safe static hosting)
  - `build: { minify: 'esbuild', sourcemap: false }`
  - Verified clean build (`npm run build` inside `apps/public-site` completes in ~783 ms, outputting `dist/index.html` 0.68 kB, `dist/assets/index-*.css` 53.14 kB, `dist/assets/index-*.js` 25.22 kB).
- **CI/CD (`.github/workflows/deploy-pages.yml`)**:
  - Triggers on push to `main` or `workflow_dispatch`.
  - Runs `npm ci` and `npm run build:all` on Node 20, assembles `apps/public-site/dist/` into `_site/`, and deploys to GitHub Pages.
- **Linting (`eslint.config.js`)**:
  - Currently scoped **only** to `apps/customer-portal/src/**/*.js`. `apps/public-site/src/` has no ESLint coverage.
- **Environment Variables (`apps/public-site/.env.local`)**:
  - Contains `VITE_DATA_MODE`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, and `VITE_FIREBASE_*` keys. None are currently imported by `apps/public-site/src/main.js`. These must remain excluded from git and never exposed unintentionally in client bundles.

### 1.3 Application & Rendering Architecture
- **Entry (`apps/public-site/index.html` & `src/main.js`)**:
  - `index.html` renders an empty `<div id="app"></div>` and loads `/src/main.js`.
  - `src/main.js` (113 lines) stores all 6 page definitions (`home`, `about`, `products`, `rnd`, `careers`, `contact`) as inline HTML template strings in a single `pages` dictionary.
  - **Hash Router (`render()`)**: Listens to `window.addEventListener('hashchange', render)`. Any hash other than `''`, `'#/'`, or `'#/*'` attempts `document.getElementById(location.hash.slice(1))?.scrollIntoView(...)` and returns early without rendering a page.
  - **Shared UI Integration (`@sasya/shared-ui`)**:
    - Imports `@sasya/shared-ui/styles.css` (60,813 bytes — shared with `apps/partner-portal` and `apps/admin-portal`, while `apps/customer-portal` uses its own standalone `styles/tokens.css` and `styles/customer.css`).
    - Calls `createHeader`, `createFooter`, `createMobileMenu`, `initMobileMenu`.
    - Post-render DOM patching mutates the shared footer (`querySelectorAll('a[href^="/"]')` rewrites links to `#/...`), overwrites the Instagram anchor attributes, and replaces inline SVGs in `#header-logo` and `.footer-logo` with `<img src="./assets/sasya.png">`.

---

## 2. Existing Page Audit

All 6 pages share an identical dark-navy `.hero` template with the exact same decorative spinning ring widget (`.hero-mark`: `"IDEAS IN MOTION"`) and generic copy-only layout.

| Route | Title & Purpose | Current Content & Functionality | UX / Technical Issues |
|---|---|---|---|
| `#/` (**Home**) | `"Smartly made, with love."` — Brand intro & overview | 3 feature cards (`Robotics`, `Connected systems`, `Research-led`), SCR Alpha A1 feature split with CSS-drawn `.robot-illustration` card, `01 Our approach` proof band. | Pure CSS box-drawing robot lacks industrial credibility; generic `IDEAS IN MOTION` hero visual; no 3D/media centerpiece; no scroll choreography or telemetry/engineering depth. |
| `#/about` (**About**) | `"Curiosity with purpose."` — Company direction & values | 2 text cards (`Our direction`, `Our values`). | Extremely sparse (~45 words total); no mission timeline, founder/engineering story, renewable-energy problem framing, or team/lab imagery. |
| `#/products` (**Products**) | `"Meet SCR-001"` — Flagship robot & estimator | Hero with circular `SCR 001` badge, `<video>` playing `./assets/slider video.mp4`, 3-step process grid, interactive INR estimate calculator (`#estimate-form`). | Naming inconsistency (`SCR Alpha A1` on Home vs `SCR-001` on Products); `#estimate` anchor scroll fails if navigated from another route; calculator hides computed total PV area ($m^2$) and does not prefill `#/contact`; video has space in filename and no poster image; dead CSS (`.solar-cleaning-scene`, lines 458–468 of `styles.css`) remains unused. |
| `#/rnd` (**Sasya R&D**) | `"Sasya R&D"` — Engineering focus | 1 single card mentioning ESP32-S3 firmware, sensor validation, robot mechanics, telemetry contracts, and operational dashboards. | Critically under-documented; no hardware/IoT architecture breakdown (note: `README.md` & `SASYA_CURRENT_PROGRESS_SUMMARY.md` document ESP8266 prototype hardware alongside ESP32-S3 plans); no visual diagrams or interactive engineering showcase. |
| `#/careers` (**Careers**) | `"Build what matters."` — Hiring & EOI | 1 card stating no open positions and linking to `#/contact`. | Explicitly tells candidates submission will not be delivered until a real service is configured; no discipline cards (Embedded, Mechanical, Web/IoT). |
| `#/contact` (**Contact**) | `"Start a conversation."` — Enquiry form | 4-field form (`name`, `email`, `type`, `message`). | **Non-functional delivery**: submit handler only displays `"Your enquiry is prepared locally. A delivery service must be configured before it can be sent."` No `mailto:` fallback or serverless endpoint integration. |

---

## 3. Asset Inventory

A full recursive asset scan across the repository (`apps/`, `packages/`, `docs/`, `firmware/`, `firebase/`, `functions/`) verified the exact inventory below.

### 3.1 Existing Assets
| Asset | Location | Size | Current Usage & Audit Notes |
|---|---|---|---|
| Brand Seal PNG | `apps/public-site/public/assets/sasya.png` | 24,877 B | Used in header & footer via `<img>` swap. Square off-white/beige background (`~#f0ece4`) cropped into a `42x42` circle; circular motto text becomes illegible at navbar size and contains a typo (`"BEFORE THE SUN RAISE, AFTER THE SUN SETS"`). |
| Favicon SVG | `apps/public-site/public/favicon.svg` | 33,547 B | Dark green circular stroke wrapping an embedded base64 PNG (`data:image/png;base64,...`) instead of native vector paths—unnecessarily large for a favicon. |
| Prototype Video MP4 | `apps/public-site/public/assets/slider video.mp4` | 5,477,054 B (~5.22 MB) | Used on `#/products` (`<video>`). Identical byte size to `apps/customer-portal/public/assets/prototype-video.mp4`. Filename contains a space (`slider video.mp4`); lacks WebM variant, compression pass, and `poster` image. |
| Inline SVG Brand Mark & Icons | `packages/shared-ui/tokens.js` | Code (`getSasyaLogoSVG`, `ICONS`) | Simplified vector leaf+gear SVG (used in `mobile-menu.js` where `sasya.png` swap wasn't applied, creating a brand mark mismatch between desktop header and mobile drawer). |
| Mechanical & System Copy Specs | `apps/customer-portal/src/components/robot-motion-view.js` & `docs/architecture/` | Documentation / Code | Verified specs available for copy & procedural reference: **Extruded 6063 aluminum gantry chassis**, **onboard auxiliary PV deck**, **dual edge polyurethane rollers**, **helical microfiber dry-sweep roller**, **15,000 mm array span concept**, **ESP8266/ESP32 telemetry architecture**. |

### 3.2 Missing Assets (Verified 0 Found in Repository)
- **Robot CAD files** (`.step`, `.stp`, `.iges`, `.igs`): **None found**
- **Web 3D models / meshes** (`.glb`, `.gltf`, `.obj`, `.stl`, `.fbx`, `.blend`, `.dae`): **None found**
- **Product photographs** (studio shots, chassis close-ups, brush/roller details, electronics enclosure): **None found**
- **Solar panel / site photographs** (utility-scale arrays, soiled vs. cleaned PV panels, rooftop installs): **None found**
- **HDRI / 3D environment maps** (`.hdr`, `.exr`): **None found**
- **Additional product videos & posters** (hero ambient loop, dry-sweep close-up, WebM compressed stream, poster `.webp`/`.jpg`): **None found**
- **Clean vector brand logo** (`sasya-logo.svg` transparent horizontal & icon-only marks without background or typos): **None found**
- **Team / R&D workshop photos**: **None found**
- **Self-hosted web fonts** (`.woff2`): **None found** (currently loads `Inter` via render-blocking CSS `@import` from Google Fonts)

---

## 4. Technical Limitations & Discovered Bugs

1. **Monolithic Template-String Architecture**: All 6 pages, routing, and DOM binding live in a 113-line `main.js` file. Every `hashchange` wipes `#app` (`innerHTML = ''`), destroying scroll state, active media playback, and preventing persistent WebGL/Three.js canvas lifecycle or clean GSAP ScrollTrigger teardown.
2. **Broken & Incomplete Shared UI Dependencies**:
   - `packages/shared-ui/styles.css` bundles **53.14 kB** of CSS into the public site, 85%+ of which belongs to admin, partner, and customer portals. Editing it risks regressing `partner-portal` and `admin-portal`.
   - `packages/shared-ui/components/footer.js` line 33 contains a stray closing `</a>` tag after the Instagram link, plus non-clickable `<span>` placeholders in two separate legal link bars and disabled social icons.
   - `packages/shared-ui/components/mobile-menu.js` attaches a global `keydown` listener on `document` inside `initMobileMenu()` on every `render()` call without cleanup, causing memory/listener leaks across route navigations.
   - Header/footer replace the SVG logo with `sasya.png`, while `mobile-menu.js` keeps `getSasyaLogoSVG()`, causing inconsistent branding.
3. **Routing & Navigation Bugs**:
   - Navigating to `#estimate` from `#/` or refreshing `#estimate` fails because `render()` treats non-`#/` hashes as same-page anchors and exits early before rendering `#/products`.
   - Route transitions do not reset `window.scrollTo(0, 0)` or manage keyboard focus for screen readers.
4. **No Real 3D Assets Available Yet**: No `.glb`/`.gltf` or CAD files exist in the repo. Any Phase 2/3 3D experience must honestly render a modular, engineering-accurate procedural concept visualization of SCR Alpha A1 behind a clean GLB-ready loader interface rather than fabricating fake CAD claims.
5. **Non-Functional Lead Capture & Estimator Disconnection**:
   - Contact form has no delivery mechanism (neither backend endpoint nor `mailto:`/WhatsApp/Formspree fallback).
   - Estimate calculator does not carry configuration parameters into the Contact enquiry form.
6. **Asset & SEO Hygiene**:
   - `slider video.mp4` has a space in its filename and loads ~5.22 MB without poster/WebM optimization.
   - `index.html` lacks Open Graph tags, Twitter metadata, canonical URL, `<link rel="preconnect">` for fonts, and structured JSON-LD schema.
   - No ESLint rules protect `apps/public-site/src/`.

---

## 5. Recommended Architecture

Retain **Vite 6 + Modular Vanilla ES Modules + Native CSS**, decoupling `apps/public-site` cleanly from `packages/shared-ui`'s monolithic stylesheet while leaving `packages/shared-ui` and all portals (`customer`, `partner`, `admin`) **100% untouched**.

### 5.1 Technology Evaluation
| Technology | Recommendation | Rationale |
|---|---|---|
| **Vite 6 + Vanilla ES Modules** | **Retain** | Zero framework runtime overhead; builds in <1s; matches monorepo tooling (`@sasya/*` workspace, GitHub Pages `./` relative paths). |
| **Three.js (`three`)** | **Adopt (Dynamic Import)** | Industry-standard WebGL/PBR renderer with tree-shakeable ESM (`three`, `OrbitControls`, `GLTFLoader`, `DRACOLoader`, `RoomEnvironment`). Dynamically imported only when 3D viewports approach the viewport so initial HTML/CSS/JS stays fast. |
| **GSAP (`gsap`)** | **Adopt** | Best-in-class scroll choreography (`ScrollTrigger`), timeline sequencing synced with 3D camera/robot rigs, `gsap.context()` for zero-leak route teardown, and `gsap.matchMedia()` for responsive + `prefers-reduced-motion` safety (~27 kB gzipped). |
| **GLB / glTF + Draco** | **Adopt as Target Format** | Canonical runtime 3D format (`KHR_draco_mesh_compression` + `EXT_texture_webp`). Build `ModelLoader` now with `GLTFLoader` + `DRACOLoader` and a fallback procedural SCR Alpha A1 assembly until CAD `.glb` arrives. |
| **Native Modular CSS (Design Tokens + Layers)** | **Adopt** | Dedicated `apps/public-site/src/styles/` tokens, grid layouts, fluid typography (`clamp()`), and `@media (prefers-reduced-motion: reduce)`. Eliminates the 53 kB portal CSS bloat. |
| **`@sasya/shared-ui`** | **Preserve Untouched / Decouple CSS** | Do **not** modify `packages/shared-ui` (protects `partner-portal` and `admin-portal`). Build public-site-specific header/footer/mobile-menu components in `apps/public-site/src/components/` (fixing the stray `</a>`, listener leak, and logo consistency locally) while optionally referencing `BRAND` / `ICONS` tokens from `@sasya/shared-ui`. |

### 5.2 Dependencies to Add (Phase 2)
Only **two** runtime dependencies in `apps/public-site/package.json` (plus optional dev lint scope in root `eslint.config.js` if approved):
- `three` (`^0.17x.x`)
- `gsap` (`^3.12.x`)

No React, Tailwind, PostCSS frameworks, or UI component libraries are needed.

---

## 6. Recommended Colour Palette ("Industrial Solar Precision")

Bridges `@sasya/shared-ui`'s Navy/Green/Cream heritage with `apps/customer-portal`'s Deep Forest Teal/Solar Lime evolution (`#173d32` already in `favicon.svg`), elevating contrast and WebGL lighting fidelity:

| Role | Token | Hex | Usage |
|---|---|---|---|
| **Primary Dark Canvas** | `--bg-obsidian` | `#09131D` | Hero 3D backdrop, R&D telemetry dark sections, WebGL scene fog/background |
| **Elevated Dark Surface** | `--bg-navy-slate` | `#102333` | Dark architectural cards, footer surface, 3D stage pedestals |
| **Forest Teal Accent** | `--bg-forest-deep` | `#14352E` | Gradient depth bridging customer portal brand identity |
| **Editorial Light Canvas** | `--bg-alabaster` | `#F5F2EB` | Warm mineral light sections (modernizes `#f5f0e8` cream) |
| **Crisp Card Surface** | `--bg-porcelain` | `#FFFFFF` | High-clarity spec cards, estimator card, contact form |
| **Primary Brand Emerald** | `--brand-emerald` | `#4CA83D` | Primary actions, active indicators, brand wordmark |
| **Solar Lime Highlight** | `--brand-lime` | `#9CE060` | 3D rim highlights, dark-mode accents, active cleaning sweep |
| **PV Cell Blue-Slate** | `--solar-pv-blue` | `#1D4F6E` | Solar array geometry, engineering diagrams |
| **Soiling / Dust Amber** | `--solar-dust` | `#D49A45` | "Dusty -> Clean" visualization contrast & status warning |
| **Primary Ink (Light/Dark)** | `--text-ink` / `--text-snow` | `#0F1F33` / `#F2F6F8` | WCAG AAA/AA contrast across light and dark surfaces |
| **Muted Technical Ink** | `--text-muted` / `--text-slate` | `#526477` / `#9BB0C1` | Labels, specs, eyebrows, captions |
| **Hairline Border** | `--border-subtle` / `--border-dark` | `rgba(15,31,51,0.10)` / `rgba(255,255,255,0.12)` | Precision 1px engineering grid lines |

**Typography Pairing**:
- **Display & Body**: `Plus Jakarta Sans` or `Inter` (self-hosted `.woff2` or preconnected Google Fonts) with tight display tracking (`-0.04em`).
- **Technical Specs / Telemetry / Labels**: `JetBrains Mono` (monospace numerals with `font-variant-numeric: tabular-nums` for estimator and engineering metrics).

---

## 7. Component Structure (`apps/public-site/src/`)

```text
apps/public-site/
├── index.html                        # Preconnect, SEO/OG meta, theme-color, clean shell
├── vite.config.js                    # Preserved (./ base, esbuild minify); optional manualChunks for three/gsap
├── package.json                      # + three, + gsap
├── public/
│   ├── favicon.svg                   # Clean vector SVG (no embedded base64 PNG)
│   ├── draco/                        # Self-hosted Draco decoder wasm/js (when GLB enabled)
│   ├── models/                       # Future .glb robot & array models
│   └── assets/
│       ├── sasya.png                 # Existing brand asset (until clean SVG delivered)
│       └── scr-prototype.mp4         # Renamed/optimized video (replacing space-named slider video.mp4)
└── src/
    ├── main.js                       # App bootstrap, router init, global GSAP/reduced-motion setup
    ├── router/
    │   └── hash-router.js            # Hash router supporting #/products?section=estimate & cleanup lifecycle
    ├── styles/
    │   ├── tokens.css                # Design tokens (palette, type scale, spacing, radii, z-index)
    │   ├── base.css                  # Reset, typography, container, buttons, grids, a11y focus
    │   ├── layout.css                # Header, mobile drawer, footer
    │   ├── sections.css              # Hero, 3D stage, R&D architecture, estimator, forms
    │   └── motion.css                # Reduced-motion fallbacks & micro-interactions
    ├── data/
    │   ├── navigation.js             # Nav routes, footer links, contact channels
    │   ├── product-scr-alpha.js      # SCR Alpha A1 / SCR-001 honest specs, R&D status, estimator rates
    │   └── pages-content.js          # Structured copy for Home, About, R&D, Careers
    ├── components/
    │   ├── site-header.js            # Sticky glassmorphic header + consistent brand mark
    │   ├── mobile-drawer.js          # Accessible focus-trapped drawer with proper listener disposal
    │   ├── site-footer.js            # Valid HTML footer, clean legal modals/routes, social links
    │   ├── spec-card.js              # Engineering specification & status pills
    │   ├── estimator-widget.js       # Interactive PV calculator + URL/state handoff to Contact
    │   └── contact-form.js           # Client validation + enquiry summary + mailto/serverless adapter
    ├── three/
    │   ├── scene-manager.js          # WebGLRenderer lifecycle, ResizeObserver, visibility pause, dispose()
    │   ├── scr-procedural-rig.js     # Engineering-faithful procedural SCR Alpha A1 + PV panel rig
    │   ├── model-loader.js           # GLTFLoader + DRACOLoader pipeline with automatic fallback to procedural rig
    │   └── hero-solar-field.js       # Lightweight interactive PV array & light-sweep hero canvas
    ├── animations/
    │   └── scroll-choreography.js    # GSAP + ScrollTrigger timelines with ctx.revert() on route change
    └── pages/
        ├── home-page.js
        ├── about-page.js
        ├── products-page.js
        ├── rnd-page.js
        ├── careers-page.js
        └── contact-page.js
```

---

## 8. 3D Implementation Strategy

### 8.1 Honest Asset Strategy (No Fabricated CAD Claims)
Because **no CAD or GLB/glTF robot model exists yet**, the 3D layer will use a **Dual-Source Asset Pipeline**:
1. **Immediate Engineering Concept Rig (`scr-procedural-rig.js`)**: Constructed programmatically in Three.js using documented hardware architecture from the codebase (`6063 extruded aluminum gantry bridge`, `onboard auxiliary PV deck`, `dual edge polyurethane rollers`, `helical microfiber dry-sweep brush`, and a tilted photovoltaic string with animated dust-to-clean shader sweep). Explicitly badged `"3D Engineering Concept — CAD Assembly Pending"`.
2. **Seamless GLB Drop-In (`model-loader.js`)**: Configured with `GLTFLoader` + `DRACOLoader`. Once engineering exports the CAD assembly to compressed `scr-alpha-a1.glb`, placing it in `public/models/` and toggling the asset manifest automatically replaces the procedural rig while retaining camera presets, annotations, and GSAP scroll timelines.

### 8.2 Interactive 3D Experiences
1. **Home Hero — Lightweight Interactive PV Horizon (`hero-solar-field.js`)**:
   - Subtle, low-poly instanced solar array grid (`InstancedMesh`) with dynamic sunlight specular sweep and subtle pointer parallax (`60 fps` target, `< 15k` triangles). Replaces the generic CSS spinning square.
2. **Home / Products — Interactive SCR Alpha A1 Explorer (`scr-procedural-rig.js` + `OrbitControls`)**:
   - Scroll-driven or user-controlled camera presets (`Overview`, `Gantry Chassis`, `Dry-Sweep Brush`, `Edge Rollers`, `Auxiliary PV Deck`) with HTML-overlaid engineering callouts (3D-to-2D projected pins).
   - Interactive **"Run Cleaning Pass"** toggle showing horizontal gantry traversal and real-time dust-layer clearing on the PV glass shader.
3. **Mobile & Reduced-Motion Graceful Degradation**:
   - `prefers-reduced-motion: reduce` or WebGL context loss falls back cleanly to a high-craft static render/SVG schematic + prototype video without throwing runtime errors.

---

## 9. Performance Strategy

1. **Zero Initial-Load Penalty for 3D**:
   - Dynamically `import('../three/...')` only when the 3D container enters within `300px` of the viewport (`IntersectionObserver`) or on explicit user interaction.
   - Split Vite chunks (`manualChunks` for `three` and `gsap`) so main landing bundle remains `< 45 kB` gzipped.
2. **GPU & Battery Efficiency**:
   - Cap `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` (1.5 on low-power mobile).
   - Pause `requestAnimationFrame` automatically when canvas is off-screen (`IntersectionObserver`) or tab is hidden (`document.hidden`).
   - Strict `dispose()` of geometries, materials, textures, controls, and WebGL context on route unmount (fixing WebGL context exhaustion across SPA navigations).
3. **Media & CSS Optimization**:
   - Decouple from 60.8 kB `@sasya/shared-ui/styles.css` -> target `< 15 kB` gzipped CSS for `public-site`.
   - Video: `preload="none"` or `metadata` with a lightweight `.webp` poster image, lazy load off-screen video, rename `slider video.mp4` -> `scr-prototype.mp4`, and add `.webm` once re-encoded.
   - 3D Asset Budget (when `.glb` arrives): `< 3 MB` Draco-compressed GLB, `< 80k` triangles, max `1024x1024` KTX2/WebP PBR textures, `< 25` draw calls.
4. **Core Web Vitals Targets**:
   - LCP `< 2.0s`, CLS `< 0.05`, INP `< 100ms`, zero console/WebGL warnings.

---

## 10. Phase-Wise Development Plan

| Phase | Scope & Deliverables | Exit Criteria |
|---|---|---|
| **Phase 1 (Current)** | Deep audit, asset inventory, boundary definition, `PUBLIC_WEBSITE_MASTER_PLAN.md`. | Approved by stakeholder before code edits. |
| **Phase 2: Foundation, Design System & Core Pages** | Install `three` & `gsap`; scaffold modular `src/` architecture (`router`, `styles/`, `components/`, `data/`, `pages/`); replace 53 kB shared CSS import with clean public-site CSS; fix footer HTML/stray `</a>`, listener leaks, `#estimate` deep-link bug, and naming alignment (`SCR Alpha A1` / `SCR-001`); upgrade all 6 pages + estimator-to-contact handoff + working `mailto:`/webhook-ready enquiry flow + SEO/OG tags. | `npm run build` succeeds; all 6 routes, mobile menu, estimator, and contact handoff verified in browser; zero regressions to portals. |
| **Phase 3: 3D Engine & GSAP Choreography** | Build `scene-manager.js`, `hero-solar-field.js`, `scr-procedural-rig.js` (honest concept rig), `model-loader.js` (GLB+Draco ready), interactive camera hotspots, cleaning-pass simulation, and GSAP ScrollTrigger timelines with `prefers-reduced-motion` & disposal checks. | Smooth 60 fps desktop / 30+ fps mobile; zero WebGL context leaks across route switches; verified fallback when WebGL disabled. |
| **Phase 4: Real Asset Integration & Production Polish** | Drop in real CAD `.glb` model, vector `sasya-logo.svg`, compressed `.mp4`/`.webm` + poster, real plant/prototype photography, and live lead-capture backend endpoint (Cloud Function / Form service); Lighthouse & cross-browser audit; expand ESLint coverage to `apps/public-site/src`. | Lighthouse Performance/Accessibility/SEO `>= 90`; production deployment via GitHub Pages verified. |

---

## 11. Missing Assets Required from Engineering & Design Team

Please provide the following assets so Phase 4 (or earlier if available) can replace placeholder/procedural visuals with authentic media:

### From Mechanical / CAD Engineering Team
1. **SCR Alpha A1 3D CAD Export** (`.step` / `.stp` or `.obj` / `.glb`):
   - Full assembly with separated sub-assemblies/named nodes (`chassis_gantry`, `brush_roller`, `edge_wheels`, `aux_solar_deck`, `electronics_box`) so parts can animate and explode cleanly in Three.js.
   - Ideally simplified/decimated (`< 80k` triangles) with screws/fasteners/internal wiring stripped for web performance.
2. **Verified Technical Specifications Sheet**:
   - Exact robot dimensions ($L \times W \times H$ in mm), weight (kg), supported PV module widths/tilts, brush RPM, linear travel speed, battery capacity/runtime, IP rating, and sensor suite (`ESP8266` vs `ESP32-S3` status).

### From Brand / Visual Design Team
3. **Clean Vector Brand Logo (`sasya-logo.svg`)**:
   - Transparent-background SVG wordmark + standalone icon mark (dark-background and light-background variants), fixing the `"SUN RAISE"` -> `"SUN RISE"` text if the circular seal is retained.
4. **Vector Favicon (`favicon.svg` + `apple-touch-icon.png`)**:
   - Pure vector SVG icon (`< 3 kB`, replacing the 33.5 kB base64-PNG-wrapped SVG).
5. **Social & Legal Copy**:
   - Official company LinkedIn / X / YouTube / Instagram URLs (currently Instagram links to `@aditya_taywade123`), registered office address, and Privacy Policy / Terms of Use copy.

### From Field / Media Team
6. **High-Resolution Product & Plant Photographs** (WebP/JPEG, min `1920px` wide):
   - SCR Alpha A1 / `SCR-001` prototype studio or field shots (hero, brush detail, wheel tracking).
   - Real solar PV array shots (soiled vs. cleaned comparison).
   - Team / R&D workshop photos for `#/about`, `#/rnd`, and `#/careers`.
7. **Optimized Video Assets**:
   - Compressed `< 2.5 MB` `.mp4` + `.webm` loops (720p/1080p, muted-ready) + first-frame `.webp` poster image for `scr-prototype.mp4`.
8. **Lead Delivery Endpoint Decision**:
   - Preferred destination for `#/contact` and `#/products#estimate` submissions (e.g., Firebase Cloud Function + email notification, Formspree/Resend, or CRM webhook).

