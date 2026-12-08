import { escapeHtml } from '../utils/html.js';
import {
  ageLabel,
  customerGreetingName,
  displayTelemetryMetric,
  formatDate,
  formatConnectionState,
  formatOperationState,
  formatPumpStatus,
  resolveDisplayOperationStatus,
  timeGreeting,
} from '../utils/format.js';
import { normalizeRobotEvent } from '../services/activity-service.js';



export function renderDashboard({
  robots = [],
  telemetryByRobot = {},
  events = [],
  user = null,
  profile = null,
  loading = false,
}) {
  if (loading) {
    return renderDashboardLoading();
  }

  // ── No Assigned Robots State ──────────────────────────────────────
  if (!robots || robots.length === 0) {
    return renderNoEquipmentState(user, profile);
  }

  const primaryRobot = robots[0];
  const primaryTelemetry = telemetryByRobot[primaryRobot.id];
  const primaryConnection = formatConnectionState(primaryTelemetry);
  const fresh = primaryConnection.isOnline;
  const effectiveStatus = resolveDisplayOperationStatus(primaryTelemetry, primaryRobot, primaryConnection);
  const opState = formatOperationState(effectiveStatus);
  const primaryTemperatureC = primaryTelemetry?.sensors?.temperatureC ?? primaryTelemetry?.temperatureC;
  const primaryPumpOn = primaryTelemetry?.motors?.pumpOn;
  const emergencyStop = primaryTelemetry?.safety?.emergencyStopActive;
  const obstacle = primaryTelemetry?.safety?.obstacleDetected ?? primaryTelemetry?.obstacleDetected;
  const safetyChecksConfirmed = robots.every((robot) => {
    const telemetry = telemetryByRobot[robot.id];
    return (
      formatConnectionState(telemetry).isOnline &&
      telemetry?.safety?.emergencyStopActive === false &&
      (telemetry?.safety?.obstacleDetected ?? telemetry?.obstacleDetected) === false
    );
  });
  const siteName =
    primaryRobot.siteName || primaryRobot.installationSite || 'Registered Solar Facility';
  const customerName = customerGreetingName(user, profile);
  const greeting = timeGreeting();

  // Evaluate Genuine Issues for Section F (Attention & Maintenance)
  const issues = detectEquipmentIssues(robots, telemetryByRobot, events);

  return `
    <div class="dashboard-page-container">

      <!-- ============================================================
           SECTION A — DASHBOARD HEADER
           ============================================================ -->
      <header class="dashboard-header-section" aria-label="Dashboard Overview Header">
        <div class="dashboard-header-main">
          <div class="dashboard-greeting-wrap">
            <span class="eyebrow">Customer overview</span>
            <h1 class="dashboard-title">${escapeHtml(greeting)}, ${escapeHtml(customerName)}</h1>
            <p class="dashboard-subtitle">
              ${robots.length === 1 ? 'Your cleaning robot' : `Your ${robots.length} cleaning robots`} at <strong>${escapeHtml(siteName)}</strong>
            </p>
          </div>

          <div class="dashboard-header-badges">
            <div class="facility-context-chip" title="Operating Location">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>${escapeHtml(siteName)}</span>
            </div>

            <div class="connection-health-chip ${fresh ? 'is-live' : 'is-delayed'}" title="${escapeHtml(primaryConnection.description)}">
              <span class="chip-pulse-dot" aria-hidden="true"></span>
              <span>${escapeHtml(primaryConnection.label)}</span>
            </div>

            <button class="header-refresh-btn" type="button" id="dashboard-refresh-action" title="Refresh operational data" aria-label="Refresh dashboard telemetry">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M23 4v6h-6"></path>
                <path d="M1 20v-6h6"></path>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <!-- ============================================================
           SECTION F (PARTIAL) — ACTIVE ATTENTION ALERTS (IF ANY)
           Placed high if critical attention is required by the operator
           ============================================================ -->
      ${
        issues.length > 0
          ? `
          <section class="card attention-alert-card" aria-label="Equipment Attention Required">
            <div class="attention-header">
              <div class="attention-icon-wrap" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div>
                <h2>Robot needs attention (${issues.length})</h2>
                  <p class="attention-subtitle">Review the latest updates for your equipment.</p>
              </div>
            </div>
            <div class="attention-issues-list">
              ${issues
                .map(
                  (issue) => `
                <div class="attention-issue-item ${issue.severity === 'critical' ? 'is-critical' : 'is-warning'}">
                  <div class="issue-main">
                    <strong>${escapeHtml(issue.robotName)}: ${escapeHtml(issue.title)}</strong>
                    <p>${escapeHtml(issue.description)}</p>
                  </div>
                  ${
                    issue.robotId
                      ? `
                    <a href="#/robots/${encodeURIComponent(issue.robotId)}" class="button button-sm button-ghost">
                      View robot
                    </a>
                  `
                      : ''
                  }
                </div>
              `
                )
                .join('')}
            </div>
          </section>
        `
          : ''
      }

      <!-- ============================================================
           SECTION B — PRIMARY EQUIPMENT OVERVIEW (HERO)
           ============================================================ -->
      <section class="card hero-equipment-card" aria-labelledby="primary-equipment-heading">
        <div class="hero-equipment-topbar">
          <div class="equipment-identity-cluster">
            <span class="equipment-kicker">
              ${robots.length === 1 ? 'Your robot' : `Robot 1 of ${robots.length}`}
            </span>
            <h2 id="primary-equipment-heading" class="equipment-title">
              ${escapeHtml(primaryRobot.name || 'Solar Cleaning Robot')}
            </h2>
            <div class="equipment-specs-row">
              <span class="model-spec-pill">${escapeHtml(primaryRobot.model || 'SCR Alpha A1 Series')}</span>
              <span class="installation-spec">${escapeHtml(siteName)}</span>
            </div>
          </div>

          <div class="equipment-status-cluster">
            <span class="status ${opState.badgeClass}" title="${escapeHtml(opState.description)}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(opState.label)}
            </span>
            <span class="telemetry-freshness-note">
              ${
                fresh
                  ? `Reported ${escapeHtml(ageLabel(primaryTelemetry?.timestamp))}`
                  : primaryTelemetry
                  ? `Last update ${escapeHtml(ageLabel(primaryTelemetry.timestamp))}`
                  : 'No update received yet'
              }
            </span>
          </div>
        </div>

        <div class="hero-equipment-narrative">
          <p>${escapeHtml(opState.description)}</p>
        </div>

        <!-- Distinct Separation of Hardware Status Concepts -->
        <div class="equipment-verifications-grid">
          <div class="verification-item">
            <span class="verification-label">Connection</span>
            <strong class="verification-val ${fresh ? 'status-text-good' : 'status-text-delayed'}">
            ${escapeHtml(primaryConnection.label)}
            </strong>
            <small class="verification-sub">
            ${escapeHtml(primaryConnection.description)}
            </small>
          </div>

          <div class="verification-item">
            <span class="verification-label">Cleaning State</span>
            <strong class="verification-val">${escapeHtml(opState.label)}</strong>
            <small class="verification-sub">Current cleaning progress</small>
          </div>

          <div class="verification-item">
            <span class="verification-label">Emergency stop</span>
            <strong class="verification-val ${emergencyStop === true ? 'status-text-danger' : emergencyStop === false && fresh ? 'status-text-good' : 'status-text-delayed'}">
            ${emergencyStop === true ? 'Active' : emergencyStop === false && fresh ? 'Not active' : emergencyStop === false ? 'Last reported inactive' : 'Not confirmed'}
            </strong>
            <small class="verification-sub">Based on the latest robot update</small>
          </div>

          <div class="verification-item">
            <span class="verification-label">Obstacle check</span>
            <strong class="verification-val ${obstacle === true ? 'status-text-warning' : obstacle === false && fresh ? 'status-text-good' : 'status-text-delayed'}">
            ${obstacle === true ? 'Obstacle reported' : obstacle === false && fresh ? 'None reported' : obstacle === false ? 'Last reported clear' : 'Not confirmed'}
            </strong>
            <small class="verification-sub">Based on the latest robot update</small>
          </div>
        </div>

        <div class="hero-equipment-action-bar">
          <a href="#/robots/${encodeURIComponent(primaryRobot.id)}" class="button button-primary">
            View robot
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </a>
          ${
            robots.length > 1
              ? `
            <a href="#/robots" class="button button-secondary">
              View all robots (${robots.length})
            </a>
          `
              : ''
          }
        </div>
      </section>

      <!-- ============================================================
           SECTION C — OPERATIONAL STATUS & HARDWARE METRICS
           ============================================================ -->
      <section class="operational-metrics-section" aria-label="Verified Hardware Telemetry">
        <div class="section-title-wrap">
          <span class="eyebrow">At a glance</span>
          <h2>Robot details</h2>
        </div>

        <div class="operational-tiles-grid">
          <!-- Tile 1: Travel Position -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Cleaning progress</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${
                primaryTelemetry?.motion?.percent != null && fresh
                  ? `${primaryTelemetry.motion.percent}%`
                  : 'Not available'
              }
            </strong>
            <span class="metric-tile-context">
              ${
                fresh ? 'Progress across the solar row' : 'Progress will appear after the next update'
              }
            </span>
          </div>

          <!-- Tile 2: Battery Power -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Battery level</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <rect x="1" y="6" width="18" height="12" rx="2"></rect>
                <line x1="23" y1="11" x2="23" y2="13"></line>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${
                primaryTelemetry?.batteryPercent != null
                  ? `${primaryTelemetry.batteryPercent}%`
                  : 'Not reported'
              }
            </strong>
            <span class="metric-tile-context">
              ${
                primaryTelemetry?.batteryPercent != null
                  ? 'Available battery charge'
                  : 'The robot has not reported this yet'
              }
            </span>
          </div>

          <!-- Tile 3: Data Freshness -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Last update</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${escapeHtml(ageLabel(primaryTelemetry?.timestamp))}
            </strong>
            <span class="metric-tile-context">
              ${fresh ? 'Updates are arriving' : 'The latest update may be delayed'}
            </span>
          </div>

          <!-- Tile 4: Mechanical Mechanism -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Cleaning system</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </div>
            <strong class="metric-tile-value">Panel cleaning brush</strong>
            <span class="metric-tile-context">Designed for solar panels</span>
          </div>

          <!-- Tile 5: Array Temperature -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Temperature</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"></path>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${escapeHtml(displayTelemetryMetric(primaryTemperatureC, ' °C'))}
            </strong>
            <span class="metric-tile-context">
              ${
                primaryTemperatureC != null
                  ? 'Reported temperature'
                  : 'The robot has not reported this yet'
              }
            </span>
          </div>

          <!-- Tile 6: Water Pump Status -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Pump status</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${escapeHtml(formatPumpStatus(primaryPumpOn))}
            </strong>
            <span class="metric-tile-context">
              ${
                primaryPumpOn === true
                  ? 'Water pump is currently on'
                  : primaryPumpOn === false
                  ? 'Water pump is currently off'
                  : 'The robot has not reported this yet'
              }
            </span>
          </div>
        </div>
      </section>

      <!-- ============================================================
           SECTION E — FLEET OVERVIEW (ONLY IF MULTIPLE ROBOTS)
           When only one robot exists, avoid duplicate information.
           ============================================================ -->
      ${
        robots.length > 1
          ? `
          <section class="card fleet-overview-section" aria-labelledby="fleet-heading">
            <div class="section-heading">
              <div>
                <p class="eyebrow">Your equipment</p>
                <h2 id="fleet-heading">All robots (${robots.length})</h2>
              </div>
              <a href="#/robots" class="text-link">View all →</a>
            </div>

            <div class="fleet-cards-table">
              ${robots
                .map((r) => {
                  const rTelem = telemetryByRobot[r.id];
                  const rConn = formatConnectionState(rTelem);
                  const rStatus = resolveDisplayOperationStatus(rTelem, r, rConn);
                  const rOp = formatOperationState(rStatus);

                  return `
                    <div class="fleet-row-item">
                      <div class="fleet-row-identity">
                        <strong>${escapeHtml(r.name || 'Robotic Unit')}</strong>
                        <span class="fleet-row-sub">                        ${escapeHtml(r.model || 'Solar cleaning robot')} · ${escapeHtml(r.siteName || r.installationSite || siteName)}</span>
                      </div>

                      <div class="fleet-row-status">
                        <span class="status ${rOp.badgeClass}">
                          <span class="status-dot"></span>
                          ${escapeHtml(rOp.label)}
                        </span>
                        <span class="subtle">${escapeHtml(ageLabel(rTelem?.timestamp))}</span>
                      </div>

                      <div class="fleet-row-action">
                        <a href="#/robots/${encodeURIComponent(r.id)}" class="button button-sm button-ghost">
                          View →
                        </a>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        `
          : ''
      }

      <!-- ============================================================
           SECTION D — CLEANING ACTIVITY OVERVIEW
           ============================================================ -->
      <section class="card cleaning-activity-section" aria-labelledby="activity-heading">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Recent updates</p>
            <h2 id="activity-heading">Cleaning activity</h2>
          </div>
          <a href="#/activity" class="text-link">View all activity →</a>
        </div>

        ${(() => {
          const recentNormalized = (events || [])
            .map((e) => (e.title && e.category ? e : normalizeRobotEvent(e, robots.find((r) => r.id === e.robotId))))
            .filter(Boolean)
            .slice(0, 4);

          if (recentNormalized.length === 0) {
            return `
              <div class="activity-empty-callout">
                <div class="empty-callout-icon" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                  </svg>
                </div>
                <div class="empty-callout-content">
                  <h3>No cleaning activity yet</h3>
                  <p>Updates will appear here after your robot begins cleaning.</p>
                </div>
              </div>
            `;
          }

          return `
            <div class="recent-events-stream">
              ${recentNormalized
                .map((event) => {
                  const isFault = event.severity === 'danger' || event.severity === 'warning';
                  const dotClass = event.severity === 'danger' ? 'dot-fault' : event.severity === 'warning' ? 'dot-warning' : event.severity === 'success' ? 'dot-success' : 'dot-normal';

                  return `
                    <article class="activity-stream-item ${isFault ? 'item-fault' : ''}">
                      <div class="stream-dot-rail" aria-hidden="true">
                        <span class="stream-dot ${dotClass}"></span>
                      </div>
                      <div class="stream-body">
                        <div class="stream-meta-line">
                          <strong class="stream-title">${escapeHtml(event.title)}</strong>
                          <time class="stream-time" datetime="${new Date(event.timestamp).toISOString()}">
                            ${escapeHtml(formatDate(event.timestamp))}
                          </time>
                        </div>
                        <p class="stream-msg">${escapeHtml(event.message)}</p>
                        ${
                          event.robotId
                            ? `<span class="stream-device-tag">Unit: ${escapeHtml(event.robotName)} (${escapeHtml(event.robotId)})</span>`
                            : ''
                        }
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `;
        })()}
      </section>

      <!-- ============================================================
           SECTION F (PARTIAL) — NOMINAL REASSURANCE STATUS
           Rendered when no attention/fault is active
           ============================================================ -->
      ${
        issues.length === 0
          ? `
          <div class="card nominal-health-bar ${safetyChecksConfirmed ? '' : 'status-unconfirmed'}" aria-label="Robot status summary">
            <div class="nominal-indicator" aria-hidden="true">${safetyChecksConfirmed ? '✓' : 'i'}</div>
            <div class="nominal-content">
              <strong>${safetyChecksConfirmed ? 'No issues reported' : 'Some status details are not available yet'}</strong>
              <span>${safetyChecksConfirmed ? 'Your robots recently reported that safety checks are clear.' : 'Safety status is not assumed when a robot has not confirmed it.'}</span>
            </div>
          </div>
        `
          : ''
      }

    </div>
  `;
}

// ── Equipment Issue Detector for Section F ──────────────────────────
function detectEquipmentIssues(robots, telemetryByRobot, events) {
  const issues = [];

  for (const robot of robots) {
    const telem = telemetryByRobot[robot.id];
    const connection = formatConnectionState(telem);
    const fresh = connection.isOnline;

    // 1. Connection Delay / Stale
    if (telem && !fresh) {
      issues.push({
        severity: 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: connection.state === 'offline' ? 'Robot is offline' : 'Robot update delayed',
        description: `Last update received ${ageLabel(telem.timestamp)}.`,
      });
    }

    // 2. Completely Offline (no message at all)
    if (!telem) {
      issues.push({
        severity: 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'No robot update received',
        description: 'The robot has not sent an update yet.',
      });
    }

    // 3. Hardware Emergency Stop
    if (telem?.safety?.emergencyStopActive === true) {
      issues.push({
        severity: 'critical',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'Emergency stop is active',
        description: 'The robot reports that its emergency stop is active. Please contact your service partner.',
      });
    }

    // 4. Obstacle Detected
    if (telem?.obstacleDetected === true) {
      issues.push({
        severity: 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'Obstacle reported',
        description: 'The robot has reported an obstacle. Please contact your service partner if it remains.',
      });
    }

    // 5. Maintenance Status Flagged
    if (telem?.maintenanceStatus === 'critical' || telem?.maintenanceStatus === 'warning') {
      issues.push({
        severity: telem.maintenanceStatus === 'critical' ? 'critical' : 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: `Maintenance Flag: ${telem.maintenanceStatus.toUpperCase()}`,
        description: 'Hardware controller flagged maintenance requirement. Check maintenance logs.',
      });
    }
  }

  // 6. Recent Fault Events (last 1 hour)
  if (events && events.length) {
    const recentFault = events.find(
      (e) =>
        e.level === 'error' &&
        Date.now() - (e.timestamp || 0) < 3600000
    );
    if (recentFault) {
      issues.push({
        severity: 'warning',
        robotId: recentFault.robotId || null,
        robotName: 'System Log',
        title: recentFault.title || 'Recent Controller Alert',
        description: recentFault.message || 'Error recorded in device activity logs.',
      });
    }
  }

  return issues;
}

// ── No Equipment State Component ────────────────────────────────────
function renderNoEquipmentState(user, profile) {
  const customerName = customerGreetingName(user, profile);

  return `
    <div class="dashboard-page-container">
      <header class="dashboard-header-section">
        <div class="dashboard-greeting-wrap">
          <span class="eyebrow">Customer Account</span>
          <h1>Welcome, ${escapeHtml(customerName)}</h1>
          <p class="dashboard-subtitle">Your account does not have any robots assigned yet.</p>
        </div>
      </header>

      <section class="card empty-state" aria-label="No equipment assigned">
        <div class="empty-state-icon" aria-hidden="true">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect x="4" y="4" width="16" height="16" rx="2"></rect>
            <circle cx="9" cy="9" r="2"></circle>
            <circle cx="15" cy="9" r="2"></circle>
            <path d="M9 15h6"></path>
          </svg>
        </div>
        <h2>No robots assigned yet</h2>
        <p>Your robots will appear here once they have been assigned to your account. If you think a robot is missing, contact your service partner.</p>
      </section>
    </div>
  `;
}

// ── Loading Skeleton State ──────────────────────────────────────────
export function renderDashboardLoading() {
  return `
    <div class="dashboard-page-container" aria-busy="true" aria-label="Loading robot information">
      <header class="dashboard-header-section">
        <div class="skeleton-line" style="width: 140px; height: 14px; margin-bottom: 8px;"></div>
        <div class="skeleton-line" style="width: 280px; height: 32px; margin-bottom: 8px;"></div>
        <div class="skeleton-line" style="width: 200px; height: 16px;"></div>
      </header>

      <div class="card skeleton-card" style="height: 240px; margin-bottom: var(--gap-card);">
        <div class="loading-state" style="padding: var(--space-8);">
          <div class="loading-spinner" aria-hidden="true"></div>
          <p>Loading your robot information…</p>
        </div>
      </div>

      <div class="operational-tiles-grid">
        <div class="card skeleton-card" style="height: 100px;"></div>
        <div class="card skeleton-card" style="height: 100px;"></div>
        <div class="card skeleton-card" style="height: 100px;"></div>
        <div class="card skeleton-card" style="height: 100px;"></div>
      </div>
    </div>
  `;
}
