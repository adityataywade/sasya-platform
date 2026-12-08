import { ageLabel, formatDate, isFresh, resolveDisplayOperationStatus } from '../utils/format.js';
import { escapeHtml } from '../utils/html.js';

/**
 * Format numeric millimeter value safely without throwing on null/undefined.
 */
function formatMm(val, fallback = '0') {
  return Number.isFinite(Number(val)) ? Number(val).toLocaleString() : fallback;
}

/**
 * Validates telemetry numeric position within calibrated limits.
 * Returns sanitized position data or null if invalid/unavailable.
 */
export function validatePositionTelemetry(telemetry) {
  if (telemetry?.motion && typeof telemetry.motion === 'object') {
    return {
      isValid: telemetry.motion.status === 'calibrated',
      isCalibrated: Boolean(telemetry.motion.isCalibrated),
      positionMm: telemetry.motion.positionMm,
      travelLengthMm: telemetry.motion.travelLengthMm,
      percent: telemetry.motion.percent,
      direction: telemetry.motion.direction,
      reason: telemetry.motion.reason,
    };
  }

  const rawTravel = telemetry?.travelLengthMm;
  const hasConfirmedTravel = Number.isFinite(Number(rawTravel)) && Number(rawTravel) > 0;
  const travelLengthMm = hasConfirmedTravel ? Number(rawTravel) : null;

  if (!telemetry || typeof telemetry !== 'object') {
    return {
      isValid: false,
      isCalibrated: false,
      positionMm: null,
      travelLengthMm: null,
      percent: null,
      direction: null,
      reason: 'No telemetry stream available',
    };
  }

  const rawPos = telemetry.positionMm;

  // If travel length is not confirmed from calibration, mark as uncalibrated
  if (!hasConfirmedTravel) {
    return {
      isValid: false,
      isCalibrated: false,
      positionMm: Number.isFinite(Number(rawPos)) ? Number(rawPos) : null,
      travelLengthMm: null,
      percent: null,
      direction: telemetry.direction || null,
      reason: 'Array travel length uncalibrated · Awaiting hardware commissioning calibration',
    };
  }

  // Check if position is a valid number within calibrated boundaries
  if (rawPos === undefined || rawPos === null) {
    return {
      isValid: false,
      isCalibrated: true,
      positionMm: null,
      travelLengthMm,
      percent: null,
      direction: telemetry.direction || null,
      reason: 'Linear coordinate uncalibrated · Awaiting position encoder telemetry',
    };
  }

  const positionMm = Number(rawPos);
  if (!Number.isFinite(positionMm)) {
    return {
      isValid: false,
      positionMm: null,
      travelLengthMm,
      percent: 0,
      direction: telemetry.direction || null,
      reason: 'Invalid non-numeric position measurement',
    };
  }

  if (positionMm < 0 || positionMm > travelLengthMm) {
    return {
      isValid: false,
      positionMm,
      travelLengthMm,
      percent: Math.min(Math.max((positionMm / travelLengthMm) * 100, 0), 100),
      direction: telemetry.direction || null,
      reason: `Measured coordinate (${positionMm} mm) exceeds travel bounds (0–${travelLengthMm} mm)`,
    };
  }

  const percent = Math.round((positionMm / travelLengthMm) * 100);
  return {
    isValid: true,
    positionMm,
    travelLengthMm,
    percent,
    direction: telemetry.direction || (percent > 0 && percent < 100 ? 'forward' : 'stationary'),
    reason: null,
  };
}

let currentMotionView = 'twin';

/**
 * Renders the realistic Sasya Solar Cleaning Robot Operation Visualisation.
 *
 * @param {object|null} telemetry - Live or latest telemetry packet
 * @param {object|null} robot - Assigned robot record
 * @param {object} [options] - Configuration options
 * @param {string} [options.activeView] - 'twin' (digital twin) or 'proto' (video reference)
 * @returns {string} HTML string
 */
export function renderRobotMotion(telemetry, robot = {}, options = {}) {
  const activeView = options.activeView || currentMotionView || 'twin';
  const isProtoView = activeView === 'proto' || activeView === 'prototype';
  const posData = validatePositionTelemetry(telemetry);
  const fresh = telemetry?.connectivity?.isLive ?? isFresh(telemetry?.timestamp);
  const reportedStatus = telemetry?.operation?.reportedStatus || null;
  const isStale = telemetry?.connectivity?.isStale ?? (!fresh && telemetry?.timestamp !== null && telemetry?.timestamp !== undefined);
  const rawStatus = resolveDisplayOperationStatus(telemetry, robot).toLowerCase();
  const hasReportedActivity = !isStale && Boolean(reportedStatus) && reportedStatus !== 'offline';
  const isOnline = (fresh || hasReportedActivity) && rawStatus !== 'offline';
  const isCleaning = isOnline && (
    rawStatus === 'cleaning' ||
    rawStatus === 'running' ||
    rawStatus === 'moving_forward' ||
    rawStatus === 'moving_backward' ||
    rawStatus === 'moving_reverse' ||
    rawStatus === 'moving'
  );
  const isOffline = telemetry?.connectivity?.status === 'offline' || (!telemetry || rawStatus === 'offline' || (!fresh && !hasReportedActivity && telemetry?.timestamp === null));
  const isEStop = telemetry?.safety?.emergencyStopActive === true || telemetry?.emergencyStopActive === true;
  const isObstacle = telemetry?.safety?.obstacleDetected === true || telemetry?.obstacleDetected === true;

  // Position calculation for SVG carriage (Array travel zone is X: 80 to X: 840, width = 760)
  const travelOriginX = 80;
  const travelRangeX = 760;
  const visualPercent = posData.percent !== null ? posData.percent : 0;
  const carriageX = travelOriginX + (travelRangeX * visualPercent) / 100;

  // Direction formatting
  let directionLabel = 'Stationary';
  let directionIcon = '■';
  if (posData.direction === 'forward' || (isCleaning && posData.direction !== 'reverse')) {
    directionLabel = 'Traversing Forward';
    directionIcon = '►►';
  } else if (posData.direction === 'reverse') {
    directionLabel = 'Returning to Dock';
    directionIcon = '◄◄';
  }

  // Telemetry status description
  let stateTitle = 'Robot activity';
  let stateSubtitle = 'Waiting for an update from the robot.';
  let statusBadgeClass = 'badge-status-idle';
  let statusBadgeLabel = 'Status unavailable';

  if (isEStop) {
    stateTitle = 'Emergency Interlock Engaged';
    stateSubtitle = 'Safety circuit open — machine carriage motion halted';
    statusBadgeClass = 'badge-status-danger';
    statusBadgeLabel = 'E-Stop Tripped';
  } else if (isObstacle) {
    stateTitle = 'Obstruction Detected on Array';
    stateSubtitle = 'Ultrasonic guidance sensor detected surface irregularity';
    statusBadgeClass = 'badge-status-warning';
    statusBadgeLabel = 'Obstacle Alert';
  } else if (isStale) {
    stateTitle = 'Telemetry Feed Delayed';
    stateSubtitle = `Last packet reported ${ageLabel(telemetry?.timestamp)} · Visual position held`;
    statusBadgeClass = 'badge-status-delayed';
    statusBadgeLabel = 'Position Frozen (Stale)';
  } else if (isOffline) {
    stateTitle = 'Robot offline';
    stateSubtitle = 'The robot is not currently sending updates.';
    statusBadgeClass = 'badge-status-offline';
    statusBadgeLabel = 'Offline';
  } else if (isCleaning) {
    stateTitle = rawStatus === 'moving_forward' ? 'Moving forward' : rawStatus === 'moving_reverse' || rawStatus === 'moving_backward' ? 'Moving reverse' : 'Cleaning in progress';
    stateSubtitle = 'The robot is moving across the solar panels.';
    statusBadgeClass = 'badge-status-cleaning';
    statusBadgeLabel = rawStatus === 'moving_forward' ? 'Moving Forward' : rawStatus === 'moving_reverse' || rawStatus === 'moving_backward' ? 'Moving Reverse' : 'Cleaning';
  } else if (rawStatus === 'paused') {
    stateTitle = 'Cleaning paused';
    stateSubtitle = 'The robot has paused its cleaning run.';
    statusBadgeClass = 'badge-status-idle';
    statusBadgeLabel = 'Paused';
  } else if (rawStatus === 'stopped') {
    stateTitle = 'Robot stopped';
    stateSubtitle = 'The robot is stopped.';
    statusBadgeClass = 'badge-status-idle';
    statusBadgeLabel = 'Stopped';
  } else if (rawStatus === 'idle') {
    stateTitle = 'Waiting for scheduled cleaning';
    stateSubtitle = 'The robot is not currently cleaning.';
    statusBadgeClass = 'badge-status-idle';
    statusBadgeLabel = 'Ready';
  } else if (rawStatus === 'completed') {
    stateTitle = 'Cleaning complete';
    stateSubtitle = 'The last cleaning run is complete.';
    statusBadgeClass = 'badge-status-idle';
    statusBadgeLabel = 'Complete';
  }

  // Screen reader description
  const accessibleSummary = `${robot?.name || 'SCR Alpha Mini'} is currently ${statusBadgeLabel}. ${
    posData.isValid
      ? `Measured position is ${formatMm(posData.positionMm)} mm out of ${formatMm(posData.travelLengthMm)} mm (${posData.percent}%).`
      : 'Position coordinate is uncalibrated.'
  } Direction is ${directionLabel}. Telemetry is ${fresh ? 'live' : 'delayed or offline'}.`;

  return `
    <section class="card robot-visualisation-card" aria-labelledby="robot-vis-heading">
      
      <!-- Vis Header & View Switcher -->
      <div class="vis-header-container">
        <div class="vis-title-group">
          <div class="vis-eyebrow-row">
            <span class="eyebrow">Robot activity</span>
            <span class="vis-beacon-indicator ${isCleaning ? 'beacon-pulse-emerald' : isEStop || isObstacle ? 'beacon-pulse-alert' : isStale ? 'beacon-stale' : 'beacon-idle'}" aria-hidden="true"></span>
          </div>
          <h2 id="robot-vis-heading" class="vis-main-heading">${escapeHtml(stateTitle)}</h2>
          <p class="vis-sub-heading">${escapeHtml(stateSubtitle)}</p>
        </div>

        <div class="vis-controls-group">
          <div class="vis-view-tabs" role="tablist" aria-label="Visualisation display mode">
            <button
              type="button"
              class="vis-tab-button ${activeView === 'twin' ? 'is-active' : ''}"
              role="tab"
              aria-selected="${activeView === 'twin'}"
              data-vis-tab="twin"
              id="tab-vis-twin"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
              Robot view
            </button>
            <button
              type="button"
              class="vis-tab-button ${activeView === 'proto' ? 'is-active' : ''}"
              role="tab"
              aria-selected="${activeView === 'proto'}"
              data-vis-tab="proto"
              id="tab-vis-proto"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
              Physical Prototype
            </button>
          </div>

          <div class="vis-live-status-pill ${statusBadgeClass}">
            <span class="status-dot" aria-hidden="true"></span>
            <span>${escapeHtml(statusBadgeLabel)}</span>
          </div>
        </div>
      </div>

      <!-- Accessible screen reader live update -->
      <div class="sr-only" aria-live="polite">${escapeHtml(accessibleSummary)}</div>

      <!-- VIEW A: OPERATIONAL DIGITAL TWIN (SVG) -->
      <div class="vis-view-panel ${activeView === 'twin' ? 'is-visible' : 'is-hidden'}" id="vis-panel-twin" role="tabpanel" aria-labelledby="tab-vis-twin">
        
        ${
          isStale
            ? `
          <div class="vis-frozen-banner" role="status">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>Telemetry signal delayed (${escapeHtml(ageLabel(telemetry?.timestamp))}). Robot visual position is held at last confirmed measurement.</span>
          </div>
        `
            : ''
        }

        <div class="vis-scene-wrapper ${isCleaning ? 'is-operating' : ''} ${isStale || isOffline ? 'is-frozen' : ''}">
          <svg
            class="vis-svg-viewport"
            viewBox="0 0 1000 360"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Solar array and robot cleaning position diagram"
          >
            <defs>
              <!-- Solar Silicon Cell Pattern / Gradient -->
              <linearGradient id="solarCellGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#122432"/>
                <stop offset="50%" stop-color="#0d1b26"/>
                <stop offset="100%" stop-color="#09141c"/>
              </linearGradient>

              <!-- Cleaned Glass Specular Sheen (Behind Robot) -->
              <linearGradient id="cleanGlassSheen" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="rgba(34, 197, 94, 0.14)"/>
                <stop offset="40%" stop-color="rgba(255, 255, 255, 0.12)"/>
                <stop offset="100%" stop-color="rgba(34, 197, 94, 0.05)"/>
              </linearGradient>

              <!-- Uncleaned Array Surface Texture -->
              <linearGradient id="uncleanedHaze" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="rgba(200, 180, 140, 0.09)"/>
                <stop offset="100%" stop-color="rgba(160, 140, 110, 0.12)"/>
              </linearGradient>

              <!-- Extruded Aluminum Rail Gradients -->
              <linearGradient id="aluminumRailGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#8ba19b"/>
                <stop offset="35%" stop-color="#4d625d"/>
                <stop offset="70%" stop-color="#2d3d39"/>
                <stop offset="100%" stop-color="#556c66"/>
              </linearGradient>

              <!-- Robot Aluminum Chassis Gradient -->
              <linearGradient id="chassisBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#d6e2df"/>
                <stop offset="25%" stop-color="#b0c4bf"/>
                <stop offset="70%" stop-color="#738984"/>
                <stop offset="100%" stop-color="#9cb0ab"/>
              </linearGradient>

              <!-- Onboard Auxiliary PV Panel Gradient -->
              <linearGradient id="onboardPvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#1e3b52"/>
                <stop offset="100%" stop-color="#0a1924"/>
              </linearGradient>

              <!-- Spiral Brush Pattern -->
              <pattern id="brushSpiralPattern" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M0 16 L16 0 M0 0 L16 16" stroke="#1f2937" stroke-width="2.5" opacity="0.65"/>
              </pattern>

              <!-- Soft Drop Shadow -->
              <filter id="chassisShadow" x="-10%" y="-10%" width="130%" height="130%">
                <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="rgba(0,0,0,0.55)"/>
              </filter>
            </defs>

            <!-- 1. Array Background Field -->
            <rect x="0" y="0" width="1000" height="360" fill="#0c1614" rx="8"/>

            <!-- Mounting Purlin Framework (Under array) -->
            <rect x="40" y="50" width="920" height="12" fill="#1e2c29"/>
            <rect x="40" y="298" width="920" height="12" fill="#1e2c29"/>

            <!-- 2. Solar PV Modules String (6 Modules spanning X: 80 to X: 920) -->
            <!-- Module 1 -->
            <g class="pv-module" transform="translate(80, 60)">
              <rect width="134" height="240" fill="url(#solarCellGrad)" stroke="#2b3e39" stroke-width="2" rx="2"/>
              <!-- Solar Wafer Grid Lines -->
              <line x1="44" y1="0" x2="44" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="88" y1="0" x2="88" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="0" y1="60" x2="134" y2="60" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="120" x2="134" y2="120" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="180" x2="134" y2="180" stroke="#182c38" stroke-width="0.8"/>
              <text x="67" y="230" fill="#425c55" font-size="9" font-family="monospace" text-anchor="middle">PV-MOD-01</text>
            </g>

            <!-- Module 2 -->
            <g class="pv-module" transform="translate(220, 60)">
              <rect width="134" height="240" fill="url(#solarCellGrad)" stroke="#2b3e39" stroke-width="2" rx="2"/>
              <line x1="44" y1="0" x2="44" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="88" y1="0" x2="88" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="0" y1="60" x2="134" y2="60" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="120" x2="134" y2="120" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="180" x2="134" y2="180" stroke="#182c38" stroke-width="0.8"/>
              <text x="67" y="230" fill="#425c55" font-size="9" font-family="monospace" text-anchor="middle">PV-MOD-02</text>
            </g>

            <!-- Module 3 -->
            <g class="pv-module" transform="translate(360, 60)">
              <rect width="134" height="240" fill="url(#solarCellGrad)" stroke="#2b3e39" stroke-width="2" rx="2"/>
              <line x1="44" y1="0" x2="44" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="88" y1="0" x2="88" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="0" y1="60" x2="134" y2="60" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="120" x2="134" y2="120" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="180" x2="134" y2="180" stroke="#182c38" stroke-width="0.8"/>
              <text x="67" y="230" fill="#425c55" font-size="9" font-family="monospace" text-anchor="middle">PV-MOD-03</text>
            </g>

            <!-- Module 4 -->
            <g class="pv-module" transform="translate(500, 60)">
              <rect width="134" height="240" fill="url(#solarCellGrad)" stroke="#2b3e39" stroke-width="2" rx="2"/>
              <line x1="44" y1="0" x2="44" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="88" y1="0" x2="88" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="0" y1="60" x2="134" y2="60" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="120" x2="134" y2="120" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="180" x2="134" y2="180" stroke="#182c38" stroke-width="0.8"/>
              <text x="67" y="230" fill="#425c55" font-size="9" font-family="monospace" text-anchor="middle">PV-MOD-04</text>
            </g>

            <!-- Module 5 -->
            <g class="pv-module" transform="translate(640, 60)">
              <rect width="134" height="240" fill="url(#solarCellGrad)" stroke="#2b3e39" stroke-width="2" rx="2"/>
              <line x1="44" y1="0" x2="44" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="88" y1="0" x2="88" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="0" y1="60" x2="134" y2="60" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="120" x2="134" y2="120" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="180" x2="134" y2="180" stroke="#182c38" stroke-width="0.8"/>
              <text x="67" y="230" fill="#425c55" font-size="9" font-family="monospace" text-anchor="middle">PV-MOD-05</text>
            </g>

            <!-- Module 6 -->
            <g class="pv-module" transform="translate(780, 60)">
              <rect width="134" height="240" fill="url(#solarCellGrad)" stroke="#2b3e39" stroke-width="2" rx="2"/>
              <line x1="44" y1="0" x2="44" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="88" y1="0" x2="88" y2="240" stroke="#1b3442" stroke-width="1"/>
              <line x1="0" y1="60" x2="134" y2="60" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="120" x2="134" y2="120" stroke="#182c38" stroke-width="0.8"/>
              <line x1="0" y1="180" x2="134" y2="180" stroke="#182c38" stroke-width="0.8"/>
              <text x="67" y="230" fill="#425c55" font-size="9" font-family="monospace" text-anchor="middle">PV-MOD-06</text>
            </g>

            <!-- 3. Dynamic Clean Surface Sheen (Traversed portion behind robot) -->
            ${
              visualPercent > 2
                ? `
              <rect
                x="${travelOriginX}"
                y="60"
                width="${Math.max(carriageX - travelOriginX + 45, 0)}"
                height="240"
                fill="url(#cleanGlassSheen)"
                class="clean-surface-layer"
              />
            `
                : ''
            }

            <!-- Uncleaned surface indication ahead of machine -->
            ${
              visualPercent < 98
                ? `
              <rect
                x="${Math.min(carriageX + 50, 914)}"
                y="60"
                width="${Math.max(914 - (carriageX + 50), 0)}"
                height="240"
                fill="url(#uncleanedHaze)"
                class="uncleaned-surface-layer"
              />
            `
                : ''
            }

            <!-- 4. Top and Bottom Extruded Guide Rails (Wheels roll along these) -->
            <rect x="70" y="44" width="850" height="12" fill="url(#aluminumRailGrad)" rx="2"/>
            <rect x="70" y="304" width="850" height="12" fill="url(#aluminumRailGrad)" rx="2"/>

            <!-- Home Dock Station & Limit Bumpers -->
            <!-- Left Dock -->
            <g class="vis-dock-station" transform="translate(35, 40)">
              <rect width="32" height="280" fill="#192824" stroke="#2d423c" stroke-width="1.5" rx="4"/>
              <rect x="6" y="20" width="20" height="240" fill="#111d1a" rx="2"/>
              <!-- Charging contacts -->
              <rect x="24" y="60" width="8" height="18" fill="#eab308" rx="2"/>
              <rect x="24" y="280" width="8" height="18" fill="#eab308" rx="2"/>
              <text x="16" y="165" fill="#87a098" font-size="8" font-weight="bold" font-family="monospace" transform="rotate(-90 16 165)" text-anchor="middle">DOCK · 0 MM</text>
            </g>

            <!-- Right Limit Stop -->
            <g class="vis-limit-stop" transform="translate(924, 40)">
              <rect width="32" height="280" fill="#192824" stroke="#2d423c" stroke-width="1.5" rx="4"/>
              <rect x="6" y="20" width="20" height="240" fill="#111d1a" rx="2"/>
              <rect x="0" y="60" width="8" height="18" fill="#ef4444" rx="2"/>
              <rect x="0" y="280" width="8" height="18" fill="#ef4444" rx="2"/>
              <text x="16" y="165" fill="#87a098" font-size="8" font-weight="bold" font-family="monospace" transform="rotate(90 16 165)" text-anchor="middle">LIMIT · ${posData.travelLengthMm ? `${formatMm(posData.travelLengthMm)} MM` : 'UNCALIBRATED'}</text>
            </g>

            <!-- Distance Scale Metric Ticks -->
            <g class="vis-metric-scale" transform="translate(80, 326)">
              <text x="0" y="18" fill="#58746c" font-size="9" font-family="monospace">0m</text>
              <line x1="0" y1="0" x2="0" y2="8" stroke="#3b524c" stroke-width="1"/>
              
              <text x="152" y="18" fill="#58746c" font-size="9" font-family="monospace">3m</text>
              <line x1="152" y1="0" x2="152" y2="6" stroke="#3b524c" stroke-width="1"/>
              
              <text x="304" y="18" fill="#58746c" font-size="9" font-family="monospace">6m</text>
              <line x1="304" y1="0" x2="304" y2="6" stroke="#3b524c" stroke-width="1"/>
              
              <text x="456" y="18" fill="#58746c" font-size="9" font-family="monospace">9m</text>
              <line x1="456" y1="0" x2="456" y2="6" stroke="#3b524c" stroke-width="1"/>
              
              <text x="608" y="18" fill="#58746c" font-size="9" font-family="monospace">12m</text>
              <line x1="608" y1="0" x2="608" y2="6" stroke="#3b524c" stroke-width="1"/>
              
              <text x="760" y="18" fill="#58746c" font-size="9" font-family="monospace">15m</text>
              <line x1="760" y1="0" x2="760" y2="8" stroke="#3b524c" stroke-width="1"/>
            </g>

            <!-- ============================================================
                 5. THE SASYA CLEANING ROBOT CARRIAGE (SCR Alpha Series)
                 Directly modeled after physical prototype video:
                 - Extruded aluminum gantry spanning panel height
                 - Dual corner polyurethane wheels on outer rails
                 - Onboard auxiliary PV panel on spine
                 - "SCR Alpha Mini" branded aluminum bumper crossbars
                 - Helical dry-sweep cylindrical roller brush
                 ============================================================ -->
            <g
              class="vis-robot-assembly"
              id="vis-robot-carriage"
              transform="translate(${carriageX - 45}, 28)"
              filter="url(#chassisShadow)"
            >
              <!-- Under-carriage Brush Roller Assembly (Sweeps surface) -->
              <g class="vis-brush-roller ${isCleaning ? 'brush-rotating' : ''}">
                <rect x="26" y="36" width="38" height="232" fill="#1e293b" stroke="#334155" stroke-width="1.5" rx="6"/>
                <rect x="28" y="40" width="34" height="224" fill="url(#brushSpiralPattern)" opacity="0.8"/>
              </g>

              <!-- Main Extruded Aluminum Bridge / Gantry -->
              <!-- Left Longitudinal Gantry Beam -->
              <rect x="12" y="24" width="14" height="256" fill="url(#chassisBeamGrad)" stroke="#4d625d" stroke-width="1" rx="2"/>
              <!-- Right Longitudinal Gantry Beam -->
              <rect x="64" y="24" width="14" height="256" fill="url(#chassisBeamGrad)" stroke="#4d625d" stroke-width="1" rx="2"/>

              <!-- Structural Crossbars -->
              <rect x="24" y="74" width="42" height="8" fill="#9db0ab"/>
              <rect x="24" y="222" width="42" height="8" fill="#9db0ab"/>

              <!-- Central Spine: Onboard Auxiliary PV Panel (Powers/recharges robot) -->
              <g class="vis-onboard-pv-spine" transform="translate(28, 86)">
                <rect width="34" height="132" fill="url(#onboardPvGrad)" stroke="#cbd5e1" stroke-width="1.5" rx="3"/>
                <!-- Solar Cell Wafers on Robot -->
                <line x1="0" y1="33" x2="34" y2="33" stroke="#38bdf8" stroke-width="0.8" opacity="0.6"/>
                <line x1="0" y1="66" x2="34" y2="66" stroke="#38bdf8" stroke-width="0.8" opacity="0.6"/>
                <line x1="0" y1="99" x2="34" y2="99" stroke="#38bdf8" stroke-width="0.8" opacity="0.6"/>
                <line x1="17" y1="0" x2="17" y2="132" stroke="#38bdf8" stroke-width="0.8" opacity="0.6"/>
              </g>

              <!-- Top Wheel Assembly (Rides on upper guide rail) -->
              <g class="vis-wheel-truck-top" transform="translate(0, 0)">
                <!-- Left Upper Wheel -->
                <rect x="2" y="6" width="16" height="22" fill="#1e2926" stroke="#5d756e" stroke-width="1.5" rx="3"/>
                <circle cx="10" cy="17" r="4" fill="#94a3b8"/>
                <!-- Right Upper Wheel -->
                <rect x="72" y="6" width="16" height="22" fill="#1e2926" stroke="#5d756e" stroke-width="1.5" rx="3"/>
                <circle cx="80" cy="17" r="4" fill="#94a3b8"/>
                <!-- Top Bumper Bar with Laser-Etched Branding -->
                <rect x="0" y="24" width="90" height="24" fill="url(#chassisBeamGrad)" stroke="#425550" stroke-width="1.5" rx="3"/>
                <rect x="8" y="28" width="74" height="16" fill="#ffffff" rx="2" opacity="0.92"/>
                <text x="45" y="40" fill="#173d32" font-size="8.5" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5" text-anchor="middle">SCR Alpha Mini</text>
              </g>

              <!-- Bottom Wheel Assembly (Rides on lower guide rail) -->
              <g class="vis-wheel-truck-bottom" transform="translate(0, 256)">
                <!-- Bottom Bumper Bar with Branding -->
                <rect x="0" y="0" width="90" height="24" fill="url(#chassisBeamGrad)" stroke="#425550" stroke-width="1.5" rx="3"/>
                <rect x="8" y="4" width="74" height="16" fill="#ffffff" rx="2" opacity="0.92"/>
                <text x="45" y="16" fill="#173d32" font-size="8.5" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5" text-anchor="middle">SCR Alpha Mini</text>
                <!-- Left Lower Wheel -->
                <rect x="2" y="20" width="16" height="22" fill="#1e2926" stroke="#5d756e" stroke-width="1.5" rx="3"/>
                <circle cx="10" cy="31" r="4" fill="#94a3b8"/>
                <!-- Right Lower Wheel -->
                <rect x="72" y="20" width="16" height="22" fill="#1e2926" stroke="#5d756e" stroke-width="1.5" rx="3"/>
                <circle cx="80" cy="31" r="4" fill="#94a3b8"/>
              </g>

              <!-- IP67 Electronics Pod & Active Status Beacon -->
              <g class="vis-electronics-pod" transform="translate(32, 52)">
                <rect width="26" height="18" fill="#1e2926" stroke="#4d655f" stroke-width="1.2" rx="3"/>
                <!-- Status Beacon LED -->
                <circle
                  cx="13"
                  cy="9"
                  r="4.5"
                  class="vis-carriage-led ${isCleaning ? 'led-cleaning' : isEStop || isObstacle ? 'led-alert' : isStale ? 'led-stale' : 'led-idle'}"
                />
              </g>

              <!-- Direction Arrow Overlay on Robot -->
              ${
                isCleaning
                  ? `
                <g class="vis-movement-vector" transform="translate(35, 142)">
                  <circle cx="10" cy="10" r="13" fill="rgba(23, 61, 50, 0.88)" stroke="#10b981" stroke-width="1.5"/>
                  <text x="10" y="14" fill="#10b981" font-size="11" font-weight="bold" text-anchor="middle">${directionIcon}</text>
                </g>
              `
                  : ''
              }

              <!-- Robot Coordinate Tag / Flag -->
              <g class="vis-carriage-coord-flag" transform="translate(-15, -18)">
                <rect width="130" height="18" fill="#173d32" stroke="#2e5247" stroke-width="1" rx="9"/>
                <text x="65" y="12" fill="#ffffff" font-size="9" font-weight="bold" font-family="monospace" text-anchor="middle">
                  ${posData.positionMm !== null ? `${formatMm(posData.positionMm)} mm` : 'UNCALIBRATED'}
                </text>
              </g>
            </g>
          </svg>
        </div>

        <!-- Real-Time Operational Readout Bar -->
        <div class="vis-metrics-strip">
          <div class="vis-metric-item">
            <span class="vis-metric-label">Array Position</span>
            <strong class="vis-metric-value font-mono">
              ${
                posData.isValid
                  ? `${formatMm(posData.positionMm)} <span class="vis-unit">mm</span>`
                  : '<span class="text-subtle">Uncalibrated</span>'
              }
            </strong>
            <small class="vis-metric-sub">
              ${
                posData.isValid
                  ? `${posData.percent}% of ${formatMm(posData.travelLengthMm)} mm track`
                  : posData.reason || 'Awaiting encoder calibration'
              }
            </small>
          </div>

          <div class="vis-metric-item">
            <span class="vis-metric-label">Trajectory Vector</span>
            <strong class="vis-metric-value">
              <span class="vis-dir-chip ${isCleaning ? 'dir-active' : ''}">${directionIcon} ${escapeHtml(directionLabel)}</span>
            </strong>
            <small class="vis-metric-sub">Longitudinal string traverse</small>
          </div>

          <div class="vis-metric-item">
            <span class="vis-metric-label">Cleaning Roller</span>
            <strong class="vis-metric-value">
              ${isCleaning ? 'Active (Helical Dry)' : isOnline ? 'Ready / Disengaged' : 'Stationary'}
            </strong>
            <small class="vis-metric-sub">Photovoltaic surface sweep</small>
          </div>

          <div class="vis-metric-item">
            <span class="vis-metric-label">Telemetry Signal</span>
            <strong class="vis-metric-value ${fresh ? 'status-text-good' : 'status-text-delayed'}">
              ${fresh ? 'RTDB Live' : isStale ? 'Signal Delayed' : hasReportedActivity ? 'Timestamp not reported' : 'Disconnected'}
            </strong>
            <small class="vis-metric-sub">
              ${fresh ? 'Continuous packet sync' : formatDate(telemetry?.timestamp) || 'No packets received'}
            </small>
          </div>
        </div>
      </div>

      <!-- VIEW B: PHYSICAL PROTOTYPE VERIFICATION -->
      <div class="vis-view-panel ${isProtoView ? 'is-visible' : 'is-hidden'}" id="vis-panel-proto" role="tabpanel" aria-labelledby="tab-vis-proto">
        <div class="proto-reference-container">
          <div class="proto-video-column">
            <div class="proto-video-wrapper">
              ${isProtoView ? `
              <video
                src="/assets/prototype-video.mp4"
                poster="/assets/sasya.png"
                controls
                autoplay
                loop
                muted
                playsinline
                preload="auto"
                class="proto-video-element"
                title="SCR Alpha Mini Solar Cleaning Robot Field Prototype Demonstration"
              >
                Your browser does not support HTML5 video streaming.
              </video>
              ` : `
              <div class="proto-video-poster-box">
                <img
                  src="/assets/sasya.png"
                  alt="SCR Alpha Mini Field Prototype"
                  class="proto-video-element"
                  style="opacity: 0.9;"
                />
              </div>
              `}
            </div>
            <div class="proto-video-caption">
              <strong>SCR Alpha Mini Prototype</strong> · Operational validation on active utility-scale photovoltaic string array.
            </div>
          </div>

          <div class="proto-specs-column">
            <div class="proto-badge-row">
              <span class="eyebrow">Hardware Architecture</span>
              <span class="badge-hardware-verified">Field-Tested Prototype</span>
            </div>
            <h3 class="proto-specs-heading">Automated Solar Surface Maintenance Platform</h3>
            <p class="proto-specs-desc">
              Designed and engineered by Sasya Innovations for autonomous dry-sweep cleaning of utility and rooftop photovoltaic arrays, eliminating soiling losses without consuming water.
            </p>

            <div class="proto-hardware-list">
              <div class="proto-hw-item">
                <span class="hw-item-num">01</span>
                <div>
                  <strong>Extruded 6063 Aluminum Chassis</strong>
                  <p>Lightweight gantry bridge structure spanning the full PV panel module height without panel microcracking risk.</p>
                </div>
              </div>

              <div class="proto-hw-item">
                <span class="hw-item-num">02</span>
                <div>
                  <strong>Onboard Auxiliary PV Deck</strong>
                  <p>Integrated solar module mounted on the top carriage spine for self-sufficient lithium battery recharging.</p>
                </div>
              </div>

              <div class="proto-hw-item">
                <span class="hw-item-num">03</span>
                <div>
                  <strong>Dual Edge Polyurethane Rollers</strong>
                  <p>High-traction articulated wheel sets configured to ride along aluminum module perimeter frames.</p>
                </div>
              </div>

              <div class="proto-hw-item">
                <span class="hw-item-num">04</span>
                <div>
                  <strong>Helical Microfiber Dry-Sweep Roller</strong>
                  <p>Under-carriage cylindrical brush sweeping dust particles downward and off the active photovoltaic cells.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </section>
  `;
}

let isGlobalListenerBound = false;

/**
 * Binds interactivity (view switcher tabs) for the robot motion view component.
 * Uses global document event delegation so innerHTML updates never break clicks.
 */
export function bindRobotMotionView(root) {
  const container = root || document;
  const activeVideo = container.querySelector('#vis-panel-proto.is-visible video');
  if (activeVideo) {
    activeVideo.muted = true;
    activeVideo.play().catch(() => {});
  }

  if (isGlobalListenerBound) return;
  isGlobalListenerBound = true;

  document.addEventListener('click', (e) => {
    const button = e.target.closest('.vis-tab-button');
    if (!button) return;

    const targetTab = button.dataset.visTab;
    if (!targetTab) return;

    currentMotionView = targetTab;

    const visCard = button.closest('.robot-visualisation-card');
    if (!visCard) return;

    const tabButtons = visCard.querySelectorAll('.vis-tab-button');
    const panels = visCard.querySelectorAll('.vis-view-panel');

    tabButtons.forEach((btn) => {
      const isTarget = btn.dataset.visTab === targetTab;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
    });

    panels.forEach((panel) => {
      const isMatch = panel.id === `vis-panel-${targetTab}`;
      panel.classList.toggle('is-visible', isMatch);
      panel.classList.toggle('is-hidden', !isMatch);
    });

    const videoWrapper = visCard.querySelector('.proto-video-wrapper');
    if (videoWrapper) {
      if (targetTab === 'proto') {
        let vid = videoWrapper.querySelector('video');
        if (!vid) {
          videoWrapper.innerHTML = `
            <video
              src="/assets/prototype-video.mp4"
              poster="/assets/sasya.png"
              controls
              autoplay
              loop
              muted
              playsinline
              preload="auto"
              class="proto-video-element"
              title="SCR Alpha Mini Solar Cleaning Robot Field Prototype Demonstration"
            >
              Your browser does not support HTML5 video streaming.
            </video>
          `;
          vid = videoWrapper.querySelector('video');
        }
        if (vid) {
          vid.muted = true;
          vid.play().catch(() => {});
        }
      } else {
        const existingVid = videoWrapper.querySelector('video');
        if (existingVid) {
          try {
            existingVid.pause();
            existingVid.removeAttribute('src');
            existingVid.load();
          } catch {
            // Teardown safety
          }
          videoWrapper.innerHTML = `
            <div class="proto-video-poster-box">
              <img
                src="/assets/sasya.png"
                alt="SCR Alpha Mini Field Prototype"
                class="proto-video-element"
                style="opacity: 0.9;"
              />
            </div>
          `;
        }
      }
    }
  });
}
