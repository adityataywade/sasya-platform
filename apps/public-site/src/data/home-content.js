/**
 * Sasya Innovations — Homepage Structured Content
 * Concise industrial copy explicitly separating validated milestones from active R&D.
 */

export const PROBLEM_LEDGER = [
  {
    code: '01 / SOILING LOSS',
    title: 'Dust cuts array yield between manual washes',
    detail:
      'Fine particulate build-up scatters incoming irradiance across photovoltaic glass long before scheduled maintenance crews arrive.',
  },
  {
    code: '02 / WATER & ACCESS',
    title: 'Manual roof washing strains water and crew safety',
    detail:
      'Hauling water across elevated or arid installations increases operating friction and exposes technicians to pitched-array hazards.',
  },
  {
    code: '03 / FRAME-SAFE LOAD',
    title: 'Perimeter-rail support keeps load off solar glass',
    detail:
      'SCR Alpha A1 rides the extruded aluminum module borders via dual polyurethane rollers rather than resting weight on glass cells.',
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    phase: 'Perimeter Engagement',
    status: 'Validated Concept',
    detail:
      'Upper and lower articulated roller bogies align onto module aluminum rails sized to the site array span.',
  },
  {
    step: '02',
    phase: 'Dry-Sweep Traversal',
    status: 'Prototype Tested',
    detail:
      'A rotating helical microfiber brush sweeps dry surface dust downward across photovoltaic cells with zero wash water.',
  },
  {
    step: '03',
    phase: 'Telemetry & Safe Stop',
    status: 'In Active R&D',
    detail:
      'Sensors stream status packets while >5 min stale-telemetry lockouts and a physical E-stop protect field operation.',
  },
  {
    step: '04',
    phase: 'Auxiliary PV Recharge',
    status: 'Planned Integration',
    detail:
      'An onboard solar spine deck is designed to replenish battery reserves between scheduled cleaning cycles.',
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

export const TECH_STACK_LAYERS = [
  {
    layer: '01 · MECHANICS',
    title: '6063 Aluminum Gantry & Helical Sweep',
    status: 'Prototype Tested',
    statusKey: 'online',
    detail:
      'Lightweight perimeter-supported frame and microfiber dry-sweep roller validated physically on the SCR-001 test rig.',
  },
  {
    layer: '02 · EMBEDDED',
    title: 'ESP8266 Prototype → ESP32-S3 Control',
    status: 'Active R&D',
    statusKey: 'pending',
    detail:
      'Ultrasonic distance, DHT22 environmental sensing, PWM actuation, and independent physical emergency-stop interlock.',
  },
  {
    layer: '03 · TELEMETRY',
    title: 'Canonical Schema v1 & Stale Lockouts',
    status: 'Software Validated',
    statusKey: 'online',
    detail:
      'Zero-fabrication contract where missing sensor readings remain null and stale links (>5 min) freeze operator commands.',
  },
  {
    layer: '04 · DIGITAL TWIN',
    title: '1 Hz Simulation & Fleet Visibility',
    status: 'Platform Active',
    statusKey: 'online',
    detail:
      'Deterministic command-lifecycle simulator and web portals uniting field serviceability with transparent diagnostics.',
  },
];

export const PHILOSOPHY_PILLARS = [
  {
    number: '01',
    title: 'Honesty before hype',
    body: 'We distinguish working prototypes from planned features so partners always know what is proven.',
  },
  {
    number: '02',
    title: 'Field-grounded testing',
    body: 'Every rail, brush, and telemetry contract is evaluated against real dust, heat, and rooftop constraints.',
  },
  {
    number: '03',
    title: 'Maintainable by design',
    body: 'Modular aluminum framing and clear diagnostics let technicians inspect, service, and trust the machine.',
  },
];
