/**
 * Sasya Innovations Public Site — Navigation & Product Metadata
 */

export const NAV_ITEMS = [
  { label: 'HOME', href: '#/', id: 'home' },
  { label: 'ABOUT', href: '#/about', id: 'about' },
  { label: 'PRODUCTS', href: '#/products', id: 'products' },
  { label: 'SASYA R&D', href: '#/rnd', id: 'rnd' },
  { label: 'CAREERS', href: '#/careers', id: 'careers' },
  { label: 'CONTACT', href: '#/contact', id: 'contact' },
];

export const FOOTER_CONFIG = {
  logoHref: '#/',
  logoSrc: './assets/sasya.png',
  exploreLinks: [
    { label: 'Home', href: '#/' },
    { label: 'About', href: '#/about' },
    { label: 'Products', href: '#/products' },
    { label: 'Sasya R&D', href: '#/rnd' },
  ],
  companyLinks: [
    { label: 'Contact', href: '#/contact' },
    { label: 'Careers', href: '#/careers' },
  ],
};

export const CONTACT_EMAIL = 'adityataywade.sasya@gmail.com';

export const SCR_ALPHA_SUMMARY = {
  name: 'SCR Alpha A1',
  code: 'SCR-001 Prototype',
  statusKey: 'pending',
  statusLabel: 'R&D Validation',
  summary:
    'Autonomous horizontal solar-panel cleaning robot engineered for dry-sweep photovoltaic maintenance.',
  highlights: [
    { label: 'Chassis', value: '6063 Extruded Aluminum' },
    { label: 'Cleaning Unit', value: 'Helical Microfiber Roller' },
    { label: 'Power', value: 'Onboard Auxiliary PV Deck' },
    { label: 'Traction', value: 'Dual Edge Polyurethane Rollers' },
  ],
};

export const SCR_TECH_SPECS = [
  { label: 'Platform Designation', value: 'SCR Alpha A1', note: 'Prototype ID: SCR-001' },
  { label: 'Primary Cleaning Mode', value: 'Waterless Dry-Sweep', note: 'Optional water recovery concept' },
  { label: 'Frame Architecture', value: '6063 Aluminum Gantry', note: 'Perimeter-frame load distribution' },
  { label: 'Telemetry & Control', value: 'ESP8266 / ESP32-S3', note: 'R&D sensor & command validation' },
];

