import { escapeHtml } from '../utils/html.js';
import {
  ageLabel,
  displayTelemetryMetric,
  formatConnectionState,
  formatOperationState,
  formatPumpStatus,
  resolveDisplayOperationStatus,
} from '../utils/format.js';

export function renderRobots(robots = [], telemetryByRobot = {}) {
  const count = robots.length;
  const countLabel = count === 1 ? '1 Unit Assigned' : `${count} Units Assigned`;

  return `
    <div class="page-intro">
      <div class="page-intro-header">
        <div>
          <p class="eyebrow">Your equipment</p>
          <h1>My robots</h1>
        </div>
        <div class="page-intro-actions">
          <span class="badge-count">${countLabel}</span>
          <button
            type="button"
            class="button button-secondary button-sm"
            id="robots-refresh-action"
            title="Refresh equipment telemetry"
            aria-label="Refresh equipment telemetry"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
            </svg>
            Refresh
          </button>
        </div>
      </div>
      <p class="intro-description">
        Check whether your robots are online, see their latest cleaning activity, and review important updates.
      </p>
    </div>

    ${
      count > 0
        ? `
        <div class="robot-fleet-grid">
          ${robots
            .map((robot) => {
              const telemetry = telemetryByRobot[robot.id];
              const conn = formatConnectionState(telemetry);
              const op = formatOperationState(
                resolveDisplayOperationStatus(telemetry, robot, conn)
              );
              const siteName = robot.installationSite || robot.siteName || 'Installation site pending registration';
              const lastSeen = ageLabel(telemetry?.timestamp);

              const emergencyStop = telemetry?.safety?.emergencyStopActive;
              const obstacle = telemetry?.safety?.obstacleDetected ?? telemetry?.obstacleDetected;
              const hasEStop = emergencyStop === true;
              const hasObstacle = obstacle === true;
              const safetyChecksConfirmed =
                conn.isOnline && emergencyStop === false && obstacle === false;
              const isMaintenanceWarning =
                robot.maintenanceStatus === 'warning' || robot.maintenanceStatus === 'critical';

              return `
                <article class="card robot-fleet-card" id="robot-card-${escapeHtml(robot.id)}">
                  <div class="fleet-card-header">
                    <div class="fleet-card-title-group">
                      <div class="fleet-identity-tags">
                        <span class="fleet-model-pill">${escapeHtml(robot.model || 'SCR Alpha A1')}</span>
                        <span class="fleet-serial-tag">ID: ${escapeHtml(robot.id)}</span>
                        ${robot.isSimulated ? '<span class="badge-sim-tag">SIMULATION</span>' : ''}
                      </div>
                      <h2 class="fleet-robot-title">${escapeHtml(robot.name || 'Solar Cleaning Robot')}</h2>
                      <p class="fleet-card-site">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                          <circle cx="12" cy="10" r="3"></circle>
                        </svg>
                        ${escapeHtml(siteName)}
                      </p>
                    </div>

                    <div class="fleet-status-column">
                      <span class="status ${conn.badgeClass}" title="${escapeHtml(conn.description)}">
                        <span class="status-dot" aria-hidden="true"></span>
                        ${escapeHtml(conn.label)}
                      </span>
                      <span class="status ${op.badgeClass}" title="${escapeHtml(op.description)}">
                        <span class="status-dot" aria-hidden="true"></span>
                        ${escapeHtml(op.label)}
                      </span>
                    </div>
                  </div>

                  <!-- Verified Telemetry Summary Row -->
                  <div class="fleet-card-metrics">
                    <div class="fleet-mini-metric">
                      <span class="mini-label">Battery</span>
                      <strong>${displayTelemetryMetric(telemetry?.batteryPercent, '%', 'Not reported')}</strong>
                    </div>
                    <div class="fleet-mini-metric">
                      <span class="mini-label">Panel temperature</span>
                      <strong>${displayTelemetryMetric(telemetry?.sensors?.temperatureC ?? telemetry?.temperatureC, ' °C', 'Not reported')}</strong>
                    </div>
                    <div class="fleet-mini-metric">
                      <span class="mini-label">Pump</span>
                      <strong>${escapeHtml(formatPumpStatus(telemetry?.motors?.pumpOn))}</strong>
                    </div>
                    <div class="fleet-mini-metric">
                      <span class="mini-label">Last Signal</span>
                      <strong title="Timestamp relative age">${escapeHtml(lastSeen)}</strong>
                    </div>
                  </div>

                  <!-- Health / Attention Banner (Only when pertinent) -->
                  <div class="fleet-card-health">
                    ${
                      hasEStop
                        ? `
                        <div class="fleet-health-alert alert-danger">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                          <span><strong>${conn.isOnline ? 'Emergency stop active:' : 'Last report: emergency stop active.'}</strong> Contact your service partner for help.</span>
                        </div>
                      `
                        : hasObstacle
                        ? `
                        <div class="fleet-health-alert alert-warning">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                          <span><strong>${conn.isOnline ? 'Obstacle reported:' : 'Last report: obstacle detected.'}</strong> Contact your service partner if it remains.</span>
                        </div>
                      `
                        : isMaintenanceWarning
                        ? `
                        <div class="fleet-health-alert alert-warning">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
                          <span><strong>Service needed:</strong> Please contact your service partner.</span>
                        </div>
                      `
                        : safetyChecksConfirmed
                        ? `
                        <div class="fleet-health-nominal">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            <span>No safety issues reported in the latest update</span>
                        </div>
                        `
                        : `
                          <div class="fleet-health-nominal">
                            <span>Safety status not confirmed</span>
                          </div>
                      `
                    }
                  </div>

                  <div class="fleet-card-footer">
                    <span class="fleet-footer-hint">Last update: ${escapeHtml(lastSeen)}</span>
                    <a
                      href="#/robots/${encodeURIComponent(robot.id)}"
                      class="button button-primary button-sm"
                      aria-label="View details for ${escapeHtml(robot.name || robot.id)}"
                    >
                      View robot
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    </a>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `
        : `
        <section class="card empty-state" aria-labelledby="no-equipment-title">
          <div class="empty-state-icon" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="4" y="4" width="16" height="16" rx="2"></rect>
              <circle cx="9" cy="9" r="2"></circle>
              <circle cx="15" cy="9" r="2"></circle>
              <path d="M9 15h6"></path>
              <path d="M12 2v2"></path>
            </svg>
          </div>
          <h2 id="no-equipment-title">No robots assigned yet</h2>
          <p>
            Robots will appear here once they have been assigned to your account.
          </p>
          <p class="empty-state-hint">
            If you think a robot is missing, contact your service partner.
          </p>
        </section>
      `
    }
  `;
}
