import { escapeHtml } from '../utils/html.js';
import {
  ageLabel,
  displayTelemetryMetric,
  formatConnectionState,
  formatDate,
  formatOperationState,
  formatPumpStatus,
  resolveDisplayOperationStatus,
} from '../utils/format.js';
import { renderRobotMotion } from '../components/robot-motion-view.js';
import { renderControlPanel } from '../components/control-panel.js';

export function renderRobotDetail(robot, telemetry, events = [], user = null) {
  if (!robot) {
    return `
      <div class="page-intro">
        <a href="#/robots" class="breadcrumb-back">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back to My Robots
        </a>
        <div class="page-intro-header">
          <div>
            <p class="eyebrow">Access Verification</p>
            <h1>Equipment Inaccessible or Not Found</h1>
          </div>
        </div>
        <p class="intro-description">
          The requested equipment record is either not assigned to your customer account or does not exist.
        </p>
      </div>

      <section class="card empty-state" aria-labelledby="unauthorized-title">
        <div class="empty-state-icon" aria-hidden="true">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h2 id="unauthorized-title">Restricted Equipment Access</h2>
        <p>
          This robot is not assigned to your account, or it may no longer be available.
          If you think this is a mistake, contact your service partner.
        </p>
        <div style="margin-top: var(--space-4);">
          <a href="#/robots" class="button button-primary">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
            Return to My Robots
          </a>
        </div>
      </section>
    `;
  }

  const conn = formatConnectionState(telemetry);
  const op = formatOperationState(
    resolveDisplayOperationStatus(telemetry, robot, conn)
  );
  const siteName = robot.installationSite || robot.siteName || 'Registered Solar Site';
  const lastReportAge = ageLabel(telemetry?.timestamp);
  const lastReportFormatted = formatDate(telemetry?.timestamp);

  const emergencyStop = telemetry?.safety?.emergencyStopActive;
  const obstacle = telemetry?.safety?.obstacleDetected ?? telemetry?.obstacleDetected;
  const hasEStop = emergencyStop === true;
  const hasObstacle = obstacle === true;
  const maintenanceStatus = robot.maintenanceStatus || telemetry?.diagnostics?.maintenanceStatus;
  const isMaintenanceWarning =
    maintenanceStatus === 'warning' || maintenanceStatus === 'critical';

  return `
    ${
      robot.isSimulated
        ? `
      <aside class="simulation-mode-banner" role="status" aria-label="Simulation Mode Alert">
        <div class="sim-banner-pill" aria-hidden="true">SIMULATION MODE</div>
        <div class="sim-banner-content">
          <strong class="sim-banner-heading">SIMULATION MODE — NO PHYSICAL HARDWARE CONNECTED</strong>
          <span class="sim-banner-sub">Operating virtual twin for ${escapeHtml(robot.name)}. Commands dispatched here route to the Virtual Firmware Simulator.</span>
        </div>
      </aside>
    `
        : ''
    }

    <!-- A. Robot Identity Header -->
    <div class="page-intro robot-detail-intro">
      <div class="detail-header-top-nav">
        <a href="#/robots" class="breadcrumb-back">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
          Back to My Robots
        </a>
        <button
          type="button"
          class="button button-secondary button-sm"
          id="robot-detail-refresh-action"
          title="Refresh the robot's latest information"
          aria-label="Refresh robot information"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
          </svg>
          Refresh
        </button>
      </div>

      <div class="page-intro-header detail-intro-heading">
        <div class="detail-title-block">
          <div class="detail-meta-pills">
            <span class="fleet-model-pill">${escapeHtml(robot.model || 'SCR Alpha A1')}</span>
            <span class="fleet-serial-tag">Robot ID: ${escapeHtml(robot.id)}</span>
            ${robot.isSimulated ? '<span class="badge-sim-tag">SIMULATION</span>' : ''}
          </div>
          <h1 class="detail-robot-name">${escapeHtml(robot.name || 'Solar Cleaning Robot')}</h1>
          <p class="detail-location-sub">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            ${escapeHtml(siteName)}
          </p>
        </div>

        <div class="detail-header-status-group">
          <div class="status-chip-row">
            <span class="status ${conn.badgeClass}" title="${escapeHtml(conn.description)}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(conn.label)}
            </span>
            <span class="status ${op.badgeClass}" title="${escapeHtml(op.description)}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(op.label)}
            </span>
          </div>
          <span class="detail-header-age">Last update: ${escapeHtml(lastReportAge)}</span>
        </div>
      </div>
    </div>

    <!-- B. Central Robot Operations Visualisation -->
    ${renderRobotMotion(telemetry, robot)}

    <!-- B1. Robot controls -->
    ${renderControlPanel({ robot, telemetry, user })}

    <!-- B2. Robot details -->
    <section class="card equipment-meta-card" aria-label="Robot details">
      <div class="equipment-meta-grid">
        <div class="equipment-meta-item">
          <span class="meta-label">Model</span>
          <strong class="meta-value">${escapeHtml(robot.model || 'SCR Alpha A1')}</strong>
        </div>
        <div class="equipment-meta-item">
          <span class="meta-label">Robot ID</span>
          <strong class="meta-value font-mono">${escapeHtml(robot.id)}</strong>
        </div>
        <div class="equipment-meta-item">
          <span class="meta-label">Location</span>
          <strong class="meta-value">${escapeHtml(siteName)}</strong>
        </div>
        <div class="equipment-meta-item">
          <span class="meta-label">Customer Account</span>
          <strong class="meta-value">${escapeHtml(robot.customerName || 'Registered Customer')}</strong>
        </div>
        ${
          robot.partnerName
            ? `
            <div class="equipment-meta-item">
              <span class="meta-label">Service Partner</span>
              <strong class="meta-value">${escapeHtml(robot.partnerName)}</strong>
            </div>
          `
            : ''
        }
        ${
          robot.commissionedDate
            ? `
            <div class="equipment-meta-item">
              <span class="meta-label">Commissioned</span>
              <strong class="meta-value">${escapeHtml(formatDate(robot.commissionedDate))}</strong>
            </div>
          `
            : ''
        }
      </div>
    </section>

    <!-- C. Current status and safety -->
    <section class="card operational-info-card" aria-labelledby="operational-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Robot status</p>
          <h2 id="operational-title">Status and safety</h2>
        </div>
        <span class="subtle">Based on the robot's latest update</span>
      </div>

      <div class="operational-quad-grid">
        <!-- 1. Connection Diagnostic -->
        <div class="op-diagnostic-tile">
          <div class="op-tile-header">
            <span class="op-tile-label">Connection</span>
            <span class="status ${conn.badgeClass}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(conn.label)}
            </span>
          </div>
          <p class="op-tile-value">${escapeHtml(conn.description)}</p>
          <div class="op-tile-footer">
            <span class="subtle">Last update: ${escapeHtml(lastReportFormatted)}</span>
          </div>
        </div>

        <!-- 2. Operating State Diagnostic -->
        <div class="op-diagnostic-tile">
          <div class="op-tile-header">
            <span class="op-tile-label">Cleaning status</span>
            <span class="status ${op.badgeClass}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(op.label)}
            </span>
          </div>
          <p class="op-tile-value">${escapeHtml(op.description)}</p>
          <div class="op-tile-footer">
            <span class="subtle">Current robot status</span>
          </div>
        </div>

        <!-- 3. Safety Interlock Diagnostic -->
        <div class="op-diagnostic-tile">
          <div class="op-tile-header">
            <span class="op-tile-label">Emergency stop</span>
            <span class="status ${hasEStop ? 'status-offline' : emergencyStop === false && conn.isOnline ? 'status-online' : 'status-stale'}">
              <span class="status-dot" aria-hidden="true"></span>
              ${hasEStop ? 'Active' : emergencyStop === false && conn.isOnline ? 'Not active' : emergencyStop === false ? 'Last reported inactive' : 'Not confirmed'}
            </span>
          </div>
          <p class="op-tile-value">
            ${
              hasEStop
                ? `The robot ${conn.isOnline ? 'reports that' : 'last reported that'} its emergency stop is active. Contact your service partner.`
                : emergencyStop === false && conn.isOnline
                ? 'The robot reports that its emergency stop is not active.'
                : emergencyStop === false
                ? 'The last update reported that the emergency stop was not active. The current status is not confirmed.'
                : 'The robot has not reported its emergency-stop status.'
            }
          </p>
          <div class="op-tile-footer">
            <span class="subtle">Status is shown only when reported</span>
          </div>
        </div>

        <!-- 4. Obstacle Proximity Diagnostic -->
        <div class="op-diagnostic-tile">
          <div class="op-tile-header">
            <span class="op-tile-label">Obstacle check</span>
            <span class="status ${hasObstacle ? 'status-warning' : obstacle === false && conn.isOnline ? 'status-online' : 'status-stale'}">
              <span class="status-dot" aria-hidden="true"></span>
              ${hasObstacle ? 'Obstacle reported' : obstacle === false && conn.isOnline ? 'None reported' : obstacle === false ? 'Last reported clear' : 'Not confirmed'}
            </span>
          </div>
          <p class="op-tile-value">
            ${
              hasObstacle
                ? `The robot ${conn.isOnline ? 'reports an obstacle' : 'last reported an obstacle'}. Contact your service partner if it remains.`
                : obstacle === false && conn.isOnline
                ? 'The robot has not reported an obstacle.'
                : obstacle === false
                ? 'The last update reported no obstacle. The current status is not confirmed.'
                : 'The robot has not reported its obstacle status.'
            }
          </p>
          <div class="op-tile-footer">
            <span class="subtle">Status is shown only when reported</span>
          </div>
        </div>
      </div>
    </section>

    <!-- D. Sensor readings -->
    <section class="card technical-info-card" aria-labelledby="technical-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Latest readings</p>
          <h2 id="technical-title">Sensor readings</h2>
        </div>
        <span class="subtle">Values reported by the robot</span>
      </div>

      <div class="technical-metrics-grid">
        <!-- 1. Ambient & Panel Surface Temperature -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Array Temperature</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"></path>
            </svg>
          </div>
          <strong class="tech-card-value">${displayTelemetryMetric(telemetry?.sensors?.temperatureC ?? telemetry?.temperatureC, ' °C')}</strong>
          <span class="tech-card-desc">Reported panel temperature</span>
        </div>

        <!-- 2. Relative Humidity -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Relative Humidity</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
            </svg>
          </div>
          <strong class="tech-card-value">${displayTelemetryMetric(telemetry?.sensors?.humidityPercent ?? telemetry?.humidityPercent, '%')}</strong>
          <span class="tech-card-desc">Reported air humidity</span>
        </div>

        <!-- 3. Ultrasonic Distance / Array Clearance -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Distance reading</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <strong class="tech-card-value">${displayTelemetryMetric(telemetry?.sensors?.distanceCm ?? telemetry?.distanceCm, ' cm')}</strong>
          <span class="tech-card-desc">Distance measured near the robot</span>
        </div>

        <!-- 4. Drive Motor Powertrain -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Drive system</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
            </svg>
          </div>
          <strong class="tech-card-value">${telemetry?.motors?.running === true ? 'Running' : telemetry?.motors?.running === false ? 'Stopped' : 'Not reported'}</strong>
          <span class="tech-card-desc">Current drive status</span>
        </div>

        <!-- 5. Water Pump Status -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Pump status</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
            </svg>
          </div>
          <strong class="tech-card-value">${escapeHtml(formatPumpStatus(telemetry?.motors?.pumpOn))}</strong>
          <span class="tech-card-desc">${telemetry?.motors?.pumpOn === true ? 'Water pump is currently on' : telemetry?.motors?.pumpOn === false ? 'Water pump is currently off' : 'Reported pump state'}</span>
        </div>

        <!-- 5. Array Travel Position -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Cleaning position</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="4" y1="21" x2="4" y2="14"></line>
              <line x1="4" y1="10" x2="4" y2="3"></line>
              <line x1="12" y1="21" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12" y2="3"></line>
              <line x1="20" y1="21" x2="20" y2="16"></line>
              <line x1="20" y1="12" x2="20" y2="3"></line>
            </svg>
          </div>
          <strong class="tech-card-value">${telemetry?.motion?.isCalibrated && telemetry?.motion?.positionMm != null ? `${(telemetry.motion.positionMm / 1000).toFixed(1)} m` : 'Not reported'}</strong>
          <span class="tech-card-desc">${telemetry?.motion?.travelLengthMm ? `Progress across a ${(telemetry.motion.travelLengthMm / 1000).toFixed(1)} m row` : 'Position along the solar panel row'}</span>
        </div>

        <!-- 6. Maintenance & Health Assessment -->
        <div class="tech-metric-card">
          <div class="tech-card-header">
            <span class="tech-card-label">Service status</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <strong class="tech-card-value capitalize">${escapeHtml(maintenanceStatus && maintenanceStatus !== 'unknown' ? maintenanceStatus : 'Not reported')}</strong>
          <span class="tech-card-desc">${isMaintenanceWarning ? 'Please contact your service partner' : maintenanceStatus === 'healthy' ? 'No service issue reported' : 'No service update has been received'}</span>
        </div>

        ${
          telemetry?.sensors?.batteryPercent != null || telemetry?.batteryPercent != null
            ? `
          <!-- Optional Battery (Only when reported by hardware) -->
          <div class="tech-metric-card">
            <div class="tech-card-header">
              <span class="tech-card-label">Battery Level</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="1" y="6" width="18" height="12" rx="2"></rect>
                <line x1="23" y1="11" x2="23" y2="13"></line>
              </svg>
            </div>
            <strong class="tech-card-value">${displayTelemetryMetric(telemetry?.sensors?.batteryPercent ?? telemetry?.batteryPercent, '%')}</strong>
            <span class="tech-card-desc">Available battery charge</span>
          </div>
        `
            : ''
        }
      </div>
    </section>

    <!-- E. Recent Robot Activity -->
    <section class="card recent-activity-card" aria-labelledby="activity-section-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Recent updates</p>
          <h2 id="activity-section-title">Activity for ${escapeHtml(robot.name || robot.id)}</h2>
        </div>
        <a href="#/activity" class="button button-secondary button-sm" aria-label="Open full activity history">
          View Full History
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </a>
      </div>

      ${
        events.length > 0
          ? `
          <div class="robot-recent-events-list">
            ${events
              .slice(0, 5)
              .map((event) => {
                const title = event.title || event.type || 'System Event';
                const message = event.message || 'Telemetry event logged by robot controller.';
                const timestamp = event.timestamp;
                const isWarn =
                  event.level === 'warn' ||
                  event.level === 'error' ||
                  title.toLowerCase().includes('fault') ||
                  title.toLowerCase().includes('stop') ||
                  title.toLowerCase().includes('error');

                return `
                  <article class="robot-event-row ${isWarn ? 'is-warning' : ''}">
                    <div class="robot-event-dot ${isWarn ? 'dot-warn' : 'dot-info'}" aria-hidden="true"></div>
                    <div class="robot-event-content">
                      <div class="robot-event-head">
                        <strong class="robot-event-title">${escapeHtml(title)}</strong>
                        <time class="robot-event-time">${escapeHtml(formatDate(timestamp))}</time>
                      </div>
                      <p class="robot-event-msg">${escapeHtml(message)}</p>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
          : `
          <div class="empty-activity-box">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
            <p><strong>No Recent Events Recorded</strong></p>
            <span class="subtle">Autonomous cleaning runs and field transitions for this unit will appear here once logged.</span>
          </div>
        `
      }
    </section>
  `;
}
