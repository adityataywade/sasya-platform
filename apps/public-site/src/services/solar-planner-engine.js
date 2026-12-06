/**
 * Sasya Interactive Solar Roof Planner — Pure Geometry, Capacity & Cost Engine
 * Zero DOM dependencies so every rule is deterministically unit-tested.
 */

import {
  DEFAULT_PRICING_CONFIG,
  OPTIONAL_SERVICES_CONFIG,
  ROOF_TYPES,
  SAMPLE_PANEL_CATALOG,
} from '../data/solar-planner-config.js';

const ROUND_PRECISION = 100;

export function round2(value) {
  return Math.round((Number(value) || 0) * ROUND_PRECISION) / ROUND_PRECISION;
}

/**
 * Returns effective width & height in meters for a panel given its orientation.
 */
export function getOrientedDimensions(panelSpec, orientation = 'portrait') {
  const w = Number(panelSpec?.widthM) || 1.05;
  const h = Number(panelSpec?.heightM) || 2.1;
  if (orientation === 'landscape') {
    return { widthM: Math.max(w, h), heightM: Math.min(w, h) };
  }
  return { widthM: Math.min(w, h), heightM: Math.max(w, h) };
}

/**
 * Clamps a rectangular item inside usable roof bounds (respecting edge setback).
 */
export function clampToRoofBounds(item, roof) {
  const setback = Math.max(0, Number(roof.setbackM) || 0);
  const minX = setback;
  const minY = setback;
  const maxX = Math.max(minX, Number(roof.widthM) - setback - item.widthM);
  const maxY = Math.max(minY, Number(roof.lengthM) - setback - item.heightM);

  return {
    ...item,
    xM: round2(Math.min(Math.max(item.xM, minX), maxX)),
    yM: round2(Math.min(Math.max(item.yM, minY), maxY)),
  };
}

/**
 * Checks if an item fits completely inside the usable setback perimeter.
 */
export function isWithinUsableRoof(item, roof) {
  const setback = Math.max(0, Number(roof.setbackM) || 0);
  const eps = 0.001;
  return (
    item.xM >= setback - eps &&
    item.yM >= setback - eps &&
    item.xM + item.widthM <= Number(roof.widthM) - setback + eps &&
    item.yM + item.heightM <= Number(roof.lengthM) - setback + eps
  );
}

/**
 * Axis-aligned bounding-box overlap check with optional minimum clearance gap.
 */
export function rectsOverlap(a, b, gapM = 0) {
  const eps = 0.001;
  return !(
    a.xM + a.widthM + gapM <= b.xM + eps ||
    b.xM + b.widthM + gapM <= a.xM + eps ||
    a.yM + a.heightM + gapM <= b.yM + eps ||
    b.yM + b.heightM + gapM <= a.yM + eps
  );
}

/**
 * Validates whether a panel candidate can be placed without exceeding usable roof bounds,
 * overlapping existing panels (with panel spacing), or intersecting obstacle clearance zones.
 */
export function canPlacePanel(candidate, panels, obstacles, roof, ignorePanelId = '') {
  if (!isWithinUsableRoof(candidate, roof)) {
    return { valid: false, reason: 'Outside usable roof setback boundary' };
  }

  const spacing = Math.max(0, Number(roof.panelSpacingM) || 0);
  for (const existing of panels) {
    if (existing.id === ignorePanelId) continue;
    if (rectsOverlap(candidate, existing, spacing)) {
      return { valid: false, reason: 'Overlaps another panel or spacing margin' };
    }
  }

  for (const obs of obstacles) {
    const clearance = Math.max(0, Number(obs.clearanceM) || 0);
    if (rectsOverlap(candidate, obs, clearance)) {
      return { valid: false, reason: `Too close to ${obs.label || 'roof obstacle'} clearance` };
    }
  }

  return { valid: true, reason: '' };
}

/**
 * Validates obstacle placement within outer roof bounds (obstacles can sit near edges,
 * provided they stay inside roof dimensions and don't overlap already placed panels if enforced).
 */
export function canPlaceObstacle(candidate, panels, obstacles, roof, ignoreObstacleId = '') {
  const eps = 0.001;
  if (
    candidate.xM < -eps ||
    candidate.yM < -eps ||
    candidate.xM + candidate.widthM > Number(roof.widthM) + eps ||
    candidate.yM + candidate.heightM > Number(roof.lengthM) + eps
  ) {
    return { valid: false, reason: 'Outside roof perimeter' };
  }

  for (const obs of obstacles) {
    if (obs.id === ignoreObstacleId) continue;
    if (rectsOverlap(candidate, obs, 0)) {
      return { valid: false, reason: 'Overlaps another obstacle' };
    }
  }

  const clearance = Math.max(0, Number(candidate.clearanceM) || 0);
  for (const panel of panels) {
    if (rectsOverlap(candidate, panel, clearance)) {
      return { valid: false, reason: 'Obstacle clearance intersects a placed solar panel' };
    }
  }

  return { valid: true, reason: '' };
}

/**
 * Scans the usable roof in neat row/column grid increments to find the next valid slot.
 */
export function findNextAvailableSlot(panelSpec, orientation, panels, obstacles, roof) {
  const { widthM, heightM } = getOrientedDimensions(panelSpec, orientation);
  const setback = Math.max(0, Number(roof.setbackM) || 0);
  const spacing = Math.max(0, Number(roof.panelSpacingM) || 0);
  const stepX = Math.max(0.2, round2(widthM + spacing));
  const stepY = Math.max(0.2, round2(heightM + spacing));

  const maxX = Number(roof.widthM) - setback - widthM;
  const maxY = Number(roof.lengthM) - setback - heightM;

  // First try snapped grid positions
  for (let y = setback; y <= maxY + 0.001; y = round2(y + stepY)) {
    for (let x = setback; x <= maxX + 0.001; x = round2(x + stepX)) {
      const candidate = { xM: round2(x), yM: round2(y), widthM, heightM };
      if (canPlacePanel(candidate, panels, obstacles, roof).valid) {
        return candidate;
      }
    }
  }

  // Fine-grain fallback scan (0.25m step) around obstacles
  for (let y = setback; y <= maxY + 0.001; y = round2(y + 0.25)) {
    for (let x = setback; x <= maxX + 0.001; x = round2(x + 0.25)) {
      const candidate = { xM: round2(x), yM: round2(y), widthM, heightM };
      if (canPlacePanel(candidate, panels, obstacles, roof).valid) {
        return candidate;
      }
    }
  }

  return null;
}

/**
 * Generates an automatic row/column arrangement maximizing clean array rows
 * while respecting setbacks, spacing, and obstacle clearance zones.
 */
export function generateAutoLayout({
  panelSpec,
  orientation = 'portrait',
  roof,
  obstacles = [],
  existingCount = 0,
  idPrefix = 'panel',
}) {
  const { widthM, heightM } = getOrientedDimensions(panelSpec, orientation);
  const setback = Math.max(0, Number(roof.setbackM) || 0);
  const spacing = Math.max(0, Number(roof.panelSpacingM) || 0);
  const stepX = round2(widthM + spacing);
  const stepY = round2(heightM + spacing);
  const maxX = Number(roof.widthM) - setback - widthM;
  const maxY = Number(roof.lengthM) - setback - heightM;

  const placed = [];
  let seq = existingCount + 1;

  for (let y = setback; y <= maxY + 0.001; y = round2(y + stepY)) {
    for (let x = setback; x <= maxX + 0.001; x = round2(x + stepX)) {
      const candidate = {
        id: `${idPrefix}-${seq}`,
        catalogId: panelSpec.id,
        orientation,
        xM: round2(x),
        yM: round2(y),
        widthM,
        heightM,
      };
      if (canPlacePanel(candidate, placed, obstacles, roof).valid) {
        placed.push(candidate);
        seq += 1;
      }
    }
  }

  return placed;
}

/**
 * Computes live roof areas, installed capacity (W & kW), and row alignment metrics.
 */
export function calculatePlannerMetrics({
  panels = [],
  obstacles = [],
  roof,
  catalog = SAMPLE_PANEL_CATALOG,
}) {
  const catalogMap = new Map(catalog.map((c) => [c.id, c]));
  const totalRoofAreaM2 = round2(Math.max(0, Number(roof.widthM) * Number(roof.lengthM)));
  const setback = Math.max(0, Number(roof.setbackM) || 0);
  const usableW = Math.max(0, Number(roof.widthM) - setback * 2);
  const usableL = Math.max(0, Number(roof.lengthM) - setback * 2);
  const usableAreaM2 = round2(usableW * usableL);

  let totalWattage = 0;
  let totalPanelAreaM2 = 0;
  const rowGroups = new Map();

  for (const p of panels) {
    const spec = catalogMap.get(p.catalogId) || catalog[0];
    totalWattage += Number(spec?.wattage) || 0;
    totalPanelAreaM2 += (Number(p.widthM) || 0) * (Number(p.heightM) || 0);

    const rowKey = Math.round((Number(p.yM) || 0) * 4) / 4; // group within 0.25m Y band
    const rowList = rowGroups.get(rowKey) || [];
    rowList.push(p);
    rowGroups.set(rowKey, rowList);
  }

  let obstacleFootprintM2 = 0;
  for (const obs of obstacles) {
    const c = Math.max(0, Number(obs.clearanceM) || 0);
    obstacleFootprintM2 += (Number(obs.widthM) + c * 2) * (Number(obs.heightM) + c * 2);
  }

  totalPanelAreaM2 = round2(totalPanelAreaM2);
  obstacleFootprintM2 = round2(Math.min(usableAreaM2, obstacleFootprintM2));
  const occupiedAreaM2 = round2(Math.min(usableAreaM2, totalPanelAreaM2 + obstacleFootprintM2));
  const remainingUsableAreaM2 = round2(Math.max(0, usableAreaM2 - occupiedAreaM2));
  const totalKw = Math.round((totalWattage / 1000) * 1000) / 1000;
  const utilizationPct =
    usableAreaM2 > 0 ? Math.min(100, Math.round((totalPanelAreaM2 / usableAreaM2) * 100)) : 0;

  let maxRowLengthM = 0;
  for (const rowPanels of rowGroups.values()) {
    const minX = Math.min(...rowPanels.map((item) => item.xM));
    const maxX = Math.max(...rowPanels.map((item) => item.xM + item.widthM));
    maxRowLengthM = Math.max(maxRowLengthM, round2(maxX - minX));
  }

  return {
    panelCount: panels.length,
    obstacleCount: obstacles.length,
    rowCount: rowGroups.size,
    maxRowLengthM,
    totalCapacityW: Math.round(totalWattage),
    totalCapacityKw: totalKw,
    totalRoofAreaM2,
    usableAreaM2,
    totalPanelAreaM2,
    occupiedAreaM2,
    remainingUsableAreaM2,
    utilizationPct,
  };
}

/**
 * Evaluates conceptual SCR Alpha A1 compatibility without fabricating commercial claims.
 */
export function evaluateScrCompatibility({ panels = [], roof, metrics }) {
  if (panels.length === 0) {
    return {
      statusKey: 'pending',
      badge: 'Awaiting Array Layout',
      summary: 'Place solar panels on the roof to assess SCR Alpha A1 perimeter-rail fit.',
      recommendedUnitsNote: '0 panels placed',
    };
  }

  const roofInfo = ROOF_TYPES.find((r) => r.id === roof.roofTypeId) || ROOF_TYPES[0];
  const hasUniformRows = metrics.rowCount >= 1 && metrics.maxRowLengthM >= 2.0;

  if (roof.roofTypeId === 'high-elevated') {
    return {
      statusKey: 'warning',
      badge: 'Site Engineering Review Required',
      summary: `${roofInfo.label} exceeds standard traction assumptions and requires tilt/anchorage validation during SCR Alpha A1 site review.`,
      recommendedUnitsNote: `${metrics.rowCount} row(s), max span ${metrics.maxRowLengthM}m`,
    };
  }

  if (hasUniformRows) {
    return {
      statusKey: 'online',
      badge: 'Compatible Concept Architecture',
      summary: `Aligned ${metrics.rowCount} row(s) up to ${metrics.maxRowLengthM}m span suitable for perimeter-frame dry-sweep traversal concept (subject to module rail profile check).`,
      recommendedUnitsNote: `${metrics.rowCount} cleaning string(s) · Pre-commercial R&D`,
    };
  }

  return {
    statusKey: 'pending',
    badge: 'Single / Compact String Fit',
    summary: 'Compact or staggered arrangement detected; gantry span and row-transfer logistics will be verified during site review.',
    recommendedUnitsNote: `${panels.length} module(s) across ${metrics.rowCount} row(s)`,
  };
}

/**
 * Configurable 4-category project cost estimator.
 * Never fabricates final quotes or invents pricing when unit rates are null/unconfigured.
 */
export function calculateProjectCostEstimate({
  panels = [],
  roof,
  metrics,
  selectedServiceIds = [],
  catalog = SAMPLE_PANEL_CATALOG,
  pricingConfig = DEFAULT_PRICING_CONFIG,
}) {
  const catalogMap = new Map(catalog.map((c) => [c.id, c]));
  const roofInfo = ROOF_TYPES.find((r) => r.id === roof.roofTypeId) || ROOF_TYPES[0];
  const accessMultiplier = Number(roofInfo.accessFactor) || 1;
  const variance = Number(pricingConfig.variancePct) || 0.08;

  let hasUnpricedPanels = false;
  let hardwareBaseInr = 0;

  for (const p of panels) {
    const spec = catalogMap.get(p.catalogId);
    if (!spec || typeof spec.priceInr !== 'number' || spec.priceInr <= 0) {
      hasUnpricedPanels = true;
    } else {
      hardwareBaseInr += spec.priceInr;
    }
  }

  const solarPricingAvailable =
    Boolean(pricingConfig.enableSampleSolarPricing) && panels.length > 0 && !hasUnpricedPanels;

  let solarCategory;
  let additionalChargesCategory;

  if (panels.length === 0) {
    solarCategory = {
      id: 'solar-installation',
      title: '1. Solar Panel & BOS Installation Estimate',
      mode: 'empty',
      minInr: null,
      maxInr: null,
      displayValue: 'Place panels to calculate',
      note: 'Add solar modules on the rooftop canvas to generate a preliminary reference.',
    };
    additionalChargesCategory = {
      id: 'additional-charges',
      title: '4. Additional Project & Access Charges',
      mode: 'empty',
      minInr: null,
      maxInr: null,
      displayValue: 'Awaiting layout',
      note: `Access factor: ${roofInfo.label} (${accessMultiplier.toFixed(2)}×).`,
    };
  } else if (!solarPricingAvailable) {
    solarCategory = {
      id: 'solar-installation',
      title: '1. Solar Panel & BOS Installation Estimate',
      mode: 'enquiry',
      minInr: null,
      maxInr: null,
      displayValue: 'Enquiry-based estimate',
      note: hasUnpricedPanels
        ? 'Selected panel model does not have a verified/sample unit price; quote provided upon vendor confirmation.'
        : 'Sample solar pricing is disabled; pricing provided via engineering enquiry.',
    };
    additionalChargesCategory = {
      id: 'additional-charges',
      title: '4. Additional Project & Access Charges',
      mode: 'enquiry',
      minInr: null,
      maxInr: null,
      displayValue: 'Enquiry-based',
      note: `Site engineering, earthing & ${roofInfo.label} access (${accessMultiplier.toFixed(2)}×) confirmed post-survey.`,
    };
  } else {
    const bosInr = metrics.totalCapacityW * (Number(pricingConfig.bosAndMountingPerWattInr) || 0);
    const installInr =
      metrics.totalCapacityKw *
      (Number(pricingConfig.installationBasePerKwInr) || 0) *
      accessMultiplier;
    const solarMid = Math.round((hardwareBaseInr + bosInr + installInr) / 1000) * 1000;
    const solarMin = Math.round((solarMid * (1 - variance)) / 1000) * 1000;
    const solarMax = Math.round((solarMid * (1 + variance)) / 1000) * 1000;

    const addMid =
      Math.round((solarMid * (Number(pricingConfig.additionalChargesRate) || 0.06)) / 500) * 500;
    const addMin = Math.round((addMid * (1 - variance)) / 500) * 500;
    const addMax = Math.round((addMid * (1 + variance)) / 500) * 500;

    solarCategory = {
      id: 'solar-installation',
      title: '1. Solar Panel & BOS Installation Estimate',
      mode: 'range',
      minInr: solarMin,
      maxInr: solarMax,
      displayValue: `${pricingConfig.currencySymbol}${solarMin.toLocaleString(pricingConfig.locale)} – ${pricingConfig.currencySymbol}${solarMax.toLocaleString(pricingConfig.locale)}`,
      note: 'Sample reference only (panels + mounting structure + inverter/BOS + access factor).',
    };

    additionalChargesCategory = {
      id: 'additional-charges',
      title: '4. Additional Project & Access Charges',
      mode: 'range',
      minInr: addMin,
      maxInr: addMax,
      displayValue: `${pricingConfig.currencySymbol}${addMin.toLocaleString(pricingConfig.locale)} – ${pricingConfig.currencySymbol}${addMax.toLocaleString(pricingConfig.locale)}`,
      note: `Sample ${Math.round((pricingConfig.additionalChargesRate || 0.06) * 100)}% allowance for earthing, AC/DC protection & ${roofInfo.label} (${accessMultiplier.toFixed(2)}×).`,
    };
  }

  // Category 2: SASYA Cleaning Robot Compatibility & Quotation (always honest pre-commercial)
  const robotCategory = {
    id: 'sasya-robot',
    title: '2. SASYA SCR Alpha A1 Compatibility & Quotation',
    mode: 'enquiry',
    minInr: null,
    maxInr: null,
    displayValue:
      panels.length > 0 ? 'Enquiry-based (Pre-Commercial R&D)' : 'Awaiting array layout',
    note:
      panels.length > 0
        ? `SCR Alpha A1 is undergoing R&D validation (SCR-001). Custom gantry span quotation for ${metrics.rowCount} row(s) requires site review.`
        : 'Place panels to assess SCR Alpha A1 row span and request R&D pilot feasibility.',
  };

  // Category 3: Optional Cleaning / Maintenance Services
  const chosenServices = OPTIONAL_SERVICES_CONFIG.filter((s) => selectedServiceIds.includes(s.id));
  let serviceMin = 0;
  let serviceMax = 0;
  let hasEnquiryService = false;

  chosenServices.forEach((srv) => {
    if (Array.isArray(srv.estimateRangeInr) && srv.estimateRangeInr.length === 2) {
      serviceMin += srv.estimateRangeInr[0];
      serviceMax += srv.estimateRangeInr[1];
    } else {
      hasEnquiryService = true;
    }
  });

  let servicesDisplay = 'None selected';
  let servicesMode = 'none';
  if (chosenServices.length > 0) {
    if (serviceMax > 0 && hasEnquiryService) {
      servicesMode = 'mixed';
      servicesDisplay = `${pricingConfig.currencySymbol}${serviceMin.toLocaleString(pricingConfig.locale)} – ${pricingConfig.currencySymbol}${serviceMax.toLocaleString(pricingConfig.locale)} + Enquiry items`;
    } else if (serviceMax > 0) {
      servicesMode = 'range';
      servicesDisplay = `${pricingConfig.currencySymbol}${serviceMin.toLocaleString(pricingConfig.locale)} – ${pricingConfig.currencySymbol}${serviceMax.toLocaleString(pricingConfig.locale)}`;
    } else {
      servicesMode = 'enquiry';
      servicesDisplay = 'Enquiry-based service quote';
    }
  }

  const servicesCategory = {
    id: 'optional-services',
    title: '3. Optional Cleaning & Maintenance Services',
    mode: servicesMode,
    minInr: serviceMax > 0 ? serviceMin : null,
    maxInr: serviceMax > 0 ? serviceMax : null,
    displayValue: servicesDisplay,
    note:
      chosenServices.length > 0
        ? chosenServices.map((s) => s.label).join('; ')
        : 'Select optional commissioning or maintenance services if needed.',
  };

  const totalMinInr =
    (solarCategory.minInr || 0) + (additionalChargesCategory.minInr || 0) + serviceMin;
  const totalMaxInr =
    (solarCategory.maxInr || 0) + (additionalChargesCategory.maxInr || 0) + serviceMax;

  let totalSummaryText = 'Enquiry-based quotation';
  if (panels.length === 0) {
    totalSummaryText = 'Design layout to generate estimate';
  } else if (totalMaxInr > 0) {
    totalSummaryText = `${pricingConfig.currencySymbol}${totalMinInr.toLocaleString(pricingConfig.locale)} – ${pricingConfig.currencySymbol}${totalMaxInr.toLocaleString(pricingConfig.locale)} (+ SCR Alpha A1 quote on enquiry)`;
  }

  return {
    categories: [solarCategory, robotCategory, servicesCategory, additionalChargesCategory],
    totalMinInr: totalMaxInr > 0 ? totalMinInr : null,
    totalMaxInr: totalMaxInr > 0 ? totalMaxInr : null,
    totalSummaryText,
    assumptions: [
      'Solar module & BOS prices shown are SAMPLE REFERENCE VALUES for planning only—not confirmed commercial quotes.',
      'SCR Alpha A1 is in active R&D validation; robot hardware & deployment quotations are strictly enquiry-based.',
      `Roof geometry assumes ${roof.setbackM}m edge setback and ${roof.panelSpacingM}m inter-panel spacing.`,
      `Preliminary range applies ±${Math.round(variance * 100)}% variance prior to physical site & shading survey.`,
    ],
  };
}

/**
 * Formats a structured, human-readable project summary for export or enquiry attachment.
 */
export function formatDesignSummaryText({
  state,
  metrics,
  compatibility,
  estimate,
  catalog = SAMPLE_PANEL_CATALOG,
}) {
  const roofInfo = ROOF_TYPES.find((r) => r.id === state.roof.roofTypeId) || ROOF_TYPES[0];
  const activeSpec = catalog.find((c) => c.id === state.selectedCatalogId) || catalog[0];

  const lines = [
    'SASYA INNOVATIONS — SOLAR ROOF PLANNER SUMMARY (PRELIMINARY)',
    `Roof Dimensions: ${state.roof.widthM}m × ${state.roof.lengthM}m (${metrics.totalRoofAreaM2} m² gross, ${metrics.usableAreaM2} m² usable)`,
    `Roof Type: ${roofInfo.label} (Setback: ${state.roof.setbackM}m, Spacing: ${state.roof.panelSpacingM}m)`,
    `Primary Panel Model: ${activeSpec.manufacturer} — ${activeSpec.model} (${activeSpec.wattage}W, ${activeSpec.widthM}m × ${activeSpec.heightM}m)`,
    `Array Layout: ${metrics.panelCount} panel(s) in ${metrics.rowCount} row(s), max span ${metrics.maxRowLengthM}m`,
    `Obstacles Placed: ${metrics.obstacleCount} (Occupied total: ${metrics.occupiedAreaM2} m², Remaining: ${metrics.remainingUsableAreaM2} m²)`,
    `Total Installed Capacity: ${metrics.totalCapacityW} W (${metrics.totalCapacityKw} kW)`,
    `SCR Alpha A1 Assessment: ${compatibility.badge} — ${compatibility.summary}`,
    `Preliminary Estimate (Non-Binding): ${estimate.totalSummaryText}`,
    '',
    'Breakdown:',
    ...estimate.categories.map((cat) => `- ${cat.title}: ${cat.displayValue}`),
  ];

  return lines.join('\n');
}

/**
 * Lightweight immutable Undo/Redo stack for planner snapshots.
 */
export function createHistoryManager(maxDepth = 40) {
  const past = [];
  const future = [];

  const clone = (val) => JSON.parse(JSON.stringify(val));

  return {
    push(snapshot) {
      past.push(clone(snapshot));
      if (past.length > maxDepth) past.shift();
      future.length = 0;
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    undo(currentSnapshot) {
      if (past.length === 0) return null;
      future.push(clone(currentSnapshot));
      return past.pop();
    },
    redo(currentSnapshot) {
      if (future.length === 0) return null;
      past.push(clone(currentSnapshot));
      return future.pop();
    },
    clear() {
      past.length = 0;
      future.length = 0;
    },
  };
}
