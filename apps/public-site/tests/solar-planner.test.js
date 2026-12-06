import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_PRICING_CONFIG,
  OBSTACLE_PRESETS,
  SAMPLE_PANEL_CATALOG,
} from '../src/data/solar-planner-config.js';
import {
  calculatePlannerMetrics,
  calculateProjectCostEstimate,
  canPlaceObstacle,
  canPlacePanel,
  clampToRoofBounds,
  createHistoryManager,
  evaluateScrCompatibility,
  findNextAvailableSlot,
  formatDesignSummaryText,
  generateAutoLayout,
  getOrientedDimensions,
} from '../src/services/solar-planner-engine.js';
import { renderSolarPlanner } from '../src/components/solar-planner.js';

const BASE_ROOF = {
  widthM: 10,
  lengthM: 8,
  roofTypeId: 'flat-rcc',
  setbackM: 0.5,
  panelSpacingM: 0.1,
};

test('getOrientedDimensions swaps width and height cleanly between portrait and landscape', () => {
  const spec = SAMPLE_PANEL_CATALOG[0]; // 1.05m x 2.1m
  const portrait = getOrientedDimensions(spec, 'portrait');
  const landscape = getOrientedDimensions(spec, 'landscape');
  assert.equal(portrait.widthM, 1.05);
  assert.equal(portrait.heightM, 2.1);
  assert.equal(landscape.widthM, 2.1);
  assert.equal(landscape.heightM, 1.05);
});

test('clampToRoofBounds and canPlacePanel enforce setback boundaries and prevent overlaps', () => {
  const spec = SAMPLE_PANEL_CATALOG[0];
  const { widthM, heightM } = getOrientedDimensions(spec, 'portrait');

  const outOfBounds = { id: 'p1', xM: 0.1, yM: 0.1, widthM, heightM };
  assert.equal(canPlacePanel(outOfBounds, [], [], BASE_ROOF).valid, false);

  const clamped = clampToRoofBounds(outOfBounds, BASE_ROOF);
  assert.equal(clamped.xM, 0.5);
  assert.equal(clamped.yM, 0.5);
  assert.equal(canPlacePanel(clamped, [], [], BASE_ROOF).valid, true);

  // Overlapping panel + spacing check
  const overlapping = { id: 'p2', xM: 1.0, yM: 0.5, widthM, heightM };
  assert.equal(canPlacePanel(overlapping, [clamped], [], BASE_ROOF).valid, false);

  // Adjacent panel respecting 0.1m spacing succeeds
  const validNext = { id: 'p2', xM: 0.5 + widthM + 0.1, yM: 0.5, widthM, heightM };
  assert.equal(canPlacePanel(validNext, [clamped], [], BASE_ROOF).valid, true);
});

test('canPlacePanel and canPlaceObstacle enforce obstacle clearance halos', () => {
  const tank = {
    id: 'obs-1',
    label: 'Water Tank',
    xM: 3.0,
    yM: 3.0,
    widthM: 1.6,
    heightM: 1.6,
    clearanceM: 0.4,
  };

  const tooClosePanel = {
    id: 'p1',
    xM: 2.0,
    yM: 3.0,
    widthM: 1.05,
    heightM: 2.1,
  };
  // Panel right edge = 3.05; tank left edge = 3.0 with 0.4 clearance -> collision
  assert.equal(canPlacePanel(tooClosePanel, [], [tank], BASE_ROOF).valid, false);

  const safePanel = {
    id: 'p2',
    xM: 1.4,
    yM: 3.0,
    widthM: 1.05,
    heightM: 2.1,
  };
  // Panel right edge = 2.45 <= 3.0 - 0.4 (2.6) -> valid
  assert.equal(canPlacePanel(safePanel, [], [tank], BASE_ROOF).valid, true);

  // Moving obstacle onto safePanel clearance is blocked
  const collidingObs = { ...tank, xM: 2.5 };
  assert.equal(canPlaceObstacle(collidingObs, [safePanel], [], BASE_ROOF).valid, false);
});

test('generateAutoLayout and findNextAvailableSlot pack valid rows without overlap', () => {
  const spec = SAMPLE_PANEL_CATALOG[2]; // 400W compact 1.0 x 1.75
  const obs = {
    id: 'obs-1',
    label: OBSTACLE_PRESETS[0].label,
    xM: 4.0,
    yM: 2.5,
    widthM: 1.6,
    heightM: 1.6,
    clearanceM: 0.4,
  };

  const layout = generateAutoLayout({
    panelSpec: spec,
    orientation: 'portrait',
    roof: BASE_ROOF,
    obstacles: [obs],
  });

  assert.ok(layout.length >= 10, 'Auto-layout should place multiple rows around obstacle');
  layout.forEach((panel) => {
    const check = canPlacePanel(panel, layout, [obs], BASE_ROOF, panel.id);
    assert.equal(check.valid, true, `Auto-placed panel ${panel.id} failed check: ${check.reason}`);
  });

  // Fine-grain fallback may find an additional non-overlapping pocket around the obstacle
  const extraSlot = findNextAvailableSlot(spec, 'portrait', layout, [obs], BASE_ROOF);
  if (extraSlot) {
    assert.equal(canPlacePanel(extraSlot, layout, [obs], BASE_ROOF).valid, true);
  }

  // With zero obstacles, grid-packed auto-layout leaves zero grid-snapped overflow
  const fullGrid = generateAutoLayout({
    panelSpec: spec,
    orientation: 'portrait',
    roof: BASE_ROOF,
    obstacles: [],
  });
  const afterFull = findNextAvailableSlot(spec, 'portrait', fullGrid, [], BASE_ROOF);
  if (afterFull) {
    assert.equal(canPlacePanel(afterFull, fullGrid, [], BASE_ROOF).valid, true);
  }
});

test('calculatePlannerMetrics computes accurate W, kW, panel area, and remaining roof area', () => {
  const spec = SAMPLE_PANEL_CATALOG[0]; // 450W, 1.05 x 2.1 = 2.205 m²
  const panels = [
    { id: 'p1', catalogId: spec.id, orientation: 'portrait', xM: 0.5, yM: 0.5, widthM: 1.05, heightM: 2.1 },
    { id: 'p2', catalogId: spec.id, orientation: 'portrait', xM: 1.65, yM: 0.5, widthM: 1.05, heightM: 2.1 },
  ];

  const metrics = calculatePlannerMetrics({
    panels,
    obstacles: [],
    roof: BASE_ROOF,
  });

  assert.equal(metrics.panelCount, 2);
  assert.equal(metrics.totalCapacityW, 900);
  assert.equal(metrics.totalCapacityKw, 0.9);
  assert.equal(metrics.totalPanelAreaM2, 4.41);
  assert.equal(metrics.totalRoofAreaM2, 80);
  assert.equal(metrics.usableAreaM2, 63); // (10 - 1) * (8 - 1)
  assert.equal(metrics.remainingUsableAreaM2, 58.59);
  assert.equal(metrics.rowCount, 1);
});

test('calculateProjectCostEstimate uses configurable pricing and falls back to enquiry-based when unpriced', () => {
  const pricedSpec = SAMPLE_PANEL_CATALOG[0]; // ₹13,500 sample
  const unpricedSpec = SAMPLE_PANEL_CATALOG[3]; // priceInr: null

  const panelsPriced = [
    { id: 'p1', catalogId: pricedSpec.id, orientation: 'portrait', xM: 0.5, yM: 0.5, widthM: 1.05, heightM: 2.1 },
    { id: 'p2', catalogId: pricedSpec.id, orientation: 'portrait', xM: 1.65, yM: 0.5, widthM: 1.05, heightM: 2.1 },
  ];
  const metricsPriced = calculatePlannerMetrics({ panels: panelsPriced, obstacles: [], roof: BASE_ROOF });

  const estPriced = calculateProjectCostEstimate({
    panels: panelsPriced,
    roof: BASE_ROOF,
    metrics: metricsPriced,
    selectedServiceIds: ['water-recovery-concept'],
    pricingConfig: { ...DEFAULT_PRICING_CONFIG, bosAndMountingPerWattInr: 10 },
  });

  assert.equal(estPriced.categories.length, 4);
  assert.equal(estPriced.categories[0].mode, 'range');
  assert.equal(estPriced.categories[1].mode, 'enquiry'); // SCR Alpha A1 never fabricates commercial price
  assert.ok(estPriced.totalMinInr > 0 && estPriced.totalMaxInr > estPriced.totalMinInr);

  // Unpriced model must produce enquiry-based solar estimate instead of inventing a price
  const panelsUnpriced = [
    { id: 'p1', catalogId: unpricedSpec.id, orientation: 'portrait', xM: 0.5, yM: 0.5, widthM: 1.15, heightM: 2.38 },
  ];
  const metricsUnpriced = calculatePlannerMetrics({ panels: panelsUnpriced, obstacles: [], roof: BASE_ROOF });
  const estUnpriced = calculateProjectCostEstimate({
    panels: panelsUnpriced,
    roof: BASE_ROOF,
    metrics: metricsUnpriced,
  });
  assert.equal(estUnpriced.categories[0].mode, 'enquiry');
  assert.match(estUnpriced.categories[0].displayValue, /Enquiry-based/i);
  assert.equal(estUnpriced.totalMinInr, null);
});

test('createHistoryManager supports undo and redo cleanly', () => {
  const history = createHistoryManager(10);
  const s1 = { panels: [{ id: 'p1' }] };
  const s2 = { panels: [{ id: 'p1' }, { id: 'p2' }] };
  const s3 = { panels: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }] };

  history.push(s1);
  history.push(s2);
  assert.equal(history.canUndo(), true);
  assert.equal(history.canRedo(), false);

  const undo1 = history.undo(s3);
  assert.equal(undo1.panels.length, 2);
  assert.equal(history.canRedo(), true);

  const redo1 = history.redo(undo1);
  assert.equal(redo1.panels.length, 3);
});

test('formatDesignSummaryText and renderSolarPlanner output complete structured markup and enquiry data', () => {
  const spec = SAMPLE_PANEL_CATALOG[0];
  const state = {
    roof: BASE_ROOF,
    selectedCatalogId: spec.id,
    panels: [{ id: 'p1', catalogId: spec.id, orientation: 'portrait', xM: 0.5, yM: 0.5, widthM: 1.05, heightM: 2.1 }],
    obstacles: [],
  };
  const metrics = calculatePlannerMetrics({ panels: state.panels, obstacles: [], roof: BASE_ROOF });
  const compatibility = evaluateScrCompatibility({ panels: state.panels, roof: BASE_ROOF, metrics });
  const estimate = calculateProjectCostEstimate({ panels: state.panels, roof: BASE_ROOF, metrics });
  const summary = formatDesignSummaryText({ state, metrics, compatibility, estimate });

  assert.match(summary, /450 W \(0\.45 kW\)/);
  assert.match(summary, /SASYA SCR Alpha A1/);

  const html = renderSolarPlanner();
  assert.match(html, /id="solar-planner-root"/);
  assert.match(html, /id="planner-roof-surface"/);
  assert.match(html, /id="planner-undo-btn"/);
  assert.match(html, /id="planner-redo-btn"/);
  assert.match(html, /id="planner-view-toggle"/);
});
