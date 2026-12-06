# SASYA Innovations — Complete Website Audit & Redesign Strategy (`SASYA_VISUAL_DIRECTION.md`)

**Scope:** `apps/public-site/` (`@sasya/public-site`)  
**Status:** Phase 1 — Audit & Approved Visual Direction (Pre-Implementation)  
**Target Platform:** Vanilla JS, HTML5, CSS3, Vite 6 (`base: './'`), Three.js (`^0.187.0`), GSAP (`^3.15.1`)  
**Isolation Guarantee:** Customer (`apps/customer-portal/`), Partner (`apps/partner-portal/`), Admin (`apps/admin-portal/`), shared UI (`packages/shared-ui/`), Firebase (`firebase/`), Cloud Functions (`functions/`), and Firmware (`firmware/`) remain strictly untouched.

---

## 1. Existing Architecture Audit

### 1.1 Tech Stack & Build Pipeline
- **Bundler & Chunking (`vite.config.js`)**: Uses Vite `v6.4.4` with `base: './'`, `esbuild` minification, `sourcemap: false`, and explicit manual chunks (`three`, `gsap`). Current production build (`npm run build`) transforms `59` modules in `~2.32s`:
  - Critical entry: `index-*.js` (`121.56 kB` / `33.30 kB` gzip) and `index-*.css` (`56.94 kB` / `9.04 kB` gzip).
  - Lazy-loaded 3D chunks: `three-*.js` (`583.98 kB` / `146.05 kB` gzip), `product-viewer-*.js` (`25.85 kB` / `7.12 kB` gzip), `scr-concept-model-*.js` (`7.57 kB` / `2.97 kB` gzip), `home-webgl-manager-*.js` (`3.54 kB` / `1.76 kB` gzip), `hero-scene-*.js` (`2.13 kB` / `1.18 kB` gzip), `procedural-textures-*.js` (`3.38 kB` / `1.45 kB` gzip).
  - Dynamic animation chunk: `gsap-*.js` (`115.96 kB` / `45.92 kB` gzip).
  - Unrequested unless GLB configured: `GLTFLoader`, `DRACOLoader`, and Draco WASM decoders.
- **Routing (`src/main.js`)**: Lightweight hash SPA router (`parseRoute()`) supporting six canonical routes: `#/`, `#/about`, `#/products`, `#/rnd`, `#/careers`, and `#/contact`, plus optional `?section=<id>` scroll targeting and per-route SEO metadata sync (`syncDocumentSeo()`).
- **Shared Package Boundary (`packages/shared-ui/`)**: `apps/public-site` imports `createHeader`, `createFooter`, `createMobileMenu`, `initMobileMenu`, `createStatusBadge`, and `ICONS` from `@sasya/shared-ui`, intentionally omitting `@sasya/shared-ui/styles.css` (which belongs to `admin-portal` and `partner-portal`). All public-site styling is self-contained in `src/styles/`.
- **Verification & Linting**:
  - `npm test` in `apps/public-site` runs `20/20` passing tests (`tests/enquiry-system.test.js`, `tests/pages-audit.test.js`, `tests/hero-regression.test.js`).
  - `npx eslint src tests` passes with `0` errors (`eslint.config.js` at monorepo root currently only scopes `apps/customer-portal/src/**/*.js`).

### 1.2 Three.js Architecture
- **Shared Multi-View Host (`src/three/home-webgl-manager.js`)**: Creates a single `WebGLRenderer` on `#home-webgl-host` (`position: fixed; inset: 0; z-index: 0`), compiles one `RoomEnvironment` PMREM target, generates `512×512` procedural textures once (`createHeroTextures`), and renders registered views via `setViewport` / `setScissor` clipping inside one WebGL context. Includes `IntersectionObserver` pausing, `visibilitychange` pausing, DPR capping (`<= 1.5` on `<860px` or low-power devices, `<= 2` otherwise), and `webglcontextlost` handling.
- **Hero Scene (`src/three/hero-scene.js`)**: Registers `'hero'` into `home-webgl-manager.js`. Animates the robot traversing the `22°`-tilted 6-panel PV array (`InstancedMesh`), rotating the helical brush, spinning the edge wheels, and driving a custom `ShaderMaterial` dust-wipe plane (`uRobotX`), plus an entrance camera ease and subtle scroll-linked dolly.
- **Concept Model (`src/three/scr-concept-model.js`)**: Constructs `SCR_Alpha_A1_Concept` (`474` lines) with **8 mechanically isolated, collision-free subsystem groups** (`Chassis_Frame`, `Cleaning_Mechanism`, `Drive_System_Top`, `Drive_System_Bottom`, `Controller_PCB`, `Electronics_Cover`, `Auxiliary_PV_Deck`, `Sensors_Connectivity`) and per-subsystem tracked materials (`subsystems` map containing `restPos`, `restRot`, `anchorLocal`, `baseEmissive`).
- **Product Viewer (`src/three/product-viewer.js`)**: Mounts a separate `WebGLRenderer` with `OrbitControls` (wheel zoom disabled by default), button zoom, reset, sweep toggle, a 2D `RingGeometry` focus reticle, and optional `loadOptionalRobotGLB()` support.

### 1.3 GSAP & CSS Animation Architecture
- **Current GSAP Usage (`src/animations/home-scroll.js`)**: Loads the `115.96 kB` (`45.92 kB` gzip) `gsap` + `ScrollTrigger` chunk **only** on desktop (`>= 960px`, non-reduced-motion) Home page, solely to apply a `36px` (`y: 18` to `-18`) scrub parallax to `.product-stage`.
- **Scroll Reveals (`src/animations/scroll-reveal.js`)**: Lightweight CSS + `IntersectionObserver` stagger (`55ms` per child, max 5) using `[data-reveal]` and `[data-reveal-single]`. Used on Home, About, R&D, and Careers—**omitted on Products and Contact**.
- **Hero Entrance (`src/components/hero-3d.js` & `components.css`)**: CSS keyframe stagger (`hero-stagger-in`, `70ms` increments) keeping copy visible by default (`opacity: 1` fallback safety verified by `tests/hero-regression.test.js`).

### 1.4 Broken, Duplicated, Incomplete, or Unnecessary Code
1. **Heavy GSAP Payload for Minimal Output**: Shipping `45.92 kB` gzip of GSAP + ScrollTrigger for a single `±18px` vertical drift on `.product-stage` provides almost zero perceptible return on bundle weight.
2. **Unused Exploded-View Hooks in `scr-concept-model.js`**: `subsystems` (`restPos`, `restRot`, `anchorLocal`, `baseEmissive`) were built for an earlier `#inside-engineering` exploded view that was later removed (enforced by `tests/hero-regression.test.js`), leaving dead metadata unused by both `hero-scene.js` and `product-viewer.js`.
3. **Product Viewer Camera Drift & Reticle Disconnect (`src/three/product-viewer.js`)**:
   - `PART_LOCAL_ANCHORS` duplicates coordinates instead of reading `environment.subsystems`.
   - When `Sweep Motion: On` is active and the user clicks a subsystem tab, `focusPart(part)` tweens the camera to `part.targetPos[0] + robotX`, while `robotX` keeps driving away—causing the focused subsystem to drift out of frame.
   - Subsystem selection only places a flat `RingGeometry` reticle without using `subsystems[key].materials` emissive isolation or subtle assembly separation.
4. **Directional Dust Shader Artifact (`src/three/scr-concept-model.js`)**: `dustMaterial` clears dust for `vWorldLocalX < uRobotX`. When the robot reverses (`robotDirection === -1`), dust visually re-materializes ahead of the trailing edge instead of maintaining a clean pass or directional sweep visual.
5. **Duplicated 2D SVG Schematics & Video Teardown**:
   - `renderScrBlueprintSvg()` (`home-page.js`) and `renderProductConceptSvg()` (`products-page.js`) duplicate nearly identical static SVG diagrams.
   - Video teardown (`pause()`, `innerHTML = ''`, `removeAttribute('src')`, `load()`) is duplicated verbatim in `home-page.js` and `products-page.js`.
6. **Dead CSS & Unused Builders**:
   - `src/styles/components.css` (lines `834–958`) retains unused Phase 2 classes (`.hero-content`, `.hero-spec-summary`, `.product-video-slider`, `.product-video`, `.estimate-layout`, `.estimate-note`, `.estimate-card`, `.estimate-form-header`, `.proof-grid`).
   - `src/components/ui.js` exports `renderFeatureCard` and `renderProductCard`, which are unused across all pages.
7. **Inconsistent Form Handling (`src/pages/careers-page.js`)**: Re-implements form markup instead of using `renderEnquiryForm`/`bindEnquiryForm`, omits inline field-level error messages (`aria-invalid`, `.field-error`), and omits the "Copy summary" button on `prepared` fallback.
8. **Static SVG Tabs on R&D Page (`src/pages/rnd-page.js`)**: Clicking `01 Field`–`04 Software` updates text below the diagram, but the SVG nodes themselves have zero visual active/highlight state.
9. **Legacy Media Assets**:
   - `public/assets/sasya.png` (`24.9 kB`) has an off-white background box cropped to a circle and contains the `"BEFORE THE SUN RAISE"` typo noted in `PUBLIC_WEBSITE_FINAL_QA_REPORT.md`.
   - `public/favicon.svg` (`33.5 kB`) wraps a base64-encoded raster PNG instead of true vector geometry.
   - `public/assets/slider video.mp4` (`5.48 MB`) has a space in its filename and lacks compression / poster image.

---

## 2. Current UI/UX Problems

1. **Weak Above-the-Fold Problem & Product Clarity**:
   - The Hero headline (`"Engineering a Cleaner Energy Future."`) and subhead (`"We are developing intelligent robotics and connected systems..."`) read like a broad clean-tech mission statement. A first-time visitor does not immediately grasp **the core problem** (solar yield loss from dust/soiling, rooftop safety hazards, water scarcity) or **what SCR Alpha A1 physically is** within the first 3 seconds.
2. **Repetitive Card-Grid & Alternating-Band Rhythm**:
   - The homepage stacks 8 sequential bands (`Hero -> White -> Cream -> Navy -> White -> Cream -> Navy -> White`) using identical numbered eyebrows (`01 / ...` to `07 / ...`), `14px` rounded cards (`--radius-lg`), and repetitive 2-, 3-, and 4-column box grids (`home-pillars-strip`, `engineering-matrix`, `workflow-timeline`, `maturity-comparison`, `rnd-tracks-ledger`, `philosophy-pillars`, `final-cta-box`).
   - Inner pages (`products-page.js`, `rnd-page.js`, `careers-page.js`) repeat the exact same rounded-card patterns (`subsystem-grid`, `benefits-grid`, `validation-pipeline`, `rnd-domain-grid`, `careers-areas-grid`), creating visual fatigue and a template-like feel.
3. **2D SVG Downgrade Immediately After a 3D Hero**:
   - On Home Section 3, after experiencing a live lit 3D solar robot in the Hero, the visitor is presented with a flat, low-detail 2D SVG blueprint (`renderScrBlueprintSvg`) inside a simulated browser-window box. The contrast makes the centerpiece product feel less real rather than more impressive.
4. **Disconnected Mobile Hero Framing**:
   - At `<= 860px`, `.hero-cinematic-content` adds `padding-bottom: 16rem;` over an `180deg` dark gradient scrim (`min-height: 680px`). On standard mobile viewports (`667px–844px`), this pushes CTAs near the middle while leaving the 3D robot partially veiled or cramped below the fold.
5. **Overly Soft Geometric Personality**:
   - `14px` card radii (`--radius-lg`), uniform soft shadows, and sticky pure-white header (`#FFFFFF`) soften the industrial robotics identity. An advanced engineering and hardware brand needs sharper architectural tolerances, precision instrument hairlines, intentional dark/light contrast pacing, and authentic telemetry/hardware visual language.
6. **Fragmented Scroll & Navigation Ergonomics**:
   - `?section=estimate` on `#/products` targets `#estimate` (inside `#product-enquiry`), jumping mid-form rather than to the section heading, and `requestAnimationFrame` scroll fires before async page layout settles.
   - SPA route transitions do not move focus to `#main-content` for keyboard/screen-reader orientation.
   - Clicking around the 3D viewer on `#/products` feels isolated from the rest of the page's narrative.

---

## 3. Existing Reusable Features (To Preserve & Build Upon)

| Feature / Module | Current Strength | How It Will Be Reused / Elevated |
| --- | --- | --- |
| **`home-webgl-manager.js`** | Single WebGL context with viewport/scissor multi-view rendering, `IntersectionObserver` loop gating, adaptive DPR, and clean disposal. | Keep as the Home GPU backbone; extend with clean scroll-progress/rect hooks to drive both the Hero 3D stage and an interactive Home SCR Alpha A1 Showcase stage in **one** WebGL context. |
| **`scr-concept-model.js`** | Mechanically aligned `SCR_Alpha_A1_Concept` with 8 isolated subsystem groups, tracked materials, and `anchorLocal` metadata. | Upgrade material fidelity (brushed 6063 aluminum, anodized navy, solar glass specular clearcoat, microfiber texture) and wire `subsystems` directly into both Home interactive inspection and Products 3D inspector. |
| **`model-loader.js`** | Zero-404 lazy `GLTFLoader` + `DRACOLoader` pipeline ready for future `.glb` CAD drops. | Preserve untouched API; ensure procedural model & future GLB share the exact 8 subsystem node names. |
| **`procedural-textures.js`** | Zero-network `512×512` PV cell & ground grid textures. | Expand with subtle normal/roughness detail or brushed metal grain without adding external network asset dependencies. |
| **`enquiry-service.js` & `ui.js` (`bindEnquiryForm`)** | Full validation, CRLF sanitization, honeypot + 1.2s bot guard, duplicate cooldown, honest `delivered` / `prepared` (`mailto:` + copy) / `error` handling. | Preserve 100% of `enquiry-service.js` contract and tests; migrate `careers-page.js` EOI form to reuse shared validation + inline field errors cleanly. |
| **`@sasya/shared-ui` Navigation & Status** | Accessible header, mobile drawer (`AbortController` cleanup, Escape/focus restore), footer, and `createStatusBadge`. | Keep `@sasya/shared-ui` untouched; restyle header/footer presentation cleanly via `apps/public-site/src/styles/layout.css`. |
| **Verified Engineering Copy & Truthfulness** | Honest separation of `Prototype Tested` (`SCR-001`, ESP8266 experiments, Telemetry Schema v1, Digital Twin) vs `Under Development` ratings. | Preserve every factual boundary—zero fabricated performance specs, zero leaked portal internals. |

---

## 4. Creative & Visual Direction (`SASYA_VISUAL_DIRECTION`)

### 4.1 Brand & Industrial Personality
- **Aesthetic Benchmark**: Precision industrial robotics and energy infrastructure (clean, disciplined, architectural—never SaaS card soup, never neon sci-fi).
- **Palette Discipline** (strictly within the brand system):
  - **Deep Navy (`#101F30`)**: Primary cinematic stage, WebGL environment, engineering proof bands, footer.
  - **Steel Blue (`#243D58`)**: Instrument panels, active telemetry rails, hardware diagrams, dark-mode secondary surfaces.
  - **Warm Cream (`#F5F0E8`)**: High-legibility editorial prose, specification ledgers, tactile contrast against deep navy.
  - **Sasya Green (`#4CA83D`)** & **Accessible Green (`#357D29`)**: Precision status indicators, active focus states, primary actions, live sweep motion accents.
  - **Soft Green (`#A7D88E`)**: Monospace indices, coordinate callouts, dark-surface telemetry readouts.
- **Architectural Surface Rules**:
  - **Sharper Tolerances**: Reduce primary container/card radii from soft `14px` to machined `2px–6px` (`--radius-xs: 2px`, `--radius-sm: 4px`, `--radius-md: 6px`), using `1px` structural hairlines (`--border-light`, `--border-dark`) and corner coordinate ticks instead of pill-heavy boxes.
  - **No Generic Gradients**: Reserve subtle directional scrims exclusively for text legibility over 3D/video media; keep section surfaces solid, matte, and high-contrast.
  - **Typography**: Retain `Inter` + `JetBrains Mono` (zero extra font downloads) with sharper typographic contrast: tighter display tracking (`-0.04em`), oversized editorial section numerals (`tabular-nums`), concise 1–2 sentence copy blocks (`max-width: 52ch`), and hairline-ruled specification ledgers.

---

## 5. Recommended Homepage Experience

Restructure the homepage from 8 repetitive card-grid sections into **6 distinct, high-impact architectural chapters** where every band answers a core visitor question using a different visual format:

### Chapter 1 — Cinematic 3D Hero (`#hero-cinematic`, Deep Navy + Live WebGL)
- **Goal**: Immediately answer *what SASYA Innovations does*, *what problem it solves*, and *what SCR Alpha A1 is*.
- **Layout**: Asymmetric 60/40 split on desktop (left editorial rail, right unobstructed 3D solar array stage); cleanly stacked top-copy / bottom-3D-stage on mobile without dead `16rem` padding.
- **Copy Refinement**:
  - Eyebrow: `AUTONOMOUS SOLAR MAINTENANCE · SCR ALPHA A1`
  - Headline (`<h1>`): `Waterless robotics for cleaner solar arrays.` (concise, unmistakable domain & value).
  - Lead: `Sasya Innovations engineers autonomous dry-sweep robotics and connected telemetry to protect photovoltaic yield—without wash water or manual roof exposure.`
  - Actions: Primary `Inspect SCR Alpha A1` (`#/products`) + Secondary `Watch Cleaning Concept` (smooth scroll to Chapter 3) or `Our Engineering` (`#/rnd`).
  - Telemetry HUD Strip (bottom edge of hero, subtle `1px` hairline): `CHASSIS: 6063 AL` · `CLEANING: DRY-SWEEP HELICAL` · `CONTROL: ESP8266 → ESP32-S3` · `STAGE: R&D VALIDATION`.
- **3D Scene Upgrade**: Camera subtly responds to scroll progress; robot smoothly sweeps dusty PV panels with improved directional dust clearance and crisp rim lighting.

### Chapter 2 — The Problem & Engineering Thesis (Warm Cream `#F5F0E8` — Editorial Split + Hairline Ledger)
- **Goal**: Answer *what problem SASYA solves* and *why the company is different* without a 4-card grid.
- **Layout**: Bold editorial headline on left (`Dust degrades solar output. Water and manual crews don't scale.`), paired on right with a **3-row ruled architectural ledger** (no rounded cards):
  1. `01 / SOILING LOSS` — Accumulated dry dust reduces photovoltaic irradiance before scheduled washes occur.
  2. `02 / WATER & ACCESS` — Water-intensive manual cleaning strains arid sites and exposes crews to pitched-roof risk.
  3. `03 / GLASS PROTECTION` — Perimeter-frame rolling geometry keeps structural weight off fragile solar cells.

### Chapter 3 — Interactive SCR Alpha A1 Stage (Deep Navy `#101F30` — Live 3D Subsystem & Cycle Explorer)
- **Goal**: Replace the static 2D SVG (`renderScrBlueprintSvg`) with an **interactive, non-scroll-trapping 3D Concept & Prototype Stage** powered by the **same** `home-webgl-manager.js` context.
- **Note on Removed `#inside-engineering`**: Never recreate the fragile `+3200px` pinned wall or `#inside-engineering` ID (`tests/hero-regression.test.js` explicitly guards against its return). Instead, build a bounded, responsive 2-column **Hardware + Footage Console**:
  - **Left/Main Stage (`16:10` / `min-height: 460px`)**: Mode switch between **Interactive 3D Concept** (live WebGL view registered as `'showcase'` in `home-webgl-manager.js` with subsystem camera presets + subtle exploded-offset preview slider/buttons + drag-to-orbit or preset angles) and **SCR-001 Field Clip** (`slider video.mp4` with clean custom play/pause state).
  - **Right Control Rail**: Clickable 5-subsystem selector (`01 Gantry Chassis`, `02 Helical Dry-Sweep`, `03 Edge Drive Bogies`, `04 Embedded Control`, `05 Auxiliary PV Deck`) that smoothly flies the 3D camera, gently separates/highlights the active subsystem using `scr-concept-model.js`'s `subsystems` materials, and shows concise status + specs (`R&D Validation · SCR-001`).

### Chapter 4 — How the Cleaning Cycle Works (Pure White `#FFFFFF` — Interactive 4-Step Sequence Strip)
- **Goal**: Answer *how the cleaning concept works* with clarity and zero card bloat.
- **Layout**: Horizontal 4-station stepped track connected by a continuous hairline rail (`01 Perimeter Alignment` → `02 Waterless Dry-Sweep` → `03 Telemetry & E-Stop Guard` → `04 Auxiliary PV Recharge`). Clicking or scrolling through steps highlights the active step and distinguishes **Prototype Tested** from **Planned Integration**.
- **Integrated Reality Bar**: Below the track, a compact dual-column hairline comparison (`Proven Today` vs `Active R&D`) replaces the bulky rounded green/cream boxes.

### Chapter 5 — Full-Stack Technology & Philosophy (Deep Navy `#101F30` — Asymmetric Technical Blueprint)
- **Goal**: Answer *what technology is being developed* (`Mechanics + Embedded + Telemetry + Digital Twin`) and *why SASYA is different* (Engineering Honesty).
- **Layout**: Left column presents the company ethos (`Built carefully. Tested relentlessly. Shared honestly.`) and R&D CTA; right column renders a sleek **4-layer vertical stack diagram** (`Field Mechanics` → `ESP8266 / ESP32-S3` → `Canonical Schema v1` → `Operational Digital Twin`) with hover/focus inspection and explicit maturity tags. Consolidates current Sections 4, 6, and 7 into one cohesive, authoritative engineering band—eliminating repetitive alternating sections.

### Chapter 6 — Collaboration & Next Step CTA (Warm Cream `#F5F0E8` — Architectural Action Band)
- **Goal**: Clear conversion to explore SCR Alpha A1 (`#/products`), estimate array fit (`#/products?section=product-enquiry`), or contact the engineering team (`#/contact`).
- **Layout**: Full-width hairline-bordered split band with primary/secondary actions and direct verified contact (`adityataywade.sasya@gmail.com`).

---

## 6. Recommended Inner-Page Improvements

### 6.1 Products — SCR Alpha A1 (`#/products`)
- **Upgrade Product Hero**: Replace the static 2D `renderProductConceptSvg()` inside the hero box with a compact live specification summary + direct anchor to the 3D Inspector, avoiding two back-to-back robot visuals before the user even starts scrolling.
- **Elevate the 3D Inspector (`#product-viewer` & `product-viewer.js`)**:
  - Add an **Explode / Assemble toggle** (using `scr-concept-model.js` `subsystems` offsets!) alongside `Sweep Motion` and `Reset Camera`.
  - When a user selects a subsystem tab (`chassis`, `brush`, `drive`, `electronics`, `power`), **pause or center `robotX` smoothly** so the camera never loses the target while `Sweep Motion` is active, and **apply emissive Soft Green highlight directly to that subsystem's materials** while dimming the flat reticle ring into a cleaner precision bracket.
  - Wire `PART_LOCAL_ANCHORS` directly from `environment.subsystems` so coordinates live in one place.
- **Reduce Card Repetition**:
  - Merge `PRODUCT_COMPONENTS` (currently 6 identical cards) into an interactive **Subsystem Matrix** synced with or linked to the 3D Inspector.
  - Present `VALIDATION_STAGES` (`01 Research` → `05 Validation`) as a continuous horizontal engineering gate bar rather than 5 vertical cards.
  - Fix `?section=estimate` vs `#product-enquiry` scroll targeting so both `#estimate` and `#product-enquiry` land cleanly with header clearance (`scroll-margin-top: calc(var(--header-height) + 1.5rem)`).
  - Add scroll reveals (`initScrollReveals`) to `products-page.js` for consistent polish.

### 6.2 About (`#/about`)
- **Problem & Origin Narrative**: Sharpen the hero and Section 1 (`Who We Are`) to connect the solar soiling problem directly to founder-led hardware prototyping.
- **Architectural Timeline & Values**: Replace the `mission-panel` / `vision-panel` rounded cards with a crisp split typographic contrast band, and style `ABOUT_JOURNEY` as a continuous vertical progress rail with active green status nodes rather than stacked rounded dark boxes.

### 6.3 Sasya R&D (`#/rnd`)
- **Make the System Architecture Diagram Truly Interactive**: Update `renderRndArchitectureDiagram()` SVG nodes with `data-diagram-node` attributes and CSS/JS state classes so clicking `01 Field`, `02 Embedded`, `03 Telemetry`, or `04 Software` visually illuminates the active SVG node and animated signal path—not just the caption text beneath it.
- **Streamline Domain Grid**: Present the 6 R&D domains in a tight `1px` architectural hairline matrix (zero outer shadow bloat) coupled directly to the Validation Ledger below.

### 6.4 Careers (`#/careers`)
- **Unify Form Architecture**: Refactor `#careers-eoi-form` to share `bindEnquiryForm`-grade inline field validation (`aria-invalid`, per-field `.field-error`, focus-first-invalid) and include the `"Copy summary"` utility in `prepared` email fallback mode.
- **Clean Discipline Layout**: Replace the 4 rounded `.careers-area-card` blocks with a numbered 2×2 architectural hairline grid matching the engineering identity.

### 6.5 Contact (`#/contact`)
- **Refined Channel & Topic UX**: Tighten channel typography, add `scroll-margin-top` for smooth focus, and add a quick-copy button next to `adityataywade.sasya@gmail.com` for visitors who prefer their own mail client.
- **Consistent Reveal Polish**: Apply subtle initial entrance choreography to the sidebar + form shell.

### 6.6 Header & Footer (`src/styles/layout.css`)
- **Header Polish**: Keep `@sasya/shared-ui`'s `createHeader` DOM untouched, and refine `.site-header` in `layout.css` with crisp translucent/backdrop support when scrolled (`rgba(255, 255, 255, 0.94)` + `backdrop-filter: blur(10px)`), tightened uppercase mono/sans nav tracking, and subtle active indicator bar.
- **Brand Mark Asset Fix**: Replace `sasya.png` (`"SUN RAISE"` typo, square beige background) and `favicon.svg` (33.5 kB base64 PNG) with clean, lightweight native vector SVGs (`logoSrc: './assets/sasya-mark.svg'` or clean SVG asset) while preserving `logoSrc` config support.

---

## 7. Animation & Interaction Strategy (GSAP + Three.js + CSS)

### 7.1 Division of Labor
| Layer | Tooling | Responsibility | Budget / Rule |
| --- | --- | --- | --- |
| **3D Scenes & Camera** | **Three.js** (`home-webgl-manager.js`, `product-viewer.js`) | Real-time robot sweep, brush rotation, dust wipe shader, subsystem explode/focus interpolation, lighting. | Single WebGL context on Home; max 1 active WebGL context per route; `IntersectionObserver` pauses loop offscreen. |
| **Choreographed Scroll & Timelines** | **GSAP + ScrollTrigger** (`home-scroll.js`) | Purposeful desktop scroll choreography: hero HUD subtle fade-out on scroll, **scrubbed mechanical step progress**, **3D camera/explode state interpolation** in Chapter 3, and **precision stagger reveals** (`y: 20 -> 0`, `duration: 0.65`, `power3.out`). | Lazy-loaded only when needed (`>= 860px` & no reduced motion). Zero scroll-hijacking full-screen pins that trap mobile/trackpad users. |
| **Micro-Interactions & Inner Pages** | **CSS + `IntersectionObserver`** (`scroll-reveal.js`) | Crisp button states, hairline underline transitions, tab swaps, subtle inner-page section reveals. | Animate only `transform` and `opacity` (`will-change` used sparingly and only during active GSAP tweens). |

### 7.2 Specific GSAP + Three.js Upgrades
1. **Justify the GSAP Chunk**: Instead of using `45.92 kB` gzip of GSAP solely for a `36px` parallax offset, use GSAP timelines to orchestrate:
   - Hero entrance choreography & scroll-linked telemetry bar fade.
   - Smooth camera/explode weight transitions when switching subsystems in Home Chapter 3 (`gsap.to(state, ...)`).
   - ScrollTrigger-driven progress line across the 4-step Cleaning Cycle (Chapter 4) and Architecture Stack (Chapter 5).
2. **Smooth Sub-View Camera Rig**: Use frame-rate-independent exponential damping (`1 - Math.exp(-lambda * dt)`) in Three.js scenes rather than naive linear steps, ensuring 60Hz/120Hz/144Hz monitors feel equally fluid.
3. **Zero Scroll-Locking Traps**: Never enable `OrbitControls` wheel zoom by default on `#/products` (keep `Wheel Zoom: Off` toggle), and never trap vertical scroll inside pinned containers on Home.

---

## 8. Performance & Accessibility Risks

| Risk Area | Current / Potential Issue | Concrete Mitigation |
| --- | --- | --- |
| **Mobile GPU & WebGL Context Limits** | Adding a second 3D view on Home (`hero` + `showcase`) could cause context loss or thermal throttling if done with two renderers. | **Strict single-renderer rule**: Both Home views must register inside `home-webgl-manager.js` (`registerView`), rendering only when `isVisible` (`IntersectionObserver`) and capped at `DPR <= 1.5` on `<860px` / low-power devices (`hardwareConcurrency <= 2` or `saveData`). |
| **Main-Thread / Bundle Bloat** | `gsap` (`115.96 kB`) + `three` (`583.98 kB`) total `~700 kB` raw. | Keep both dynamically imported (`import(...)`) so initial HTML/CSS/JS entry stays `< 40 kB` gzip and FCP/LCP never block on WebGL/GSAP parsing. |
| **Large Unoptimized Video (`5.48 MB`)** | `public/assets/slider video.mp4` is large and lacks a poster image, risking bandwidth waste if preloaded. | Keep `preload="none"` on Home (only load when user switches to Prototype Video tab), add a lightweight `.webp` poster frame, and recommend compressing/renaming (`scr001-prototype.mp4` + `.webm`) as an asset follow-up. |
| **Hero Layout Shift & Hidden Text Risk** | If CSS/JS animation hides hero text prior to hydration or WebGL fails silently, LCP suffers. | Keep `[data-hero-anim]` visible by default (`opacity: 1` baseline verified by `tests/hero-regression.test.js`), keep `6000ms` WebGL watchdog fallback, and reserve explicit aspect-ratio / `min-height` containers to prevent CLS (`0` shift). |
| **Keyboard & Screen Reader Navigation** | Hash changes (`hashchange`) currently scroll to top without moving focus; custom tablists need arrow-key/ARIA hygiene. | Move focus cleanly to `#main-content` (or section target) on route change (`focus({ preventScroll: true })`), ensure `aria-selected` + `aria-controls` on all subsystem/stage tabs, and maintain `>= 4.5:1` contrast (`#357D29` on light, `#A7D88E` / `#F4F7FA` on `#101F30`). |
| **Reduced Motion Compliance** | Continuous 3D sweep loops and GSAP timelines can trigger vestibular discomfort. | Honor `prefers-reduced-motion: reduce` in CSS, `scroll-reveal.js`, `home-scroll.js`, `hero-scene.js`, and `product-viewer.js`—rendering crisp static 3D frames and disabling continuous loops/parallax. |

---

## 9. Exact Implementation Roadmap

### Phase A — Design System & Asset Hygiene (Foundation)
1. **Refine `src/styles/tokens.css` & `src/styles/base.css`**:
   - Tighten radii (`--radius-xs: 2px`, `--radius-sm: 4px`, `--radius-md: 6px`, `--radius-lg: 8px`), add hairline border/grid utility tokens, and add `scroll-margin-top` for anchored sections.
2. **Replace Broken Brand SVG Assets**:
   - Create clean vector `public/favicon.svg` and `public/assets/sasya-mark.svg` (transparent background, no `"SUN RAISE"` typo), updating `site-config.js` and `index.html` while keeping `sasya.png` fallback if referenced externally.
3. **Clean Dead CSS & Unused Helpers**:
   - Remove unused Phase 2 rules from `src/styles/components.css` (lines `834–958`, keeping `.estimate-total` and `.proof-number`), and remove/consolidate unused helpers in `ui.js`.

### Phase B — Three.js Engine Upgrades
4. **Upgrade `src/three/scr-concept-model.js`**:
   - Improve material contrast (brushed aluminum beams, anodized navy, subtle solar glass specular sheen), fix directional dust-sweep shader behavior on reverse pass, and export clean subsystem metadata for both Home and Products.
5. **Refactor & Extend `src/three/hero-scene.js` + New `src/three/home-showcase-scene.js`**:
   - Share a clean lighting/environment helper (`src/three/scene-helpers.js`) between Hero, Home Showcase, and Product Viewer to eliminate duplicated light/shadow rigs.
   - Build `home-showcase-scene.js` registering `'showcase'` in `home-webgl-manager.js` with smooth damped camera presets and subtle subsystem isolation/explode offsets.
6. **Upgrade `src/three/product-viewer.js`**:
   - Read anchors and materials directly from `environment.subsystems`, add Explode/Assemble assembly mode, pause/center `robotX` smoothly during subsystem inspection, and apply emissive subsystem highlights.

### Phase C — Homepage Redesign & GSAP Choreography
7. **Rebuild `src/pages/home-page.js` & `src/styles/home.css`**:
   - Implement the 6-chapter editorial + interactive 3D architecture (preserving single `<h1>`, clean `#/` links, zero `#inside-engineering` ID, and zero leaked portal internals).
   - Replace `renderScrBlueprintSvg()` with the live WebGL Home Showcase + Prototype Video toggle.
8. **Upgrade `src/animations/home-scroll.js`**:
   - Wire purposeful GSAP + ScrollTrigger choreography for desktop (hero HUD scroll response, 4-step workflow progression, architecture stack stagger, smooth fallback when reduced motion is enabled).
   - Enhance `src/styles/layout.css` for crisp sticky header backdrop and responsive mobile hero framing.

### Phase D — Inner-Page Upgrades & Accessibility Polish
9. **Upgrade `src/pages/products-page.js` & `src/styles/products.css`**:
   - Streamline Product Hero, integrate Explode toggle + subsystem highlighting in 3D Inspector, replace repetitive card stacks with hairline subsystem matrix + horizontal validation pipeline, wire `initScrollReveals`, and fix `?section=estimate` scroll alignment.
10. **Upgrade `src/pages/rnd-page.js`, `about-page.js`, `careers-page.js`, `contact-page.js`, `company-pages.css`, `contact.css`**:
    - Wire interactive SVG node highlighting on R&D diagram.
    - Upgrade About timeline/values and Contact copy-email convenience.
    - Unify Careers EOI form validation with inline field-level error UI (`aria-invalid`, `.field-error`) and copy-summary fallback.
11. **Router Focus Management (`src/main.js`)**:
    - Ensure `#main-content` receives programmatic focus safely on route navigation without unwanted scroll jumps.

### Phase E — Verification & QA
12. **Update/Expand Tests & Run Full Verification**:
    - Update `tests/hero-regression.test.js` (if hero copy changes intentionally) and add assertions for new interactive controls / R&D / Careers form integrity.
    - Run `npm test`, `npx eslint src tests`, `npm run build`, and `npm run build:all` at root, plus live Chrome visual/FPS inspection across desktop (`1440px`), tablet (`768px`), and mobile (`390px`).

---

## 10. File Modification Matrix

### 10.1 Files That Need Modification (or Creation inside `apps/public-site/`)
| File | Action | Purpose |
| --- | --- | --- |
| `apps/public-site/index.html` | Modify | Reference clean vector favicon/mark and maintain preconnect/SEO tags. |
| `apps/public-site/public/favicon.svg` | Modify | Replace 33.5 kB base64-PNG wrapper with crisp `<2 kB` native vector SVG. |
| `apps/public-site/public/assets/sasya-mark.svg` | Create | Clean vector brand emblem (transparent background, zero typo). |
| `apps/public-site/src/main.js` | Modify | Route focus management (`#main-content`), smooth `?section=` scroll alignment after mount. |
| `apps/public-site/src/data/site-config.js` | Modify | Point `logoSrc` / `FOOTER_CONFIG.logoSrc` to clean vector mark; refine metadata if needed. |
| `apps/public-site/src/data/home-content.js` | Modify | Tighten copy to minimal, scannable industrial prose across the 6 homepage chapters. |
| `apps/public-site/src/data/product-scr-alpha.js` | Modify | Add subsystem explode offsets/camera framing alignment and concise hardware copy. |
| `apps/public-site/src/data/company-pages.js` | Modify | Tighten About/R&D/Careers copy for scannability. |
| `apps/public-site/src/components/hero-3d.js` | Modify | Updated Hero copy, telemetry strip, and mobile framing alignment. |
| `apps/public-site/src/components/ui.js` | Modify | Shared media/video helper, optional reusable inline field-error binding, clean unused card helpers. |
| `apps/public-site/src/pages/home-page.js` | Modify | 6-chapter homepage structure + Home Showcase WebGL registration + shared video cleanup. |
| `apps/public-site/src/pages/products-page.js` | Modify | Streamlined hero, Explode toggle in 3D Inspector, horizontal validation rail, scroll reveals. |
| `apps/public-site/src/pages/rnd-page.js` | Modify | Interactive SVG node/path highlighting synced with tab controls. |
| `apps/public-site/src/pages/about-page.js` | Modify | Editorial mission/vision contrast band and connected vertical journey rail. |
| `apps/public-site/src/pages/careers-page.js` | Modify | Inline field-level validation UI + copy-summary fallback + hairline discipline matrix. |
| `apps/public-site/src/pages/contact-page.js` | Modify | Copy-email quick action and subtle scroll reveal polish. |
| `apps/public-site/src/three/scene-helpers.js` | Create | Shared Three.js lighting rig and damping helpers (eliminates duplication across scenes). |
| `apps/public-site/src/three/scr-concept-model.js` | Modify | Material polish, directional dust shader fix, unified subsystem metadata export. |
| `apps/public-site/src/three/hero-scene.js` | Modify | Use shared scene helpers, refined hero framing & scroll response. |
| `apps/public-site/src/three/home-showcase-scene.js` | Create | Second view registered in `home-webgl-manager.js` for interactive Home SCR Alpha A1 inspection. |
| `apps/public-site/src/three/product-viewer.js` | Modify | Use `environment.subsystems`, add Explode/Assemble mode, pause/center sweep on part inspect, emissive highlight. |
| `apps/public-site/src/animations/home-scroll.js` | Modify | Meaningful GSAP + ScrollTrigger timelines for Hero HUD, Cleaning Cycle rail, and Architecture reveals. |
| `apps/public-site/src/styles/tokens.css` | Modify | Sharper industrial radii (`2px–8px`), hairline/grid tokens, scroll-margin utilities. |
| `apps/public-site/src/styles/base.css` | Modify | Refined display typography, `[data-reveal]` / `scroll-margin-top` rules. |
| `apps/public-site/src/styles/layout.css` | Modify | Polished translucent scrolled header, tightened nav tracking, footer alignment. |
| `apps/public-site/src/styles/components.css` | Modify | Remove dead Phase 2 CSS, refine mobile hero framing, sharp button/badge tolerances. |
| `apps/public-site/src/styles/home.css` | Modify | Styles for 6-chapter layout, hairline ledgers, showcase console, and 4-step rail. |
| `apps/public-site/src/styles/products.css` | Modify | Styles for Explode toolbar, hairline subsystem matrix, and horizontal validation bar. |
| `apps/public-site/src/styles/company-pages.css` | Modify | Interactive R&D SVG active states, About timeline rail, Careers hairline grid. |
| `apps/public-site/src/styles/contact.css` | Modify | Quick-copy email button and refined channel spacing. |
| `apps/public-site/tests/hero-regression.test.js` | Modify | Align assertions with updated hero copy while keeping anti-regression and `!inside-engineering` guards. |
| `apps/public-site/tests/pages-audit.test.js` | Modify | Extend checks if needed for new interactive structures across all 6 routes. |

### 10.2 Files That Should Remain Untouched
- **Portal Applications (Strictly Isolated)**:
  - `apps/customer-portal/**`
  - `apps/partner-portal/**`
  - `apps/admin-portal/**`
- **Shared Cross-App Package (Used by Admin & Partner Portals)**:
  - `packages/shared-ui/**` (including `header.js`, `footer.js`, `mobile-menu.js`, `status-badge.js`, `styles.css`, `tokens.js`)
  - `packages/auth-service/**`, `packages/cloudinary-client/**`, `packages/domain-models/**`, `packages/firebase-client/**`, `packages/portal-ui/**`, `packages/telemetry-service/**`
- **Backend, Database, Firmware & CI**:
  - `firebase/**`, `functions/**`, `firmware/**`, `.github/**`, `eslint.config.js`, root `package.json`
- **Core Public-Site Business & Build Infrastructure**:
  - `apps/public-site/vite.config.js`
  - `apps/public-site/package.json`
  - `apps/public-site/src/services/enquiry-service.js`
  - `apps/public-site/tests/enquiry-system.test.js`
  - `apps/public-site/src/three/model-loader.js`
  - `apps/public-site/public/robots.txt` & `apps/public-site/public/sitemap.xml`
  - `apps/public-site/.env.local`

---

*Audit completed. Awaiting approval to proceed with Phase A implementation.*
