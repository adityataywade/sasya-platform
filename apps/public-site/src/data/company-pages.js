/**
 * Sasya Innovations — Structured Content for About, Sasya R&D, and Careers
 * Strictly grounded in verified repository facts without fabricated claims or private data.
 */

export const ABOUT_VALUES = [
  {
    code: '01',
    title: 'Engineering Honesty',
    detail:
      'We state clearly what is built, what is under test, and what remains an engineering goal—avoiding premature performance claims.',
  },
  {
    code: '02',
    title: 'Field-First Maintainability',
    detail:
      'Hardware and software are shaped around real-world rooftop and plant technicians who need transparent diagnostics and serviceable structures.',
  },
  {
    code: '03',
    title: 'Connected Accountability',
    detail:
      'Physical robotics and cloud telemetry are designed together so system state, faults, and maintenance history remain traceable.',
  },
];

export const ABOUT_JOURNEY = [
  {
    stage: 'PHASE 01',
    title: 'Problem Framing & Brand Foundation',
    statusKey: 'online',
    statusLabel: 'Established',
    detail:
      'Defined Sasya Innovations around practical renewable-energy robotics—pairing curiosity with disciplined, understandable engineering.',
  },
  {
    stage: 'PHASE 02',
    title: 'SCR-001 Physical Prototype & Array Testing',
    statusKey: 'online',
    statusLabel: 'Prototype Built',
    detail:
      'Assembled the early solar-panel dry-sweep prototype and validated physical brush rotation on photovoltaic test modules.',
  },
  {
    stage: 'PHASE 03',
    title: 'Connected Telemetry & Digital Twin Platform',
    statusKey: 'online',
    statusLabel: 'Platform Active',
    detail:
      'Engineered structured telemetry contracts, safety lockouts, simulation workflows, and web monitoring portals for fleet visibility.',
  },
  {
    stage: 'PHASE 04',
    title: 'SCR Alpha A1 Validation & Next-Gen Control',
    statusKey: 'pending',
    statusLabel: 'In Progress',
    detail:
      'Advancing mechanical calibration, ESP32-S3 embedded control architecture, and long-duration field validation prior to commercial release.',
  },
];

export const RND_DOMAINS = [
  {
    id: 'solar-automation',
    code: 'RND-01',
    title: 'Solar Automation',
    statusKey: 'pending',
    statusLabel: 'Active R&D',
    summary:
      'Water-conscious photovoltaic surface maintenance engineered to operate across pitched and utility-scale solar rows without stressing glass cells.',
  },
  {
    id: 'robotics',
    code: 'RND-02',
    title: 'Robotics & Mechanics',
    statusKey: 'online',
    statusLabel: 'Prototype Tested',
    summary:
      'Lightweight 6063 aluminum gantry geometry, helical microfiber dry-sweep rollers, and edge-rail traction bogies built for repeatable alignment.',
  },
  {
    id: 'embedded',
    code: 'RND-03',
    title: 'Embedded Systems',
    statusKey: 'pending',
    statusLabel: 'Experimental',
    summary:
      'Resource-constrained microcontroller firmware balancing motor PWM actuation, sensor polling, and independent hardware emergency-stop safety.',
  },
  {
    id: 'esp32',
    code: 'RND-04',
    title: 'ESP32-Based Electronics & Control',
    statusKey: 'pending',
    statusLabel: 'Planned / R&D',
    summary:
      'Transitioning early ESP8266 field experiments toward ESP32-S3 control boards for improved TLS connectivity, closed-loop motion, and local diagnostics.',
  },
  {
    id: 'telemetry',
    code: 'RND-05',
    title: 'Sensors & Telemetry',
    statusKey: 'pending',
    statusLabel: 'Experimental',
    summary:
      'Ultrasonic distance and environmental (temperature/humidity) sensing packaged into validated telemetry contracts where missing fields remain null.',
  },
  {
    id: 'software',
    code: 'RND-06',
    title: 'Connected Software Systems',
    statusKey: 'online',
    statusLabel: 'Software Validated',
    summary:
      'Operational digital twin views, deterministic 1 Hz simulation harnesses, and stale-data safety lockouts (>5 min) across web monitoring interfaces.',
  },
];

export const RND_VALIDATION_MATRIX = [
  {
    area: 'Helical Dry-Sweep Brush Actuation',
    classification: 'Prototype Tested',
    statusKey: 'online',
    note: 'Observed on early physical SCR-001 test unit on photovoltaic modules.',
  },
  {
    area: 'Telemetry Contracts & Digital Twin UI',
    classification: 'Software Validated',
    statusKey: 'online',
    note: 'Verified through automated software test suites and deterministic simulation.',
  },
  {
    area: 'ESP8266 Sensor Data Experiments',
    classification: 'Experimental',
    statusKey: 'pending',
    note: 'Early ultrasonic and environmental packet ingestion under active hardening.',
  },
  {
    area: 'ESP32-S3 Control & Closed-Loop Traversal',
    classification: 'Planned R&D',
    statusKey: 'pending',
    note: 'Next-generation microcontroller board, calibrated stepper travel, and docking.',
  },
  {
    area: 'Auxiliary PV Power & Endurance Certification',
    classification: 'Planned R&D',
    statusKey: 'pending',
    note: 'Battery sizing, onboard solar charging curve, and weatherproofing validation.',
  },
];

export const CAREERS_INTEREST_AREAS = [
  {
    code: 'AREA-01',
    title: 'Robotics & Mechanical Design',
    focus: 'Aluminum gantry structures, brush tribology, edge-roller traction, and lightweight enclosures.',
  },
  {
    code: 'AREA-02',
    title: 'Embedded Electronics & Firmware',
    focus: 'ESP32-S3 / microcontroller firmware, motor drivers, sensor fusion, and hardware safety interlocks.',
  },
  {
    code: 'AREA-03',
    title: 'Connected Software & Telemetry',
    focus: 'Web dashboards, 3D visualization, telemetry normalization, and diagnostic tooling.',
  },
  {
    code: 'AREA-04',
    title: 'Field Testing & Operations',
    focus: 'Photovoltaic site assessment, prototype validation trials, and maintenance workflow design.',
  },
];

