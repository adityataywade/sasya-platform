import { escapeHtml } from '../utils/html.js';
import { ageLabel, formatDate } from '../utils/format.js';
import {
  COMMAND_LIFECYCLE_STATES,
  resolveMachineState,
  getControllerAvailability,
  getPermittedActions,
  formatMachineStateDisplay,
} from '../utils/robot-state.js';
import {
  requestRobotCommand,
  isCommandBackendConfigured,
  subscribeToCommandStatus,
} from '../services/command-service.js';

/**
 * Controller Component State Store (Module-level singleton for active screen)
 */
let controllerState = {
  activeRobotId: null,
  pendingCommand: null, // 'start' | 'pause' | 'resume' | 'stop' | null
  lifecycleState: COMMAND_LIFECYCLE_STATES.IDLE,
  lifecycleMessage: null,
  lifecycleTone: 'neutral', // 'info' | 'success' | 'warning' | 'danger'
  commandId: null,
  confirmDialog: null, // { command, title, message } | null
  unsubscribeCommandStatus: null,
};

/**
 * Resets the controller state (e.g. on navigation)
 */
export function resetControllerState() {
  if (typeof controllerState.unsubscribeCommandStatus === 'function') {
    controllerState.unsubscribeCommandStatus();
  }
  controllerState = {
    activeRobotId: null,
    pendingCommand: null,
    lifecycleState: COMMAND_LIFECYCLE_STATES.IDLE,
    lifecycleMessage: null,
    lifecycleTone: 'neutral',
    commandId: null,
    confirmDialog: null,
    unsubscribeCommandStatus: null,
  };
}

/**
 * Renders the customer controls for an assigned robot.
 *
 * @param {object} params
 * @param {object} params.robot - Assigned robot record
 * @param {object|null} params.telemetry - Live telemetry
 * @param {object|null} params.user - Current authenticated user
 * @returns {string} HTML string
 */
export function renderControlPanel({ robot, telemetry, user }) {
  if (!robot) return '';

  const isConfigured = isCommandBackendConfigured(robot?.id);
  const machineState = resolveMachineState(robot, telemetry, {
    status: controllerState.lifecycleState,
    command: controllerState.pendingCommand,
  });

  const availability = getControllerAvailability({
    machineState,
    telemetry,
    user,
    robot,
    isBackendConfigured: isConfigured,
  });

  const isPending = controllerState.lifecycleState === COMMAND_LIFECYCLE_STATES.REQUESTING ||
                    controllerState.lifecycleState === COMMAND_LIFECYCLE_STATES.ACCEPTED_BY_BACKEND ||
                    controllerState.lifecycleState === COMMAND_LIFECYCLE_STATES.AWAITING_ROBOT_ACK;

  const permissions = getPermittedActions({
    machineState,
    controllerAvailability: availability,
    isCommandPending: isPending,
  });

  const stateDisplay = formatMachineStateDisplay(machineState);
  const lastPacketAge = ageLabel(telemetry?.timestamp);
  const lastPacketDate = formatDate(telemetry?.timestamp);

  return `
    <section class="card robot-control-card" aria-labelledby="controller-heading" id="robot-control-section">
      
      <!-- Controller Header -->
      <div class="control-header-row">
        <div class="control-title-block">
          <div class="control-eyebrow-row">
            <span class="eyebrow">Robot controls</span>
            <span class="control-availability-pill ${availability.available ? 'is-available' : 'is-suspended'}">
              <span class="status-dot" aria-hidden="true"></span>
              ${availability.available ? 'Available' : 'Unavailable'}
            </span>
          </div>
          <h2 id="controller-heading" class="control-main-heading">Cleaning controls</h2>
          <p class="control-sub-heading">
            Start, pause, or stop cleaning for <strong>${escapeHtml(robot.name || robot.id)}</strong>.
          </p>
        </div>

        <div class="control-machine-badge-cluster">
          <div class="control-telemetry-chip">
            <span class="subtle-caption">Cleaning status</span>
            <span class="status ${stateDisplay.badgeClass}">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHtml(stateDisplay.label)}
            </span>
          </div>
          <div class="control-telemetry-chip" title="Last update: ${escapeHtml(lastPacketDate)}">
            <span class="subtle-caption">Last update</span>
            <span class="control-chip-val font-mono">${escapeHtml(lastPacketAge)}</span>
          </div>
        </div>
      </div>

      <!-- Suspension Banner (if unavailable) -->
      ${
        !availability.available
          ? `
        <div class="control-suspension-notice" role="alert">
          <div class="notice-icon-wrap" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <div class="notice-text">
            <strong>Controls unavailable:</strong>
            <span>${escapeHtml(availability.reason)}</span>
          </div>
        </div>
      `
          : ''
      }

      <!-- Command In-Flight / Result Feedback Banner -->
      ${
        controllerState.lifecycleMessage
          ? `
        <div class="command-feedback-banner tone-${controllerState.lifecycleTone}" role="status" aria-live="polite">
          <div class="feedback-icon" aria-hidden="true">
            ${
              isPending
                ? `<div class="loading-spinner-sm" aria-hidden="true"></div>`
                : controllerState.lifecycleTone === 'success'
                ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`
                : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`
            }
          </div>
          <div class="feedback-content">
            <p class="feedback-msg"><strong>${escapeHtml(controllerState.lifecycleMessage)}</strong></p>
            ${
              controllerState.commandId
                ? `<small class="feedback-id font-mono">Tracking ID: ${escapeHtml(controllerState.commandId)}</small>`
                : ''
            }
          </div>
        </div>
      `
          : ''
      }

      <!-- Primary Action Buttons Grid -->
      <div class="control-actions-grid" role="group" aria-label="Robot operations controls">
        
        <!-- 1. Start Cleaning -->
        <div class="control-action-cell">
          <button
            type="button"
            class="button control-btn btn-start ${permissions.canStart ? 'is-enabled' : 'is-disabled'}"
            data-command="start"
            data-robot-id="${escapeHtml(robot.id)}"
            ${permissions.canStart ? '' : 'disabled'}
            title="${escapeHtml(permissions.reasons.start || 'Start a cleaning run')}"
            aria-label="Start cleaning"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
            <span class="btn-label">Start Cleaning</span>
          </button>
          <span class="btn-caption">${escapeHtml(permissions.reasons.start ? 'Currently unavailable' : 'Begin a cleaning run')}</span>
        </div>

        <!-- 2. Pause -->
        <div class="control-action-cell">
          <button
            type="button"
            class="button control-btn btn-pause ${permissions.canPause ? 'is-enabled' : 'is-disabled'}"
            data-command="pause"
            data-robot-id="${escapeHtml(robot.id)}"
            ${permissions.canPause ? '' : 'disabled'}
            title="${escapeHtml(permissions.reasons.pause || 'Pause the current cleaning run')}"
            aria-label="Pause cleaning"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" rx="1"></rect>
              <rect x="14" y="4" width="4" height="16" rx="1"></rect>
            </svg>
            <span class="btn-label">Pause</span>
          </button>
          <span class="btn-caption">${escapeHtml(permissions.reasons.pause ? 'Available while cleaning' : 'Pause the current run')}</span>
        </div>

        <!-- 3. Resume -->
        <div class="control-action-cell">
          <button
            type="button"
            class="button control-btn btn-resume ${permissions.canResume ? 'is-enabled' : 'is-disabled'}"
            data-command="resume"
            data-robot-id="${escapeHtml(robot.id)}"
            ${permissions.canResume ? '' : 'disabled'}
            title="${escapeHtml(permissions.reasons.resume || 'Continue the paused cleaning run')}"
            aria-label="Resume cleaning"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <polygon points="5 4 15 12 5 20 5 4"></polygon>
              <line x1="19" y1="5" x2="19" y2="19"></line>
            </svg>
            <span class="btn-label">Resume</span>
          </button>
          <span class="btn-caption">${escapeHtml(permissions.reasons.resume ? 'Available while paused' : 'Continue cleaning')}</span>
        </div>

        <!-- 4. Stop Cleaning (Controlled Stop) -->
        <div class="control-action-cell">
          <button
            type="button"
            class="button control-btn btn-stop ${permissions.canStop ? 'is-enabled' : 'is-disabled'}"
            data-command="stop"
            data-robot-id="${escapeHtml(robot.id)}"
            ${permissions.canStop ? '' : 'disabled'}
            title="${escapeHtml(permissions.reasons.stop || 'Stop the current cleaning run')}"
            aria-label="Stop cleaning"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
              <rect x="4" y="4" width="16" height="16" rx="2"></rect>
            </svg>
            <span class="btn-label">Stop Cleaning</span>
          </button>
          <span class="btn-caption">${escapeHtml(permissions.reasons.stop ? 'Available while cleaning' : 'End the current run')}</span>
        </div>

      </div>

      <!-- Critical Physical Safety Disclaimer Notice -->
      <div class="control-safety-footer">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
        <p class="safety-disclaimer-text">
          <strong>Safety notice:</strong>
          Stop is not the physical emergency stop. If there is a safety concern, use the emergency stop at the installation site and follow your site's safety procedure.
        </p>
      </div>

      <!-- Confirmation Dialog Modal -->
      ${renderConfirmationModal()}

    </section>
  `;
}

/**
 * Renders the Confirmation Modal if an action is pending customer confirmation.
 */
function renderConfirmationModal() {
  const dialog = controllerState.confirmDialog;
  if (!dialog) return '';

  return `
    <div class="confirm-modal-backdrop" id="command-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div class="confirm-modal-card">
        <div class="confirm-modal-header">
          <div class="confirm-modal-icon tone-${dialog.tone || 'info'}" aria-hidden="true">
            ${
              dialog.command === 'stop'
                ? `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"></rect></svg>`
                : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`
            }
          </div>
          <div>
            <h3 id="confirm-modal-title" class="confirm-modal-title">${escapeHtml(dialog.title)}</h3>
            <p class="confirm-modal-sub">${escapeHtml(dialog.subtitle || 'Please check that it is safe to continue.')}</p>
          </div>
        </div>

        <div class="confirm-modal-body">
          <p class="confirm-desc">${escapeHtml(dialog.message)}</p>
          ${
            dialog.command === 'stop'
              ? `
            <div class="confirm-warning-box">
              <strong>Notice:</strong> This will stop the current cleaning run. It does not replace the physical emergency stop.
            </div>
          `
              : ''
          }
        </div>

        <div class="confirm-modal-actions">
          <button type="button" class="button button-secondary" id="confirm-cancel-action">Cancel</button>
          <button type="button" class="button ${dialog.command === 'stop' ? 'button-danger' : 'button-primary'}" id="confirm-proceed-action" data-confirm-command="${dialog.command}">
            Confirm
          </button>
        </div>
      </div>
    </div>
  `;
}

/**
 * Binds interactivity for the controller (modal clicks, command dispatch, lifecycle tracking).
 *
 * @param {HTMLElement} root - App container
 * @param {Function} onRequestUpdate - Callback when controller state triggers re-render
 */
export function bindControlPanel(root, onRequestUpdate) {
  if (!root) return;

  // 1. Primary Command Button Clicks -> Open Confirmation Dialog
  root.querySelectorAll('[data-command]').forEach((button) => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      const command = button.dataset.command;
      const robotId = button.dataset.robotId;
      if (!command || !robotId || button.disabled) return;

      let title = `Start cleaning?`;
      let subtitle = `Your robot will begin a cleaning run.`;
      let message = `Make sure the robot and solar panel area are clear before starting.`;
      let tone = 'info';

      if (command === 'pause') {
        title = `Pause Cleaning Cycle?`;
        subtitle = `Temporarily halts traverse drive.`;
        message = `The robot will brake on the panel rails and disengage the cleaning brush at its current measured coordinates. You may resume when ready.`;
        tone = 'warning';
      } else if (command === 'resume') {
        title = `Resume Cleaning Cycle?`;
        subtitle = `Continues paused traverse run.`;
        message = `The robot will re-engage drive motors and continue sweeping the remaining section of the solar panel array.`;
        tone = 'info';
      } else if (command === 'stop') {
        title = `Stop Cleaning Run?`;
        subtitle = `Initiates controlled cycle termination.`;
        message = `The robot will safely halt operations and return telemetry to standby. Note: This is an operational stop, not an Emergency Stop.`;
        tone = 'danger';
      }

      controllerState.confirmDialog = { command, robotId, title, subtitle, message, tone };
      onRequestUpdate?.();
    });
  });

  // 2. Cancel Action in Modal
  root.querySelector('#confirm-cancel-action')?.addEventListener('click', (e) => {
    e.preventDefault();
    controllerState.confirmDialog = null;
    onRequestUpdate?.();
  });

  // 3. Confirm & Proceed Action in Modal -> Dispatch to Backend
  root.querySelector('#confirm-proceed-action')?.addEventListener('click', async (e) => {
    e.preventDefault();
    const dialog = controllerState.confirmDialog;
    if (!dialog) return;

    const { command, robotId } = dialog;
    controllerState.confirmDialog = null;
    controllerState.pendingCommand = command;
    controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.REQUESTING;
    controllerState.lifecycleMessage = `Sending ${command.toUpperCase()} request to trusted backend…`;
    controllerState.lifecycleTone = 'info';
    onRequestUpdate?.();

    try {
      // Step A: Dispatch to Authenticated Backend API
      const result = await requestRobotCommand(robotId, command);

      // Step B: Backend Acceptance Confirmation
      controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.ACCEPTED_BY_BACKEND;
      controllerState.commandId = result.commandId || `cmd-${Date.now()}`;
      controllerState.lifecycleMessage = `Request accepted by backend. Awaiting robot hardware acknowledgement…`;
      controllerState.lifecycleTone = 'info';
      onRequestUpdate?.();

      // Step C: Subscribe to Live Command Status in Realtime Database
      if (typeof controllerState.unsubscribeCommandStatus === 'function') {
        controllerState.unsubscribeCommandStatus();
      }

      controllerState.unsubscribeCommandStatus = await subscribeToCommandStatus(
        robotId,
        controllerState.commandId,
        (commandRecord) => {
          if (!commandRecord) return;

          if (commandRecord.status === 'acknowledged') {
            controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.ACKNOWLEDGED;
            controllerState.lifecycleMessage = `Robot hardware acknowledged ${command.toUpperCase()} request. Transitioning machine state…`;
            controllerState.lifecycleTone = 'success';
            onRequestUpdate?.();
          } else if (commandRecord.status === 'completed') {
            controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.IDLE;
            controllerState.pendingCommand = null;
            controllerState.lifecycleMessage = `Operation verified: Machine successfully completed ${command.toUpperCase()} sequence.`;
            controllerState.lifecycleTone = 'success';
            onRequestUpdate?.();
          } else if (commandRecord.status === 'rejected') {
            controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.REJECTED;
            controllerState.pendingCommand = null;
            controllerState.lifecycleMessage = `Command rejected by robot controller: ${commandRecord.reason || 'Hardware precondition not met.'}`;
            controllerState.lifecycleTone = 'danger';
            onRequestUpdate?.();
          }
        },
        (error) => {
          console.warn('[ControlPanel] Telemetry tracking note:', error?.message);
        }
      );

      // Step D: Automatic timeout guard (30 seconds) if robot does not acknowledge
      setTimeout(() => {
        if (
          controllerState.lifecycleState === COMMAND_LIFECYCLE_STATES.ACCEPTED_BY_BACKEND ||
          controllerState.lifecycleState === COMMAND_LIFECYCLE_STATES.AWAITING_ROBOT_ACK
        ) {
          controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.TIMED_OUT;
          controllerState.pendingCommand = null;
          controllerState.lifecycleMessage = `Robot acknowledgement not received within 30 seconds. Machine state cannot be confirmed.`;
          controllerState.lifecycleTone = 'warning';
          onRequestUpdate?.();
        }
      }, 30000);

    } catch (error) {
      // Step E: Rejection or Failure handling
      controllerState.lifecycleState = COMMAND_LIFECYCLE_STATES.FAILED;
      controllerState.pendingCommand = null;
      controllerState.lifecycleMessage = error.message || 'Unable to dispatch command request.';
      controllerState.lifecycleTone = 'danger';
      onRequestUpdate?.();
    }
  });
}
