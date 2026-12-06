/**
 * Sasya Interactive Solar Roof Planner — Configurable Catalogue & Pricing Engine Defaults
 *
 * IMPORTANT TRANSPARENCY NOTE:
 * All panel specifications and INR rates below are clearly labeled SAMPLE REFERENCE DATA
 * used solely for preliminary planning and layout modeling until verified vendor BOMs
 * and site surveys are confirmed.
 */

export const ROOF_TYPES = [
  {
    id: 'flat-rcc',
    label: 'Flat RCC / Concrete Terrace',
    defaultTiltDeg: 15,
    accessFactor: 1.0,
    structuralNote: 'Ballasted or anchored elevated rails; straightforward perimeter access.',
  },
  {
    id: 'pitched-metal',
    label: 'Pitched Industrial / Metal Shed',
    defaultTiltDeg: 18,
    accessFactor: 1.12,
    structuralNote: 'Clamp-mounted rails on standing-seam or trapezoidal sheets (+12% access factor).',
  },
  {
    id: 'high-elevated',
    label: 'High-Angle / Specialist Access Roof',
    defaultTiltDeg: 25,
    accessFactor: 1.2,
    structuralNote: 'Requires specialist safety rigging and elevated mounting (+20% access factor).',
  },
];

/**
 * Sample Reference Panel Catalogue.
 * One entry intentionally omits sample unit pricing (priceInr: null) to demonstrate
 * honest enquiry-based quoting when verified vendor pricing is unavailable.
 */
export const SAMPLE_PANEL_CATALOG = [
  {
    id: 'sample-mono-450',
    manufacturer: 'Reference Series A (Sample)',
    model: 'SM-450M Half-Cut',
    wattage: 450,
    widthM: 1.05,
    heightM: 2.1,
    efficiencyLabel: 'Sample ~20.4% Reference',
    priceInr: 13500,
    isSample: true,
    note: 'Sample residential/commercial mono-PERC reference footprint.',
  },
  {
    id: 'sample-topcon-550',
    manufacturer: 'Reference Series B (Sample)',
    model: 'ST-550B Bifacial',
    wattage: 550,
    widthM: 1.13,
    heightM: 2.28,
    efficiencyLabel: 'Sample ~21.3% Reference',
    priceInr: 16800,
    isSample: true,
    note: 'Sample commercial high-output TOPCon reference footprint.',
  },
  {
    id: 'sample-compact-400',
    manufacturer: 'Reference Series C (Sample)',
    model: 'SC-400 Compact',
    wattage: 400,
    widthM: 1.0,
    heightM: 1.75,
    efficiencyLabel: 'Sample ~22.8% Reference',
    priceInr: 12400,
    isSample: true,
    note: 'Compact sample footprint suited for obstacle-dense rooftops.',
  },
  {
    id: 'custom-unpriced-600',
    manufacturer: 'Custom / Vendor Quote (Unpriced)',
    model: 'CU-600 Commercial Spec',
    wattage: 600,
    widthM: 1.15,
    heightM: 2.38,
    efficiencyLabel: 'Vendor Datasheet Pending',
    priceInr: null,
    isSample: true,
    note: 'Demonstrates enquiry-based estimate when verified unit price is unavailable.',
  },
];

export const OBSTACLE_PRESETS = [
  {
    id: 'water-tank',
    label: 'Water Tank',
    widthM: 1.6,
    heightM: 1.6,
    clearanceM: 0.4,
    color: '#2E4C6D',
  },
  {
    id: 'chimney',
    label: 'Chimney / Vent',
    widthM: 0.8,
    heightM: 0.8,
    clearanceM: 0.35,
    color: '#465D75',
  },
  {
    id: 'skylight',
    label: 'Skylight',
    widthM: 1.4,
    heightM: 1.0,
    clearanceM: 0.25,
    color: '#3A6B8C',
  },
  {
    id: 'hvac-hatch',
    label: 'HVAC / Roof Hatch',
    widthM: 1.2,
    heightM: 1.1,
    clearanceM: 0.45,
    color: '#34495E',
  },
];

export const OPTIONAL_SERVICES_CONFIG = [
  {
    id: 'dry-sweep-commissioning',
    label: 'SCR Alpha A1 Dry-Sweep Commissioning Concept',
    note: 'Rail alignment & telemetry onboarding upon commercial release (Enquiry-based).',
    estimateRangeInr: null,
  },
  {
    id: 'water-recovery-concept',
    label: 'Optional Water-Recovery Module Concept',
    note: 'Conceptual add-on for sticky industrial soiling; reference delta only.',
    estimateRangeInr: [32000, 38000],
  },
  {
    id: 'annual-telemetry-care',
    label: 'Connected Telemetry & Preventive Checkup Plan',
    note: 'Annual portal diagnostics & brush wear inspection (Enquiry-based).',
    estimateRangeInr: null,
  },
];

/**
 * Configurable Pricing Engine Parameters.
 * All monetary figures are preliminary sample references and can be overridden
 * via runtime configuration without altering calculation logic.
 */
export const DEFAULT_PRICING_CONFIG = {
  currencySymbol: '₹',
  locale: 'en-IN',
  enableSampleSolarPricing: true,
  bosAndMountingPerWattInr: 14, // Sample inverter, structure, DC/AC cabling reference per W
  installationBasePerKwInr: 5500, // Sample installation labor & commissioning reference per kW
  additionalChargesRate: 0.06, // 6% sample engineering, earthing, lightning & contingency allowance
  variancePct: 0.08, // ±8% preliminary estimate range
  scrAlphaA1QuotationMode: 'enquiry-only', // Pre-commercial R&D: never fabricate a commercial robot price
};

export const PLANNER_STEPS = [
  { id: 1, short: 'Roof', title: 'Rooftop Dimensions' },
  { id: 2, short: 'Panels', title: 'Select Solar Panel' },
  { id: 3, short: 'Layout', title: 'Arrange Panels' },
  { id: 4, short: 'Obstacles', title: 'Obstacles & Clearances' },
  { id: 5, short: 'Capacity', title: 'Review Capacity' },
  { id: 6, short: 'Cost', title: 'Cost Estimate' },
  { id: 7, short: 'Enquire', title: 'Save & Submit' },
];
