# Sasya Innovations — SCR Alpha A1 Exploded View Refinement Report

## 1. Problems Identified in the Original Implementation

1. **Assembled Geometry Collisions (`scr-concept-model.js`)**:
   - The protective electronics lid overlapped the inner PCB housing and chassis backplate, edge-drive bogies overlapped beam end caps, and sensor pods intersected accent trim.
2. **Disorienting Camera Swings (`exploded-scene.js`)**:
   - Previous camera poses oscillated between left-side (`-X`) and right-side (`+X`) angles across consecutive stages, producing jarring perspective flips and noticeable scale shifts as users scrolled.
   - `projectedPins` allocated fresh objects every animation frame.
3. **60fps DOM Rebuilds & Overlapping Pin Labels (`exploded-view.js`)**:
   - Connector SVG elements and `.exploded-pin-chip` labels were rebuilt via `innerHTML` every frame when active.
   - Screen-space callouts had no collision-avoidance solver, side routing, or viewport clamping, allowing adjacent labels to overlap during Stage 07 when 6 subsystems appeared simultaneously.
4. **Disconnected HUD & Bottom Card Overlay (`exploded-view.css`)**:
   - Floating bottom cards competed visually with lower robot subsystems, drive bogies, and bottom-right pins.
5. **Async Mount Race & DPR/Scissor Drift (`home-page.js`, `home-webgl-manager.js`)**:
   - Delaying exploded section mounting behind dynamic module loading created race conditions with `ScrollTrigger` initialization.
   - Sizing logic needed `canvasHost.getBoundingClientRect()` instead of `window.innerWidth` so scissor clipping aligns cleanly even when Windows scrollbars are visible.

---

## 2. Design & UX Improvements Made

- **3-Area Architectural Composition (`exploded-view.css`, `exploded-view.js`)**:
  - **Left Coordinated Rail** (`minmax(320px, 390px)`): Integrates the section heading (`Inside the Engineering.`), synchronized stage readout (`#exploded-info-panel`), honest hardware development status badges, scrollable/clickable 8-step selector dots, progress bar, and skip shortcut without covering the 3D robot.
  - **Central 3D Viewport** (`.exploded-stage-viewport` inside a dark canvas cutout window framed via `box-shadow: 0 0 0 9999px var(--color-navy)`): Gives the 3D robot unobstructed room across all 8 stages.
  - **Clean Responsive Degradation**: Tablet (`720px–1039px`) adapts rail sizing while capping callout density (`<= 4` pins under `760px` stage width); Mobile (`< 720px`) stacks the 3D stage above the info rail, removes pinned ScrollTrigger blocking, provides Prev/Next buttons, and hides floating 2D pins in favor of the coordinated card readout.
- **Zero-Allocation Pooled Pin Overlay (`label-layout.js`, `exploded-view.js`)**:
  - Pre-allocates `MAX_POOLED_PINS = 6` SVG lines/dots and DOM chips and updates coordinates via `translate3d(...)`.
  - Routes labels cleanly to left/right gutters based on `sideHint`, enforces `MIN_VERTICAL_GAP = 42` pixels between chips on each column, and clamps inside safe viewport margins.
- **Stable Engineering Camera (`exploded-scene.js`)**:
  - Keeps a coherent front-left three-quarter view across all 8 stages (`pos.x` smoothly moving only within `[-1.75, -1.10]`), with subtle target focus shifts and damped scroll progress smoothing (`0.55` ScrollTrigger scrub).

---

## 3. Modified & Created Files

| File | Change Type | Summary |
| --- | --- | --- |
| [scr-concept-model.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/three/scr-concept-model.js) | Modified | Mechanically cleared gantry beams, bogies, recessed PCB tray, outer electronics lid, auxiliary PV deck, helical sweep brush, and lateral sensor brackets with isolated subsystem groups/materials |
| [exploded-scene.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/three/exploded-scene.js) | Modified | Coherent front-left 3/4 camera spline, proportional `EXPLODE_VECTORS`, zero-allocation `projectedPins`, strict `restPos` reassembly at Stage 08 |
| [label-layout.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/three/label-layout.js) | Created | `computeExplodedLabelLayout()` 2D collision-avoidance solver, left/right gutter routing, `42px` vertical relaxation, tablet `<= 4` cap, mobile hide guard |
| [exploded-stages.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/data/exploded-stages.js) | Modified | Short scannable engineering copy, `tag` metadata, `sideHint` (`left`/`right`) per callout, factual prototype/R&D status badges |
| [exploded-view.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/components/exploded-view.js) | Modified | Synchronous `mountExplodedSection()` + async `attachWebGLManager()`, pooled SVG/DOM overlays, Prev/Next mobile controls, WebGL/reduced-motion fallbacks |
| [exploded-view.css](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/styles/exploded-view.css) | Modified | 3-area desktop grid, tablet & mobile media queries, canvas cutout framing, clean pin chip styling matching Sasya design tokens |
| [home-webgl-manager.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/three/home-webgl-manager.js) | Modified | Measures `canvasHost.getBoundingClientRect()` for DPR/size/scissor alignment |
| [home-page.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/pages/home-page.js) | Modified | Mounts exploded controller synchronously and attaches shared `webglManager` safely on home route initialization/teardown |
| [exploded-view.test.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/tests/exploded-view.test.js) | Modified | Updated Stage 01/03/07/08 separation & reassembly assertions and added `computeExplodedLabelLayout()` multi-viewport collision tests |

---

## 4. 3D Component Mapping & Separation Vectors

All separation offsets operate in `robotRoot` local space (`+X` right, `+Y` up-slope along tilted module array, `+Z` outward normal toward viewer):

| Group Name in Scene | Subsystem Key | Rest Alignment | Explode Offset (`EXPLODE_VECTORS`) |
| --- | --- | --- | --- |
| `Chassis_Frame` | `chassis` | `z = 0.13`, `y ∈ [-1.24, +1.24]` | `(0, 0, +0.34)` |
| `Cleaning_Mechanism` | `cleaning` | `z = 0.04`, beneath chassis w/ end-bearings | `(-0.62, 0, +0.28)` |
| `Drive_System_Top` | `driveTop` | `y = +1.315`, top guide rail bogie | `(0, +0.42, +0.24)` |
| `Drive_System_Bottom` | `driveBottom` | `y = -1.315`, bottom guide rail bogie | `(0, -0.42, +0.24)` |
| `Controller_PCB` | `pcbCore` | `z = 0.195`, recessed backplate tray | `(+0.06, +0.16, +0.62)` |
| `Electronics_Cover` | `electronicsLid` | `z = 0.255`, outer protective cowl | `(+0.12, +0.24, +0.96)` |
| `Auxiliary_PV_Deck` | `powerDeck` | `z = 0.21`, `y = -0.52` | `(+0.52, -0.28, +0.56)` |
| `Sensors_Connectivity` | `sensors` | Dedicated lateral gantry brackets | `(+0.48, +0.32, +0.80)` |

---

## 5. Scroll Animation & State Machine

- **ScrollTrigger Registration (`exploded-view.js`)**: Enabled on non-reduced-motion desktop/tablet (`window.innerWidth >= 720 && !reducedMotion`), pinning `#exploded-pin-wrapper` (`start: 'top top'`, `end: '+=' + (w >= 1040 ? 3200 : 2200)`, `scrub: 0.55`, `anticipatePin: 1`, `invalidateOnRefresh: true`).
- **8-Stage Progress Mapping (`stageIndexFromProgress` in `exploded-scene.js`)**:
  - `0.00–0.10` → Stage 01 (Complete Robot)
  - `0.10–0.24` → Stage 02 (Chassis & Frame)
  - `0.24–0.38` → Stage 03 (Cleaning Mechanism)
  - `0.38–0.52` → Stage 04 (Drive & Movement)
  - `0.52–0.66` → Stage 05 (Electronics & Power)
  - `0.66–0.78` → Stage 06 (Sensors & Connectivity)
  - `0.78–0.89` → Stage 07 (Complete Exploded View)
  - `0.89–1.00` → Stage 08 (Final Reassembly + CTA)
- **Reverse Scrolling & Stage Navigation**: Smooth interpolation + stage progress snapping via click handlers (`goToStage`) preserve reverse reassembly and return subsystems strictly to `restPos`/`restRot` at `progress = 1.0` (`< 1e-5` residual verified in unit tests).

---

## 6. Responsive Testing Results

- **Unit-Verified Label Solver (`computeExplodedLabelLayout`)**:
  - `1440x800` (Desktop) & `1024x768` (Laptop): Placed all Stage 07 pins with `>= 42px` vertical spacing on both left and right columns and bounded `labelX` within `[16, width - 16]` and `labelY` within `[34, height - 34]`.
  - `768x700` (Tablet): Placed all Stage 07 labels without overlaps within viewport bounds; `< 760px` stage width (tested at `680x620`) capped simultaneous pins to `<= 4`.
  - `390px` / `360px` (Mobile): CSS disables floating pin overlays (`window.innerWidth < 720` in `renderProjectedPins`) and `computeExplodedLabelLayout` returns `[]` when width `< 360` or height `<= 260`.
- **Live Browser Check Status (Blocked)**:
  - Attempted live Chrome inspection on `http://localhost:4173` via Chrome DevTools, which could not connect (`ENOENT: no such file or directory, open 'C:\Users\chede appliances\AppData\Local\Google\Chrome\User Data\DevToolsActivePort'`). Live rendered pixel inspection, WebGL GPU frame timings, and real browser scroll FPS remain unverified in an interactive Chrome instance until Chrome remote debugging is enabled on the host.

---

## 7. Build & Automated Test Results

- **Public Site Unit Tests (`npm test` in `apps/public-site`)**: **21/21 passed** (`0` failed, `0` skipped) across:
  - `tests/enquiry-system.test.js` (8 tests)
  - `tests/exploded-view.test.js` (4 tests covering `EXPLODED_STAGES`, isolated concept subsystems, Stage 01/03/07/08 separation & reverse/final reassembly, and `computeExplodedLabelLayout` at `1440x800`, `1024x768`, `768x700`, `680x620`, `350x320`, `390x240`)
  - `tests/pages-audit.test.js` (9 tests)
- **ESLint (`npx eslint apps/public-site/src ...`)**: Exited with code **0** (`0` `no-unused-vars` / `no-undef` errors).
- **Production Builds (`npm run build` in `apps/public-site` & root `npm run build:all`)**: Exited with code **0** across all 4 monorepo workspaces (`@sasya/public-site` built 64 modules in `2.17s`/`2.21s`, plus `customer-portal`, `partner-portal`, and `admin-portal`).

---

## 8. Remaining Concept Model Limitations

- Because no production CAD `.glb`/`.gltf` model asset exists in `apps/public-site/public/`, all 3D robot geometry remains a procedural concept visualization (`SCR_Alpha_A1_Concept`).
- Internal wiring harnesses, fasteners, brush bristle micro-geometry, and stepper belt teeth are intentionally abstracted in the procedural concept geometry to preserve low draw calls and browser performance.

---

## 9. Recommendations for Production CAD / Blender Separation

When mechanical CAD assemblies become available from the Sasya engineering team:

1. Export a clean GLB/GLTF (`Draco`-compressed) whose top-level hierarchy uses exact node names matching `scr-concept-model.js` and `exploded-scene.js`:
   - `Chassis_Frame`
   - `Cleaning_Mechanism`
   - `Drive_System_Top`
   - `Drive_System_Bottom`
   - `Electronics_Cover`
   - `Controller_PCB`
   - `Auxiliary_PV_Deck`
   - `Sensors_Connectivity`
2. Set each subsystem's local pivot at its mechanical mounting center in Blender before exporting (`Apply Rotation & Scale`, preserve meaningful origin offsets), so `EXPLODE_VECTORS` separate cleanly along real assembly mating axes without clipping.
3. Keep separate baked PBR textures/materials per node so emissive green/soft-green highlights remain strictly isolated to the active stage's subsystem.

