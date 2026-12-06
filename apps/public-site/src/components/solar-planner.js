/**
 * Sasya Innovations — Interactive Solar Roof Planner & Project Cost Estimator
 * Guided 7-step workspace with 2D drag-and-drop, touch controls, obstacle clearance validation,
 * undo/redo history, 3D isometric preview, live capacity/cost calculation, save/export, and enquiry handoff.
 */

import {
  DEFAULT_PRICING_CONFIG,
  OBSTACLE_PRESETS,
  OPTIONAL_SERVICES_CONFIG,
  PLANNER_STEPS,
  ROOF_TYPES,
  SAMPLE_PANEL_CATALOG,
} from '../data/solar-planner-config.js';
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
  round2,
} from '../services/solar-planner-engine.js';
import { escapeHtml, renderButton, renderStatusLabel } from './ui.js';

const STORAGE_KEY = 'sasya_solar_planner_design_v1';

function createInitialState() {
  const roof = {
    widthM: 10,
    lengthM: 8,
    roofTypeId: ROOF_TYPES[0].id,
    setbackM: 0.5,
    panelSpacingM: 0.08,
  };
  const selectedCatalogId = SAMPLE_PANEL_CATALOG[0].id;
  const defaultOrientation = 'portrait';
  const starterTank = {
    id: 'obs-1',
    presetId: OBSTACLE_PRESETS[0].id,
    label: OBSTACLE_PRESETS[0].label,
    xM: 7.4,
    yM: 0.6,
    widthM: OBSTACLE_PRESETS[0].widthM,
    heightM: OBSTACLE_PRESETS[0].heightM,
    clearanceM: OBSTACLE_PRESETS[0].clearanceM,
    color: OBSTACLE_PRESETS[0].color,
  };

  // Seed a clean 4-panel starter row so visitors immediately see the interactive roof alive
  const spec = SAMPLE_PANEL_CATALOG[0];
  const { widthM, heightM } = getOrientedDimensions(spec, defaultOrientation);
  const starterPanels = [0, 1, 2, 3].map((i) => ({
    id: `panel-${i + 1}`,
    catalogId: spec.id,
    orientation: defaultOrientation,
    xM: round2(roof.setbackM + i * (widthM + roof.panelSpacingM)),
    yM: roof.setbackM,
    widthM,
    heightM,
  }));

  return {
    step: 3, // Open directly on Arrange Panels while keeping Steps 1-7 accessible
    viewMode: '2d', // '2d' | 'iso'
    roof,
    selectedCatalogId,
    defaultOrientation,
    panels: starterPanels,
    obstacles: [starterTank],
    selectedItem: { kind: 'panel', id: starterPanels[0].id },
    selectedServiceIds: [],
    nextSeq: 5,
    nextObsSeq: 2,
  };
}

function renderPanelThumbnailSvg(spec) {
  return `
    <svg viewBox="0 0 64 90" fill="none" xmlns="http://www.w3.org/2000/svg" class="planner-catalog-thumb" aria-hidden="true">
      <rect x="2" y="2" width="60" height="86" rx="3" fill="#0F2C47" stroke="#A7D88E" stroke-width="2"/>
      <line x1="22" y1="4" x2="22" y2="86" stroke="rgba(167,216,142,0.28)" stroke-width="1"/>
      <line x1="42" y1="4" x2="42" y2="86" stroke="rgba(167,216,142,0.28)" stroke-width="1"/>
      <line x1="4" y1="24" x2="60" y2="24" stroke="rgba(167,216,142,0.24)" stroke-width="1"/>
      <line x1="4" y1="45" x2="60" y2="45" stroke="rgba(167,216,142,0.24)" stroke-width="1"/>
      <line x1="4" y1="66" x2="60" y2="66" stroke="rgba(167,216,142,0.24)" stroke-width="1"/>
      ${
        spec.priceInr === null
          ? `<rect x="8" y="34" width="48" height="22" rx="2" fill="rgba(16,31,48,0.9)" stroke="#4CA83D"/>
             <text x="32" y="48" text-anchor="middle" fill="#A7D88E" font-family="JetBrains Mono, monospace" font-size="8">QUOTE</text>`
          : ''
      }
    </svg>
  `;
}

export function renderSolarPlanner() {
  return `
    <div class="planner-shell" id="solar-planner-root">
      <!-- 7-Step Guided Progress Bar -->
      <div class="planner-stepper" role="tablist" aria-label="Solar roof planner steps">
        ${PLANNER_STEPS.map(
          (st) => `
          <button
            type="button"
            class="planner-step-btn ${st.id === 3 ? 'is-active' : ''}"
            role="tab"
            aria-selected="${st.id === 3 ? 'true' : 'false'}"
            data-planner-step="${st.id}"
          >
            <span class="planner-step-num">0${st.id}</span>
            <span class="planner-step-label">${escapeHtml(st.short)}</span>
          </button>`
        ).join('')}
      </div>

      <!-- Live Capacity & Telemetry Strip -->
      <div class="planner-kpi-strip" aria-live="polite">
        <div class="planner-kpi">
          <span class="tech-label">Panels Placed</span>
          <strong id="kpi-panel-count" class="tabular-nums">4</strong>
        </div>
        <div class="planner-kpi">
          <span class="tech-label">Installed Capacity</span>
          <strong id="kpi-capacity" class="tabular-nums">1.8 kW <small>(1,800 W)</small></strong>
        </div>
        <div class="planner-kpi">
          <span class="tech-label">Panel / Occupied Area</span>
          <strong id="kpi-area" class="tabular-nums">8.82 m² / 14.58 m²</strong>
        </div>
        <div class="planner-kpi">
          <span class="tech-label">Remaining Usable</span>
          <strong id="kpi-remaining" class="tabular-nums">48.42 m²</strong>
        </div>
        <div class="planner-kpi planner-kpi--highlight">
          <span class="tech-label">Preliminary Estimate</span>
          <strong id="kpi-estimate" class="tabular-nums">Sample Reference</strong>
        </div>
      </div>

      <!-- Main Workspace: Left Guided Control Rail + Right Interactive Rooftop Canvas -->
      <div class="planner-workspace-grid">
        <!-- Guided Step Inspector -->
        <aside class="planner-sidebar" aria-label="Planner step configuration">
          <div class="planner-step-header">
            <span class="tech-label" id="planner-step-eyebrow" style="color: var(--color-green-accessible);">STEP 03 / 07</span>
            <h3 id="planner-step-title">Arrange Panels</h3>
          </div>

          <div class="planner-step-panels">
            <!-- STEP 1: ROOF DIMENSIONS -->
            <div class="planner-step-pane" data-step-pane="1" hidden>
              <p class="planner-pane-hint">Define your usable rooftop footprint and edge safety setback.</p>
              <div class="planner-field-grid">
                <div class="field">
                  <label for="roof-width-input">Roof width (m)</label>
                  <input id="roof-width-input" type="number" min="4" max="35" step="0.5" value="10" />
                </div>
                <div class="field">
                  <label for="roof-length-input">Roof length (m)</label>
                  <input id="roof-length-input" type="number" min="4" max="30" step="0.5" value="8" />
                </div>
                <div class="field full">
                  <label for="roof-type-select">Roof type &amp; access</label>
                  <select id="roof-type-select">
                    ${ROOF_TYPES.map(
                      (rt) => `<option value="${escapeHtml(rt.id)}">${escapeHtml(rt.label)}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="roof-setback-input">Edge setback (m)</label>
                  <input id="roof-setback-input" type="number" min="0" max="2" step="0.1" value="0.5" />
                </div>
                <div class="field">
                  <label for="panel-spacing-input">Panel gap (m)</label>
                  <input id="panel-spacing-input" type="number" min="0" max="0.6" step="0.02" value="0.08" />
                </div>
              </div>
              <div class="planner-assumption-box" id="roof-type-note"></div>
            </div>

            <!-- STEP 2: PANEL CATALOGUE -->
            <div class="planner-step-pane" data-step-pane="2" hidden>
              <p class="planner-pane-hint">
                Select a <strong>sample reference panel</strong> (placeholder datasheet values until verified vendor BOMs are supplied).
              </p>
              <div class="planner-catalog-list" id="planner-catalog-list">
                ${SAMPLE_PANEL_CATALOG.map(
                  (spec, idx) => `
                  <button
                    type="button"
                    class="planner-catalog-card ${idx === 0 ? 'is-selected' : ''}"
                    data-select-catalog="${escapeHtml(spec.id)}"
                  >
                    ${renderPanelThumbnailSvg(spec)}
                    <div class="planner-catalog-meta">
                      <span class="tech-label">${escapeHtml(spec.manufacturer)}</span>
                      <strong>${escapeHtml(spec.model)} · ${spec.wattage}W</strong>
                      <span>${spec.widthM}m × ${spec.heightM}m · ${escapeHtml(spec.efficiencyLabel)}</span>
                      <span class="planner-catalog-price">
                        ${
                          spec.priceInr
                            ? `Sample ref: ₹${spec.priceInr.toLocaleString('en-IN')} / module`
                            : 'Unit price unavailable (Enquiry-based)'
                        }
                      </span>
                    </div>
                  </button>`
                ).join('')}
              </div>

              <div class="planner-orientation-row">
                <span class="tech-label">Default Orientation</span>
                <div class="planner-toggle-group" role="group" aria-label="Default panel orientation">
                  <button type="button" class="planner-chip-btn is-active" data-default-orient="portrait">Portrait</button>
                  <button type="button" class="planner-chip-btn" data-default-orient="landscape">Landscape</button>
                </div>
              </div>
            </div>

            <!-- STEP 3: ARRANGE PANELS & DRAG PALETTE -->
            <div class="planner-step-pane" data-step-pane="3">
              <p class="planner-pane-hint">
                Drag the module tile onto the roof, tap <strong>+ Add Panel</strong>, or click <strong>Auto-Fill Rows</strong>.
              </p>

              <div
                class="planner-drag-source"
                id="planner-drag-palette"
                role="button"
                tabindex="0"
                aria-label="Drag or click to place a solar panel on the roof"
              >
                <div class="planner-drag-source-icon" aria-hidden="true">⊞</div>
                <div>
                  <strong id="palette-active-model">SM-450M Half-Cut (450W)</strong>
                  <span>Drag onto rooftop or click to place next slot</span>
                </div>
              </div>

              <div class="planner-action-row">
                <button type="button" class="btn btn-primary btn-sm" id="planner-add-panel-btn">+ Add Panel</button>
                <button type="button" class="btn btn-outline btn-sm" id="planner-autofill-btn">Auto-Fill Rows</button>
              </div>

              <div class="planner-inspector-card" id="planner-selection-inspector">
                <span class="tech-label">Selected Item</span>
                <div id="selection-inspector-body"></div>
              </div>
            </div>

            <!-- STEP 4: OBSTACLES & CLEARANCES -->
            <div class="planner-step-pane" data-step-pane="4" hidden>
              <p class="planner-pane-hint">
                Add rooftop obstructions. Clearance halos automatically block overlapping panel placement.
              </p>
              <div class="planner-obstacle-grid">
                ${OBSTACLE_PRESETS.map(
                  (obs) => `
                  <button type="button" class="planner-obstacle-add-btn" data-add-obstacle="${escapeHtml(obs.id)}">
                    <strong>+ ${escapeHtml(obs.label)}</strong>
                    <span>${obs.widthM}m × ${obs.heightM}m (clearance ${obs.clearanceM}m)</span>
                  </button>`
                ).join('')}
              </div>
              <div class="planner-inspector-card" id="planner-obstacle-list-wrap">
                <span class="tech-label">Active Obstacles on Roof</span>
                <div id="planner-obstacle-list"></div>
              </div>
            </div>

            <!-- STEP 5: CAPACITY & SCR COMPATIBILITY -->
            <div class="planner-step-pane" data-step-pane="5" hidden>
              <p class="planner-pane-hint">Live capacity and rooftop utilization derived directly from your placed array.</p>
              <dl class="planner-metrics-list" id="planner-detailed-metrics"></dl>
              <div class="planner-compat-box" id="planner-scr-compat"></div>
            </div>

            <!-- STEP 6: CONFIGURABLE COST BREAKDOWN -->
            <div class="planner-step-pane" data-step-pane="6" hidden>
              <p class="planner-pane-hint">
                Preliminary cost breakdown using sample reference rates. Confirm final pricing after site survey.
              </p>

              <div class="planner-services-box">
                <span class="tech-label">Optional Services &amp; Concepts</span>
                ${OPTIONAL_SERVICES_CONFIG.map(
                  (srv) => `
                  <label class="planner-service-check">
                    <input type="checkbox" value="${escapeHtml(srv.id)}" data-service-option />
                    <div>
                      <strong>${escapeHtml(srv.label)}</strong>
                      <span>${escapeHtml(srv.note)}</span>
                    </div>
                  </label>`
                ).join('')}
              </div>

              <div class="planner-cost-list" id="planner-cost-breakdown"></div>

              <div class="planner-assumptions-panel">
                <span class="tech-label">Pricing Assumptions &amp; Boundaries</span>
                <ul id="planner-cost-assumptions"></ul>
              </div>
            </div>

            <!-- STEP 7: SAVE, EXPORT & ENQUIRY HANDOFF -->
            <div class="planner-step-pane" data-step-pane="7" hidden>
              <p class="planner-pane-hint">
                Save your rooftop layout locally, export a design sheet, or attach your configuration directly to the Sasya enquiry form.
              </p>
              <div class="planner-export-actions">
                <button type="button" class="btn btn-primary btn-sm" id="planner-attach-enquiry-btn">
                  Attach Design to Enquiry →
                </button>
                <button type="button" class="btn btn-outline btn-sm" id="planner-save-local-btn">
                  Save Design Locally
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="planner-load-local-btn">
                  Load Saved Design
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="planner-export-txt-btn">
                  Download Summary (.txt)
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="planner-export-json-btn">
                  Export Blueprint (.json)
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="planner-copy-summary-btn">
                  Copy Summary
                </button>
              </div>
              <div class="notice" id="planner-save-status" role="status" aria-live="polite" hidden></div>
            </div>
          </div>

          <div class="planner-step-nav">
            <button type="button" class="btn btn-secondary btn-sm" id="planner-prev-step">← Back</button>
            <button type="button" class="btn btn-primary btn-sm" id="planner-next-step">Next Step →</button>
          </div>
        </aside>

        <!-- Interactive Rooftop Blueprint / Isometric Stage -->
        <div class="planner-canvas-shell">
          <div class="planner-toolbar" role="toolbar" aria-label="Rooftop canvas actions">
            <div class="planner-toolbar-group">
              <button type="button" class="viewer-ctrl-btn" id="planner-undo-btn" disabled>↶ Undo</button>
              <button type="button" class="viewer-ctrl-btn" id="planner-redo-btn" disabled>↷ Redo</button>
              <button type="button" class="viewer-ctrl-btn" id="planner-rotate-btn">↻ Rotate</button>
              <button type="button" class="viewer-ctrl-btn" id="planner-duplicate-btn">⧉ Duplicate</button>
              <button type="button" class="viewer-ctrl-btn" id="planner-delete-btn">✕ Remove</button>
            </div>
            <div class="planner-toolbar-group">
              <button type="button" class="viewer-ctrl-btn" id="planner-view-toggle" aria-pressed="false">
                3D Isometric: Off
              </button>
              <button type="button" class="viewer-ctrl-btn" id="planner-reset-btn">Reset</button>
            </div>
          </div>

          <div class="planner-stage-viewport" id="planner-stage-viewport">
            <div class="planner-roof-meta-bar">
              <span class="tech-label" id="roof-dimension-badge">ROOF 10m × 8m · SETBACK 0.5m</span>
              <span class="tech-label" id="planner-feedback-pill" aria-live="polite">Ready — drag or tap to arrange</span>
            </div>

            <div class="planner-perspective-frame" id="planner-perspective-frame">
              <div class="planner-roof-surface" id="planner-roof-surface" tabindex="0" aria-label="Interactive rooftop solar layout canvas">
                <div class="planner-usable-zone" id="planner-usable-zone"></div>
                <div class="planner-items-layer" id="planner-items-layer"></div>
                <div class="planner-iso-robot" id="planner-iso-robot" aria-hidden="true" hidden>
                  <div class="planner-iso-robot-chassis">SCR-A1</div>
                </div>
              </div>
            </div>

            <!-- Mobile / Keyboard Precision Nudge Pad -->
            <div class="planner-nudge-bar">
              <span class="tech-label">Move Selected (0.25m):</span>
              <div class="planner-nudge-buttons">
                <button type="button" class="viewer-ctrl-btn" data-nudge="-0.25,0" aria-label="Move selected left">←</button>
                <button type="button" class="viewer-ctrl-btn" data-nudge="0,-0.25" aria-label="Move selected up">↑</button>
                <button type="button" class="viewer-ctrl-btn" data-nudge="0,0.25" aria-label="Move selected down">↓</button>
                <button type="button" class="viewer-ctrl-btn" data-nudge="0.25,0" aria-label="Move selected right">→</button>
              </div>
              <span class="planner-legend-inline">
                <i class="legend-swatch legend-swatch--panel"></i> Panel
                <i class="legend-swatch legend-swatch--obs"></i> Obstacle + Clearance
              </span>
            </div>
          </div>

          <!-- Compact Cost & Compatibility Summary Footer under Canvas -->
          <div class="planner-canvas-footer" id="estimate">
            <div>
              <span class="tech-label" style="color: var(--color-soft-green);">
                Preliminary Reference Estimate · <span id="estimate-area">8.82 m²</span>
              </span>
              <strong id="estimate-total">Sample Reference</strong>
              <small>Non-binding sample reference estimate — final pricing &amp; SCR Alpha A1 quote require site review.</small>
            </div>
            ${renderButton({
              label: 'Send Layout with Enquiry',
              type: 'button',
              variant: 'primary',
              arrow: '→',
              id: 'planner-quick-attach-btn',
            })}
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Mounts the interactive Solar Roof Planner controller and binds all DOM/pointer interactions.
 */
export function mountSolarPlanner({
  onAttachToEnquiry = () => {},
  pricingConfig = DEFAULT_PRICING_CONFIG,
} = {}) {
  const root = document.getElementById('solar-planner-root');
  if (!root) return () => {};

  const abortController = new AbortController();
  const { signal } = abortController;
  const history = createHistoryManager(40);
  let state = createInitialState();

  const getActiveSpec = () =>
    SAMPLE_PANEL_CATALOG.find((c) => c.id === state.selectedCatalogId) || SAMPLE_PANEL_CATALOG[0];

  const getSnapshot = () => ({
    roof: state.roof,
    selectedCatalogId: state.selectedCatalogId,
    defaultOrientation: state.defaultOrientation,
    panels: state.panels,
    obstacles: state.obstacles,
    selectedItem: state.selectedItem,
    selectedServiceIds: state.selectedServiceIds,
    nextSeq: state.nextSeq,
    nextObsSeq: state.nextObsSeq,
  });

  const applySnapshot = (snap) => {
    state = {
      ...state,
      ...snap,
    };
  };

  // DOM References
  const stepBtns = root.querySelectorAll('[data-planner-step]');
  const stepPanes = root.querySelectorAll('[data-step-pane]');
  const stepEyebrow = document.getElementById('planner-step-eyebrow');
  const stepTitle = document.getElementById('planner-step-title');
  const prevStepBtn = document.getElementById('planner-prev-step');
  const nextStepBtn = document.getElementById('planner-next-step');

  const roofWidthInput = document.getElementById('roof-width-input');
  const roofLengthInput = document.getElementById('roof-length-input');
  const roofTypeSelect = document.getElementById('roof-type-select');
  const roofSetbackInput = document.getElementById('roof-setback-input');
  const panelSpacingInput = document.getElementById('panel-spacing-input');
  const roofTypeNote = document.getElementById('roof-type-note');

  const catalogBtns = root.querySelectorAll('[data-select-catalog]');
  const orientBtns = root.querySelectorAll('[data-default-orient]');
  const paletteActiveModel = document.getElementById('palette-active-model');
  const dragPaletteEl = document.getElementById('planner-drag-palette');

  const roofSurface = document.getElementById('planner-roof-surface');
  const perspectiveFrame = document.getElementById('planner-perspective-frame');
  const usableZoneEl = document.getElementById('planner-usable-zone');
  const itemsLayerEl = document.getElementById('planner-items-layer');
  const isoRobotEl = document.getElementById('planner-iso-robot');
  const roofDimensionBadge = document.getElementById('roof-dimension-badge');
  const feedbackPill = document.getElementById('planner-feedback-pill');

  const undoBtn = document.getElementById('planner-undo-btn');
  const redoBtn = document.getElementById('planner-redo-btn');
  const rotateBtn = document.getElementById('planner-rotate-btn');
  const duplicateBtn = document.getElementById('planner-duplicate-btn');
  const deleteBtn = document.getElementById('planner-delete-btn');
  const viewToggleBtn = document.getElementById('planner-view-toggle');
  const resetBtn = document.getElementById('planner-reset-btn');

  const selectionInspectorBody = document.getElementById('selection-inspector-body');
  const obstacleListEl = document.getElementById('planner-obstacle-list');
  const detailedMetricsEl = document.getElementById('planner-detailed-metrics');
  const scrCompatEl = document.getElementById('planner-scr-compat');
  const costBreakdownEl = document.getElementById('planner-cost-breakdown');
  const costAssumptionsEl = document.getElementById('planner-cost-assumptions');
  const saveStatusEl = document.getElementById('planner-save-status');

  const kpiPanelCount = document.getElementById('kpi-panel-count');
  const kpiCapacity = document.getElementById('kpi-capacity');
  const kpiArea = document.getElementById('kpi-area');
  const kpiRemaining = document.getElementById('kpi-remaining');
  const kpiEstimate = document.getElementById('kpi-estimate');
  const footerAreaEl = document.getElementById('estimate-area');
  const footerTotalEl = document.getElementById('estimate-total');

  const setFeedback = (msg, tone = 'neutral') => {
    if (!feedbackPill) return;
    feedbackPill.textContent = msg;
    feedbackPill.dataset.tone = tone;
  };

  const showSaveNotice = (msg, variant = 'success') => {
    if (!saveStatusEl) return;
    saveStatusEl.hidden = false;
    saveStatusEl.className = `notice notice--${variant}`;
    saveStatusEl.textContent = msg;
  };

  const commitMutation = (mutatorFn, feedbackMsg = '') => {
    history.push(getSnapshot());
    mutatorFn();
    renderAll();
    if (feedbackMsg) setFeedback(feedbackMsg, 'ok');
  };

  const syncStepUI = () => {
    const stepMeta = PLANNER_STEPS.find((s) => s.id === state.step) || PLANNER_STEPS[0];
    if (stepEyebrow) stepEyebrow.textContent = `STEP 0${stepMeta.id} / 0${PLANNER_STEPS.length}`;
    if (stepTitle) stepTitle.textContent = stepMeta.title;

    stepBtns.forEach((btn) => {
      const id = Number(btn.getAttribute('data-planner-step'));
      const active = id === state.step;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    stepPanes.forEach((pane) => {
      const paneStep = Number(pane.getAttribute('data-step-pane'));
      pane.hidden = paneStep !== state.step;
    });

    if (prevStepBtn) prevStepBtn.disabled = state.step <= 1;
    if (nextStepBtn) nextStepBtn.disabled = state.step >= PLANNER_STEPS.length;
  };

  const renderCanvasItems = () => {
    if (!roofSurface || !usableZoneEl || !itemsLayerEl) return;
    const { widthM, lengthM, setbackM } = state.roof;

    // Aspect ratio & responsive canvas scaling
    roofSurface.style.aspectRatio = `${widthM} / ${lengthM}`;
    perspectiveFrame?.classList.toggle('is-iso', state.viewMode === 'iso');
    if (viewToggleBtn) {
      const isoOn = state.viewMode === 'iso';
      viewToggleBtn.setAttribute('aria-pressed', String(isoOn));
      viewToggleBtn.textContent = isoOn ? '3D Isometric: On' : '3D Isometric: Off';
    }
    if (isoRobotEl) {
      isoRobotEl.hidden = !(state.viewMode === 'iso' && state.panels.length > 0);
    }

    if (roofDimensionBadge) {
      roofDimensionBadge.textContent = `ROOF ${widthM}m × ${lengthM}m · SETBACK ${setbackM}m`;
    }

    const leftPct = (setbackM / widthM) * 100;
    const topPct = (setbackM / lengthM) * 100;
    const usableWPct = Math.max(0, ((widthM - setbackM * 2) / widthM) * 100);
    const usableHPct = Math.max(0, ((lengthM - setbackM * 2) / lengthM) * 100);

    usableZoneEl.style.left = `${leftPct}%`;
    usableZoneEl.style.top = `${topPct}%`;
    usableZoneEl.style.width = `${usableWPct}%`;
    usableZoneEl.style.height = `${usableHPct}%`;

    const catalogMap = new Map(SAMPLE_PANEL_CATALOG.map((c) => [c.id, c]));

    const obstacleHtml = state.obstacles
      .map((obs) => {
        const isSel = state.selectedItem?.kind === 'obstacle' && state.selectedItem.id === obs.id;
        const xPct = (obs.xM / widthM) * 100;
        const yPct = (obs.yM / lengthM) * 100;
        const wPct = (obs.widthM / widthM) * 100;
        const hPct = (obs.heightM / lengthM) * 100;
        const cXPct = (obs.clearanceM / widthM) * 100;
        const cYPct = (obs.clearanceM / lengthM) * 100;

        return `
          <div
            class="planner-roof-obstacle ${isSel ? 'is-selected' : ''}"
            data-item-kind="obstacle"
            data-item-id="${escapeHtml(obs.id)}"
            style="left:${xPct}%; top:${yPct}%; width:${wPct}%; height:${hPct}%; --obs-color:${escapeHtml(obs.color)};"
            role="button"
            tabindex="0"
            aria-label="${escapeHtml(obs.label)} (${obs.widthM}m by ${obs.heightM}m)"
          >
            <span
              class="planner-obstacle-halo"
              style="inset: -${(cYPct / hPct) * 100}% -${(cXPct / wPct) * 100}%;"
              aria-hidden="true"
            ></span>
            <span class="planner-item-label">${escapeHtml(obs.label)}</span>
          </div>
        `;
      })
      .join('');

    const panelHtml = state.panels
      .map((p) => {
        const spec = catalogMap.get(p.catalogId) || SAMPLE_PANEL_CATALOG[0];
        const isSel = state.selectedItem?.kind === 'panel' && state.selectedItem.id === p.id;
        const xPct = (p.xM / widthM) * 100;
        const yPct = (p.yM / lengthM) * 100;
        const wPct = (p.widthM / widthM) * 100;
        const hPct = (p.heightM / lengthM) * 100;

        return `
          <div
            class="planner-roof-panel ${isSel ? 'is-selected' : ''}"
            data-item-kind="panel"
            data-item-id="${escapeHtml(p.id)}"
            style="left:${xPct}%; top:${yPct}%; width:${wPct}%; height:${hPct}%;"
            role="button"
            tabindex="0"
            aria-label="${escapeHtml(spec.model)} solar panel at ${p.xM}m, ${p.yM}m"
          >
            <span class="planner-panel-grid-lines" aria-hidden="true"></span>
            <span class="planner-panel-badge">${spec.wattage}W</span>
          </div>
        `;
      })
      .join('');

    itemsLayerEl.innerHTML = `${obstacleHtml}${panelHtml}`;
  };

  const renderInspectorAndMetrics = () => {
    const activeSpec = getActiveSpec();
    if (paletteActiveModel) {
      paletteActiveModel.textContent = `${activeSpec.model} (${activeSpec.wattage}W)`;
    }

    catalogBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.getAttribute('data-select-catalog') === state.selectedCatalogId);
    });
    orientBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-default-orient') === state.defaultOrientation);
    });

    if (roofWidthInput) roofWidthInput.value = String(state.roof.widthM);
    if (roofLengthInput) roofLengthInput.value = String(state.roof.lengthM);
    if (roofTypeSelect) roofTypeSelect.value = state.roof.roofTypeId;
    if (roofSetbackInput) roofSetbackInput.value = String(state.roof.setbackM);
    if (panelSpacingInput) panelSpacingInput.value = String(state.roof.panelSpacingM);

    const roofInfo = ROOF_TYPES.find((r) => r.id === state.roof.roofTypeId) || ROOF_TYPES[0];
    if (roofTypeNote) {
      roofTypeNote.innerHTML = `<strong>${escapeHtml(roofInfo.label)}:</strong> ${escapeHtml(roofInfo.structuralNote)}`;
    }

    const metrics = calculatePlannerMetrics({
      panels: state.panels,
      obstacles: state.obstacles,
      roof: state.roof,
    });
    const compatibility = evaluateScrCompatibility({
      panels: state.panels,
      roof: state.roof,
      metrics,
    });
    const estimate = calculateProjectCostEstimate({
      panels: state.panels,
      roof: state.roof,
      metrics,
      selectedServiceIds: state.selectedServiceIds,
      pricingConfig,
    });

    // Update KPI Strip
    if (kpiPanelCount) kpiPanelCount.textContent = String(metrics.panelCount);
    if (kpiCapacity) {
      kpiCapacity.innerHTML = `${metrics.totalCapacityKw.toLocaleString('en-IN')} kW <small>(${metrics.totalCapacityW.toLocaleString('en-IN')} W)</small>`;
    }
    if (kpiArea) {
      kpiArea.textContent = `${metrics.totalPanelAreaM2} m² / ${metrics.occupiedAreaM2} m²`;
    }
    if (kpiRemaining) {
      kpiRemaining.textContent = `${metrics.remainingUsableAreaM2} m²`;
    }
    if (kpiEstimate) {
      kpiEstimate.textContent =
        estimate.totalMinInr !== null
          ? `₹${estimate.totalMinInr.toLocaleString('en-IN')} – ₹${estimate.totalMaxInr.toLocaleString('en-IN')}`
          : 'Enquiry-based';
    }
    if (footerAreaEl) {
      footerAreaEl.textContent = `${metrics.totalPanelAreaM2} m² (${metrics.totalCapacityKw} kW)`;
    }
    if (footerTotalEl) {
      footerTotalEl.textContent = estimate.totalSummaryText;
    }

    // Undo / Redo / Selection Toolbars
    if (undoBtn) undoBtn.disabled = !history.canUndo();
    if (redoBtn) redoBtn.disabled = !history.canRedo();

    const hasSel = Boolean(state.selectedItem);
    const isPanelSel = state.selectedItem?.kind === 'panel';
    if (rotateBtn) rotateBtn.disabled = !isPanelSel;
    if (duplicateBtn) duplicateBtn.disabled = !isPanelSel;
    if (deleteBtn) deleteBtn.disabled = !hasSel;

    // Selection Inspector (Step 3)
    if (selectionInspectorBody) {
      if (state.selectedItem?.kind === 'panel') {
        const panel = state.panels.find((p) => p.id === state.selectedItem.id);
        if (panel) {
          const pSpec = SAMPLE_PANEL_CATALOG.find((c) => c.id === panel.catalogId) || activeSpec;
          selectionInspectorBody.innerHTML = `
            <div class="planner-sel-summary">
              <strong>${escapeHtml(pSpec.model)} (${pSpec.wattage}W)</strong>
              <span>Position: X ${panel.xM}m, Y ${panel.yM}m · ${panel.widthM}m × ${panel.heightM}m (${escapeHtml(panel.orientation)})</span>
              <label class="planner-inline-select">
                <span>Model:</span>
                <select id="selected-panel-model-select">
                  ${SAMPLE_PANEL_CATALOG.map(
                    (c) =>
                      `<option value="${escapeHtml(c.id)}" ${c.id === panel.catalogId ? 'selected' : ''}>${escapeHtml(c.model)} (${c.wattage}W)</option>`
                  ).join('')}
                </select>
              </label>
            </div>
          `;
          document
            .getElementById('selected-panel-model-select')
            ?.addEventListener('change', (e) => swapSelectedPanelModel(e.target.value), { signal });
        } else {
          selectionInspectorBody.innerHTML = `<span class="text-muted">Tap or click a panel on the roof to inspect or move it.</span>`;
        }
      } else if (state.selectedItem?.kind === 'obstacle') {
        const obs = state.obstacles.find((o) => o.id === state.selectedItem.id);
        if (obs) {
          selectionInspectorBody.innerHTML = `
            <div class="planner-sel-summary">
              <strong>Obstacle: ${escapeHtml(obs.label)}</strong>
              <span>Footprint: ${obs.widthM}m × ${obs.heightM}m · Clearance: ${obs.clearanceM}m</span>
              <span>Position: X ${obs.xM}m, Y ${obs.yM}m</span>
            </div>
          `;
        }
      } else {
        selectionInspectorBody.innerHTML = `<span class="text-muted">Tap or click any panel or obstacle on the roof to edit.</span>`;
      }
    }

    // Active Obstacles List (Step 4)
    if (obstacleListEl) {
      if (state.obstacles.length === 0) {
        obstacleListEl.innerHTML = `<span class="text-muted">No obstacles added yet.</span>`;
      } else {
        obstacleListEl.innerHTML = state.obstacles
          .map(
            (obs) => `
            <div class="planner-obs-row">
              <div>
                <strong>${escapeHtml(obs.label)}</strong>
                <span>${obs.widthM}m × ${obs.heightM}m (clearance ${obs.clearanceM}m)</span>
              </div>
              <button type="button" class="viewer-ctrl-btn" data-remove-obstacle="${escapeHtml(obs.id)}">Remove</button>
            </div>`
          )
          .join('');
        obstacleListEl.querySelectorAll('[data-remove-obstacle]').forEach((btn) => {
          btn.addEventListener(
            'click',
            () => removeItem('obstacle', btn.getAttribute('data-remove-obstacle')),
            { signal }
          );
        });
      }
    }

    // Detailed Capacity & Compatibility (Step 5)
    if (detailedMetricsEl) {
      detailedMetricsEl.innerHTML = `
        <div><dt>Selected Spec</dt><dd>${escapeHtml(activeSpec.manufacturer)} — ${escapeHtml(activeSpec.model)} (${activeSpec.wattage}W)</dd></div>
        <div><dt>Total Panels</dt><dd>${metrics.panelCount} module(s) across ${metrics.rowCount} row(s)</dd></div>
        <div><dt>Total Capacity</dt><dd>${metrics.totalCapacityW.toLocaleString('en-IN')} W (${metrics.totalCapacityKw} kW)</dd></div>
        <div><dt>Total Panel Area</dt><dd>${metrics.totalPanelAreaM2} m²</dd></div>
        <div><dt>Occupied Roof Area</dt><dd>${metrics.occupiedAreaM2} m² (incl. obstacles &amp; clearances)</dd></div>
        <div><dt>Remaining Usable Area</dt><dd>${metrics.remainingUsableAreaM2} m² of ${metrics.usableAreaM2} m² (${metrics.utilizationPct}% fill)</dd></div>
      `;
    }

    if (scrCompatEl) {
      scrCompatEl.innerHTML = `
        <div class="planner-compat-head">
          <span class="tech-label">SCR Alpha A1 Compatibility</span>
          ${renderStatusLabel(compatibility.statusKey, compatibility.badge)}
        </div>
        <p>${escapeHtml(compatibility.summary)}</p>
        <span class="tech-label">${escapeHtml(compatibility.recommendedUnitsNote)}</span>
      `;
    }

    // Cost Breakdown (Step 6)
    if (costBreakdownEl) {
      costBreakdownEl.innerHTML = estimate.categories
        .map(
          (cat) => `
          <div class="planner-cost-item">
            <div class="planner-cost-row">
              <strong>${escapeHtml(cat.title)}</strong>
              <span class="tabular-nums">${escapeHtml(cat.displayValue)}</span>
            </div>
            <small>${escapeHtml(cat.note)}</small>
          </div>`
        )
        .join('');
    }

    if (costAssumptionsEl) {
      costAssumptionsEl.innerHTML = estimate.assumptions
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('');
    }
  };

  const renderAll = () => {
    syncStepUI();
    renderCanvasItems();
    renderInspectorAndMetrics();
  };

  // ── Core Mutators ───────────────────────────────────────────────────────────

  const addPanelToNextSlot = () => {
    const spec = getActiveSpec();
    const slot = findNextAvailableSlot(
      spec,
      state.defaultOrientation,
      state.panels,
      state.obstacles,
      state.roof
    );
    if (!slot) {
      setFeedback('No space available — increase roof size, rotate, or clear obstacles', 'error');
      return;
    }
    const newId = `panel-${state.nextSeq}`;
    commitMutation(() => {
      state.panels.push({
        id: newId,
        catalogId: spec.id,
        orientation: state.defaultOrientation,
        ...slot,
      });
      state.nextSeq += 1;
      state.selectedItem = { kind: 'panel', id: newId };
    }, `Placed ${spec.model} at (${slot.xM}m, ${slot.yM}m)`);
  };

  const autoFillLayout = () => {
    const spec = getActiveSpec();
    const generated = generateAutoLayout({
      panelSpec: spec,
      orientation: state.defaultOrientation,
      roof: state.roof,
      obstacles: state.obstacles,
      existingCount: 0,
      idPrefix: `panel-${state.nextSeq}`,
    });
    if (generated.length === 0) {
      setFeedback('Unable to fit modules with current roof dimensions and obstacles', 'error');
      return;
    }
    commitMutation(() => {
      state.panels = generated;
      state.nextSeq += generated.length + 1;
      state.selectedItem = { kind: 'panel', id: generated[0].id };
    }, `Auto-arranged ${generated.length} panel(s) cleanly`);
  };

  const rotateSelectedPanel = () => {
    if (state.selectedItem?.kind !== 'panel') return;
    const panel = state.panels.find((p) => p.id === state.selectedItem.id);
    if (!panel) return;
    const spec = SAMPLE_PANEL_CATALOG.find((c) => c.id === panel.catalogId) || getActiveSpec();
    const nextOrient = panel.orientation === 'portrait' ? 'landscape' : 'portrait';
    const { widthM, heightM } = getOrientedDimensions(spec, nextOrient);
    const candidate = clampToRoofBounds({ ...panel, orientation: nextOrient, widthM, heightM }, state.roof);

    const check = canPlacePanel(candidate, state.panels, state.obstacles, state.roof, panel.id);
    if (!check.valid) {
      setFeedback(`Cannot rotate: ${check.reason}`, 'error');
      return;
    }

    commitMutation(() => {
      state.panels = state.panels.map((p) => (p.id === panel.id ? candidate : p));
    }, `Rotated panel to ${nextOrient}`);
  };

  const duplicateSelectedPanel = () => {
    if (state.selectedItem?.kind !== 'panel') return;
    const source = state.panels.find((p) => p.id === state.selectedItem.id);
    if (!source) return;
    const spec = SAMPLE_PANEL_CATALOG.find((c) => c.id === source.catalogId) || getActiveSpec();
    const slot = findNextAvailableSlot(
      spec,
      source.orientation,
      state.panels,
      state.obstacles,
      state.roof
    );
    if (!slot) {
      setFeedback('No remaining space to duplicate panel', 'error');
      return;
    }
    const newId = `panel-${state.nextSeq}`;
    commitMutation(() => {
      state.panels.push({
        id: newId,
        catalogId: source.catalogId,
        orientation: source.orientation,
        ...slot,
      });
      state.nextSeq += 1;
      state.selectedItem = { kind: 'panel', id: newId };
    }, `Duplicated panel to (${slot.xM}m, ${slot.yM}m)`);
  };

  const swapSelectedPanelModel = (catalogId) => {
    if (state.selectedItem?.kind !== 'panel') return;
    const panel = state.panels.find((p) => p.id === state.selectedItem.id);
    const spec = SAMPLE_PANEL_CATALOG.find((c) => c.id === catalogId);
    if (!panel || !spec) return;

    const { widthM, heightM } = getOrientedDimensions(spec, panel.orientation);
    const candidate = clampToRoofBounds({ ...panel, catalogId: spec.id, widthM, heightM }, state.roof);
    const check = canPlacePanel(candidate, state.panels, state.obstacles, state.roof, panel.id);
    if (!check.valid) {
      setFeedback(`Cannot switch model here: ${check.reason}`, 'error');
      renderInspectorAndMetrics();
      return;
    }
    commitMutation(() => {
      state.panels = state.panels.map((p) => (p.id === panel.id ? candidate : p));
    }, `Updated selected panel to ${spec.model}`);
  };

  const removeItem = (kind, id) => {
    if (!kind || !id) return;
    commitMutation(() => {
      if (kind === 'panel') {
        state.panels = state.panels.filter((p) => p.id !== id);
        state.selectedItem = state.panels[0] ? { kind: 'panel', id: state.panels[0].id } : null;
      } else if (kind === 'obstacle') {
        state.obstacles = state.obstacles.filter((o) => o.id !== id);
        state.selectedItem = state.panels[0] ? { kind: 'panel', id: state.panels[0].id } : null;
      }
    }, `Removed ${kind}`);
  };

  const addObstacle = (presetId) => {
    const preset = OBSTACLE_PRESETS.find((o) => o.id === presetId);
    if (!preset) return;

    let placed = null;
    for (let y = 0.3; y <= state.roof.lengthM - preset.heightM; y = round2(y + 0.4)) {
      for (let x = 0.3; x <= state.roof.widthM - preset.widthM; x = round2(x + 0.4)) {
        const candidate = {
          id: `obs-${state.nextObsSeq}`,
          presetId: preset.id,
          label: preset.label,
          xM: x,
          yM: y,
          widthM: preset.widthM,
          heightM: preset.heightM,
          clearanceM: preset.clearanceM,
          color: preset.color,
        };
        if (canPlaceObstacle(candidate, state.panels, state.obstacles, state.roof).valid) {
          placed = candidate;
          break;
        }
      }
      if (placed) break;
    }

    if (!placed) {
      setFeedback(`No obstacle-free area found for ${preset.label} (clear panels first)`, 'error');
      return;
    }

    commitMutation(() => {
      state.obstacles.push(placed);
      state.nextObsSeq += 1;
      state.selectedItem = { kind: 'obstacle', id: placed.id };
    }, `Added ${preset.label} (${preset.clearanceM}m clearance)`);
  };

  const nudgeSelected = (dxM, dyM) => {
    if (!state.selectedItem) return;
    if (state.selectedItem.kind === 'panel') {
      const panel = state.panels.find((p) => p.id === state.selectedItem.id);
      if (!panel) return;
      const candidate = clampToRoofBounds(
        { ...panel, xM: round2(panel.xM + dxM), yM: round2(panel.yM + dyM) },
        state.roof
      );
      const check = canPlacePanel(candidate, state.panels, state.obstacles, state.roof, panel.id);
      if (!check.valid) {
        setFeedback(check.reason, 'error');
        return;
      }
      commitMutation(() => {
        state.panels = state.panels.map((p) => (p.id === panel.id ? candidate : p));
      }, `Moved panel to (${candidate.xM}m, ${candidate.yM}m)`);
    } else if (state.selectedItem.kind === 'obstacle') {
      const obs = state.obstacles.find((o) => o.id === state.selectedItem.id);
      if (!obs) return;
      const candidate = {
        ...obs,
        xM: round2(Math.min(Math.max(0, obs.xM + dxM), state.roof.widthM - obs.widthM)),
        yM: round2(Math.min(Math.max(0, obs.yM + dyM), state.roof.lengthM - obs.heightM)),
      };
      const check = canPlaceObstacle(candidate, state.panels, state.obstacles, state.roof, obs.id);
      if (!check.valid) {
        setFeedback(check.reason, 'error');
        return;
      }
      commitMutation(() => {
        state.obstacles = state.obstacles.map((o) => (o.id === obs.id ? candidate : o));
      }, `Moved ${obs.label} to (${candidate.xM}m, ${candidate.yM}m)`);
    }
  };

  // ── Pointer Drag-and-Drop (Canvas Items + Palette Drop) ─────────────────────

  let dragSession = null;

  const clientToRoofMeters = (clientX, clientY) => {
    const rect = roofSurface.getBoundingClientRect();
    const xRatio = (clientX - rect.left) / Math.max(rect.width, 1);
    const yRatio = (clientY - rect.top) / Math.max(rect.height, 1);
    return {
      inBounds: xRatio >= 0 && xRatio <= 1 && yRatio >= 0 && yRatio <= 1,
      xM: round2(xRatio * state.roof.widthM),
      yM: round2(yRatio * state.roof.lengthM),
      rect,
    };
  };

  itemsLayerEl?.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target.closest('[data-item-id]');
      if (!target) return;
      if (state.viewMode === 'iso') {
        setFeedback('Switch to 2D view to drag items smoothly', 'neutral');
        return;
      }
      e.preventDefault();
      const kind = target.getAttribute('data-item-kind');
      const id = target.getAttribute('data-item-id');
      state.selectedItem = { kind, id };
      renderAll();

      const item =
        kind === 'panel'
          ? state.panels.find((p) => p.id === id)
          : state.obstacles.find((o) => o.id === id);
      if (!item) return;

      const pt = clientToRoofMeters(e.clientX, e.clientY);
      const activeEl = itemsLayerEl.querySelector(`[data-item-id="${id}"]`);
      activeEl?.classList.add('is-dragging');
      activeEl?.setPointerCapture?.(e.pointerId);

      dragSession = {
        mode: 'move',
        kind,
        id,
        originX: item.xM,
        originY: item.yM,
        offsetX: pt.xM - item.xM,
        offsetY: pt.yM - item.yM,
        lastValidX: item.xM,
        lastValidY: item.yM,
        validAtCurrent: true,
      };
    },
    { signal }
  );

  // Palette drag-to-roof placement (Desktop + Touch)
  let paletteGhost = null;
  dragPaletteEl?.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const spec = getActiveSpec();
      const { widthM, heightM } = getOrientedDimensions(spec, state.defaultOrientation);
      dragSession = {
        mode: 'palette',
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        spec,
        widthM,
        heightM,
      };
    },
    { signal }
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragSession) return;

      if (dragSession.mode === 'palette') {
        const dist = Math.hypot(e.clientX - dragSession.startX, e.clientY - dragSession.startY);
        if (!dragSession.moved && dist < 8) return;
        dragSession.moved = true;

        if (!paletteGhost) {
          paletteGhost = document.createElement('div');
          paletteGhost.className = 'planner-drag-ghost';
          paletteGhost.textContent = `${dragSession.spec.wattage}W`;
          document.body.appendChild(paletteGhost);
        }
        paletteGhost.style.transform = `translate3d(${e.clientX - 28}px, ${e.clientY - 38}px, 0)`;

        const pt = clientToRoofMeters(e.clientX, e.clientY);
        if (pt.inBounds) {
          const candidate = clampToRoofBounds(
            {
              xM: Math.round((pt.xM - dragSession.widthM / 2) * 10) / 10,
              yM: Math.round((pt.yM - dragSession.heightM / 2) * 10) / 10,
              widthM: dragSession.widthM,
              heightM: dragSession.heightM,
            },
            state.roof
          );
          const check = canPlacePanel(candidate, state.panels, state.obstacles, state.roof);
          paletteGhost.classList.toggle('is-invalid', !check.valid);
        }
        return;
      }

      // Moving existing panel or obstacle
      const pt = clientToRoofMeters(e.clientX, e.clientY);
      const rawX = Math.round((pt.xM - dragSession.offsetX) * 20) / 20;
      const rawY = Math.round((pt.yM - dragSession.offsetY) * 20) / 20;

      const el = itemsLayerEl?.querySelector(`[data-item-id="${dragSession.id}"]`);
      if (!el) return;

      if (dragSession.kind === 'panel') {
        const panel = state.panels.find((p) => p.id === dragSession.id);
        if (!panel) return;
        const candidate = clampToRoofBounds({ ...panel, xM: rawX, yM: rawY }, state.roof);
        const check = canPlacePanel(candidate, state.panels, state.obstacles, state.roof, panel.id);
        dragSession.validAtCurrent = check.valid;
        if (check.valid) {
          dragSession.lastValidX = candidate.xM;
          dragSession.lastValidY = candidate.yM;
        }
        el.style.left = `${(candidate.xM / state.roof.widthM) * 100}%`;
        el.style.top = `${(candidate.yM / state.roof.lengthM) * 100}%`;
        el.classList.toggle('is-collision', !check.valid);
      } else if (dragSession.kind === 'obstacle') {
        const obs = state.obstacles.find((o) => o.id === dragSession.id);
        if (!obs) return;
        const clampedX = round2(Math.min(Math.max(0, rawX), state.roof.widthM - obs.widthM));
        const clampedY = round2(Math.min(Math.max(0, rawY), state.roof.lengthM - obs.heightM));
        const candidate = { ...obs, xM: clampedX, yM: clampedY };
        const check = canPlaceObstacle(candidate, state.panels, state.obstacles, state.roof, obs.id);
        dragSession.validAtCurrent = check.valid;
        if (check.valid) {
          dragSession.lastValidX = clampedX;
          dragSession.lastValidY = clampedY;
        }
        el.style.left = `${(clampedX / state.roof.widthM) * 100}%`;
        el.style.top = `${(clampedY / state.roof.lengthM) * 100}%`;
        el.classList.toggle('is-collision', !check.valid);
      }
    },
    { signal }
  );

  window.addEventListener(
    'pointerup',
    (e) => {
      if (!dragSession) return;
      const session = dragSession;
      dragSession = null;

      if (paletteGhost) {
        paletteGhost.remove();
        paletteGhost = null;
      }

      if (session.mode === 'palette') {
        if (!session.moved) {
          addPanelToNextSlot();
          return;
        }
        const pt = clientToRoofMeters(e.clientX, e.clientY);
        if (!pt.inBounds) {
          setFeedback('Drop inside the rooftop boundary to place module', 'neutral');
          return;
        }
        const candidate = clampToRoofBounds(
          {
            xM: Math.round((pt.xM - session.widthM / 2) * 10) / 10,
            yM: Math.round((pt.yM - session.heightM / 2) * 10) / 10,
            widthM: session.widthM,
            heightM: session.heightM,
          },
          state.roof
        );
        const check = canPlacePanel(candidate, state.panels, state.obstacles, state.roof);
        if (!check.valid) {
          setFeedback(`Drop blocked: ${check.reason}`, 'error');
          return;
        }
        const newId = `panel-${state.nextSeq}`;
        commitMutation(() => {
          state.panels.push({
            id: newId,
            catalogId: session.spec.id,
            orientation: state.defaultOrientation,
            ...candidate,
          });
          state.nextSeq += 1;
          state.selectedItem = { kind: 'panel', id: newId };
        }, `Placed ${session.spec.model} at (${candidate.xM}m, ${candidate.yM}m)`);
        return;
      }

      // Finalize move
      const movedChanged =
        session.lastValidX !== session.originX || session.lastValidY !== session.originY;
      if (movedChanged) {
        commitMutation(() => {
          if (session.kind === 'panel') {
            state.panels = state.panels.map((p) =>
              p.id === session.id ? { ...p, xM: session.lastValidX, yM: session.lastValidY } : p
            );
          } else {
            state.obstacles = state.obstacles.map((o) =>
              o.id === session.id ? { ...o, xM: session.lastValidX, yM: session.lastValidY } : o
            );
          }
        }, session.validAtCurrent ? 'Position updated' : 'Snapped to nearest valid clearance');
      } else {
        renderCanvasItems();
        if (!session.validAtCurrent) {
          setFeedback('Overlap prevented — restored previous position', 'error');
        }
      }
    },
    { signal }
  );

  // ── Keyboard & Stepper & Control Bindings ───────────────────────────────────

  dragPaletteEl?.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        addPanelToNextSlot();
      }
    },
    { signal }
  );

  roofSurface?.addEventListener(
    'keydown',
    (e) => {
      if (!state.selectedItem) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeSelected(-0.25, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeSelected(0.25, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeSelected(0, -0.25);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeSelected(0, 0.25);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeItem(state.selectedItem.kind, state.selectedItem.id);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rotateSelectedPanel();
      }
    },
    { signal }
  );

  stepBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        state.step = Number(btn.getAttribute('data-planner-step')) || 1;
        syncStepUI();
      },
      { signal }
    );
  });

  prevStepBtn?.addEventListener(
    'click',
    () => {
      if (state.step > 1) {
        state.step -= 1;
        syncStepUI();
      }
    },
    { signal }
  );

  nextStepBtn?.addEventListener(
    'click',
    () => {
      if (state.step < PLANNER_STEPS.length) {
        state.step += 1;
        syncStepUI();
      }
    },
    { signal }
  );

  // Step 1 Roof Inputs
  const updateRoofConfig = () => {
    const widthM = Math.min(35, Math.max(4, Number(roofWidthInput?.value) || 10));
    const lengthM = Math.min(30, Math.max(4, Number(roofLengthInput?.value) || 8));
    const setbackM = Math.min(2, Math.max(0, Number(roofSetbackInput?.value) || 0));
    const panelSpacingM = Math.min(0.6, Math.max(0, Number(panelSpacingInput?.value) || 0));
    const roofTypeId = roofTypeSelect?.value || ROOF_TYPES[0].id;

    commitMutation(() => {
      state.roof = { widthM, lengthM, roofTypeId, setbackM, panelSpacingM };
      const validPanels = [];
      state.panels.forEach((p) => {
        const clamped = clampToRoofBounds(p, state.roof);
        if (canPlacePanel(clamped, validPanels, state.obstacles, state.roof).valid) {
          validPanels.push(clamped);
        }
      });
      state.panels = validPanels;
      state.obstacles = state.obstacles.filter(
        (o) => o.xM + o.widthM <= widthM && o.yM + o.heightM <= lengthM
      );
    }, 'Updated rooftop configuration');
  };

  [roofWidthInput, roofLengthInput, roofSetbackInput, panelSpacingInput, roofTypeSelect].forEach(
    (el) => el?.addEventListener('change', updateRoofConfig, { signal })
  );

  // Step 2 Catalogue & Orientation
  catalogBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        state.selectedCatalogId = btn.getAttribute('data-select-catalog') || SAMPLE_PANEL_CATALOG[0].id;
        renderInspectorAndMetrics();
        setFeedback(`Selected ${getActiveSpec().model} for next placement`, 'ok');
      },
      { signal }
    );
  });

  orientBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        state.defaultOrientation = btn.getAttribute('data-default-orient') || 'portrait';
        renderInspectorAndMetrics();
      },
      { signal }
    );
  });

  // Step 3 & Toolbar Actions
  document.getElementById('planner-add-panel-btn')?.addEventListener('click', addPanelToNextSlot, { signal });
  document.getElementById('planner-autofill-btn')?.addEventListener('click', autoFillLayout, { signal });
  rotateBtn?.addEventListener('click', rotateSelectedPanel, { signal });
  duplicateBtn?.addEventListener('click', duplicateSelectedPanel, { signal });
  deleteBtn?.addEventListener(
    'click',
    () => removeItem(state.selectedItem?.kind, state.selectedItem?.id),
    { signal }
  );

  undoBtn?.addEventListener(
    'click',
    () => {
      const prev = history.undo(getSnapshot());
      if (!prev) return;
      applySnapshot(prev);
      renderAll();
      setFeedback('Undid last change', 'neutral');
    },
    { signal }
  );

  redoBtn?.addEventListener(
    'click',
    () => {
      const next = history.redo(getSnapshot());
      if (!next) return;
      applySnapshot(next);
      renderAll();
      setFeedback('Redid change', 'neutral');
    },
    { signal }
  );

  viewToggleBtn?.addEventListener(
    'click',
    () => {
      state.viewMode = state.viewMode === '2d' ? 'iso' : '2d';
      renderCanvasItems();
    },
    { signal }
  );

  resetBtn?.addEventListener(
    'click',
    () => {
      commitMutation(() => {
        const fresh = createInitialState();
        state.roof = fresh.roof;
        state.panels = fresh.panels;
        state.obstacles = fresh.obstacles;
        state.selectedItem = fresh.selectedItem;
        state.selectedServiceIds = [];
      }, 'Reset rooftop layout');
    },
    { signal }
  );

  root.querySelectorAll('[data-nudge]').forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const [dx, dy] = (btn.getAttribute('data-nudge') || '0,0').split(',').map(Number);
        nudgeSelected(dx, dy);
      },
      { signal }
    );
  });

  // Step 4 Obstacles
  root.querySelectorAll('[data-add-obstacle]').forEach((btn) => {
    btn.addEventListener(
      'click',
      () => addObstacle(btn.getAttribute('data-add-obstacle')),
      { signal }
    );
  });

  // Step 6 Services
  root.querySelectorAll('[data-service-option]').forEach((checkbox) => {
    checkbox.addEventListener(
      'change',
      () => {
        const checkedIds = Array.from(root.querySelectorAll('[data-service-option]:checked')).map(
          (c) => c.value
        );
        state.selectedServiceIds = checkedIds;
        renderInspectorAndMetrics();
      },
      { signal }
    );
  });

  // Step 7 Save, Export & Enquiry Handoff
  const buildFullExportPayload = () => {
    const metrics = calculatePlannerMetrics({
      panels: state.panels,
      obstacles: state.obstacles,
      roof: state.roof,
    });
    const compatibility = evaluateScrCompatibility({
      panels: state.panels,
      roof: state.roof,
      metrics,
    });
    const estimate = calculateProjectCostEstimate({
      panels: state.panels,
      roof: state.roof,
      metrics,
      selectedServiceIds: state.selectedServiceIds,
      pricingConfig,
    });
    const summaryText = formatDesignSummaryText({ state, metrics, compatibility, estimate });
    return { metrics, compatibility, estimate, summaryText };
  };

  document.getElementById('planner-save-local-btn')?.addEventListener(
    'click',
    () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(getSnapshot()));
        showSaveNotice('Design saved locally in your browser.', 'success');
      } catch {
        showSaveNotice('Local storage is unavailable in this browser session.', 'warning');
      }
    },
    { signal }
  );

  document.getElementById('planner-load-local-btn')?.addEventListener(
    'click',
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          showSaveNotice('No saved rooftop design found in this browser yet.', 'warning');
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.roof || !Array.isArray(parsed.panels)) {
          showSaveNotice('Saved design data could not be validated.', 'error');
          return;
        }
        commitMutation(() => {
          applySnapshot(parsed);
        }, 'Loaded saved design');
        showSaveNotice('Loaded your saved rooftop design.', 'success');
      } catch {
        showSaveNotice('Unable to load saved design.', 'error');
      }
    },
    { signal }
  );

  const downloadFile = (filename, content, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  document.getElementById('planner-export-txt-btn')?.addEventListener(
    'click',
    () => {
      const { summaryText } = buildFullExportPayload();
      downloadFile('sasya-solar-roof-summary.txt', summaryText, 'text/plain;charset=utf-8');
      showSaveNotice('Downloaded solar design summary (.txt).', 'success');
    },
    { signal }
  );

  document.getElementById('planner-export-json-btn')?.addEventListener(
    'click',
    () => {
      const { metrics, compatibility, estimate } = buildFullExportPayload();
      const payload = JSON.stringify(
        { exportedAt: new Date().toISOString(), design: getSnapshot(), metrics, compatibility, estimate },
        null,
        2
      );
      downloadFile('sasya-solar-roof-blueprint.json', payload, 'application/json');
      showSaveNotice('Exported rooftop blueprint (.json).', 'success');
    },
    { signal }
  );

  document.getElementById('planner-copy-summary-btn')?.addEventListener(
    'click',
    async () => {
      const { summaryText } = buildFullExportPayload();
      try {
        await navigator.clipboard.writeText(summaryText);
        showSaveNotice('Design summary copied to clipboard.', 'success');
      } catch {
        showSaveNotice('Clipboard unavailable — please use Download Summary (.txt).', 'warning');
      }
    },
    { signal }
  );

  const triggerAttach = () => {
    const payload = buildFullExportPayload();
    onAttachToEnquiry({
      state: getSnapshot(),
      activeSpec: getActiveSpec(),
      ...payload,
    });
    showSaveNotice('Attached layout, capacity & cost estimate to the enquiry form below.', 'success');
  };

  document.getElementById('planner-attach-enquiry-btn')?.addEventListener('click', triggerAttach, { signal });
  document.getElementById('planner-quick-attach-btn')?.addEventListener('click', triggerAttach, { signal });

  renderAll();

  return () => {
    abortController.abort();
    if (paletteGhost) {
      paletteGhost.remove();
      paletteGhost = null;
    }
  };
}
