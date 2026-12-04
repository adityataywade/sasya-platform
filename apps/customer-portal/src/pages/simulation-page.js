/**
 * =======================================================================
 * Sasya Customer Portal — SCR Alpha A1 Simulation Lab
 * =======================================================================
 * Dedicated interactive software demonstration environment for company founders
 * and engineering stakeholders.
 * 
 * Features:
 * - Real-time Digital Twin operational rendering
 * - Simulation control panel (Start, Pause, Resume, Stop, Reset, Offline, Reconnect)
 * - Real website robot controller running in simulation mode
 * - Live data-flow monitor and structured event log
 * - One-click JSON session history export
 * =======================================================================
 */

import { escapeHtml } from '../utils/html.js';
import { ageLabel, formatDate } from '../utils/format.js';
import { renderRobotMotion } from '../components/robot-motion-view.js';
import { renderControlPanel } from '../components/control-panel.js';
import { simulationService, SIM_LIFECYCLE_STATES } from '../services/simulation-service.js';

let activeUnsubscribe = null;
let activeEventUnsubscribe = null;

export function renderSimulationPage({ user }) {
  const state = simulationService.getSimulationState();
  const simRobot = simulationService.getSimulatedRobotRecord();
  const telemetry = simulationService.getLatestTelemetry();
  const isOnline = state.connectionState === 'connected';
  const isRunning = state.lifecycle === SIM_LIFECYCLE_STATES.RUNNING;
  const isPaused = state.lifecycle === SIM_LIFECYCLE_STATES.PAUSED;

  return `
    <div class="simulation-lab-page">
      
      <!-- MANDATORY SIMULATION MODE SAFETY NOTICE -->
      <aside class="simulation-mode-banner" role="status" aria-label="Simulation Mode Alert">
        <div class="sim-banner-pill" aria-hidden="true">SIMULATION MODE</div>
        <div class="sim-banner-content">
          <strong class="sim-banner-heading">SIMULATION MODE — NO PHYSICAL HARDWARE CONNECTED</strong>
          <span class="sim-banner-sub">Virtual SCR Alpha A1 software demonstration. Synthetic telemetry and simulated command acknowledgements only. Zero physical actuators engaged.</span>
        </div>
      </aside>

      <!-- Page Intro Header -->
      <header class="page-intro simulation-intro">
        <div class="page-intro-header">
          <div>
            <p class="eyebrow">Virtual Engineering Prototyping</p>
            <h1 class="sim-page-title">SCR Alpha A1 Simulation Lab</h1>
          </div>
          <div class="page-intro-actions">
            <button
              type="button"
              class="button button-secondary button-sm"
              id="sim-export-json-btn"
              title="Export complete simulation session log as JSON"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Export Session Log (JSON)
            </button>
          </div>
        </div>
        <p class="intro-description">
          Demonstrate the complete Sasya software ecosystem before physical ESP8266 commissioning. Observe synthetic telemetry generation, Firebase test synchronization, website controller dispatch, virtual firmware acknowledgements, and horizontal traversal across the photovoltaic string.
        </p>
      </header>

      <!-- SECTION A: Real-Time Digital Twin Operational View -->
      <section class="sim-section" aria-labelledby="sim-twin-heading">
        <div class="sim-section-header">
          <span class="sim-section-number">1</span>
          <h2 id="sim-twin-heading" class="sim-section-title">Operational Digital Twin (Photovoltaic Traversal)</h2>
        </div>
        <div class="sim-twin-wrapper" id="sim-twin-container">
          ${renderRobotMotion(telemetry, simRobot)}
        </div>
      </section>

      <!-- TWO-COLUMN COCKPIT GRID: CONTROLS & STATUS -->
      <div class="sim-cockpit-grid">
        
        <!-- SECTION B: Simulation Lab Control Panel -->
        <section class="card sim-panel-card" aria-labelledby="sim-controls-heading">
          <div class="sim-panel-header">
            <div>
              <span class="eyebrow">Direct Firmware Emulation</span>
              <h2 id="sim-controls-heading" class="sim-panel-title">Simulation Control Panel</h2>
            </div>
            <span class="status ${isRunning ? 'status-online' : isPaused ? 'status-delayed' : 'status-offline'}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(state.lifecycle)}
            </span>
          </div>

          <p class="sim-panel-desc">
            Directly manipulate the virtual robot lifecycle, step physical traversal, or simulate abnormal network conditions.
          </p>

          <div class="sim-button-group">
            <button
              type="button"
              class="button button-primary sim-btn"
              id="sim-action-start"
              ${isRunning || !isOnline ? 'disabled' : ''}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              Start Simulation
            </button>

            <button
              type="button"
              class="button button-secondary sim-btn"
              id="sim-action-pause"
              ${!isRunning ? 'disabled' : ''}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
              Pause Simulation
            </button>

            <button
              type="button"
              class="button button-secondary sim-btn"
              id="sim-action-resume"
              ${!isPaused || !isOnline ? 'disabled' : ''}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              Resume Simulation
            </button>

            <button
              type="button"
              class="button button-danger sim-btn"
              id="sim-action-stop"
              ${state.lifecycle === SIM_LIFECYCLE_STATES.IDLE || state.lifecycle === SIM_LIFECYCLE_STATES.STOPPED ? 'disabled' : ''}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"></rect></svg>
              Stop Simulation
            </button>

            <button
              type="button"
              class="button button-secondary sim-btn"
              id="sim-action-reset"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
              Reset to Origin (0 mm)
            </button>
          </div>

          <div class="sim-hardware-fault-injection">
            <span class="subtle-caption">Fault Injection & Network Simulation:</span>
            <div class="sim-fault-buttons">
              ${
                isOnline
                  ? `
                <button type="button" class="button button-outline-warning button-sm" id="sim-action-toggle-offline">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"></path><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>
                  Simulate Device Offline
                </button>
              `
                  : `
                <button type="button" class="button button-outline-success button-sm" id="sim-action-toggle-offline">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>
                  Restore Device Connection
                </button>
              `
              }
            </div>
          </div>
        </section>

        <!-- SECTION C: Live Simulation Metrics & Status Grid -->
        <section class="card sim-status-card" aria-labelledby="sim-status-heading">
          <div class="sim-panel-header">
            <div>
              <span class="eyebrow">Virtual Telemetry State</span>
              <h2 id="sim-status-heading" class="sim-panel-title">Simulation Status & Metrics</h2>
            </div>
            <span class="badge-count font-mono">${escapeHtml(state.sessionId.slice(-12))}</span>
          </div>

          <div class="sim-status-grid">
            <div class="sim-metric-cell">
              <span class="metric-caption">Simulated Robot ID</span>
              <span class="metric-value font-mono highlight-id">${escapeHtml(state.robotId)}</span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Connection State</span>
              <span class="metric-value ${isOnline ? 'text-success' : 'text-danger'}">
                ● ${isOnline ? 'Online (Firmware Emulated)' : 'Offline / Link Severed'}
              </span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Horizontal Position</span>
              <span class="metric-value font-mono">
                ${state.positionMm.toLocaleString()} mm <span class="metric-sub">/ ${state.travelLengthMm.toLocaleString()} mm (${state.percent}%)</span>
              </span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Traverse Direction</span>
              <span class="metric-value font-mono">
                ${
                  state.direction === 'forward'
                    ? '►► Forward (Traversing Array)'
                    : state.direction === 'reverse'
                    ? '◄◄ Reverse (Returning to Dock)'
                    : '■ Stationary'
                }
              </span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Brush Roller Speed</span>
              <span class="metric-value font-mono">${state.brushRpm} RPM <span class="metric-sub">(${state.brushCurrentA} A)</span></span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Drive Motor PWM</span>
              <span class="metric-value font-mono">${state.drivePwm} <span class="metric-sub">/ 255</span></span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Telemetry Records</span>
              <span class="metric-value font-mono text-accent">${state.telemetryCount.toLocaleString()} packets</span>
            </div>

            <div class="sim-metric-cell">
              <span class="metric-caption">Commands Processed</span>
              <span class="metric-value font-mono text-accent">${state.commandCount.toLocaleString()} commands</span>
            </div>

            <div class="sim-metric-cell span-full">
              <span class="metric-caption">Last Telemetry Packet</span>
              <span class="metric-value font-mono" title="${formatDate(state.lastTelemetryTimestamp)}">
                ${state.lastTelemetryTimestamp ? `${ageLabel(state.lastTelemetryTimestamp)} (${formatDate(state.lastTelemetryTimestamp)})` : 'Awaiting start'}
              </span>
            </div>
          </div>
        </section>

      </div>

      <!-- SECTION D: Real Website Robot Controller Running Against Simulation -->
      <section class="sim-section" aria-labelledby="sim-controller-heading">
        <div class="sim-section-header">
          <span class="sim-section-number">2</span>
          <h2 id="sim-controller-heading" class="sim-section-title">Customer Operating Controller (Simulation Mode)</h2>
        </div>
        <p class="sim-section-sub">
          This is the exact production website robot controller. In simulation mode, command dispatches are received and processed by the Virtual Robot Command Receiver rather than physical relays.
        </p>
        <div id="sim-controller-container">
          ${renderControlPanel({ robot: simRobot, telemetry, user })}
        </div>
      </section>

      <!-- SECTION E: Live Data-Flow & Event Monitor -->
      <section class="card sim-event-monitor-card" aria-labelledby="sim-events-heading">
        <div class="sim-panel-header">
          <div>
            <div class="vis-eyebrow-row">
              <span class="eyebrow">Live Data-Flow Timeline</span>
              <span class="status-indicator-dot" aria-hidden="true"></span>
            </div>
            <h2 id="sim-events-heading" class="sim-panel-title">Real-Time Event & Dispatch Log</h2>
          </div>
          <span class="badge-count">${simulationService.eventLog.length} Events Logged</span>
        </div>

        <p class="sim-panel-desc">
          Monitors end-to-end data exchange between the website controller, simulation command adapter, virtual robot firmware, and the Firebase test database.
        </p>

        <div class="sim-event-table-container">
          <table class="sim-event-table" aria-label="Simulation event timeline">
            <thead>
              <tr>
                <th scope="col" style="width: 90px;">Time</th>
                <th scope="col" style="width: 140px;">Source</th>
                <th scope="col" style="width: 140px;">Destination</th>
                <th scope="col">Event Type</th>
                <th scope="col" style="width: 160px;">Result</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody id="sim-event-table-body">
              ${renderEventRows(simulationService.eventLog)}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  `;
}

function renderEventRows(events = []) {
  if (events.length === 0) {
    return `
      <tr>
        <td colspan="6" class="sim-empty-row">
          No simulation events recorded yet. Click "Start Simulation" or issue a command through the controller above.
        </td>
      </tr>
    `;
  }

  return events
    .slice(0, 50)
    .map((evt) => {
      const isError = evt.result.includes('Rejected') || evt.result.includes('Offline') || evt.result.includes('Failed');
      const isAck = evt.result.includes('ACK') || evt.result.includes('Accepted') || evt.result.includes('Success');

      return `
        <tr>
          <td class="font-mono text-muted">${escapeHtml(evt.timeFormatted || '')}</td>
          <td><span class="sim-source-tag">${escapeHtml(evt.source || '')}</span></td>
          <td><span class="sim-dest-tag">${escapeHtml(evt.destination || '')}</span></td>
          <td><strong>${escapeHtml(evt.eventType || '')}</strong></td>
          <td>
            <span class="sim-result-pill ${isError ? 'pill-danger' : isAck ? 'pill-success' : 'pill-info'}">
              ${escapeHtml(evt.result || '')}
            </span>
          </td>
          <td class="sim-details-cell text-muted">${escapeHtml(evt.details || '')}</td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Safely unbinds all active simulation subscriptions.
 */
export function unbindSimulationPage() {
  if (typeof activeUnsubscribe === 'function') {
    activeUnsubscribe();
    activeUnsubscribe = null;
  }
  if (typeof activeEventUnsubscribe === 'function') {
    activeEventUnsubscribe();
    activeEventUnsubscribe = null;
  }
}

/**
 * Binds interactivity for the Simulation Lab page.
 */
export function bindSimulationPage(root, onRequestUpdate) {
  if (!root) return;
  const simContainer = root.querySelector('.simulation-lab-page');
  if (!simContainer) {
    unbindSimulationPage();
    return;
  }

  // Bind simulation lifecycle buttons
  root.querySelector('#sim-action-start')?.addEventListener('click', (e) => {
    e.preventDefault();
    try {
      simulationService.startSimulation();
      onRequestUpdate?.();
    } catch (err) {
      alert(err.message);
    }
  });

  root.querySelector('#sim-action-pause')?.addEventListener('click', (e) => {
    e.preventDefault();
    simulationService.pauseSimulation();
    onRequestUpdate?.();
  });

  root.querySelector('#sim-action-resume')?.addEventListener('click', (e) => {
    e.preventDefault();
    simulationService.resumeSimulation();
    onRequestUpdate?.();
  });

  root.querySelector('#sim-action-stop')?.addEventListener('click', (e) => {
    e.preventDefault();
    simulationService.stopSimulation();
    onRequestUpdate?.();
  });

  root.querySelector('#sim-action-reset')?.addEventListener('click', (e) => {
    e.preventDefault();
    simulationService.resetSimulation();
    onRequestUpdate?.();
  });

  root.querySelector('#sim-action-toggle-offline')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (simulationService.connectionState === 'connected') {
      simulationService.simulateDeviceOffline();
    } else {
      simulationService.restoreDeviceConnection();
    }
    onRequestUpdate?.();
  });

  // Export JSON log
  root.querySelector('#sim-export-json-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    const data = simulationService.exportSimulationLog();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sasya-scr-simulation-${simulationService.sessionId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Subscribe to live telemetry and event updates to refresh the UI (only if not already subscribed)
  if (!activeUnsubscribe) {
    activeUnsubscribe = simulationService.subscribeTelemetry(() => {
      // Only re-render if the simulation page is currently active in the DOM
      if (root.querySelector('.simulation-lab-page')) {
        onRequestUpdate?.();
      }
    });
  }

  if (!activeEventUnsubscribe) {
    activeEventUnsubscribe = simulationService.subscribeEvents(() => {
      if (root.querySelector('.simulation-lab-page')) {
        const tbody = root.querySelector('#sim-event-table-body');
        if (tbody) {
          tbody.innerHTML = renderEventRows(simulationService.eventLog);
        }
      }
    });
  }
}

