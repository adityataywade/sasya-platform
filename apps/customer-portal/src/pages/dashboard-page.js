import { escapeHtml } from '../utils/html.js';
import {
  ageLabel,
  customerGreetingName,
  displayValue,
  formatDate,
  formatOperationState,
  isFresh,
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
  const fresh = primaryTelemetry?.connectivity?.isLive ?? isFresh(primaryTelemetry?.timestamp);
  const effectiveStatus = primaryTelemetry?.operation?.state || (fresh ? (primaryTelemetry?.status || primaryRobot.status) : primaryTelemetry?.timestamp ? 'stale' : 'offline');
  const opState = formatOperationState(effectiveStatus);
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
            <span class="eyebrow">Solar Operations Console</span>
            <h1 class="dashboard-title">${escapeHtml(greeting)}, ${escapeHtml(customerName)}</h1>
            <p class="dashboard-subtitle">
              Monitoring ${robots.length} ${robots.length === 1 ? 'cleaning unit' : 'cleaning units'} at <strong>${escapeHtml(siteName)}</strong>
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

            <div class="connection-health-chip ${fresh ? 'is-live' : 'is-delayed'}" title="${fresh ? 'Real-time telemetry stream connected' : 'Telemetry update delayed'}">
              <span class="chip-pulse-dot" aria-hidden="true"></span>
              <span>${fresh ? 'All Telemetry Live' : 'Signal Delayed'}</span>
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
                <h2>Operational Attention Required (${issues.length})</h2>
                <p class="attention-subtitle">Verified status warnings reported by equipment controller or telemetry stream.</p>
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
                      Inspect Unit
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
              ${robots.length === 1 ? 'Primary Assigned Equipment' : `Lead Equipment · 1 of ${robots.length} Units`}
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
            <span class="status ${opState.badgeClass}" title="Verified machine operational state">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(opState.label)}
            </span>
            <span class="telemetry-freshness-note">
              ${
                fresh
                  ? `Reported ${escapeHtml(ageLabel(primaryTelemetry?.timestamp))}`
                  : primaryTelemetry
                  ? `Delayed (${escapeHtml(ageLabel(primaryTelemetry.timestamp))})`
                  : 'Awaiting initial signal'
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
            <span class="verification-label">Device Connectivity</span>
            <strong class="verification-val ${fresh ? 'status-text-good' : 'status-text-delayed'}">
              ${fresh ? 'Connected (Live Stream)' : primaryTelemetry ? 'Delayed Telemetry' : 'Offline / No Signal'}
            </strong>
            <small class="verification-sub">
              ${fresh ? 'Continuous RTDB feed' : 'Exceeds 5m threshold'}
            </small>
          </div>

          <div class="verification-item">
            <span class="verification-label">Cleaning State</span>
            <strong class="verification-val">${escapeHtml(opState.label)}</strong>
            <small class="verification-sub">Automated array traverse</small>
          </div>

          <div class="verification-item">
            <span class="verification-label">Hardware Safety Interlock</span>
            <strong class="verification-val ${primaryTelemetry?.safety?.emergencyStopActive ? 'status-text-danger' : 'status-text-good'}">
              ${primaryTelemetry?.safety?.emergencyStopActive ? 'E-STOP OPEN' : 'Nominal / Circuit Closed'}
            </strong>
            <small class="verification-sub">Physical safety loop</small>
          </div>

          <div class="verification-item">
            <span class="verification-label">Path Guidance</span>
            <strong class="verification-val ${primaryTelemetry?.obstacleDetected ? 'status-text-warning' : 'status-text-good'}">
              ${primaryTelemetry?.obstacleDetected ? 'Obstruction Flagged' : 'Travel Path Clear'}
            </strong>
            <small class="verification-sub">Ultrasonic obstacle scan</small>
          </div>
        </div>

        <div class="hero-equipment-action-bar">
          <a href="#/robots/${encodeURIComponent(primaryRobot.id)}" class="button button-primary">
            Open Machine Cockpit
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </a>
          ${
            robots.length > 1
              ? `
            <a href="#/robots" class="button button-secondary">
              View All Assigned Robots (${robots.length})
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
          <span class="eyebrow">Verified Diagnostics</span>
          <h2>Operating Parameters</h2>
        </div>

        <div class="operational-tiles-grid">
          <!-- Tile 1: Travel Position -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Measured Position</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${
                primaryTelemetry?.positionMm != null && fresh
                  ? displayValue(primaryTelemetry.positionMm, ' mm')
                  : 'Awaiting sensor lock'
              }
            </strong>
            <span class="metric-tile-context">
              ${
                primaryTelemetry?.travelLengthMm != null
                  ? `Track span: ${displayValue(primaryTelemetry.travelLengthMm, ' mm')}`
                  : 'Linear travel track on solar row'
              }
            </span>
          </div>

          <!-- Tile 2: Battery Power -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Battery Reserve</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <rect x="1" y="6" width="18" height="12" rx="2"></rect>
                <line x1="23" y1="11" x2="23" y2="13"></line>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${
                primaryTelemetry?.batteryPercent != null
                  ? `${primaryTelemetry.batteryPercent}%`
                  : 'Telemetry pending'
              }
            </strong>
            <span class="metric-tile-context">
              ${
                primaryTelemetry?.batteryPercent != null
                  ? 'Onboard auxiliary pack'
                  : 'Sensor stream not yet reported'
              }
            </span>
          </div>

          <!-- Tile 3: Data Freshness -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Data Freshness</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <strong class="metric-tile-value">
              ${escapeHtml(ageLabel(primaryTelemetry?.timestamp))}
            </strong>
            <span class="metric-tile-context">
              ${fresh ? 'Real-time WebSocket connection' : 'Delayed update; check site gateway'}
            </span>
          </div>

          <!-- Tile 4: Mechanical Mechanism -->
          <div class="card metric-tile">
            <div class="metric-tile-header">
              <span class="metric-tile-label">Cleaning Architecture</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </div>
            <strong class="metric-tile-value">Rotary Dry Brush</strong>
            <span class="metric-tile-context">Dual guide-rail polyurethane wheels</span>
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
                <p class="eyebrow">Assigned Facility Fleet</p>
                <h2 id="fleet-heading">All Equipment (${robots.length} Units)</h2>
              </div>
              <a href="#/robots" class="text-link">Manage Fleet →</a>
            </div>

            <div class="fleet-cards-table">
              ${robots
                .map((r) => {
                  const rTelem = telemetryByRobot[r.id];
                  const rFresh = isFresh(rTelem?.timestamp);
                  const rRaw = rTelem?.status || r.status || 'unknown';
                  const rStatus = rFresh ? rRaw : rTelem ? 'stale' : 'offline';
                  const rOp = formatOperationState(rStatus);

                  return `
                    <div class="fleet-row-item">
                      <div class="fleet-row-identity">
                        <strong>${escapeHtml(r.name || 'Robotic Unit')}</strong>
                        <span class="fleet-row-sub">${escapeHtml(r.model || 'SCR Alpha A1')} · ${escapeHtml(r.siteName || r.installationSite || siteName)}</span>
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
                          Details →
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
            <p class="eyebrow">Operating Log</p>
            <h2 id="activity-heading">Recent Cleaning Activity</h2>
          </div>
          <a href="#/activity" class="text-link">Full Activity History →</a>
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
                  <h3>No Cleaning Cycles Recorded Yet</h3>
                  <p>When your cleaning robot executes its first automated traverse or manual cycle, verified completion dates, run durations, and sensor logs will appear here.</p>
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
          <div class="card nominal-health-bar" aria-label="System Health Status">
            <div class="nominal-indicator" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <div class="nominal-content">
              <strong>All Systems Operating Normally</strong>
              <span>Hardware safety loop closed · Telemetry feed verified · No service alerts required</span>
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
    const fresh = isFresh(telem?.timestamp);

    // 1. Connection Delay / Stale
    if (telem && !fresh) {
      issues.push({
        severity: 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'Telemetry Connection Delayed',
        description: `Last device report received ${ageLabel(telem.timestamp)}. Verify solar array gateway power or local Wi-Fi.`,
      });
    }

    // 2. Completely Offline (no message at all)
    if (!telem) {
      issues.push({
        severity: 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'Awaiting Initial Signal',
        description: 'No telemetry has been received from this controller since portal initialization.',
      });
    }

    // 3. Hardware Emergency Stop
    if (telem?.safety?.emergencyStopActive === true) {
      issues.push({
        severity: 'critical',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'Hardware Emergency Stop Tripped',
        description: 'Physical or cloud safety interlock is open. Inspection required prior to machine dispatch.',
      });
    }

    // 4. Obstacle Detected
    if (telem?.obstacleDetected === true) {
      issues.push({
        severity: 'warning',
        robotId: robot.id,
        robotName: robot.name || 'Robotic Cleaner',
        title: 'Array Obstacle Detected',
        description: 'Ultrasonic sensor flagged an obstruction along the solar row travel path.',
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
          <p class="dashboard-subtitle">Authenticated as <strong>${escapeHtml(user?.email || 'Customer')}</strong></p>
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
        <h2>No Solar Cleaning Robots Assigned</h2>
        <p>Your authenticated customer account is not currently linked to any active solar cleaning robots. Once equipment is deployed and provisioned on your solar array by the Sasya commissioning team, live telemetry and controls will activate here.</p>
        <div class="empty-state-meta">
          <span>Account UID: <code>${escapeHtml(user?.uid || 'Unknown')}</code></span>
        </div>
      </section>
    </div>
  `;
}

// ── Loading Skeleton State ──────────────────────────────────────────
export function renderDashboardLoading() {
  return `
    <div class="dashboard-page-container" aria-busy="true" aria-label="Loading dashboard telemetry">
      <header class="dashboard-header-section">
        <div class="skeleton-line" style="width: 140px; height: 14px; margin-bottom: 8px;"></div>
        <div class="skeleton-line" style="width: 280px; height: 32px; margin-bottom: 8px;"></div>
        <div class="skeleton-line" style="width: 200px; height: 16px;"></div>
      </header>

      <div class="card skeleton-card" style="height: 240px; margin-bottom: var(--gap-card);">
        <div class="loading-state" style="padding: var(--space-8);">
          <div class="loading-spinner" aria-hidden="true"></div>
          <p>Connecting to Realtime Database & verified telemetry…</p>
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
