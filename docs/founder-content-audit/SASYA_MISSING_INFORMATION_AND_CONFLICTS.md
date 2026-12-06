# SASYA INNOVATIONS — MISSING INFORMATION & CONFLICTS REPORT

**Deliverable 4 of 6 (Revised) — Founder Content Audit & Verification Package**  
**Rule Followed:** All contradictions, overstated claims, sample placeholders, and unverified engineering gaps are recorded verbatim without silent assumptions.

---

## 1. Critical Overstatements & Contradictions (`CONTRADICTORY`)

| ID | Topic | Source A (Claim in Repo / UI) | Source B (Conflicting Evidence / Founder Reality) | Impact & Required Correction |
|---|---|---|---|---|
| **CONF-01** | **Physical Robot Build Status (`Unbuilt CAD` vs. `"Prototype Tested"` / `"SCR-001 Built"`)** | `apps/public-site/src/data/home-content.js` (L38, L59, L76), `product-scr-alpha.js` (L81–84, L199–202), and `about-page` (`ABOUT_JOURNEY` L38–42) state: **`"Prototype Tested"`**, **`"SCR-001 Built"`**, **`"Assembled the early solar-panel dry-sweep prototype"`**, and **`"validated physically on the SCR-001 test rig"`**. | Founder confirms: **"The physical SCR Alpha A1 robot has NOT yet been fully built. We currently have its 3D CAD/mechanical design and engineering concept."** | **Critical Misrepresentation Risk.** Website & Customer Portal must immediately separate **CAD-designed architecture**, **procured/bench-tested electronics (if any)**, and **future physical assembly** instead of claiming SCR Alpha A1 is built or field-tested. |
| **CONF-02** | **Video Assets Falsely Presented as Real Prototype Footage (`slider video.mp4` / `prototype-video.mp4`)** | `apps/customer-portal/src/components/robot-motion-view.js` (L674, L681) captions `/assets/prototype-video.mp4` as **`"SCR Alpha Mini Prototype · Operational validation on active utility-scale photovoltaic string array"`** with badge **`"Field-Tested Prototype"`**. `apps/public-site` calls `slider video.mp4` **"early field prototype demonstration video"**. | Visual inspection proves both files are **byte-for-byte identical (`5.48 MB`, `00:10`, same SHA-256)**, display a **bottom-right AI-generation 4-point sparkle watermark** (`00:00–00:09`), show distorted duplicated `"Sasya Innovation"` text on top view, and founder confirmed physical robot is unbuilt. | **High Trust Risk.** Must NOT present AI-generated / concept video as physical testing footage. Must confirm whether to remove it completely or move strictly under `"Conceptual Vision"` while replacing visuals with authentic **3D CAD renders**. |
| **CONF-03** | **Three.js Conceptual Model vs. Real 3D CAD Design** | `apps/public-site/src/three/scr-concept-model.js` renders procedural geometry (`Chassis_Frame`, `Cleaning_Mechanism`, `Drive_System`, etc.) and `.glb` loader (`model-loader.js`) is empty/unused. | No `.step`, `.stl`, `.glb`, or CAD renders exist in the repo, so website 3D viewer uses approximate programmatic geometry that may differ from Sasya's actual CAD design. | Need authentic **CAD views / renders or `.glb` export** from Sasya's real CAD assembly, clearly identified as **3D CAD Engineering Design (Not Physical Build)**. |
| **CONF-04** | **Dry Cleaning & Water Cleaning Scope (`Optional Water-Recovery` vs. Dual Active Cleaning System)** | `apps/public-site` presents **Waterless Dry-Sweep** as primary and relegates water to an **"Optional Water-Recovery Module Concept"** priced at `₹32,000–₹38,000` in `solar-planner-config.js`, while `domain-models/constants.js` includes `waterLevelPercent` (`0–100%`). | Founder clarifies: **"SASYA's cleaning approach includes both dry cleaning and water-based cleaning."** Water cleaning must NOT be sidelined or auto-marked `Not applicable`. | **Missing Entire Water Subsystem.** Need independent specifications for BOTH Dry and Water architectures: brush/wipers, supply, pump, nozzles, tank vs. external hose, consumption, sequence, shared vs. distinct chassis. |
| **CONF-05** | **Microcontroller Platform (`ESP8266` vs. `ESP32 DevKit` vs. `ESP32-S3`)** | `SASYA_MASTER_PROJECT_STATUS_AND_ARCHITECTURE_REPORT.md` & `README.md` document **ESP8266 (NodeMCU/D1 Mini)**; `firmware/esp32/esp32-telemetry.ino` targets classic **ESP32 DevKit** (sensor-only); `apps/public-site` says **`ESP8266 → ESP32-S3`**. | `telemetry_sender.ino` is `0 bytes`, legacy ESP8266 code is missing from repo, and website copy implies firmware evolution without stating what hardware is actually selected, bought, vs. planned. | Must document: (a) **Actual Selected Electronics** for CAD/build vs. **Bench Components Available** vs. **Planned Future Electronics**. |
| **CONF-06** | **Sensors Conflicts (`DHT22` vs. `DHT11`, `MPU6050`, `HC-SR04`, `Endstops`, `Encoders`)** | `esp32-telemetry.ino` reads **DHT22** (`GPIO4`) + **HC-SR04** (`GPIO23/18`, non-waterproof); `domain-models/constants.js` lists **DHT11** & **MPU6050**; Master Report lists **Endstops** & **Rotary Encoder** (*Simulated*). | Missing BOM/procurement/testing proof for every sensor; unclear which sensors are actually mounted in CAD, already purchased on bench, tested, or merely future concepts. | Requires full lifecycle breakdown per sensor in Component Inventory CSV. |
| **CONF-07** | **Motors & Drive Transmission (`Stepper` vs. `L298N / MOSFET` vs. `PU Rollers`)** | `command-system-architecture.md` says **Stepper motors**; Master Report table lists **`L298N / MOSFET`** brush PWM; `esp32-telemetry.ino` has **zero motor control** (`motors.* = null`). | No motor manufacturer, model, gear ratio, voltage, torque, belt/gear transmission, or traction calculations exist in CAD/repo docs. | Need exact motor & driver selection (CAD + procurement + bench test status) for traction, brush, and pump (if water-pumped). |
| **CONF-08** | **Battery & Onboard Auxiliary PV Deck Reality** | Website highlights **`Onboard Auxiliary PV Deck`** and recharge workflow. | `esp32-telemetry.ino` returns `batteryPercent: null`; Master Report flags battery divider as *"Simulated / Awaiting Circuit"*; zero battery voltage, chemistry, Wh, MPPT, or PV wattage exists. | Clarify whether Aux PV deck is CAD-designed concept, selected for procurement, or future R&D phase. |
| **CONF-09** | **Telemetry JSON Schema (`Flat` vs. `Nested`) & Span Length (`6m` vs. `12.5m` vs. `15m`)** | `telemetry-data-contract.md` shows nested `position.*`/`sensors.*`/`battery.*` and `12,500 mm` span; `esp32-sensor-to-website.md` & `device-telemetry-contract.js` enforce **flat root fields**; Digital Twin uses `15,000 mm`; `telemetry-sim` used `6,000 mm`. | Docs disagree on both telemetry JSON structure and physical rail span limit. | Engineering confirmation needed on canonical flat JSON schema and real CAD min/max span length. |
| **CONF-10** | **Product Naming Variants (`SCR Alpha A1` vs. `SCR-001` vs. `SCR Alpha Mini`) & Logo Typo (`sasya.png`)** | Customer Portal calls unit **`SCR Alpha Mini Prototype`**, public site uses **`SCR Alpha A1`** / **`SCR-001`**. Logo ring in `sasya.png` / `favicon.svg` prints **`"BEFORE THE SUN RAISE, AFTER THE SUN SETS"`**. | Creates brand confusion (`Mini` vs `Alpha A1`, `"Sasya Innovation"` singular in video vs `"Sasya Innovations"`) and visible spelling error in official emblem. | Founder must confirm official naming hierarchy and provide clean typo-free vector SVG logo. |

---

## 2. Missing Information Matrix Across Lifecycle Stages (`MISSING EVIDENCE`)

To ensure **zero designed-only features are misrepresented as built or tested**, Sasya currently lacks verified records across all 6 development lifecycle stages:

### Stage A — CAD-Designed Architecture & Mechanical Specifications (Missing CAD Proofs)
1. **No CAD Files or Multi-Angle CAD Renders in Repo:** Missing Front, Rear, Left, Right, Top, Isometric, Exploded, and Subsystem CAD close-ups (plus optional `.glb` for 3D viewer).
2. **Exact Chassis Geometry & Weight Target:** Unverified aluminum profile cross-section, span adjustability mechanism (`min`–`max` panel height), glass clearance, and calculated CAD mass (Dry config vs. Water config).
3. **Dry Cleaning Mechanism Details:** Brush material, OD/length, shaft/bearings, helical pattern, bristle/glass safe contact spec, target RPM, dust collection/direction logic.
4. **Water Cleaning Mechanism Details (Completely Missing):**
   - Water supply architecture (onboard tank capacity vs. pressurized hose/plant pipe).
   - Pump model, pressure/flow, tubing, spray bar / nozzle count & spray angle.
   - Water cleaning element (rotary brush wet pass, microfiber pad, rubber squeegee wiper, or hybrid dry-then-wet pass).
   - Estimated water consumption per m² / per panel / per kW and drainage/runoff handling.
   - Structural difference: Shared chassis with modular water attachment vs. two dedicated configurations.
5. **Wheels, Bogies & Rail Engagement:** Wheel count, polyurethane hardness/diameter, mechanical transmission (belt/gear/direct), gap-crossing limit, tilt limit (`°`), wind/anti-derailment retention, and row-to-row transfer method.

### Stage B — Selected for Procurement vs. Physically Available vs. Assembled vs. Tested
- **Procurement Status:** No Bill of Materials (BOM) showing which parts are selected, ordered, or delivered in the workshop.
- **Assembly Status:** Confirm explicitly which parts (if any—e.g., breadboard sensor setup, single motor bench sample, frame sample extrusions) exist physically vs. `0% assembled` full robot.
- **Testing Status:** Confirm exact scope of bench tests run to date (e.g., ESP8266/ESP32 sensor reading over Wi-Fi to RTDB vs. open-loop motor spin test) and confirm what has **never** been tested physically (full traversal, dry sweep on array, water spray cycle, closed-loop endstops, auxiliary PV charging, outdoor durability).

### Stage C — Future Development Roadmap & Company / Business Facts
1. **Phased Development Plan:** Clear step-by-step roadmap from CAD Design -> Component Procurement -> Bench Integration -> First Physical Prototype Assembly -> Controlled Array Trial -> Dry & Water Cleaning Field Validation -> Pilot Deployment -> Commercial Release.
2. **Company & Founder Story:** Legal status, founding month/year, authentic origin story, official contact email/phone/address/social links, approved Mission/Vision/Values, team/collaborators (if any), and honest pre-build status statement.
3. **Business Model & Solar Roof Planner Clarity:** Hardware sale vs. Cleaning-as-a-Service vs. leasing; real service/pricing logic to replace 100% placeholder panel catalog (`₹12,400–₹16,800`), `₹14/W` BOS, `₹5,500/kW` install, and unverified `₹32,000–₹38,000` water-recovery estimate.

---

## 3. Outdated / Misleading Text & Unused Code Flags

| Item | Location | Specific Issue |
|---|---|---|
| **Mislabeled AI/Concept Video** | `apps/customer-portal/src/components/robot-motion-view.js` (L642–685) & `apps/public-site/src/pages/{home,products}-page.js` | Labels conceptual AI video (`slider video.mp4` / `prototype-video.mp4`) as *"Field-Tested Prototype"* / *"Operational validation on active utility-scale photovoltaic string array"*. |
| **"SCR-001 Built" / "Prototype Tested" Copy** | `apps/public-site/src/data/home-content.js` & `product-scr-alpha.js` | States physical `SCR-001` frame, helical sweep, and test rig validation are already built/tested on panels, contradicting unbuilt robot reality. |
| **Fictional Customer & Plant Fixtures** | `packages/domain-models/fixtures.js` | Demo customers (`Maharashtra Solar Energy Ltd.`, `Green Horizon Energy Pvt. Ltd.`) & demo farms (`Nashik`, `Pune`, `Aurangabad`) — must remain demo-only and never leak onto public pages. |
| **Audit Date Strings** | `SASYA_CURRENT_PROGRESS_SUMMARY.md`, `SASYA_MASTER_PROJECT_STATUS_AND_ARCHITECTURE_REPORT.md` | Reports carry `November 1, 2026` dates; verify true milestone dates directly with founder. |
| **Empty File** | `firmware/esp32/telemetry_sender.ino` (`0 B`) | Empty file beside `esp32-telemetry.ino`; confirm cleanup vs. intended sketch. |
