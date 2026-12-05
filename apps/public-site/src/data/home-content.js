/**
 * Sasya Innovations — Homepage Structured Content
 * Separates validated R&D milestones from planned functionality honestly.
 */

export const INTRO_PILLARS = [
  { code: '01', label: 'Robotics', detail: 'Autonomous array-surface mechanics' },
  { code: '02', label: 'Embedded Systems', detail: 'ESP8266 & ESP32-S3 field control' },
  { code: '03', label: 'Renewable Energy', detail: 'Dry-sweep photovoltaic maintenance' },
  { code: '04', label: 'Connected Software', detail: 'Telemetry contracts & digital twins' },
];

export const ENGINEERING_DISCIPLINES = [
  {
    code: 'MECH-01',
    title: 'Mechanical Engineering',
    summary:
      'Lightweight extruded 6063 aluminum gantry framing and dual edge polyurethane rollers distribute load along module perimeter frames rather than solar glass.',
    focus: 'Waterless helical dry-sweep brush geometry',
  },
  {
    code: 'EMB-02',
    title: 'Embedded Electronics',
    summary:
      'Built around low-power microcontroller architectures (ESP8266 prototype evolving toward ESP32-S3) paired with ultrasonic, temperature, and humidity sensing.',
    focus: 'Independent physical emergency-stop hardware interlock',
  },
  {
    code: 'ROBO-03',
    title: 'Robotics & Automation',
    summary:
      'Designed for controlled horizontal traversal across photovoltaic rows with repeatable start, pause, resume, and home-docking cycle states.',
    focus: 'Closed-loop carriage motion & edge sensing',
  },
  {
    code: 'SYS-04',
    title: 'Software & Connected Systems',
    summary:
      'Structured telemetry normalization (Canonical Schema v1), stale-packet lockouts (>5 min), and web-based fleet monitoring across customer and partner portals.',
    focus: 'Operational Digital Twin & command auditability',
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    phase: 'Site & Surface Fit',
    status: 'Validated Concept',
    detail:
      'Photovoltaic panel dimensions, tilt angle, and perimeter rail spacing determine gantry span and mounting setup.',
  },
  {
    step: '02',
    phase: 'Dry-Sweep Traversal',
    status: 'Prototype Tested',
    detail:
      'Edge rollers ride the aluminum module perimeter while a rotating helical microfiber brush sweeps dust downward without water.',
  },
  {
    step: '03',
    phase: 'Onboard Solar Recharge',
    status: 'Planned Integration',
    detail:
      'An auxiliary photovoltaic deck mounted along the top spine is designed to keep onboard battery reserves replenished between cycles.',
  },
  {
    step: '04',
    phase: 'Telemetry & Safe Stop',
    status: 'In Active R&D',
    detail:
      'Sensor packets report machine state to the cloud platform while hardware interlocks and stale-telemetry lockouts protect field operations.',
  },
];

export const VALIDATED_ITEMS = [
  'Physical SCR-001 prototype gantry traversal & brush spin footage on PV panels',
  'ESP8266 ultrasonic & DHT22 sensor ingestion experiments to Firebase RTDB',
  'Canonical Telemetry Schema v1, safety rules, and stale-data (>5 min) UI lockouts',
  'Customer Portal Operational Digital Twin & deterministic simulation lab',
];

export const PLANNED_ITEMS = [
  'Closed-loop stepper traversal calibration and automated end-of-row docking',
  'Production HTTPS Cloud Function gateway for authenticated hardware commands',
  'Commercial weatherproofing, long-duration battery endurance, and field certification',
  'Finalized SCR Alpha A1 manufacturing BOM, CAD release, and site pricing',
];

export const RND_TRACKS = [
  {
    track: 'TRACK 01 · HARDWARE',
    title: 'Microcontroller & Actuation Loop',
    detail: 'Transitioning open-loop ESP8266 brush actuation to authenticated telemetry and calibrated rail traversal.',
  },
  {
    track: 'TRACK 02 · TELEMETRY',
    title: 'Zero-Fabrication Data Integrity',
    detail: 'Missing sensor readings remain null; stale hardware states freeze operator controls automatically.',
  },
  {
    track: 'TRACK 03 · SIMULATION',
    title: '1 Hz Virtual Digital Twin',
    detail: 'Deterministic synthetic packets validate command lifecycles (Pending → Executed) before field rollout.',
  },
];

export const PHILOSOPHY_PILLARS = [
  {
    number: '01',
    title: 'Honesty before hype',
    body: 'We distinguish working prototypes from planned features so partners and site owners always know what is proven.',
  },
  {
    number: '02',
    title: 'Field-grounded testing',
    body: 'Every mechanical rail, brush material, and telemetry contract is evaluated against real dust, heat, and rooftop constraints.',
  },
  {
    number: '03',
    title: 'Maintainable by design',
    body: 'Modular aluminum framing and clear diagnostic software ensure technicians can inspect, service, and trust the machine.',
  },
];

