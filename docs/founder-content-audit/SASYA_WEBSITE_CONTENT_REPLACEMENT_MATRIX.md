# SASYA INNOVATIONS — WEBSITE CONTENT REPLACEMENT MATRIX

**Deliverable 3 of 6 (Revised) — Founder Content Audit & Verification Package**  
**Honesty Principle:** The physical SCR Alpha A1 robot has **NOT yet been fully built**; Sasya currently holds its **3D CAD/mechanical design, software/telemetry platform, and engineering concept**, with both **dry cleaning and water cleaning** in its cleaning scope.  
Every public page and section below classifies content across **5 Publication Readiness Gates**:
1. **Publish Now** — True, verified, and non-misleading today
2. **Requires Founder Approval** — Needs brand, story, scope, or strategy decision
3. **Requires Engineering Confirmation** — Needs verified CAD, BOM, component, or bench status
4. **Present as Engineering Design / Future Concept** — CAD-designed or planned architecture, explicitly labeled *"3D CAD Design / Concept Architecture"* (never *"Tested"* or *"Built"*)
5. **Hide / Withhold Until Development Progresses** — Overstated test claims, unverified numbers, sample prices, or AI clips labeled as physical field tests

---

## 0. Global Branding, Header, Footer & Metadata (`packages/shared-ui/`, `apps/public-site/index.html`)

| Element & Source | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Logo & Favicon** (`sasya.png`, `favicon.svg`) | Company name **Sasya Innovations**; brand colors (`#101F30`, `#4CA83D`, `#F5F0E8`, `#243D58`, `#A7D88E`). | Replace typoed emblem (`"BEFORE THE SUN RAISE..."`) with clean vector SVG & confirm mottos (`"Smartly Made, With Love"`, `"Built with curiosity..."`). | None | None | Current low-res `sasya.png` square off-white patch with `"RAISE"` typo (replace ASAP). |
| **Contact Channels & Meta** (`site-config.js`, `footer.js`, `index.html`) | Validated enquiry form fallback notice (`mailto:`). | Official company email (vs. personal Gmail), official Instagram/LinkedIn (vs. `@aditya_taywade123`), city/state, legal name. | None | `"SCR Alpha A1 — Autonomous Solar Cleaning Engineering Platform"` positioning. | Unverified claims of active commercial delivery or utility fleet deployment. |

---

## 1. Home Page (`#/`) — `src/pages/home-page.js` & `src/data/home-content.js`

| Section | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Ch. 1: Cinematic Hero & HUD** (`hero-3d.js`) | Interactive browser 3D visual framing + honest "In Engineering Design" badge. | Headline alignment for **both Dry & Water cleaning** (vs. current `"Waterless robotics..."` only). | Confirm HUD specs: real CAD frame alloy, ESP8266/ESP32/ESP32-S3 status, current build stage (`CAD Design & Electronics Bench`). | Whole hero scene explicitly captioned: **"SCR Alpha A1 — Interactive 3D Engineering Concept Model (Physical Prototype in Development)"**. | Any wording implying `SCR-001` physical robot is already field-built on arrays (`"Prototype SCR-001 under R&D validation"` -> clarify `CAD & Bench Stage`). |
| **Ch. 2: Solar Maintenance Problem & Comparison** (`home-page.js` L25–100, `home-content.js` L6–25) | General photovoltaic soiling & rooftop safety framing; conceptual SVG label (`"Conceptual Surface Comparison"`). | Authentic India solar site observations & equal mention of dusty (dry) and sticky/humid (water) soiling scenarios. | Validate frame-load engineering principle (bearing load on perimeter rails vs. glass). | Stylized SVG dry/water cleaning comparison labeled as engineering illustration. | Any claim of measured kWh yield recovery %, unverified field statistics, or fake before/after photography. |
| **Ch. 3: Hardware Console (`3D` <-> `Video`)** (`home-page.js` L143–240, `product-scr-alpha.js`) | Software 3D subsystem inspector (`Overview`, `Chassis`, `Cleaning`, `Drive`, `Electronics`, `Power`). | Decide whether to **remove `slider video.mp4` or relocate to Vision section** labeled clearly as *AI/Concept Visualization* until real CAD animation/video is ready. | Verify CAD accuracy for chassis, dry brush, water cleaning subsystem, PU rollers, electronics, and Aux PV deck. | Replace procedural approximations with **authentic CAD renders / CAD animation**, clearly labeled `"CAD Engineering Design"`. | **`slider video.mp4` labeled as `"Prototype Clip"` / `"Field-Tested Prototype"`** — MUST NOT be presented as a physical robot test! Also hide `Prototype Tested` / `Physical brush tested` badges unless verified by real bench log. |
| **Ch. 4: Cleaning Cycle & Engineering Honesty Split** (`home-content.js` L27–70) | Software-verified telemetry contract (`null` safety, `>5 min` stale lock, Digital Twin UI, Simulation Lab). | Approve true checklist of what is complete today (**CAD Design + Telemetry Software + Bench Sensor Firmware**) vs. **Not Yet Built**. | Confirm real Dry Cleaning sequence, Water Cleaning sequence, and bench-test status of sensors/motors. | Complete cleaning cycle (engagement -> dry/water pass -> telemetry stop -> recharge) framed as **Target CAD Operating Sequence**. | Bullet claiming `"Physical SCR-001 prototype gantry traversal & brush spin footage on PV panels"` if that footage (`slider video.mp4`) was AI/concept! |
| **Ch. 5 & 6: Tech Stack, Philosophy & CTA** (`home-content.js` L72–123) | Engineering transparency ethos + Software/Digital Twin layer description. | Confirm philosophy pillars & primary CTA goal (pilot partners vs. R&D collaborators vs. pre-commercial enquiries). | Confirm actual microcontroller tier (`ESP8266` / `ESP32` / `ESP32-S3`) & motor hardware status. | Hardware mechanics & embedded closed-loop control marked **"CAD Design / Hardware Development Phase"**. | Commercial "buy now" urgency, fabricated fleet counts, or fake pilot customer logos. |

---

## 2. About Page (`#/about`) — `src/pages/about-page.js` & `src/data/company-pages.js`

| Section | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Hero, Who We Are & Guiding Ethos** | `"Aditya Taywade · Founder"`, `"Sasya Innovations"`, `"early-stage solar robotics R&D company"`. | Authentic origin story, legal entity details, location, founding year, slogan approval. | None | Vision for accessible dry + water automated solar care across Indian solar sites. | Vague or exaggerated company size claims. |
| **Mission, Vision & Values (`ABOUT_VALUES`)** | Commitment to engineering honesty & transparent telemetry. | Founder-approved Mission, Vision, and core company values. | Verify maintainability principles match actual CAD modular choices. | Long-term renewable infrastructure resilience goals. | Any claims of ISO/IEC certifications or awards not yet held. |
| **Company Journey (`ABOUT_JOURNEY`) & Team** | Early-stage founder-led software & CAD design status. | True dated milestones (`YYYY-MM`), co-founder/team bios & photos (if any), incubator/grant partners. | Date & exact scope of real electronics bench milestones (vs. future physical robot assembly). | Upcoming roadmap phases (`Procurement -> Assembly -> Dry & Water Validation -> Pilots`). | False claim in `PHASE 02` (`"Assembled the early prototype and validated physical brush rotation on photovoltaic test modules"`) until physically completed. |

---

## 3. Products Page — SCR Alpha A1 (`#/products`) — `src/pages/products-page.js` & `src/data/product-scr-alpha.js`

| Section | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Sec. 1: Product Hero & Summary Matrix** | Product name **SCR Alpha A1**, stage badge **`Engineering Design & Pre-Build R&D`**. | Official naming (`SCR Alpha A1` vs `SCR-001` vs `Mini`) + clear framing highlighting **both Dry Cleaning & Water Cleaning**. | Confirm aluminum grade, brush type, water delivery hardware, roller type, power system in CAD. | Headline summary of designed CAD platform capabilities across dry & water modes. | `"Pre-Commercial R&D"` phrasing that hides unbuilt status; ambiguous `Waterless Primary` phrasing that sidelines water cleaning. |
| **Sec. 2: 3D Concept / CAD Viewer** | Interactive Orbit/Explode viewer framework (`product-viewer.js`). | Approval to replace procedural box model with authentic CAD renders / `.glb` views. | Review geometry & component placement of every subsystem (`Chassis`, `Dry Brush`, `Water System`, `Drive`, `Electronics`, `Power`). | Multi-angle CAD views (Front/Rear/Left/Right/Top/Iso/Exploded) + component callouts labeled **3D CAD Design**. | Misleading subsystem tags claiming `Prototype Tested` on parts that only exist in CAD today. |
| **Sec. 3: Subsystems (`SUB-01`..`SUB-06`)** | Telemetry null-safety & Digital Twin UI architecture. | Clarify shared frame vs. dry-specific vs. water-specific variants for product customers. | Full component BOM verification (Shared chassis/drive, Dry brush unit, Water pump/nozzles/tank, Selected vs. Planned electronics, Power). | Separate clean cards for **Dry Cleaning Subsystem**, **Water Cleaning Subsystem**, **Shared Drive/Frame**, and **Electronics/Power CAD**. | Unverified claims about L298N/steppers/Aux PV deck working together physically; wrong water-module pricing. |
| **Sec. 4: Dry & Water Cleaning Workflows & Media** | Software telemetry / E-stop design intent. | Decide fate of `slider video.mp4` (`Concept Video` vs. removed for CAD workflow animations). | Step-by-step CAD sequence for **Dry Pass** and **Water Pass** (supply, nozzles, consumption, shared vs. modular). | Clean workflow diagrams & CAD motion animations showing intended operation step by step. | **`slider video.mp4` captioned as physical field proof**; `"Prototype Tested"` badge on unbuilt traversal. |
| **Sec. 5 & 6: Benefits & Development Pipeline (`01`..`05`)** | Honest staged pipeline model (`Research` -> `CAD Design` -> `Procurement` -> `Assembly` -> `Testing` -> `Field Validation`). | Value propositions tailored to dry/arid AND sticky/industrial sites. | Exact completion percentage of Research vs. CAD Design vs. Procurement vs. Bench Firmware vs. Assembly. | Designed customer benefits (water efficiency, safety, telemetry diagnostics). | Stage `03 Prototyping: SCR-001 Built` & Stage `04 Open-loop verification` if physical frame is unbuilt. |
| **Sec. 7: Technical Specs Tables** | Table clearly separating **Design Specifications (CAD Target)** vs. **Physical Validation Status**. | Approve whether target envelope numbers (e.g., max span/tilt target) can appear as *"Target CAD Envelope"*. | Split specs for **Dry Configuration** vs. **Water Configuration**, CAD weight/dimensions, selected motors/controllers/sensors/battery. | Target design specs (`Under Engineering Design / Pending Physical Build`). | Unverified operating ratings (cleaning speed `m/min`, yield gain `%`, runtime `hrs`, IP rating, final price) until built and measured. |

---

## 4. SASYA R&D Page (`#/rnd`) — `src/pages/rnd-page.js` & `src/data/company-pages.js`

| Section | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **System Architecture Diagram & Narrative** | Software Telemetry Schema v1, Digital Twin UI, and 1 Hz Simulation (`SIM-SCR-001`). | Clarify transparent separation between **CAD Mechanics**, **Selected Bench Electronics**, and **Future Control Loops**. | Resolve controller roadmap (`ESP8266` legacy vs. `ESP32` bench sketch vs. `ESP32-S3` target) & flat JSON contract (`device-telemetry-contract.js`). | End-to-end closed-loop robot actuation, onboard PV recharge, and automated docking R&D targets. | Claiming physical hardware telemetry already drives the Digital Twin (`"Prototype Tested"` on mechanics if unbuilt). |
| **R&D Domains & Validation Matrix** | Real ESP32 sensor-only firmware progress (`esp32-telemetry.ino`) and portal software test suite status. | Approve public R&D domains (explicitly adding **Water-Based Cleaning & Fluid Mechanics** alongside **Dry-Sweep Tribology**). | Tag every domain accurately with `CAD-Designed`, `Selected for Procurement`, `Physically Available`, `Assembled`, `Bench Tested`, or `Future Planned`. | Future R&D tracks (ESP32-S3 motor control, waterproof sensors, dry+water validation, weatherproofing). | Deprecated `DHT11`/`MPU6050` references if no longer used; stale/conflicting nested schema claims. |

---

## 5. Careers Page (`#/careers`) — `src/pages/careers-page.js`

| Section | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Hiring Status, Disciplines & EOI Form** | `"No published open positions at this time"` + EOI form with client validation (`mailto:` fallback). | Confirm open internships/collaborations/roles, work location/remote policy, and target hiring email/backend. | Confirm technical skills needed across CAD/Mechanical, Embedded/PCB, Wet/Dry Mechanisms, and Software. | Future team growth areas once hardware assembly/pilots ramp up. | Fake job openings, unconfirmed salaries/perks, or claiming automated applicant tracking without a backend. |

---

## 6. Contact Page (`#/contact`) — `src/pages/contact-page.js`

| Section | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Channels, Topic Selector & Enquiry Form** | Validated form sanitization, spam guards, and explicit `"mailto: draft"` honesty banner when backend is unset. | Official company email, phone/WhatsApp, workshop/city address, social links, category list (add pilot/wet-dry enquiry options), and backend endpoint deployment. | None (only technical routing email if engineering enquiries split separately). | Pilot partnership enquiry track (`Future Field Trials`). | Claims of 24/7 support desk or live CRM ticketing until backend cloud relay is deployed. |

---

## 7 & 8. Project Planning & Enquiry + Solar Roof Planner (`#/products?section=product-enquiry`)

| Element | Publish Now | Requires Founder Approval | Requires Engineering Confirmation | Present as Engineering Design / Future Concept | Hide / Withhold Until Dev Progresses |
|---|---|---|---|---|---|
| **Rooftop Canvas & Dimension Calculator** | Interactive 2D/Iso layout builder (Area, usable area, obstacle clearance geometry, row detection) clearly labeled as **Planning Simulation**. | Strategic decision: Keep EPC Solar Panel Estimator vs. pivot strictly to **SCR Alpha A1 Dry & Water Cleaning Planner & ROI/Requirement Tool**. | Real robot clearance needs around obstacles (`Water Tank`, `Chimney`, `HVAC`), real min/max row span, gap tolerance, and tilt limits for **both Dry & Water modes**. | Concept compatibility badge & preliminary cleaning coverage modeling (e.g., estimated robots per plant layout). | All fabricated sample numbers when real commercial data is missing: `₹13,500`/`₹16,800`/`₹12,400` panel prices, `₹14/W` BOS, `₹5,500/kW` install, `6%` charges, `±8%`, AND unverified `₹32,000–₹38,000 Water-Recovery Module` price! |
