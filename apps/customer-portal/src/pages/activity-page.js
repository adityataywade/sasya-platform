/**
 * Sasya Innovations — Activity, Cleaning History & Maintenance Page
 * 
 * Provides an industrial-grade customer audit trail featuring:
 * 1. Verified chronological activity timeline with customer-friendly event mapping.
 * 2. Dedicated cleaning cycle history with genuine duration and interruption states.
 * 3. Customer-safe maintenance management respecting database security boundaries.
 * 4. Multi-equipment filtering, category switching, and real-time refresh.
 */

import { formatDate, ageLabel } from '../utils/format.js';
import { escapeHtml } from '../utils/html.js';
import {
  EVENT_CATEGORIES,
  CYCLE_STATES,
  normalizeRobotEvent,
  extractCleaningCycles,
  filterCustomerActivity,
  calculateActivityOverview,
} from '../services/activity-service.js';

// Module-level interactive page state
let pageState = {
  activeTab: 'timeline', // 'timeline' | 'cycles' | 'maintenance'
  activeCategory: EVENT_CATEGORIES.ALL,
  selectedRobotId: 'all',
  dateFilter: 'all', // 'all' | 'today' | 'week' | 'month'
  visibleLimit: 25,
};

/**
 * Reset page state (e.g. on navigation or logout)
 */
export function resetActivityPageState() {
  pageState = {
    activeTab: 'timeline',
    activeCategory: EVENT_CATEGORIES.ALL,
    selectedRobotId: 'all',
    dateFilter: 'all',
    visibleLimit: 25,
  };
}

/**
 * Main render function for Activity & History screen.
 * Supports both object signature and legacy positional parameters.
 */
export function renderActivity(optionsOrEvents = [], maybeLoading = false, maybeError = null) {
  let events = [];
  let robots = [];
  let loading = false;
  let error = null;

  if (Array.isArray(optionsOrEvents)) {
    events = optionsOrEvents;
    loading = Boolean(maybeLoading);
    error = maybeError;
  } else if (optionsOrEvents && typeof optionsOrEvents === 'object') {
    events = optionsOrEvents.events || [];
    robots = optionsOrEvents.robots || [];
    loading = Boolean(optionsOrEvents.loading);
    error = optionsOrEvents.error || null;
  }

  // 1. Loading State
  if (loading) {
    return `
      <div class="activity-page-container" aria-busy="true" aria-label="Loading activity history">
        <div class="page-intro">
          <p class="eyebrow">Your robot updates</p>
          <h1>Activity & History</h1>
          <p>Loading cleaning activity and service updates…</p>
        </div>

        <div class="card skeleton-card" style="min-height: 280px; display: flex; align-items: center; justify-content: center;">
          <div class="loading-state">
            <div class="loading-spinner" aria-hidden="true"></div>
            <p>Loading your activity…</p>
          </div>
        </div>
      </div>
    `;
  }

  // 2. Error State
  if (error) {
    return `
      <div class="activity-page-container">
        <div class="page-intro">
          <p class="eyebrow">Your robot updates</p>
          <h1>Activity & History</h1>
        </div>

        <section class="card error-state" role="alert">
          <div class="error-state-icon" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <h2>Activity could not be loaded</h2>
          <p>Please try again. If the problem continues, contact your service partner.</p>
          <div class="error-actions" style="margin-top: var(--space-4);">
            <button class="button button-primary" id="activity-refresh-action" type="button">
              Try again
            </button>
          </div>
        </section>
      </div>
    `;
  }

  // Robot mapping lookup
  const robotLookup = new Map(robots.map((r) => [r.id, r]));

  // 3. Normalize all incoming raw events safely
  const normalizedEvents = events
    .map((e) => (e.title && e.category ? e : normalizeRobotEvent(e, robotLookup.get(e.robotId))))
    .filter(Boolean)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  // 4. Extract genuine cleaning cycles
  const cleaningCycles = extractCleaningCycles(normalizedEvents);

  // 5. Compute date filter bounds
  let startDate = null;
  const now = Date.now();
  if (pageState.dateFilter === 'today') {
    startDate = new Date(now).setHours(0, 0, 0, 0);
  } else if (pageState.dateFilter === 'week') {
    startDate = now - 7 * 24 * 60 * 60 * 1000;
  } else if (pageState.dateFilter === 'month') {
    startDate = now - 30 * 24 * 60 * 60 * 1000;
  }

  // 6. Filter events for current view
  const filteredEvents = filterCustomerActivity(normalizedEvents, {
    robotId: pageState.selectedRobotId,
    category: pageState.activeCategory,
    startDate,
  });

  // Filter cycles for current robot selection
  const filteredCycles = cleaningCycles.filter((c) => {
    if (pageState.selectedRobotId !== 'all' && c.robotId !== pageState.selectedRobotId) {
      return false;
    }
    if (startDate && c.startTimestamp < startDate) {
      return false;
    }
    return true;
  });

  // 7. Calculate genuine overview counts (never fabricated uptime)
  const overview = calculateActivityOverview(normalizedEvents, cleaningCycles);

  // Visible page slice for timeline
  const visibleEvents = filteredEvents.slice(0, pageState.visibleLimit);
  const hasMore = filteredEvents.length > pageState.visibleLimit;

  return `
    <div class="activity-page-container">
      <!-- ── PAGE HEADER ──────────────────────────────────────── -->
      <header class="activity-header-section">
        <div class="activity-header-top">
          <div class="activity-title-group">
            <span class="eyebrow">Your robot updates</span>
            <h1>Activity & History</h1>
            <p class="activity-header-desc">
              Review cleaning runs, important robot updates, and service records.
            </p>
          </div>

          <div class="activity-header-actions">
            <!-- Refresh Action -->
            <button class="button button-secondary button-sm" id="activity-refresh-action" type="button" title="Refresh activity">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <!-- Filter Controls Bar -->
        <div class="activity-controls-bar">
          <!-- Robot Filter (if multiple assigned) -->
          ${
            robots.length > 0
              ? `
            <div class="control-group">
              <label for="activity-robot-filter" class="control-label">Equipment</label>
              <select id="activity-robot-filter" class="select-input">
                <option value="all" ${pageState.selectedRobotId === 'all' ? 'selected' : ''}>
                  All Assigned Robots (${robots.length})
                </option>
                ${robots
                  .map(
                    (r) => `
                  <option value="${escapeHtml(r.id)}" ${pageState.selectedRobotId === r.id ? 'selected' : ''}>
                    ${escapeHtml(r.name || r.id)} (${escapeHtml(r.id)})
                  </option>
                `
                  )
                  .join('')}
              </select>
            </div>
          `
              : ''
          }

          <!-- Date Filter -->
          <div class="control-group">
            <label for="activity-date-filter" class="control-label">Timeframe</label>
            <select id="activity-date-filter" class="select-input">
              <option value="all" ${pageState.dateFilter === 'all' ? 'selected' : ''}>All Recorded History</option>
              <option value="today" ${pageState.dateFilter === 'today' ? 'selected' : ''}>Today</option>
              <option value="week" ${pageState.dateFilter === 'week' ? 'selected' : ''}>Last 7 Days</option>
              <option value="month" ${pageState.dateFilter === 'month' ? 'selected' : ''}>Last 30 Days</option>
            </select>
          </div>
        </div>
      </header>

      <!-- ── ACTIVITY OVERVIEW CARDS ──────────────────────────── -->
      <section class="activity-overview-grid" aria-label="Activity Metrics Summary">
        <div class="card metric-tile">
          <div class="metric-tile-header">
            <span class="metric-tile-label">Robot updates</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
          </div>
          <strong class="metric-tile-value">${overview.totalEvents}</strong>
          <span class="metric-tile-context">Updates recorded</span>
        </div>

        <div class="card metric-tile">
          <div class="metric-tile-header">
            <span class="metric-tile-label">Completed Cycles</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <strong class="metric-tile-value">${overview.completedCycles}</strong>
          <span class="metric-tile-context">${overview.interruptedCycles ? `${overview.interruptedCycles} stopped early` : 'Cleaning runs completed'}</span>
        </div>

        <div class="card metric-tile">
          <div class="metric-tile-header">
            <span class="metric-tile-label">Safety Alerts</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>
          <strong class="metric-tile-value ${overview.activeAlerts > 0 ? 'status-text-warning' : ''}">${overview.activeAlerts}</strong>
          <span class="metric-tile-context">Alerts reported by your robots</span>
        </div>

        <div class="card metric-tile">
          <div class="metric-tile-header">
            <span class="metric-tile-label">Service updates</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tile-icon" aria-hidden="true">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
            </svg>
          </div>
          <strong class="metric-tile-value">${overview.maintenanceCount}</strong>
          <span class="metric-tile-context">Service records</span>
        </div>
      </section>

      <!-- ── SECTION TABS NAVIGATION ──────────────────────────── -->
      <nav class="activity-section-tabs" aria-label="Activity views">
        <button class="activity-tab-btn ${pageState.activeTab === 'timeline' ? 'is-active' : ''}" data-tab="timeline" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
          </svg>
          Recent activity
          <span class="tab-badge">${filteredEvents.length}</span>
        </button>

        <button class="activity-tab-btn ${pageState.activeTab === 'cycles' ? 'is-active' : ''}" data-tab="cycles" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path>
          </svg>
          Cleaning runs
          <span class="tab-badge">${filteredCycles.length}</span>
        </button>

        <button class="activity-tab-btn ${pageState.activeTab === 'maintenance' ? 'is-active' : ''}" data-tab="maintenance" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
          </svg>
          Maintenance
        </button>
      </nav>

      <!-- ── TAB CONTENT ──────────────────────────────────────── -->
      ${
        pageState.activeTab === 'timeline'
          ? renderTimelineView(visibleEvents, filteredEvents.length, hasMore)
          : pageState.activeTab === 'cycles'
          ? renderCyclesView(filteredCycles)
          : renderMaintenanceView(robots, normalizedEvents)
      }
    </div>
  `;
}

/**
 * Render chronological Activity Timeline view
 */
function renderTimelineView(events, totalFilteredCount, hasMore) {
  return `
    <div class="activity-view-container">
      <!-- Category Filter Pills -->
      <div class="activity-filter-bar">
        <button class="filter-chip ${pageState.activeCategory === EVENT_CATEGORIES.ALL ? 'is-active' : ''}" type="button" data-filter="${EVENT_CATEGORIES.ALL}">
          All Events
        </button>
        <button class="filter-chip ${pageState.activeCategory === EVENT_CATEGORIES.CLEANING ? 'is-active' : ''}" type="button" data-filter="${EVENT_CATEGORIES.CLEANING}">
          Cleaning
        </button>
        <button class="filter-chip ${pageState.activeCategory === EVENT_CATEGORIES.ALERTS ? 'is-active' : ''}" type="button" data-filter="${EVENT_CATEGORIES.ALERTS}">
          Alerts & Safety
        </button>
        <button class="filter-chip ${pageState.activeCategory === EVENT_CATEGORIES.MAINTENANCE ? 'is-active' : ''}" type="button" data-filter="${EVENT_CATEGORIES.MAINTENANCE}">
          Maintenance
        </button>
        <button class="filter-chip ${pageState.activeCategory === EVENT_CATEGORIES.CONNECTIVITY ? 'is-active' : ''}" type="button" data-filter="${EVENT_CATEGORIES.CONNECTIVITY}">
          Connection
        </button>
      </div>

      <section class="card activity-history-card">
        ${
          events.length > 0
            ? `
            <div class="activity-timeline-list" role="feed" aria-label="Chronological event log">
              ${events
                .map((event) => {
                  const severityClass =
                    event.severity === 'danger'
                      ? 'node-danger'
                      : event.severity === 'warning'
                      ? 'node-warning'
                      : event.severity === 'success'
                      ? 'node-success'
                      : 'node-normal';

                  return `
                    <article class="activity-timeline-item ${event.severity === 'danger' ? 'is-danger' : event.severity === 'warning' ? 'is-warning' : ''}">
                      <div class="timeline-indicator" aria-hidden="true">
                        <span class="timeline-node ${severityClass}"></span>
                        <span class="timeline-line"></span>
                      </div>

                      <div class="timeline-content">
                        <div class="timeline-heading-row">
                          <strong class="timeline-title">${escapeHtml(event.title)}</strong>
                          <div class="timeline-time-group">
                            <span class="timeline-age">${escapeHtml(ageLabel(event.timestamp))}</span>
                            <time class="timeline-time" datetime="${new Date(event.timestamp).toISOString()}">
                              ${escapeHtml(event.formattedDate)}
                            </time>
                          </div>
                        </div>

                        <p class="timeline-msg">${escapeHtml(event.message)}</p>

                        <div class="timeline-metadata-row">
                          ${
                            event.robotId
                              ? `<span class="timeline-badge timeline-badge-robot">Robot: ${escapeHtml(event.robotName)}</span>`
                              : ''
                          }
                          <span class="timeline-badge timeline-badge-category">${escapeHtml(event.category)}</span>
                          ${
                            event.metadata?.panelsCleaned != null
                              ? `<span class="timeline-badge timeline-badge-spec">${event.metadata.panelsCleaned} panels</span>`
                              : ''
                          }
                          ${
                            event.metadata?.cycleId
                              ? `<span class="timeline-badge timeline-badge-spec">Cycle #${escapeHtml(event.metadata.cycleId)}</span>`
                              : ''
                          }
                        </div>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>

            ${
              hasMore
                ? `
              <div class="timeline-pagination-bar">
                <button class="button button-secondary" id="activity-load-more" type="button">
                  Load Older Activity (${totalFilteredCount - events.length} remaining)
                </button>
              </div>
            `
                : ''
            }
          `
            : `
            <div class="empty-state">
              <div class="empty-state-icon" aria-hidden="true">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
              </div>
              <h2>No activity yet</h2>
              <p>Updates will appear here when your robot begins cleaning or needs attention.</p>
            </div>
          `
        }
      </section>
    </div>
  `;
}

/**
 * Render dedicated Cleaning Cycles history view (Section 4)
 */
function renderCyclesView(cycles) {
  return `
    <div class="activity-view-container">
      <section class="card cleaning-cycles-card">
        <div class="cycles-header-row">
          <div>
            <h2>Cleaning runs</h2>
            <p class="cycles-subtitle">
              See when each cleaning run started, finished, and how long it took.
            </p>
          </div>
          <span class="badge-count">${cycles.length} Recorded Cycles</span>
        </div>

        ${
          cycles.length > 0
            ? `
            <div class="cycles-list">
              ${cycles
                .map((cycle) => {
                  const stateClass =
                    cycle.state === CYCLE_STATES.COMPLETED
                      ? 'status-running'
                      : cycle.state === CYCLE_STATES.INTERRUPTED
                      ? 'status-warning'
                      : cycle.state === CYCLE_STATES.STOPPED
                      ? 'status-paused'
                      : cycle.state === CYCLE_STATES.IN_PROGRESS
                      ? 'status-running'
                      : 'status-idle';

                  const stateLabel =
                    cycle.state === CYCLE_STATES.COMPLETED
                      ? 'Completed'
                      : cycle.state === CYCLE_STATES.INTERRUPTED
                      ? 'Interrupted'
                      : cycle.state === CYCLE_STATES.STOPPED
                      ? 'Stopped'
                      : cycle.state === CYCLE_STATES.IN_PROGRESS
                      ? 'In Progress'
                      : 'Unknown';

                  return `
                    <article class="cycle-item-card">
                      <div class="cycle-item-top">
                        <div class="cycle-identity">
                          <strong class="cycle-id">${escapeHtml(cycle.id)}</strong>
                          <span class="cycle-robot-name">${escapeHtml(cycle.robotName)}</span>
                        </div>
                        <span class="status ${stateClass}">
                          <span class="status-dot"></span>
                          ${escapeHtml(stateLabel)}
                        </span>
                      </div>

                      <div class="cycle-metrics-grid">
                        <div class="cycle-metric-box">
                          <span class="metric-label">Start Time</span>
                          <strong class="metric-val">${escapeHtml(formatDate(cycle.startTimestamp))}</strong>
                        </div>

                        <div class="cycle-metric-box">
                          <span class="metric-label">Completion Time</span>
                          <strong class="metric-val">
                            ${cycle.completionTimestamp ? escapeHtml(formatDate(cycle.completionTimestamp)) : 'In progress'}
                          </strong>
                        </div>

                        <div class="cycle-metric-box">
                          <span class="metric-label">Duration</span>
                          <strong class="metric-val">
                            ${cycle.durationLabel ? escapeHtml(cycle.durationLabel) : '—'}
                          </strong>
                        </div>

                        <div class="cycle-metric-box">
                          <span class="metric-label">Panels cleaned</span>
                          <strong class="metric-val">
                            ${cycle.panelsCleaned != null ? `${cycle.panelsCleaned} panels` : 'Not reported'}
                          </strong>
                        </div>
                      </div>

                      ${
                        cycle.interruptionReason
                          ? `
                        <div class="cycle-interruption-alert">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="12" y1="8" x2="12" y2="12"></line>
                            <line x1="12" y1="16" x2="12.01" y2="16"></line>
                          </svg>
                          <span><strong>Interruption Note:</strong> ${escapeHtml(cycle.interruptionReason)}</span>
                        </div>
                      `
                          : ''
                      }

                      ${
                        cycle.warnings && cycle.warnings.length > 0
                          ? `
                        <div class="cycle-warnings-list">
                          ${cycle.warnings
                            .map(
                              (w) => `
                            <span class="cycle-warning-tag">
                              ⚠ ${escapeHtml(w.title)} at ${escapeHtml(formatDate(w.timestamp))}
                            </span>
                          `
                            )
                            .join('')}
                        </div>
                      `
                          : ''
                      }
                    </article>
                  `;
                })
                .join('')}
            </div>
          `
            : `
            <div class="empty-state">
              <div class="empty-state-icon" aria-hidden="true">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path>
                </svg>
              </div>
              <h2>No cleaning runs yet</h2>
              <p>Completed cleaning runs will appear here.</p>
            </div>
          `
        }
      </section>
    </div>
  `;
}

/**
 * Render Customer-Safe Maintenance view (Section 5)
 */
function renderMaintenanceView(robots, events) {
  const primaryRobot = robots[0] || null;
  const partnerName = primaryRobot?.partnerName || 'Service partner not assigned';
  const warrantyStatus = primaryRobot?.warrantyStatus || 'Not confirmed';
  const warrantyIsActive = String(warrantyStatus).toLowerCase() === 'active';

  // Extract customer-safe maintenance events from audit stream
  const maintenanceEvents = events.filter(
    (e) => e.category === EVENT_CATEGORIES.MAINTENANCE || e.type.includes('maintenance')
  );

  return `
    <div class="activity-view-container">
      <!-- Certified Partner Information Card -->
      <section class="card maintenance-partner-card">
        <div class="partner-card-header">
          <div class="partner-badge-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div>
            <span class="eyebrow">Service support</span>
            <h2>${escapeHtml(partnerName)}</h2>
            <p class="partner-subtitle">Contact your service partner for maintenance help.</p>
          </div>
        </div>

        <div class="partner-specs-grid">
          <div class="partner-spec-item">
            <span class="spec-label">Response time</span>
            <strong class="spec-value">${escapeHtml(primaryRobot?.serviceLevel || 'Not provided')}</strong>
            <span class="spec-sub">Contact your service partner for details.</span>
          </div>

          <div class="partner-spec-item">
            <span class="spec-label">Warranty</span>
            <strong class="spec-value ${warrantyIsActive ? 'status-text-good' : ''}">${escapeHtml(warrantyStatus)}</strong>
            <span class="spec-sub">Warranty details from your account records.</span>
          </div>

          <div class="partner-spec-item">
            <span class="spec-label">Next service date</span>
            <strong class="spec-value">${primaryRobot?.nextServiceDue ? escapeHtml(formatDate(primaryRobot.nextServiceDue)) : 'Not scheduled'}</strong>
            <span class="spec-sub">Shown when a date has been provided.</span>
          </div>
        </div>
      </section>

      <!-- Customer-Safe Maintenance Records Section -->
      <section class="card maintenance-history-card">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Maintenance</p>
            <h2>Service records</h2>
          </div>
          <span class="badge-count">${maintenanceEvents.length} records</span>
        </div>

        ${
          maintenanceEvents.length > 0
            ? `
            <div class="maintenance-records-list">
              ${maintenanceEvents
                .map(
                  (evt) => `
                <article class="maintenance-entry-item">
                  <div class="entry-icon ${evt.severity === 'success' ? 'is-success' : 'is-info'}" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
                    </svg>
                  </div>

                  <div class="entry-body">
                    <div class="entry-title-row">
                      <strong>${escapeHtml(evt.title)}</strong>
                      <time class="entry-time">${escapeHtml(evt.formattedDate)}</time>
                    </div>
                    <p class="entry-desc">${escapeHtml(evt.message)}</p>
                    <div class="entry-tags">
                      <span class="timeline-badge timeline-badge-robot">${escapeHtml(evt.robotName)}</span>
                      <span class="timeline-badge timeline-badge-category">Certified Service</span>
                    </div>
                  </div>
                </article>
              `
                )
                .join('')}
            </div>
          `
            : `
            <div class="empty-state">
              <div class="empty-state-icon" aria-hidden="true">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
                </svg>
              </div>
              <h2>No service records yet</h2>
              <p>Maintenance updates will appear here when your service partner records a visit.</p>
            </div>
          `
        }

        <div class="maintenance-security-note">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span>
            Only customer-facing maintenance updates are shown here.
          </span>
        </div>
      </section>
    </div>
  `;
}

/**
 * Binds DOM event listeners for Activity & History view.
 * Handles tab navigation, category filtering, robot selection, date filtering, and pagination.
 */
export function bindActivityPage(root, onStateChange) {
  if (!root) return;

  // 1. Tab Navigation
  root.querySelectorAll('.activity-tab-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const tab = e.currentTarget.getAttribute('data-tab');
      if (tab && pageState.activeTab !== tab) {
        pageState.activeTab = tab;
        if (typeof onStateChange === 'function') onStateChange();
      }
    });
  });

  // 2. Category Filter Chips
  root.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      const filter = e.currentTarget.getAttribute('data-filter');
      if (filter && pageState.activeCategory !== filter) {
        pageState.activeCategory = filter;
        pageState.visibleLimit = 25; // reset pagination
        if (typeof onStateChange === 'function') onStateChange();
      }
    });
  });

  // 3. Robot Selection Dropdown
  const robotSelect = root.querySelector('#activity-robot-filter');
  if (robotSelect) {
    robotSelect.addEventListener('change', (e) => {
      pageState.selectedRobotId = e.target.value;
      pageState.visibleLimit = 25;
      if (typeof onStateChange === 'function') onStateChange();
    });
  }

  // 4. Date Selection Dropdown
  const dateSelect = root.querySelector('#activity-date-filter');
  if (dateSelect) {
    dateSelect.addEventListener('change', (e) => {
      pageState.dateFilter = e.target.value;
      pageState.visibleLimit = 25;
      if (typeof onStateChange === 'function') onStateChange();
    });
  }

  // 5. Load More Pagination
  const loadMoreBtn = root.querySelector('#activity-load-more');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      pageState.visibleLimit += 25;
      if (typeof onStateChange === 'function') onStateChange();
    });
  }
}
