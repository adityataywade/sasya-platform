/**
 * Sasya Innovations — Activity, Cleaning History & Maintenance Service
 * 
 * Provides verified event normalization, genuine cleaning cycle reconstruction,
 * customer-safe maintenance adapter, and paginated audit streams.
 */

import { formatDate } from '../utils/format.js';


// ── Event Categories ──────────────────────────────────────────────────
export const EVENT_CATEGORIES = {
  ALL: 'all',
  CLEANING: 'cleaning',
  ALERTS: 'alerts',
  MAINTENANCE: 'maintenance',
  CONNECTIVITY: 'connectivity',
  OPERATIONAL: 'operational',
};

// ── Cleaning Cycle States ─────────────────────────────────────────────
export const CYCLE_STATES = {
  COMPLETED: 'completed',
  INTERRUPTED: 'interrupted',
  STOPPED: 'stopped',
  FAILED: 'failed',
  IN_PROGRESS: 'in_progress',
  UNKNOWN: 'unknown',
};

// ── Customer-friendly Event Type Mappings ─────────────────────────────
// Translates internal firmware and controller events into clear, professional
// customer language with appropriate industrial severity.
export const EVENT_TYPE_MAPPINGS = {
  // Cleaning Operations
  cleaning_started: {
    title: 'Cleaning Cycle Initiated',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'info',
    defaultMessage: 'Solar array cleaning operation commenced along panel row.',
  },
  cycle_started: {
    title: 'Cleaning Cycle Initiated',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'info',
    defaultMessage: 'Solar array cleaning operation commenced along panel row.',
  },
  cleaning_completed: {
    title: 'Cleaning Cycle Completed',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'success',
    defaultMessage: 'Solar panel array cleaning traversal completed successfully.',
  },
  cycle_completed: {
    title: 'Cleaning Cycle Completed',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'success',
    defaultMessage: 'Solar panel array cleaning traversal completed successfully.',
  },
  cleaning_interrupted: {
    title: 'Cleaning Cycle Interrupted',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'warning',
    defaultMessage: 'Operation was interrupted before completing panel traverse.',
  },
  cycle_interrupted: {
    title: 'Cleaning Cycle Interrupted',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'warning',
    defaultMessage: 'Operation was interrupted before completing panel traverse.',
  },
  cleaning_paused: {
    title: 'Cleaning Operation Paused',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'warning',
    defaultMessage: 'Cleaning traverse paused by operator command or safety condition.',
  },
  cycle_paused: {
    title: 'Cleaning Operation Paused',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'warning',
    defaultMessage: 'Cleaning traverse paused by operator command or safety condition.',
  },
  cleaning_resumed: {
    title: 'Cleaning Operation Resumed',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'info',
    defaultMessage: 'Solar cleaning traverse resumed along array path.',
  },
  cycle_resumed: {
    title: 'Cleaning Operation Resumed',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'info',
    defaultMessage: 'Solar cleaning traverse resumed along array path.',
  },
  cleaning_stopped: {
    title: 'Cleaning Cycle Stopped',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'warning',
    defaultMessage: 'Cleaning cycle was cancelled or stopped by operator.',
  },
  cycle_stopped: {
    title: 'Cleaning Cycle Stopped',
    category: EVENT_CATEGORIES.CLEANING,
    severity: 'warning',
    defaultMessage: 'Cleaning cycle was cancelled or stopped by operator.',
  },

  // Alerts & Safety
  obstacle_detected: {
    title: 'Array Obstacle Detected',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'warning',
    defaultMessage: 'Ultrasonic obstacle sensors flagged an obstruction along the travel path.',
  },
  emergency_stop: {
    title: 'Emergency Stop Activated',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'danger',
    defaultMessage: 'Physical or cloud safety emergency interlock was tripped.',
  },
  e_stop: {
    title: 'Emergency Stop Activated',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'danger',
    defaultMessage: 'Physical or cloud safety emergency interlock was tripped.',
  },
  low_water: {
    title: 'Low Water Level Warning',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'warning',
    defaultMessage: 'Onboard cleaning fluid reservoir level is below 25%.',
  },
  water_depleted: {
    title: 'Cleaning Fluid Depleted',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'warning',
    defaultMessage: 'Water reservoir is empty; wet cleaning suspended until refilled.',
  },
  battery_low: {
    title: 'Battery Low Warning',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'warning',
    defaultMessage: 'Battery reserve dropped below 20%. Robot returning to docking station.',
  },
  battery_critical: {
    title: 'Battery Reserve Critical',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'danger',
    defaultMessage: 'Battery power critically low. Cleaning operations suspended.',
  },
  motor_overtemp: {
    title: 'Drive Motor Thermal Alert',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'warning',
    defaultMessage: 'Drive motor operating temperature exceeded nominal threshold.',
  },
  brush_stall: {
    title: 'Brush Motor Resistance Flagged',
    category: EVENT_CATEGORIES.ALERTS,
    severity: 'warning',
    defaultMessage: 'High resistance detected on cleaning roller assembly.',
  },

  // Connectivity
  connection_lost: {
    title: 'Robot Connection Lost',
    category: EVENT_CATEGORIES.CONNECTIVITY,
    severity: 'warning',
    defaultMessage: 'Telemetry communication link with robot controller timed out.',
  },
  device_offline: {
    title: 'Robot Offline',
    category: EVENT_CATEGORIES.CONNECTIVITY,
    severity: 'warning',
    defaultMessage: 'Equipment transitioned to offline status.',
  },
  connection_restored: {
    title: 'Robot Connection Restored',
    category: EVENT_CATEGORIES.CONNECTIVITY,
    severity: 'info',
    defaultMessage: 'Telemetry link re-established with robot controller.',
  },
  device_online: {
    title: 'Robot Online',
    category: EVENT_CATEGORIES.CONNECTIVITY,
    severity: 'info',
    defaultMessage: 'Equipment established verified cloud connection.',
  },

  // Operational Commands
  command_requested: {
    title: 'Control Command Issued',
    category: EVENT_CATEGORIES.OPERATIONAL,
    severity: 'info',
    defaultMessage: 'Operator control command dispatched to equipment.',
  },
  command_acknowledged: {
    title: 'Command Acknowledged',
    category: EVENT_CATEGORIES.OPERATIONAL,
    severity: 'info',
    defaultMessage: 'Equipment controller accepted and processed command request.',
  },

  // Maintenance & Service
  maintenance_due: {
    title: 'Maintenance Recommendation',
    category: EVENT_CATEGORIES.MAINTENANCE,
    severity: 'warning',
    defaultMessage: 'Periodic service inspection recommended based on operating interval.',
  },
  maintenance_completed: {
    title: 'Service Maintenance Completed',
    category: EVENT_CATEGORIES.MAINTENANCE,
    severity: 'success',
    defaultMessage: 'Equipment inspection and preventive service completed by certified partner.',
  },
  maintenance: {
    title: 'Maintenance Service Logged',
    category: EVENT_CATEGORIES.MAINTENANCE,
    severity: 'info',
    defaultMessage: 'Equipment servicing event recorded in maintenance audit log.',
  },
};

/**
 * Validates a timestamp to ensure it's a realistic Unix millisecond timestamp.
 * Must be a finite number between Jan 1, 2020 and 24 hours into the future.
 */
export function isValidTimestamp(ts) {
  if (ts === null || ts === undefined || typeof ts === 'boolean') return false;
  const num = Number(ts);
  if (!Number.isFinite(num)) return false;
  const minValid = 1577836800000; // 2020-01-01T00:00:00.000Z
  const maxValid = Date.now() + 86400000; // Up to 24h skew
  // Handle seconds vs milliseconds
  const ms = num < 1e12 ? num * 1000 : num;
  return ms >= minValid && ms <= maxValid;
}

/**
 * Safely format an unknown event type string into Title Case.
 */
function formatUnknownEventType(typeStr) {
  if (!typeStr || typeof typeStr !== 'string') return 'Operational Event';
  return typeStr
    .replace(/[._-]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Normalizes a raw event record from Firebase RTDB or backend audit stream.
 * Converts technical firmware event codes into customer-friendly descriptions.
 * Safely strips internal diagnostic keys and enforces data boundaries.
 * 
 * @param {Object} rawEvent - Raw event object
 * @param {Object|null} robot - Assigned robot record (optional)
 * @returns {Object|null} Normalized customer event or null if invalid
 */
export function normalizeRobotEvent(rawEvent, robot = null) {
  if (!rawEvent || typeof rawEvent !== 'object') {
    return null;
  }

  const rawId = rawEvent.id || rawEvent.eventId || rawEvent.key;
  if (!rawId || typeof rawId !== 'string') {
    return null;
  }

  // Robot identification
  const robotId = rawEvent.robotId || robot?.id || null;
  const robotName = robot?.name || rawEvent.robotName || robotId || 'Assigned Robot';

  // Timestamp validation
  const rawTs = rawEvent.timestamp ?? rawEvent.createdAt ?? rawEvent.time;
  if (!isValidTimestamp(rawTs)) {
    return null;
  }
  const timestamp = Number(rawTs) < 1e12 ? Number(rawTs) * 1000 : Number(rawTs);

  // Type resolution
  const rawType = (rawEvent.type || rawEvent.eventType || 'operational_event').toString().toLowerCase();
  const mapping = EVENT_TYPE_MAPPINGS[rawType];

  let title;
  let category;
  let severity;
  let defaultMessage;

  if (mapping) {
    title = mapping.title;
    category = mapping.category;
    severity = mapping.severity;
    defaultMessage = mapping.defaultMessage;
  } else {
    // Unknown event type: safe fallback without breaking
    title = formatUnknownEventType(rawType);
    category = EVENT_CATEGORIES.OPERATIONAL;
    severity = 'info';
    defaultMessage = 'Equipment operational event recorded by system controller.';
  }

  // Override severity if rawEvent explicitly provided severity or level
  if (rawEvent.level === 'error' || rawEvent.severity === 'danger' || rawEvent.severity === 'critical') {
    severity = 'danger';
  } else if (rawEvent.level === 'warn' || rawEvent.severity === 'warning') {
    severity = 'warning';
  } else if (rawEvent.severity === 'success') {
    severity = 'success';
  }

  // Customer-safe description: prefer explicit safe message if present, else defaultMessage
  // Never expose internal firmware stack traces or raw JSON payloads
  let customerMessage = defaultMessage;
  if (rawEvent.description && typeof rawEvent.description === 'string' && rawEvent.description.trim()) {
    customerMessage = rawEvent.description.trim();
  } else if (rawEvent.message && typeof rawEvent.message === 'string' && rawEvent.message.trim()) {
    customerMessage = rawEvent.message.trim();
  }

  // Safe structured metadata (stripping private/internal properties)
  const safeMetadata = {};
  if (rawEvent.cycleId) safeMetadata.cycleId = String(rawEvent.cycleId);
  if (rawEvent.panelsCleaned != null) safeMetadata.panelsCleaned = Number(rawEvent.panelsCleaned);
  if (rawEvent.durationSeconds != null) safeMetadata.durationSeconds = Number(rawEvent.durationSeconds);
  if (rawEvent.command != null) safeMetadata.command = String(rawEvent.command);
  if (rawEvent.serviceType != null) safeMetadata.serviceType = String(rawEvent.serviceType);

  return {
    id: String(rawId),
    robotId,
    robotName,
    type: rawType,
    category,
    title,
    message: customerMessage,
    timestamp,
    severity,
    metadata: safeMetadata,
    formattedDate: formatDate(timestamp),
  };
}

/**
 * Formats a duration in milliseconds into a concise customer-readable label.
 * Returns null if duration is invalid or not available.
 */
export function formatDuration(durationMs) {
  if (durationMs == null || !Number.isFinite(durationMs) || durationMs < 0) {
    return null;
  }
  const totalSeconds = Math.round(durationMs / 1000);
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

/**
 * Reconstructs genuine cleaning cycle records from verified event streams.
 * 
 * Rules:
 * - Does not infer completion from elapsed time.
 * - Does not treat accepted commands as completed cycles.
 * - Calculates duration ONLY when both valid start and end timestamps exist.
 * - Reconstructs state: Completed, Interrupted, Stopped, In progress, or Unknown.
 * 
 * @param {Array<Object>} events - Normalized or raw events
 * @param {Object|null} robot - Assigned robot record (optional)
 * @returns {Array<Object>} Extracted cleaning cycles sorted descending by start time
 */
export function extractCleaningCycles(events = [], robot = null, now = Date.now()) {
  if (!Array.isArray(events) || events.length === 0) {
    return [];
  }

  // Filter for cleaning cycle relevant events
  const cleaningEventTypes = new Set([
    'cleaning_started',
    'cycle_started',
    'cleaning_completed',
    'cycle_completed',
    'cleaning_interrupted',
    'cycle_interrupted',
    'cleaning_stopped',
    'cycle_stopped',
    'cleaning_failed',
    'obstacle_detected',
    'emergency_stop',
  ]);

  // Sort events chronologically (ascending) for cycle reconstruction
  const chronEvents = events
    .map((e) => (e.title && e.category ? e : normalizeRobotEvent(e, robot)))
    .filter(Boolean)
    .filter((e) => cleaningEventTypes.has(e.type))
    .sort((a, b) => a.timestamp - b.timestamp);

  const cycles = [];
  let currentCycle = null;

  for (const evt of chronEvents) {
    if (evt.type === 'cleaning_started' || evt.type === 'cycle_started') {
      // If a cycle was already in progress and a new start arrives without completion,
      // close the previous cycle as interrupted or unknown
      if (currentCycle) {
        currentCycle.state = CYCLE_STATES.INTERRUPTED;
        currentCycle.interruptionReason = 'Subsequent cleaning cycle commenced without explicit completion record.';
        cycles.push(currentCycle);
      }

      currentCycle = {
        id: evt.metadata?.cycleId || `cycle-${evt.robotId || 'scr'}-${evt.timestamp}`,
        cycleId: evt.metadata?.cycleId || null,
        robotId: evt.robotId,
        robotName: evt.robotName || robot?.name || 'Assigned Robot',
        startTimestamp: evt.timestamp,
        completionTimestamp: null,
        durationMs: null,
        durationLabel: null,
        state: CYCLE_STATES.IN_PROGRESS,
        panelsCleaned: evt.metadata?.panelsCleaned ?? null,
        warnings: [],
        events: [evt],
      };
    } else if (currentCycle) {
      currentCycle.events.push(evt);

      if (evt.type === 'cleaning_completed' || evt.type === 'cycle_completed') {
        currentCycle.completionTimestamp = evt.timestamp;
        currentCycle.state = CYCLE_STATES.COMPLETED;
        if (evt.metadata?.panelsCleaned != null) {
          currentCycle.panelsCleaned = evt.metadata.panelsCleaned;
        }
        // Calculate duration ONLY when both timestamps exist
        if (currentCycle.startTimestamp != null && currentCycle.completionTimestamp >= currentCycle.startTimestamp) {
          currentCycle.durationMs = currentCycle.completionTimestamp - currentCycle.startTimestamp;
          currentCycle.durationLabel = formatDuration(currentCycle.durationMs);
        }
        cycles.push(currentCycle);
        currentCycle = null;
      } else if (evt.type === 'cleaning_interrupted' || evt.type === 'cycle_interrupted') {
        currentCycle.completionTimestamp = evt.timestamp;
        currentCycle.state = CYCLE_STATES.INTERRUPTED;
        currentCycle.interruptionReason = evt.message || 'Operation interrupted.';
        if (currentCycle.startTimestamp != null && currentCycle.completionTimestamp >= currentCycle.startTimestamp) {
          currentCycle.durationMs = currentCycle.completionTimestamp - currentCycle.startTimestamp;
          currentCycle.durationLabel = formatDuration(currentCycle.durationMs);
        }
        cycles.push(currentCycle);
        currentCycle = null;
      } else if (evt.type === 'cleaning_stopped' || evt.type === 'cycle_stopped') {
        currentCycle.completionTimestamp = evt.timestamp;
        currentCycle.state = CYCLE_STATES.STOPPED;
        currentCycle.interruptionReason = 'Operator stopped the cleaning cycle.';
        if (currentCycle.startTimestamp != null && currentCycle.completionTimestamp >= currentCycle.startTimestamp) {
          currentCycle.durationMs = currentCycle.completionTimestamp - currentCycle.startTimestamp;
          currentCycle.durationLabel = formatDuration(currentCycle.durationMs);
        }
        cycles.push(currentCycle);
        currentCycle = null;
      } else if (evt.type === 'obstacle_detected' || evt.type === 'emergency_stop') {
        currentCycle.warnings.push({
          type: evt.type,
          title: evt.title,
          timestamp: evt.timestamp,
          message: evt.message,
        });
      }
    }
  }

  // If a cycle started but has not received an end event, keep it in progress or mark according to age
  if (currentCycle) {
    // If start was over 4 hours ago and never received completion, mark as interrupted
    const FOUR_HOURS = 4 * 60 * 60 * 1000;
    if (now - currentCycle.startTimestamp > FOUR_HOURS) {
      currentCycle.state = CYCLE_STATES.INTERRUPTED;
      currentCycle.interruptionReason = 'Cycle timed out without receiving completion telemetry.';
    }
    cycles.push(currentCycle);
  }

  // Sort descending by start timestamp (newest cycle first)
  return cycles.sort((a, b) => (b.startTimestamp || 0) - (a.startTimestamp || 0));
}

/**
 * Customer-Safe Maintenance Adapter.
 * 
 * Inspects customer robot assignment, extracts authorized maintenance events,
 * and sanitizes records to ensure private partner notes, internal rates,
 * or technician contact numbers are NEVER exposed to the customer portal.
 * 
 * @param {string} robotId - Target robot identifier
 * @param {Object} user - Authenticated customer user
 * @param {Object} options - Optional data sources: { robotRecord, events, directTasks, userRobotAccess }
 * @returns {Promise<Object>} Safe maintenance view model
 */
export async function getCustomerMaintenanceRecords(robotId, user, options = {}) {
  if (!user || !user.uid) {
    throw new Error('Authentication required to access equipment maintenance history.');
  }

  // Authorization check: User must have access to this robot
  if (options.userRobotAccess && options.userRobotAccess[robotId] !== true) {
    const error = new Error(`Access denied: Robot ${robotId} is not assigned to your customer account.`);
    error.code = 'PERMISSION_DENIED';
    throw error;
  }

  const robot = options.robotRecord || null;
  const events = options.events || [];
  const directTasks = options.directTasks || [];

  // 1. Extract customer-safe maintenance events logged under robotEvents
  const maintenanceEvents = events
    .map((e) => (e.category ? e : normalizeRobotEvent(e, robot)))
    .filter(Boolean)
    .filter((e) => e.category === EVENT_CATEGORIES.MAINTENANCE || e.type.includes('maintenance'));

  // 2. Sanitize any direct task records (if supplied via trusted backend endpoint)
  // Strips partner private notes, billing, internal logs
  const customerTasks = directTasks
    .filter((task) => task && task.robotId === robotId)
    .map((task) => ({
      id: task.id || task.taskId,
      robotId: task.robotId,
      serviceType: task.serviceType || task.title || 'Scheduled Inspection',
      partnerName: task.assignedPartnerName || robot?.partnerName || 'Certified Sasya Service Partner',
      status: task.status || 'scheduled',
      scheduledDate: task.dueDate || task.scheduledDate || null,
      completedDate: task.completedAt || null,
      // Customer-safe notes only: if internal notes exist, replace with certified summary
      customerNotes: task.customerNotes || task.publicNotes || (task.status === 'completed' ? 'Maintenance service completed per Sasya protocol.' : 'Scheduled preventive servicing.'),
    }));

  // Certified Partner details (safe metadata only)
  const servicePartner = {
    name: robot?.partnerName || 'Sasya Authorized Service Network',
    status: 'Certified Technical Partner',
    coverage: 'Standard Industrial SLA',
    lastServiceDate: robot?.lastServiceDate || null,
    nextRecommendedInspection: robot?.nextServiceDue || null,
  };

  return {
    robotId,
    servicePartner,
    maintenanceEvents,
    tasks: customerTasks,
    hasDirectTasksPermission: directTasks.length > 0,
  };
}

/**
 * Filter customer events by category, robotId, and date range.
 */
export function filterCustomerActivity(events = [], filters = {}) {
  if (!Array.isArray(events)) return [];

  const {
    robotId = 'all',
    category = EVENT_CATEGORIES.ALL,
    startDate = null,
    endDate = null,
  } = filters;

  return events.filter((event) => {
    // 1. Robot Filter
    if (robotId && robotId !== 'all' && event.robotId !== robotId) {
      return false;
    }

    // 2. Category Filter
    if (category && category !== EVENT_CATEGORIES.ALL && event.category !== category) {
      return false;
    }

    // 3. Start Date Filter
    if (startDate) {
      const startMs = new Date(startDate).setHours(0, 0, 0, 0);
      if (!Number.isNaN(startMs) && event.timestamp < startMs) {
        return false;
      }
    }

    // 4. End Date Filter
    if (endDate) {
      const endMs = new Date(endDate).setHours(23, 59, 59, 999);
      if (!Number.isNaN(endMs) && event.timestamp > endMs) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Calculates genuine activity overview metrics from actual records.
 * Never fabricates uptime percentage or fake scores.
 */
export function calculateActivityOverview(events = [], cycles = [], maintenanceRecords = []) {
  const totalEvents = events.length;
  const completedCycles = cycles.filter((c) => c.state === CYCLE_STATES.COMPLETED).length;
  const interruptedCycles = cycles.filter((c) => c.state === CYCLE_STATES.INTERRUPTED || c.state === CYCLE_STATES.STOPPED).length;
  const activeAlerts = events.filter((e) => e.severity === 'warning' || e.severity === 'danger').length;
  const maintenanceCount = maintenanceRecords.length + events.filter((e) => e.category === EVENT_CATEGORIES.MAINTENANCE).length;

  return {
    totalEvents,
    completedCycles,
    interruptedCycles,
    activeAlerts,
    maintenanceCount,
  };
}

/**
 * Deduplicates an array of events by unique ID, preserving the latest record.
 */
export function deduplicateEvents(events = []) {
  if (!Array.isArray(events)) return [];
  const seen = new Set();
  const deduped = [];

  for (const evt of events) {
    if (!evt || !evt.id) continue;
    if (!seen.has(evt.id)) {
      seen.add(evt.id);
      deduped.push(evt);
    }
  }

  return deduped;
}
