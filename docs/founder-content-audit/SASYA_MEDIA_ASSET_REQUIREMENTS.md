# SASYA INNOVATIONS — MEDIA & VISUAL ASSET REQUIREMENTS CHECKLIST

**Deliverable 5 of 6 (Revised) — Founder Content Audit & Verification Package**  
**Key Policy Alignment:**
- Because the physical SCR Alpha A1 robot has **NOT yet been fully built**, do **not** request or fabricate staged physical product photographs of an unbuilt machine.
- Instead, prioritize **authentic 3D CAD renders, CAD subsystem close-ups, engineering diagrams, and CAD workflow animations**, alongside honest photos/logs of **actual bench electronics** (if any exist).
- **Zero Fake Footage Rule:** Never label AI-generated scenes, CAD renders, or simulations as physical field test footage. Every conceptual or CAD graphic must clearly display an **"Engineering Design / Concept Visualization"** badge.

---

## 1. Audit of Existing Video, 3D & CAD Assets Across the Repository

| Asset / Reference | File Path & Size | What Is Actually Visible / Contained | Classification (`CAD` / `AI` / `Sim` / `Bench` / `Physical`) | Safe Claims Allowed | Required Founder Confirmation |
|---|---|---|---|---|---|
| **`slider video.mp4`** | `apps/public-site/public/assets/slider video.mp4` (`5,477,054 B`, `00:10`) | Wide, overhead, and wheel close-up clips of a carriage stamped **"Sasya Innovation"** over solar panels; overhead shot shows doubled/garbled `"Sasya Innovation"` lettering and a **4-point sparkle watermark** in the bottom-right corner (`00:00–00:09`). | **AI-Generated / Concept Video** (NOT a physical robot test) | May ONLY be presented if strictly labeled `"AI-Generated Concept Vision"` (or removed completely). **Must not** be presented as prototype or field test footage. | Confirm whether to delete `slider video.mp4` immediately and replace with CAD animations/renders, or retain under explicit concept-only framing. |
| **`prototype-video.mp4`** | `apps/customer-portal/public/assets/prototype-video.mp4` (`5,477,054 B`) | **Byte-for-byte duplicate** of `slider video.mp4` (identical SHA-256 `6DCF50CD...474D3B1D3`). | **Duplicate AI-Generated / Concept Video** (currently falsely labeled `"Field-Tested Prototype"` & `"SCR Alpha Mini Prototype"`) | Zero physical proof value. Currently misleads Customer Portal viewers (`robot-motion-view.js` L674, L681). | Confirm removal/replacement inside Customer Portal (`apps/customer-portal`) once CAD renders or future physical footage exist. |
| **Procedural Three.js Concept Assembly** | `apps/public-site/src/three/scr-concept-model.js` | Code-generated Three.js shapes representing a tilted 6-panel rig, gantry frame, helical brush, bogies, lid, PCB plate, aux PV box, and lateral sensor pods. | **Procedural 3D Software Visualization** (Not exported from Sasya's real CAD) | Demonstrates UI concept layout and interactive exploded view; must be labeled *"Conceptual 3D Model — CAD Visualization Pending"*. | Compare procedural proportions against real CAD; export `.glb` if authentic web 3D CAD viewer is desired. |
| **GLB/glTF Loader Pipeline** | `apps/public-site/src/three/model-loader.js` | Three.js `GLTFLoader` + `DRACOLoader` helper ready for CAD `.glb` files; currently returns `null` (no `.glb`/`.gltf`/`.step` asset exists in repo). | **Unused CAD Import Pipeline** | Software readiness for authentic 3D CAD import once supplied. | Confirm whether engineering can export compressed `.glb` from SolidWorks / Fusion 360 / Onshape. |
| **Customer Portal Digital Twin & Sim Lab** | `apps/customer-portal/src/components/robot-motion-view.js`, `simulation-page.js` | Vector 2.5D SVG panel track + synthetic 1 Hz telemetry simulator (`SIM-SCR-001`). | **Software Operational UI & Simulator** | Real frontend software built for future live hardware monitoring. | Confirm honest phrasing when describing Digital Twin capability publicly. |
| **Logo (`sasya.png`) & Favicon (`favicon.svg`)** | `apps/public-site/public/assets/sasya.png` (`24.9 KB`), `public/favicon.svg` (`33.5 KB`) | Low-res PNG on off-white square background + base64 PNG inside `favicon.svg` containing visible spelling typo **"BEFORE THE SUN RAISE, AFTER THE SUN SETS"**. | **Faulty Raster Brand Asset** | Needs clean vector SVG replacement immediately. | Confirm official logo artwork, transparent PNG + vector SVG, and corrected slogan spelling. |

---

## 2. RequiredAuthentic Visual Assets Checklist (CAD-First Strategy)

### A. Brand Identity & Website Graphics (Priority: Immediate)
- [ ] **MED-01 — Primary Vector Logo (`SVG` + Transparent `PNG`)**
  - Clean `<path>` vector `.svg` + transparent `.png` (`>= 1024×1024 px`), dark-background and light-background variants, typo fixed/removed.
- [ ] **MED-02 — Clean Icon Favicon (`favicon.svg` / `180×180 png`) & Social Share Banner (`1200×630 jpg/png`)**
  - crisp small-format mark for browser tabs + clean `og:image` banner.

### B. Authentic 3D CAD Renders — Standard Views & Exploded Assembly (Priority: High)
*Guidelines: Export cleanly from SolidWorks / Fusion 360 / Onshape at `1920×1080` or higher (transparent PNG or Navy/Cream studio background), consistently captioned **"Engineering 3D CAD Design — Pre-Build Stage"**.*
- [ ] **MED-03 — Front Orthographic / Studio CAD Render** (mounted on reference PV panel)
- [ ] **MED-04 — Rear CAD Render** (showing rear gantry clearance, electronics cover, cable routing / water connections)
- [ ] **MED-05 — Left Side CAD Render** (highlighting edge-rail engagement profile and brush clearance height)
- [ ] **MED-06 — Right Side CAD Render** (highlighting opposite bogie/motor/sensor side)
- [ ] **MED-07 — Top Plan CAD Render** (full overhead footprint across module span + Aux PV deck if present)
- [ ] **MED-08 — Isometric 3/4 Hero CAD Render** (clean dramatic lighting for Products Hero & Home Showcase)
- [ ] **MED-09 — Exploded CAD Assembly Render (Annotated + Unannotated)** showing separated chassis, drive bogies, dry brush unit, water module, electronics enclosure, and power pack.
- [ ] **MED-10 — Optional Web-Ready CAD `.glb` Export** (`< 5 MB`, cleanly named subsystem groups) for live Three.js viewer drop-in via [model-loader.js](file:///e:/Projects/Sasya/Cursor/sasya-project/apps/public-site/src/three/model-loader.js).

### C. Mechanical & Dual-Cleaning Subsystem CAD Visualizations (Priority: High)
- [ ] **MED-11 — Mechanical Subsystem Close-Ups (CAD)**
  - Extruded frame joints / brackets (`Chassis`), span adjustment mechanism, bogie + polyurethane roller edge-rail clamping detail (`Drive`), and motor mount couplings.
- [ ] **MED-12 — Dry Cleaning Mechanism CAD Visualization**
  - Close-up CAD render / cutaway showing cylindrical/helical brush placement, contact zone relative to glass cells, drive motor coupling, and dust sweep direction.
- [ ] **MED-13 — Water Cleaning Mechanism CAD Visualization**
  - Close-up CAD render / schematic showing water delivery elements: supply path (onboard tank or external inlet hose), pump housing, manifold/tube routing, spray nozzles, and wet cleaning pass brush/wiper arrangement.
- [ ] **MED-14 — Shared vs. Modular Cleaning Configuration Comparison Graphic**
  - Visual comparison showing what stays common on SCR Alpha A1 vs. which hardware modules change or attach for Dry vs. Water cleaning.

### D. Engineering Placement, Electronics & Workflow Diagrams (Priority: High)
- [ ] **MED-15 — Component Placement Diagram** (`SVG` or Hi-Res `PNG`)
  - Numbered callout map showing exact CAD position of MCU box, motor drivers, sensors (ultrasonic/DHT22/endstops/encoders), E-stop switch, battery/power deck, dry brush, and water components.
- [ ] **MED-16 — Electronics & Power Block Diagram** (`SVG` / `PNG`)
  - Clearly separating **Actual Selected Electronics** vs. **Planned Future Electronics** (`Battery -> BMS -> Buck Converters -> MCU -> Drivers -> Actuators + Sensors + Physical E-Stop`).
- [ ] **MED-17 — Engineering Workflow Animations (`MP4` / `WebM` 1080p, 10–25s)**
  - Authentic **CAD motion animations** (NOT AI videos) illustrating:
    1. Perimeter rail engagement & traversal kinematics
    2. **Dry Cleaning Cycle animation** (brush rotation + downward dust sweep)
    3. **Water Cleaning Cycle animation** (spray + scrub/wipe pass)
  - Strictly captioned **"CAD Engineering Simulation"**.

### E. Actual Bench Electronics & Founder / Workshop Assets (Priority: Medium — Only Genuine Items)
- [ ] **MED-18 — Genuine Bench Electronics / Sensor Test Photos or Short Clip** *(ONLY if actually wired on bench right now, e.g., ESP32 + DHT22 + HC-SR04 or bench motor test — explicitly captioned "Indoor Electronics Bench Validation", NEVER claimed as full robot assembly)*.
- [ ] **MED-19 — Founder Headshot & Core Team Portraits** (`>= 800×800 px`) for About page.
- [ ] **MED-20 — Engineering Workspace / Design Environment Photos** *(clean authentic shots of CAD workstations or component kits procured so far, if desired)*.
