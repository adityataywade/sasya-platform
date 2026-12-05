# SCR Alpha A1 — Scroll-Driven 3D Exploded View Implementation Plan (`SCR_ALPHA_A1_EXPLODED_VIEW_PLAN.md`)

**Stage:** A — Technical Audit & Architecture Plan (No homepage modifications made yet)  
**Target Surface:** `apps/public-site/` Home Page (`#/`)  
**Current Model Source:** `apps/public-site/src/three/scr-concept-model.js`

---

## 1. Current Implementation Audit

### 1.1 3D Robot Asset Classification
Inspection of `apps/public-site/public/`, the wider monorepo, and `apps/public-site/src/three/` confirms:
- **No external `.glb`, `.gltf`, `.step`, `.stl`, or `.obj` robot file exists.**
- The current robot is **Category 4: A procedural Three.js concept assembly (`SCR_Alpha_A1_Concept`)** constructed in `src/three/scr-concept-model.js` inside a `22°`-tilted 6-panel solar installation (`tiltedArrayGroup`).
- Because it is built programmatically from discrete Three.js geometries, **no Blender separation is required** for the concept model. However, **its current internal node hierarchy and shared materials must be refactored** before exploded-view animation can run cleanly.

### 1.2 Current Robot Mesh Hierarchy & Gaps Identified
In `src/three/scr-concept-model.js` (lines 201–310), most robot meshes are currently added flatly onto `robotRoot` (`THREE.Group`):

| Component Area | Current Code State | Exploded-View Readiness | Required Refactor in Stage B |
|---|---|---|---|
| **Chassis & Frame** | 2 `beam` meshes, 3 `brace` meshes, 1 `accentStrip` added directly to `robotRoot` | Not grouped | Wrap in `chassisGroup` (`Chassis_Frame`) with dedicated material clones. |
| **Cleaning Mechanism** | `brushGroup` (`brushShaft` + 16 helical `ring` meshes) at `(-0.02, 0, 0.032)` | Already grouped | Expose as `cleaningGroup` (`Cleaning_Mechanism`) with dedicated highlightable material. |
| **Drive & Movement** | `wheels` array (4 `wheelGroup`s) + 2 loose `bogie` plates at `y = ±1.315` | Partially grouped | Group top & bottom bogies + 4 wheels into `topDriveGroup` & `bottomDriveGroup` (`Drive_System`). |
| **Electronics & Controller** | Loose `enclosure` box + `statusLed` strip at `(0, 0.28, 0.22)` | Closed outer box only | Wrap into `electronicsGroup` (`Electronics_Controller`) and add a removable outer lid + inner conceptual microcontroller PCB (`ESP8266 / ESP32-S3`). |
| **Power / Auxiliary PV Deck** | Loose `auxDeckFrame` + `auxDeckCells` at `(0, -0.45, 0.24)` | Not grouped | Wrap into `powerDeckGroup` (`Auxiliary_PV_Deck`) with independent material. |
| **Sensors & Connectivity** | **Not currently modeled** in `scr-concept-model.js` | **Missing geometry** | Add conceptual `sensorGroup` (`Sensors_Connectivity`) reflecting documented prototype sensors (ultrasonic transducer pod, environmental DHT22 housing, telemetry antenna stub). |

### 1.3 Material Isolation Issue
Currently, `scr-concept-model.js` shares `navyChassisMat`, `aluminumFrameMat`, `greenAccentMat`, and `pvGlassMat` across both the solar array (`topGuide`, `bottomGuide`, `framesInstanced`, `cellsInstanced`) and multiple robot subsystems. Highlighting `emissive` on a shared material would glow unrelated parts. **Stage B must allocate per-subsystem material instances** (disposed cleanly in `dispose()`) so each subsystem highlights independently.

### 1.4 Existing Rendering, GSAP & Performance Audit
- **Home Hero WebGL (`src/three/hero-scene.js`)**: Runs a `WebGLRenderer` with `RoomEnvironment` PMREM reflections, `PCFSoftShadowMap`, `FogExp2(0x101f30, 0.044)`, `IntersectionObserver` loop pausing, and `destroy()` disposal.
- **GSAP & Scroll (`src/animations/home-scroll.js`, `scroll-reveal.js`)**: Standard section reveals use native CSS + `IntersectionObserver`. `gsap` + `ScrollTrigger` are dynamically imported on desktop Home (`home-scroll.js`) for `.product-stage` scrub parallax and split into a dedicated `gsap` Vite chunk (`45.92 kB` gzip).
- **Multi-Renderer Risk**: Adding a second independent `WebGLRenderer` on the Home page risks doubling GPU VRAM (`~35–50 MB`), duplicating `PMREMGenerator` compilation, and hitting mobile WebGL context limits.

---

## 2. Recommended 3D & Animation Architecture (Single-Renderer Strategy)

### 2.1 Single Shared WebGLRenderer (Scissor / Viewport Manager)
Instead of spawning two separate WebGL contexts on the Home page:
- Create `src/three/home-webgl-manager.js` owning **one** `WebGLRenderer`, **one** `RoomEnvironment` PMREM target, and **one** `createHeroTextures()` instance on a fixed full-viewport `<canvas>` (`pointer-events: none; z-index: 0`).
- Maintain two lightweight `THREE.Scene` + `PerspectiveCamera` pairs (`HeroScene` for `#hero-3d-stage` and `ExplodedScene` for `#exploded-3d-stage`).
- On each `requestAnimationFrame` tick (paused completely when neither stage is in the viewport or `document.hidden` is true), render each visible stage clipped to its exact DOM `getBoundingClientRect()` using `renderer.setViewport(...)` + `renderer.setScissor(...)` (`renderer.setScissorTest(true)`).
- Section backgrounds for `#hero-cinematic` and `#exploded-view-section` stay transparent above the fixed canvas (with `#101F30` fallback behind), while opaque sections (`Section 2`, `Section 4`, etc.) sit at `z-index: 2` with solid backgrounds.

### 2.2 GSAP ScrollTrigger Scrubbed Timeline + Damped Interpolation
- Use `gsap` + `ScrollTrigger` (lazy-imported) on desktop/tablet (`>= 720px`, `prefers-reduced-motion: no-preference`) with:
  - `pin: '#exploded-pin-container'`, `scrub: 0.6`, `anticipatePin: 1`
  - Scroll distance: `+=3600` (desktop `>= 960px`), `+=2400` (tablet `720px–959px`)
- A deterministic master GSAP timeline updates a plain `state` object (`explodeWeights`, `highlightWeights`, `cameraPos`, `cameraTarget`, `activeStage`), while the Three.js render loop applies smooth frame-rate-independent damping (`lerp` with `dt`)—ensuring **butter-smooth forward and reverse scrubbing with zero sudden component jumps**.
- **2D Projected Connector Labels**: Project active subsystem 3D anchor positions (`anchorWorld.project(camera)`) into normalized overlay coordinates to drive crisp SVG hairline connectors and floating component badges without overlapping the main narrative HUD.

---

## 3. Eight-Stage Scroll Storyboard & Collision-Free Offsets

In `robotRoot` local coordinates (`+Z` normal outward from PV glass, `+Y` up-slope along panel height, `+X` along array width):

| Stage | Scroll Window | Robot State & Offsets `(ΔX, ΔY, ΔZ)` | Camera Framing | Highlight & Verified Copy Scope |
|---|---|---|---|---|
| **01 — Complete Robot** | `0.00 – 0.10` | Assembled `(0, 0, 0)` on tilted PV array | Cinematic 3/4 wide view | Title `"Inside the Engineering."` + SCR Alpha A1 concept overview |
| **02 — Chassis & Frame** | `0.10 – 0.24` | `chassisGroup` → `(0, 0, +0.42)` | Moves closer to gantry side | Highlights `6063` aluminum gantry & perimeter load concept |
| **03 — Cleaning Mechanism** | `0.24 – 0.38` | `cleaningGroup` → `(-0.55, 0, +0.35)` + slow brush spin | Low-angle close focus on roller | Helical microfiber dry-sweep roller (prototype brush spin tested) |
| **04 — Drive & Movement** | `0.38 – 0.52` | `topDriveGroup` → `(0, +0.48, +0.28)`, `bottomDriveGroup` → `(0, -0.48, +0.28)` | Elevated rail-edge angle | Dual edge polyurethane rollers; stepper traversal calibration under R&D |
| **05 — Electronics & Controller** | `0.52 – 0.66` | `electronicsLid` → `(0, +0.32, +0.92)`, `pcbCore` → `(0, +0.30, +0.66)`, `powerDeckGroup` → `(+0.48, -0.52, +0.68)` | Front-right macro framing | Conceptual enclosure + ESP8266/ESP32-S3 control & auxiliary PV deck (no invented specs) |
| **06 — Sensors & Connectivity** | `0.66 – 0.78` | `sensorGroup` → `(+0.52, +0.38, +0.88)` | Upper enclosure close-up | Ultrasonic + environmental sensor concepts & physical E-stop / telemetry monitoring |
| **07 — Complete Exploded View** | `0.78 – 0.89` | All 6 subsystems expanded simultaneously with 0 bounding-box overlap | Wide balanced engineering view | All SVG connector lines + part labels visible simultaneously |
| **08 — Reassembly** | `0.89 – 1.00` | All subsystems smoothly interpolate back to `(0, 0, 0)` | Pulls back to hero product framing | Final CTA `"Explore SCR Alpha A1"` (`#/products`) |

---

## 4. Visual, Information & Truthfulness Rules

- **Strict Honesty**: Every component description clearly marks `Prototype Tested`, `Concept Architecture`, or `Under Development`. Zero invented motor wattage, RPM, battery Wh, weight, dimensions, cleaning speed, or sensor model numbers.
- **Non-Overlapping Layout**:
  - Narrative panel occupies a fixed left/bottom-left safe column (`max-width: 400px`) on desktop, while the 3D camera target shifts slightly so the exploded assembly sits cleanly in the right/center two-thirds of the viewport.
  - Includes an 8-step clickable progress rail + `"Skip engineering tour"` button so visitors never feel trapped.
- **Colour Discipline**: `#101F30` Deep Navy canvas, `#4CA83D` / `#A7D88E` restrained green highlights, `#FFFFFF` headings, `#B6C6D6` technical copy, `1px` hairlines—zero neon bloom or particle clutter.

---

## 5. Responsive, Mobile & Performance Risk Assessment

| Risk | Impact | Mitigation in Stage B |
|---|---|---|
| **Mobile long scroll-pin fatigue / touch stutter** | High | Below `720px`, disable `ScrollTrigger` pinning (`pin: false`) and provide a **compact interactive 8-step stage selector (`01`–`08` + Previous/Next)** driving smooth damped transitions in a `360px` viewport. |
| **Dual WebGL contexts on low-memory devices** | High | Unified `home-webgl-manager.js` uses **1 WebGL context total** across Home, capped at `1.5×` DPR on mobile, `512px` shadows (or shadows off on `hardwareConcurrency <= 2` / `saveData`). |
| **`prefers-reduced-motion: reduce` conflict** | Medium | Skip pinning and continuous damping; clicking stage tabs `01`–`08` renders an instant static single-frame state. |
| **WebGL unavailable / context loss** | Medium | Graceful fallback renders a clean multi-layer SVG exploded schematic synchronized to stages `01`–`08`. |
| **Future CAD `.glb` Drop-In** | Low | `scr-concept-model.js` will expose standardized named node bindings (`Chassis_Frame`, `Cleaning_Mechanism`, `Drive_System`, `Electronics_Controller`, `Sensors_Connectivity`, `Auxiliary_PV_Deck`) matching the future Blender/CAD `.glb` export contract. |

---

## 6. Stage B Implementation Roadmap (Awaiting Approval)

1. Refactor `src/three/scr-concept-model.js` to introduce independent subsystem groups, conceptual `pcbCore` + `sensorGroup`, and isolated per-subsystem materials.
2. Build `src/three/home-webgl-manager.js` (single `WebGLRenderer` with viewport scissor rendering for Hero + Exploded View) and `src/three/exploded-scene.js` (camera rig, lighting, exploded interpolation, 2D anchor projection).
3. Create `src/data/exploded-stages.js` (verified-only stage copy) and `src/components/exploded-view.js` + `src/styles/exploded-view.css` (stage HUD, progress rail, SVG connector lines, skip button, mobile interactive mode, SVG fallback).
4. Integrate into `src/pages/home-page.js` and `src/animations/home-scroll.js` (GSAP ScrollTrigger storyboard with clean `ctx.revert()` and WebGL `destroy()`).
5. Test forward/reverse scrolling, stage alignment, reassembly accuracy, mobile/tablet/desktop viewports, reduced-motion mode, and production builds.

