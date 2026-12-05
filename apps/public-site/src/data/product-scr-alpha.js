/**
 * Sasya Innovations — Verified SCR Alpha A1 Product & R&D Data
 * Strictly avoids fabricated numerical performance specs or unconfirmed hardware claims.
 */

export const PRODUCT_VIEWER_PARTS = [
  {
    id: 'overview',
    label: 'Full Concept',
    badge: 'Concept Model',
    title: 'SCR Alpha A1 Concept Assembly',
    description:
      'Complete conceptual gantry profile mounted across a tilted photovoltaic string. Represents documented architecture while final CAD release remains in development.',
    cameraPos: [-3.1, 2.25, 5.4],
    targetPos: [0.0, 0.35, 0.0],
  },
  {
    id: 'chassis',
    label: 'Mechanical Structure',
    badge: 'Documented Architecture',
    title: 'Extruded 6063 Aluminum Gantry',
    description:
      'Lightweight twin-beam bridge spanning module height so structural weight rests along the aluminum perimeter frame rather than photovoltaic glass.',
    cameraPos: [-1.85, 1.55, 3.3],
    targetPos: [0.0, 0.52, 0.15],
  },
  {
    id: 'brush',
    label: 'Cleaning Mechanism',
    badge: 'Prototype Tested',
    title: 'Helical Microfiber Dry-Sweep Roller',
    description:
      'Under-carriage cylindrical brush sweeping dust downward off active PV cells without water consumption. Optional water-recovery remains conceptual.',
    cameraPos: [1.55, 0.85, 2.85],
    targetPos: [-0.05, 0.35, 0.05],
  },
  {
    id: 'drive',
    label: 'Drive System',
    badge: 'In R&D Calibration',
    title: 'Dual Edge Polyurethane Rollers',
    description:
      'Upper and lower articulated roller bogies engage module perimeter rails. Stepper closed-loop horizontal traversal calibration is under active R&D.',
    cameraPos: [-1.6, 2.55, 2.75],
    targetPos: [0.0, 1.0, 0.05],
  },
  {
    id: 'electronics',
    label: 'Controller & Sensors',
    badge: 'Active Firmware R&D',
    title: 'Embedded Control & Telemetry Enclosure',
    description:
      'Prototyped on ESP8266 with ultrasonic distance and DHT22 environmental sensing, transitioning toward ESP32-S3 architecture and authenticated cloud telemetry.',
    cameraPos: [1.35, 1.65, 2.55],
    targetPos: [0.0, 0.62, 0.25],
  },
  {
    id: 'power',
    label: 'Power Deck',
    badge: 'Concept Architecture',
    title: 'Onboard Auxiliary PV Deck',
    description:
      'Integrated solar module positioned on the carriage spine to support onboard battery charging. Final battery capacity and runtime are under validation.',
    cameraPos: [-1.35, 0.75, 2.6],
    targetPos: [0.0, 0.12, 0.25],
  },
];

export const PRODUCT_COMPONENTS = [
  {
    code: 'SUB-01',
    title: 'Mechanical Structure',
    statusKey: 'pending',
    statusLabel: 'Concept Architecture',
    detail:
      'Extruded 6063 aluminum gantry frame spanning photovoltaic panel height, keeping structural load off fragile glass cells.',
  },
  {
    code: 'SUB-02',
    title: 'Cleaning Mechanism',
    statusKey: 'online',
    statusLabel: 'Prototype Tested',
    detail:
      'Helical microfiber dry-sweep roller tested for physical rotation on the SCR-001 prototype; dry-sweep first with optional water-recovery concept.',
  },
  {
    code: 'SUB-03',
    title: 'Drive System',
    statusKey: 'pending',
    statusLabel: 'Calibration in R&D',
    detail:
      'Dual edge polyurethane rollers engineered to track along module perimeter frames. Closed-loop stepper traversal remains under calibration.',
  },
  {
    code: 'SUB-04',
    title: 'Embedded Controller',
    statusKey: 'pending',
    statusLabel: 'Active Firmware R&D',
    detail:
      'Prototyped with ESP8266 telemetry and motor PWM logic, with ESP32-S3 architecture and authenticated command loops under active development.',
  },
  {
    code: 'SUB-05',
    title: 'Sensors & Safety',
    statusKey: 'pending',
    statusLabel: 'Prototype Sensors',
    detail:
      'Ultrasonic distance and DHT22 temperature/humidity telemetry supported in firmware experiments alongside an independent physical emergency-stop interlock.',
  },
  {
    code: 'SUB-06',
    title: 'Power & Water Systems',
    statusKey: 'pending',
    statusLabel: 'Concept / Optional',
    detail:
      'Onboard auxiliary PV deck intended for battery recharge; waterless dry-sweep operation is primary, with water recovery treated as a concept option.',
  },
];

export const PRODUCT_WORKFLOW = [
  {
    step: '01',
    title: 'Perimeter Frame Engagement',
    maturity: 'Proposed Operation',
    statusKey: 'pending',
    summary:
      'Gantry bogies align onto top and bottom aluminum PV module rails according to site panel geometry.',
  },
  {
    step: '02',
    title: 'Helical Dry-Sweep Pass',
    maturity: 'Prototype Tested',
    statusKey: 'online',
    summary:
      'The under-carriage microfiber roller spins to sweep settled surface dust downward as the carriage progresses along the string.',
  },
  {
    step: '03',
    title: 'Telemetry & Safety Interlocks',
    maturity: 'Software & Sensor Validation',
    statusKey: 'pending',
    summary:
      'Periodic status packets sync to the monitoring platform; stale telemetry (>5 min) freezes remote controls and hardware E-stop cuts motor power locally.',
  },
  {
    step: '04',
    title: 'Controlled Cycle Completion',
    maturity: 'Proposed Operation',
    statusKey: 'pending',
    summary:
      'Upon reaching row limits or receiving a controlled stop command, the robot pauses sweeping and prepares for auxiliary PV recharge.',
  },
];

export const PRODUCT_BENEFITS = [
  {
    code: 'BEN-01',
    title: 'Water-Conscious Surface Care',
    detail:
      'Prioritizes dry-sweep microfiber cleaning so solar sites in arid or water-constrained regions can avoid routine wash-water dependency.',
  },
  {
    code: 'BEN-02',
    title: 'Reduced Manual Roof Exposure',
    detail:
      'Designed to automate repetitive panel sweeping across pitched and elevated arrays, reducing frequent manual foot-traffic near PV modules.',
  },
  {
    code: 'BEN-03',
    title: 'Frame-Supported Geometry',
    detail:
      'Edge polyurethane rollers ride perimeter aluminum framing rather than applying direct rolling point loads onto photovoltaic glass.',
  },
  {
    code: 'BEN-04',
    title: 'Connected Operational Visibility',
    detail:
      'Pairs with Sasya’s telemetry and digital twin architecture so operators see verifiable cycle state, sensor health, and maintenance logs.',
  },
];

export const VALIDATION_STAGES = [
  {
    stage: '01',
    name: 'Research',
    state: 'Completed Baseline',
    statusKey: 'online',
    note: 'Photovoltaic soiling patterns, dry-sweep ergonomics, and lightweight microcontroller constraints evaluated.',
  },
  {
    stage: '02',
    name: 'Design',
    state: 'Active Iteration',
    statusKey: 'pending',
    note: '6063 aluminum gantry framing, perimeter roller geometry, and ESP32-S3 control architecture under refinement.',
  },
  {
    stage: '03',
    name: 'Prototyping',
    state: 'SCR-001 Built',
    statusKey: 'online',
    note: 'Early physical prototype built and recorded on PV test arrays; telemetry schema v1 and simulation lab operational.',
  },
  {
    stage: '04',
    name: 'Testing',
    state: 'In Progress',
    statusKey: 'pending',
    note: 'Open-loop brush rotation verified; closed-loop stepper traversal and authenticated cloud command gateway in progress.',
  },
  {
    stage: '05',
    name: 'Validation',
    state: 'Upcoming',
    statusKey: 'pending',
    note: 'Long-duration endurance trials, weatherproofing checks, and commercial field certification pending completion.',
  },
];

export const VERIFIED_ARCHITECTURE_SPECS = [
  { label: 'Product Name', value: 'SCR Alpha A1', note: 'Flagship autonomous solar care platform' },
  { label: 'Prototype Identifier', value: 'SCR-001', note: 'Early R&D validation unit' },
  { label: 'Chassis Material', value: '6063 Extruded Aluminum', note: 'Gantry bridge architecture' },
  { label: 'Cleaning Element', value: 'Helical Microfiber Roller', note: 'Waterless dry-sweep primary mode' },
  { label: 'Traction Interface', value: 'Dual Edge Polyurethane Rollers', note: 'Perimeter frame tracking' },
  { label: 'Controller Platform', value: 'ESP8266 / ESP32-S3', note: 'Prototype active / next-gen R&D' },
  { label: 'Documented Sensors', value: 'Ultrasonic + DHT22', note: 'Distance, temperature & humidity' },
  { label: 'Safety Architecture', value: 'Physical E-Stop + Stale Lock', note: 'Controls lock after >5 min stale data' },
];

export const UNVALIDATED_RATING_SPECS = [
  { label: 'Overall Dimensions (L × W × H)', value: 'Under development', note: 'Adapts to module span during validation' },
  { label: 'Total System Mass', value: 'Under development', note: 'Pending finalized BOM & battery pack' },
  { label: 'Linear Traversal Speed', value: 'Under development', note: 'Pending closed-loop stepper calibration' },
  { label: 'Brush Rotational Speed', value: 'Under development', note: 'Torque & surface sweep tuning ongoing' },
  { label: 'Battery Capacity & Runtime', value: 'Under development', note: 'Auxiliary PV recharge curve in validation' },
  { label: 'Ingress Protection (IP) Rating', value: 'Under development', note: 'Enclosure sealing trials pending' },
  { label: 'Maximum Supported Tilt Angle', value: 'Under development', note: 'Traction margin testing pending' },
  { label: 'Commercial Availability', value: 'Pre-Commercial R&D', note: 'Not yet available for commercial shipment' },
];

