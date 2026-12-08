/**
 * Machine State Model & Command Permissions
 * Central domain logic for determining equipment operating state,
 * controller availability, permitted customer actions, and command lifecycles.
 */

export const ROBOT_MACHINE_STATES = {
  UNKNOWN: 'unknown',
  OFFLINE: 'offline',
  STALE: 'stale',
  IDLE: 'idle',
  STARTING: 'starting',
  RUNNING: 'running',
  PAUSING: 'pausing',
  PAUSED: 'paused',
  RESUMING: 'resuming',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  COMPLETED: 'completed',
  FAULT: 'fault',
  MAINTENANCE: 'maintenance',
};

export const COMMAND_TYPES = {
  START: 'start',
  PAUSE: 'pause',
  RESUME: 'resume',
  STOP: 'stop',
};

export const COMMAND_LIFECYCLE_STATES = {
  IDLE: 'idle',
  REQUESTING: 'requesting',
  ACCEPTED_BY_BACKEND: 'accepted_by_backend',
  AWAITING_ROBOT_ACK: 'awaiting_robot_ack',
  ACKNOWLEDGED: 'acknowledged',
  REJECTED: 'rejected',
  TIMED_OUT: 'timed_out',
  FAILED: 'failed',
};

/** Telemetry freshness threshold (5 minutes) */
export const STALE_TELEMETRY_THRESHOLD_MS = 5 * 60 * 1000;

/**
 * Resolves the authoritative physical machine state from verified telemetry and robot metadata.
 * Does NOT treat client visual states as verified machine states.
 */
export function resolveMachineState(robot, telemetry, activeCommand = null, now = Date.now()) {
  if (!robot && !telemetry) {
    return ROBOT_MACHINE_STATES.UNKNOWN;
  }

  // If telemetry is completely missing or timestamp is null
  if (!telemetry || telemetry.timestamp === null || telemetry.timestamp === undefined) {
    const rawStatus = (robot?.status || '').toLowerCase();
    if (rawStatus === 'maintenance') return ROBOT_MACHINE_STATES.MAINTENANCE;
    return ROBOT_MACHINE_STATES.OFFLINE;
  }

  // Check telemetry freshness
  const packetAgeMs = now - Number(telemetry.timestamp);
  if (!Number.isFinite(packetAgeMs) || packetAgeMs > STALE_TELEMETRY_THRESHOLD_MS) {
    return ROBOT_MACHINE_STATES.STALE;
  }

  // Hardware safety check (Emergency Stop physical loop)
  const isEStopActive = Boolean(
    telemetry.safety?.emergencyStopActive === true ||
    telemetry.emergencyStopActive === true
  );
  if (isEStopActive) {
    return ROBOT_MACHINE_STATES.FAULT;
  }

  // Hardware fault condition
  const rawStatusInput = [telemetry.status, telemetry.state, robot?.status].find(
    (v) => v !== undefined && v !== null && (typeof v !== 'string' || v.trim() !== '')
  );
  const rawStatus = typeof rawStatusInput === 'string'
    ? rawStatusInput.toLowerCase().trim()
    : '';
  const maintenanceStatus = (telemetry.maintenanceStatus || robot?.maintenanceStatus || '').toLowerCase();
  if (rawStatus === 'fault' || rawStatus === 'error' || maintenanceStatus === 'critical') {
    return ROBOT_MACHINE_STATES.FAULT;
  }

  if (rawStatus === 'maintenance') {
    return ROBOT_MACHINE_STATES.MAINTENANCE;
  }

  // In-flight command transitions: If backend has accepted a command and is awaiting robot transition
  if (activeCommand && activeCommand.status === 'awaiting_robot_ack') {
    if (activeCommand.command === COMMAND_TYPES.START) return ROBOT_MACHINE_STATES.STARTING;
    if (activeCommand.command === COMMAND_TYPES.PAUSE) return ROBOT_MACHINE_STATES.PAUSING;
    if (activeCommand.command === COMMAND_TYPES.RESUME) return ROBOT_MACHINE_STATES.RESUMING;
    if (activeCommand.command === COMMAND_TYPES.STOP) return ROBOT_MACHINE_STATES.STOPPING;
  }

  // Authoritative physical operating states
  if (
    rawStatus === 'cleaning' ||
    rawStatus === 'running' ||
    rawStatus === 'moving_forward' ||
    rawStatus === 'moving_backward' ||
    rawStatus === 'moving_reverse' ||
    rawStatus === 'moving'
  ) {
    return ROBOT_MACHINE_STATES.RUNNING;
  }

  if (rawStatus === 'paused') {
    return ROBOT_MACHINE_STATES.PAUSED;
  }

  if (rawStatus === 'completed') {
    return ROBOT_MACHINE_STATES.COMPLETED;
  }

  if (rawStatus === 'stopped') {
    return ROBOT_MACHINE_STATES.STOPPED;
  }

  if (rawStatus === 'idle' || rawStatus === 'online') {
    return ROBOT_MACHINE_STATES.IDLE;
  }

  if (rawStatus === 'offline') {
    return ROBOT_MACHINE_STATES.OFFLINE;
  }

  return ROBOT_MACHINE_STATES.UNKNOWN;
}

/**
 * Evaluates whether the controller is available for customer interaction.
 *
 * Strict prerequisites:
 * 1. Authenticated customer session exists.
 * 2. Robot record is assigned.
 * 3. Machine state is not offline, stale, unknown, fault, or maintenance.
 * 4. Hardware emergency-stop is not active.
 * 5. Telemetry stream is live and fresh.
 * 6. Trusted command backend is configured.
 */
export function getControllerAvailability({
  machineState,
  telemetry,
  user,
  robot,
  isBackendConfigured = true,
}) {
  if (!user) {
    return {
      available: false,
      code: 'UNAUTHENTICATED',
      reason: 'Sign in to access equipment controls.',
    };
  }

  if (!robot || !robot.id) {
    return {
      available: false,
      code: 'UNASSIGNED',
      reason: 'Selected equipment is not assigned to your customer account.',
    };
  }

  if (!isBackendConfigured) {
    return {
      available: false,
      code: 'BACKEND_NOT_CONFIGURED',
      reason: 'Online controls are not available for this robot yet. Please contact your service partner.',
    };
  }

  if (!telemetry || telemetry.timestamp === null) {
    return {
      available: false,
      code: 'TELEMETRY_OFFLINE',
      reason: 'The robot is offline. Controls will be available when it reconnects.',
    };
  }

  const packetAgeMs = Date.now() - Number(telemetry.timestamp);
  if (packetAgeMs > STALE_TELEMETRY_THRESHOLD_MS) {
    return {
      available: false,
      code: 'TELEMETRY_STALE',
      reason: 'The robot has not sent a recent update. Controls are paused until its status is confirmed.',
    };
  }

  if (telemetry.safety?.emergencyStopActive === true || telemetry.emergencyStopActive === true) {
    return {
      available: false,
      code: 'ESTOP_ACTIVE',
      reason: 'The robot reports that its emergency stop is active. Contact your service partner for help.',
    };
  }

  if (machineState === ROBOT_MACHINE_STATES.FAULT) {
    return {
      available: false,
      code: 'MACHINE_FAULT',
      reason: 'The robot reported a problem. Controls are unavailable until it has been checked.',
    };
  }

  if (machineState === ROBOT_MACHINE_STATES.MAINTENANCE) {
    return {
      available: false,
      code: 'UNDER_MAINTENANCE',
      reason: 'The robot is being serviced. Controls will be available when service is complete.',
    };
  }

  if (machineState === ROBOT_MACHINE_STATES.OFFLINE) {
    return {
      available: false,
      code: 'EQUIPMENT_OFFLINE',
      reason: 'The robot is offline. Controls will be available when it reconnects.',
    };
  }

  if (machineState === ROBOT_MACHINE_STATES.UNKNOWN) {
    return {
      available: false,
      code: 'STATE_UNKNOWN',
      reason: 'The robot status is not confirmed. Controls are paused until it sends an update.',
    };
  }

  return {
    available: true,
    code: 'READY',
    reason: null,
  };
}

/**
 * Determines permitted customer actions based on machine state and controller availability.
 * A button is never enabled if the machine state or safety policy disallows it.
 */
export function getPermittedActions({
  machineState,
  controllerAvailability,
  isCommandPending = false,
}) {
  const result = {
    canStart: false,
    canPause: false,
    canResume: false,
    canStop: false,
    reasons: {
      start: null,
      pause: null,
      resume: null,
      stop: null,
    },
  };

  // If controller is globally unavailable or a command is currently in-flight
  if (!controllerAvailability.available) {
    result.reasons.start = controllerAvailability.reason;
    result.reasons.pause = controllerAvailability.reason;
    result.reasons.resume = controllerAvailability.reason;
    result.reasons.stop = controllerAvailability.reason;
    return result;
  }

  if (isCommandPending) {
    const pendingMsg = 'A command is currently being processed. Please wait.';
    result.reasons.start = pendingMsg;
    result.reasons.pause = pendingMsg;
    result.reasons.resume = pendingMsg;
    result.reasons.stop = pendingMsg;
    return result;
  }

  // START: Only when machine is idle, stopped, or completed
  if ([ROBOT_MACHINE_STATES.IDLE, ROBOT_MACHINE_STATES.COMPLETED, ROBOT_MACHINE_STATES.STOPPED].includes(machineState)) {
    result.canStart = true;
  } else {
    result.reasons.start = `Start is only available when the machine is idle or ready (current state: ${machineState}).`;
  }

  // PAUSE: Only when machine is actively running
  if (machineState === ROBOT_MACHINE_STATES.RUNNING) {
    result.canPause = true;
  } else {
    result.reasons.pause = `Pause is only available when a cleaning cycle is in progress (current state: ${machineState}).`;
  }

  // RESUME: Only when machine is paused
  if (machineState === ROBOT_MACHINE_STATES.PAUSED) {
    result.canResume = true;
  } else {
    result.reasons.resume = `Resume is only available when the cycle is paused (current state: ${machineState}).`;
  }

  // STOP: Available when machine is running, paused, or transitioning
  if ([ROBOT_MACHINE_STATES.RUNNING, ROBOT_MACHINE_STATES.PAUSED].includes(machineState)) {
    result.canStop = true;
  } else {
    result.reasons.stop = `Controlled stop is only available during an active or paused cleaning run.`;
  }

  return result;
}

/**
 * Returns human-readable label and styling classes for machine state badges.
 */
export function formatMachineStateDisplay(state) {
  switch (state) {
    case ROBOT_MACHINE_STATES.RUNNING:
      return { label: 'Cleaning', badgeClass: 'badge-status-cleaning', tone: 'success' };
    case ROBOT_MACHINE_STATES.STARTING:
      return { label: 'Starting Run…', badgeClass: 'badge-status-delayed', tone: 'info' };
    case ROBOT_MACHINE_STATES.PAUSING:
      return { label: 'Pausing…', badgeClass: 'badge-status-delayed', tone: 'warning' };
    case ROBOT_MACHINE_STATES.PAUSED:
      return { label: 'Paused', badgeClass: 'badge-status-idle', tone: 'warning' };
    case ROBOT_MACHINE_STATES.RESUMING:
      return { label: 'Resuming Run…', badgeClass: 'badge-status-delayed', tone: 'info' };
    case ROBOT_MACHINE_STATES.STOPPING:
      return { label: 'Stopping Run…', badgeClass: 'badge-status-danger', tone: 'warning' };
    case ROBOT_MACHINE_STATES.STOPPED:
      return { label: 'Stopped', badgeClass: 'badge-status-idle', tone: 'neutral' };
    case ROBOT_MACHINE_STATES.IDLE:
      return { label: 'Ready', badgeClass: 'badge-status-idle', tone: 'neutral' };
    case ROBOT_MACHINE_STATES.COMPLETED:
      return { label: 'Cleaning complete', badgeClass: 'badge-status-cleaning', tone: 'success' };
    case ROBOT_MACHINE_STATES.STALE:
      return { label: 'Update delayed', badgeClass: 'badge-status-delayed', tone: 'warning' };
    case ROBOT_MACHINE_STATES.FAULT:
      return { label: 'Needs attention', badgeClass: 'badge-status-danger', tone: 'danger' };
    case ROBOT_MACHINE_STATES.MAINTENANCE:
      return { label: 'Service needed', badgeClass: 'badge-status-danger', tone: 'neutral' };
    case ROBOT_MACHINE_STATES.OFFLINE:
    default:
      return { label: 'Offline', badgeClass: 'badge-status-offline', tone: 'neutral' };
  }
}
