/**
 * =======================================================================
 * Sasya Customer Portal — Canonical Telemetry Service
 * =======================================================================
 * Single source of truth for real-time equipment telemetry ingestion,
 * validation, normalization, freshness evaluation, and subscription lifecycle.
 * =======================================================================
 */

import { getDatabase } from '@sasya/firebase-client';
import {
  ROBOT_MACHINE_STATES,
  resolveMachineState,
  formatMachineStateDisplay,
  STALE_TELEMETRY_THRESHOLD_MS,
} from '../utils/robot-state.js';
import { ageLabel } from '../utils/format.js';

export const CANONICAL_SCHEMA_VERSION = 1;
export const STALE_THRESHOLD_MS = STALE_TELEMETRY_THRESHOLD_MS; // 5 minutes

/**
 * Returns the first value that is not undefined, null, or empty string.
 */
function pickFirstPresent(...values) {
  for (const val of values) {
    if (val !== undefined && val !== null && (typeof val !== 'string' || val.trim() !== '')) {
      return val;
    }
  }
  return undefined;
}

/**
 * Validates a numeric measurement within expected physical boundaries.
 * Returns valid number or null if undefined, null, NaN, or out of range.
 */
function sanitizeNumber(val, min = -Infinity, max = Infinity, warnings = [], fieldName = 'metric') {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num)) {
    warnings.push(`${fieldName}: non-numeric value discarded`);
    return null;
  }
  if (num < min || num > max) {
    warnings.push(`${fieldName}: value ${num} outside valid range [${min}, ${max}]`);
    return null;
  }
  return num;
}

/**
 * Normalizes raw timestamp value into epoch milliseconds.
 */
function normalizeTimestamp(rawTimestamp) {
  if (!Number.isFinite(Number(rawTimestamp))) return null;
  const num = Number(rawTimestamp);
  if (num <= 0) return null;
  // If in seconds (< 1e11), convert to milliseconds
  return num < 1e11 ? Math.round(num * 1000) : Math.round(num);
}

/**
 * Normalizes and validates any raw telemetry packet (modern or legacy)
 * into the Canonical Telemetry Model (v1).
 *
 * Guarantees:
 * 1. Missing values are NEVER converted to 0 (temperature, humidity, position, etc. are null).
 * 2. Missing travel length is never assumed to be 15,000 mm.
 * 3. Unconfirmed safety signals are NEVER assumed to be safe.
 * 4. Stale telemetry freezes movement and flags connectivity state.
 *
 * @param {object|null} raw - Raw packet from Firebase Realtime Database
 * @param {object|null} robot - Assigned equipment registry record
 * @param {number} [now=Date.now()] - Current epoch timestamp
 * @returns {object} Canonical Telemetry Model (v1)
 */
export function normalizeTelemetryPayload(raw, robot = null, now = Date.now()) {
  const robotId = raw?.robotId || robot?.id || robot?.robotId || 'unknown';
  const validationErrors = [];
  const warnings = [];

  if (!raw || typeof raw !== 'object') {
    const rawStatus = (robot?.status || 'unknown').toLowerCase();
    const effectiveState = rawStatus === 'maintenance'
      ? ROBOT_MACHINE_STATES.MAINTENANCE
      : ROBOT_MACHINE_STATES.OFFLINE;
    const stateDisplay = formatMachineStateDisplay(effectiveState);

    return {
      schemaVersion: CANONICAL_SCHEMA_VERSION,
      robotId,
      timestamp: null,
      connectivity: {
        connected: false,
        status: 'never_reported',
        lastSeenAt: null,
        packetAgeMs: null,
        latencyMs: null,
        isStale: false,
        isLive: false,
        displayLabel: 'Never Reported',
        badgeClass: 'status-offline',
      },
      operation: {
        state: effectiveState,
        rawStatus: null,
        reportedStatus: null,
        cycleId: null,
        direction: null,
        isOperating: false,
        displayLabel: stateDisplay.label,
        badgeClass: stateDisplay.badgeClass,
      },
      motion: {
        positionMm: null,
        travelLengthMm: null,
        percent: null,
        isCalibrated: false,
        status: 'missing',
        reason: 'No telemetry stream established',
        direction: null,
      },
      safety: {
        emergencyStopActive: null,
        obstacleDetected: null,
        interlockLoopClosed: null,
        isSafetyConfirmed: false,
        hazardIdentified: false,
      },
      sensors: {
        temperatureC: null,
        humidityPercent: null,
        distanceCm: null,
        vibrationLevel: null,
        batteryPercent: null,
      },
      motors: {
        running: null,
        pwm: null,
        state: null,
        pumpOn: null,
      },
      diagnostics: {
        rawSource: 'none',
        validationErrors: ['No telemetry payload received from database'],
        warnings: [],
        maintenanceStatus: robot?.maintenanceStatus || 'unknown',
      },
      // Convenience properties
      status: effectiveState,
      positionMm: null,
      travelLengthMm: null,
      direction: null,
      obstacleDetected: null,
      batteryPercent: null,
      temperatureC: null,
      humidityPercent: null,
    };
  }

  // 1. Determine Payload Source (Legacy sensorData vs Modern robotLatest)
  const isLegacy = raw.temperature_c !== undefined || raw.distance_cm !== undefined || raw.motor_pwm !== undefined;
  const rawSource = isLegacy ? 'sensorData' : 'robotLatest';

  // 2. Validate Timestamp & Connectivity
  const timestamp = normalizeTimestamp(raw.timestamp);
  let connectivityStatus = 'online';
  let isStale = false;
  let isLive = false;
  let packetAgeMs = null;

  if (timestamp === null) {
    connectivityStatus = 'never_reported';
    validationErrors.push('Missing or invalid telemetry timestamp');
  } else {
    packetAgeMs = Math.max(0, now - timestamp);
    if (packetAgeMs > STALE_THRESHOLD_MS) {
      connectivityStatus = 'stale';
      isStale = true;
    } else {
      isLive = true;
    }
  }

  const reportedStatusInput = pickFirstPresent(raw.status, raw.state);
  const reportedStatus = typeof reportedStatusInput === 'string'
    ? reportedStatusInput.toLowerCase().trim()
    : null;
  const rawStatusInput = pickFirstPresent(reportedStatus, robot?.status);
  const rawStatus = typeof rawStatusInput === 'string'
    ? rawStatusInput.toLowerCase().trim()
    : '';
  if (rawStatus === 'offline') {
    connectivityStatus = 'offline';
    isLive = false;
  }

  let connLabel = 'Online';
  let connBadge = 'status-online';
  if (connectivityStatus === 'offline') {
    connLabel = 'Offline';
    connBadge = 'status-offline';
  } else if (connectivityStatus === 'stale') {
    connLabel = 'Update delayed';
    connBadge = 'status-stale';
  } else if (connectivityStatus === 'never_reported') {
    connLabel = 'No update received';
    connBadge = 'status-offline';
  }

  // 3. Motion & Array Calibration Normalization
  // Travel length must come from verified hardware calibration
  const rawTravel = raw.travelLengthMm ?? robot?.travelLengthMm ?? robot?.calibration?.travelLengthMm;
  const travelLengthMm = sanitizeNumber(rawTravel, 100, 200000, warnings, 'travelLengthMm');
  const isCalibrated = travelLengthMm !== null;

  const rawPos = raw.positionMm;
  const positionMm = sanitizeNumber(rawPos, 0, 200000, warnings, 'positionMm');

  let motionStatus = 'missing';
  let motionReason = null;
  let motionPercent = null;
  let validatedDirection = null;

  const rawDir = (raw.direction || '').toLowerCase().trim();
  if (['forward', 'reverse', 'stationary'].includes(rawDir)) {
    validatedDirection = rawDir;
  }

  if (!isCalibrated) {
    motionStatus = 'uncalibrated';
    motionReason = 'Array travel length uncalibrated · Awaiting hardware commissioning calibration';
  } else if (positionMm === null) {
    motionStatus = 'missing';
    motionReason = 'Linear coordinate uncalibrated · Awaiting position encoder telemetry';
  } else if (positionMm > travelLengthMm) {
    motionStatus = 'out_of_bounds';
    motionReason = `Measured coordinate (${positionMm} mm) exceeds calibrated span (0–${travelLengthMm} mm)`;
    warnings.push(motionReason);
  } else {
    motionStatus = 'calibrated';
    motionPercent = Math.min(Math.max(Math.round((positionMm / travelLengthMm) * 100), 0), 100);
    if (!validatedDirection) {
      validatedDirection = motionPercent > 0 && motionPercent < 100 ? 'forward' : 'stationary';
    }
  }

  // 4. Safety Interlock Validation (Strict Conservative Rule)
  // If emergencyStopActive is not explicitly boolean, treat as null (unconfirmed)
  let emergencyStopActive = null;
  const rawEStop = raw.safety?.emergencyStopActive ?? raw.emergencyStopActive ?? raw.eStopActive;
  if (typeof rawEStop === 'boolean') {
    emergencyStopActive = rawEStop;
  } else if (rawEStop !== undefined && rawEStop !== null) {
    emergencyStopActive = Boolean(rawEStop);
  }

  let obstacleDetected = null;
  const rawObstacle = raw.obstacleDetected ?? raw.safety?.obstacleDetected ?? (isLegacy && raw.distance_cm != null && Number(raw.distance_cm) < 20);
  if (typeof rawObstacle === 'boolean') {
    obstacleDetected = rawObstacle;
  }

  const isSafetyConfirmed = emergencyStopActive !== null;
  const hazardIdentified = Boolean(emergencyStopActive === true || obstacleDetected === true);

  // 5. Sensor Measurements (Missing values remain null, never 0)
  const rawTemperature = pickFirstPresent(
    raw.temperatureC,
    raw.panelTemperatureC,
    raw.temperature,
    raw.temperature_c
  );
  const temperatureC = sanitizeNumber(rawTemperature, -20, 80, warnings, 'temperatureC');
  const humidityPercent = sanitizeNumber(raw.ambientHumidityPercent ?? raw.humidityPercent ?? raw.humidity_percent, 0, 100, warnings, 'humidityPercent');
  const distanceCm = sanitizeNumber(raw.distanceCm ?? raw.distance_cm, 0, 500, warnings, 'distanceCm');
  const vibrationLevel = sanitizeNumber(raw.vibrationLevel, 0, 1000, warnings, 'vibrationLevel');
  const batteryPercent = sanitizeNumber(raw.batteryPercent, 0, 100, warnings, 'batteryPercent');

  // 6. Motors & Drive Subsystem
  let motorRunning = null;
  const rawMotorRunning = raw.motors?.running ?? raw.motor_running;
  if (typeof rawMotorRunning === 'boolean') {
    motorRunning = rawMotorRunning;
  }

  let pumpOn = null;
  const rawPumpOn = pickFirstPresent(raw.motors?.pumpOn, raw.pump);
  if (typeof rawPumpOn === 'boolean') {
    pumpOn = rawPumpOn;
  } else if (rawPumpOn !== undefined) {
    warnings.push('motors.pumpOn: non-boolean value discarded');
  }

  const motorPwm = sanitizeNumber(raw.motors?.pwm ?? raw.motor_pwm, 0, 255, warnings, 'motorPwm');
  const motorState = typeof (raw.motors?.state ?? raw.motor_state) === 'string'
    ? String(raw.motors?.state ?? raw.motor_state).toUpperCase().trim()
    : null;

  // 7. Authoritative Machine State Resolution
  const machineState = resolveMachineState(robot, {
    ...raw,
    timestamp,
    status: rawStatus,
    safety: { emergencyStopActive },
  }, null, now);
  const stateDisplay = formatMachineStateDisplay(machineState);
  const isOperating = machineState === ROBOT_MACHINE_STATES.RUNNING;

  return {
    schemaVersion: CANONICAL_SCHEMA_VERSION,
    robotId,
    timestamp,
    connectivity: {
      connected: isLive,
      status: connectivityStatus,
      lastSeenAt: timestamp,
      packetAgeMs,
      latencyMs: packetAgeMs !== null && packetAgeMs < 10000 ? packetAgeMs : null,
      isStale,
      isLive,
      displayLabel: connLabel,
      badgeClass: connBadge,
      ageLabel: ageLabel(timestamp, now),
    },
    operation: {
      state: machineState,
      rawStatus,
      reportedStatus,
      cycleId: raw.cycleId || null,
      direction: validatedDirection,
      isOperating,
      displayLabel: stateDisplay.label,
      badgeClass: stateDisplay.badgeClass,
      tone: stateDisplay.tone,
    },
    motion: {
      positionMm,
      travelLengthMm,
      percent: motionPercent,
      isCalibrated,
      status: motionStatus,
      reason: motionReason,
      direction: validatedDirection,
    },
    safety: {
      emergencyStopActive,
      obstacleDetected,
      interlockLoopClosed: emergencyStopActive === false,
      isSafetyConfirmed,
      hazardIdentified,
    },
    sensors: {
      temperatureC,
      panelTemperatureC: temperatureC,
      humidityPercent,
      ambientHumidityPercent: humidityPercent,
      distanceCm,
      vibrationLevel,
      batteryPercent,
    },
    motors: {
      running: motorRunning,
      pwm: motorPwm,
      state: motorState,
      pumpOn,
    },
    diagnostics: {
      rawSource,
      validationErrors,
      warnings,
      maintenanceStatus: raw.maintenanceStatus || robot?.maintenanceStatus || 'unknown',
    },
    // Top-level backwards compatibility attributes
    status: machineState,
    positionMm,
    travelLengthMm,
    direction: validatedDirection,
    obstacleDetected,
    batteryPercent,
    temperatureC,
    humidityPercent,
    isSimulated: Boolean(raw.isSimulated ?? robot?.isSimulated),
    simulationSessionId: raw.simulationSessionId || null,
  };
}

/**
 * Customer Real-Time Telemetry Service
 * Manages active Firebase RTDB subscriptions to robotLatest/{robotId}.
 */
export class CustomerTelemetryService {
  constructor() {
    this._subscriptions = new Map(); // robotId -> { unsubscribe, ref }
    this._latestNormalized = new Map(); // robotId -> CanonicalTelemetry
    this._listeners = new Map(); // robotId -> Set<callback>
  }

  /**
   * Subscribes to real-time telemetry for an individual robot.
   *
   * @param {string} robotId - Equipment identifier
   * @param {object|null} robotRecord - Robot registry metadata
   * @param {Function} onData - Callback receiving normalized Canonical Telemetry
   * @param {Function} [onError] - Callback receiving connection/permission errors
   * @returns {Promise<Function>} Unsubscribe function
   */
  async subscribe(robotId, robotRecord, onData, onError) {
    if (!robotId) return () => {};

    // Register listener in callback set
    if (!this._listeners.has(robotId)) {
      this._listeners.set(robotId, new Set());
    }
    const listenerSet = this._listeners.get(robotId);
    listenerSet.add(onData);

    // If we already have an active subscription for this robot, emit latest cache and return unsub
    if (this._subscriptions.has(robotId)) {
      const cached = this._latestNormalized.get(robotId);
      if (cached) onData(cached);
      return () => {
        listenerSet.delete(onData);
      };
    }

    try {
      const database = await getDatabase();
      if (!database) {
        throw new Error('Firebase Database client is not initialized.');
      }

      const { ref, onValue, off } = await import('firebase/database');
      const telemetryRef = ref(database, `robotLatest/${robotId}`);

      const unsubscribe = onValue(
        telemetryRef,
        (snapshot) => {
          const raw = snapshot.exists() ? snapshot.val() : null;
          const normalized = normalizeTelemetryPayload(raw, robotRecord);
          this._latestNormalized.set(robotId, normalized);

          // Notify all active listeners for this robot
          const currentListeners = this._listeners.get(robotId);
          if (currentListeners) {
            for (const cb of currentListeners) {
              try {
                cb(normalized);
              } catch (cbErr) {
                console.error(`[TelemetryService] Callback error for ${robotId}:`, cbErr);
              }
            }
          }
        },
        (error) => {
          console.warn(`[TelemetryService] Firebase subscription error for ${robotId}:`, error?.message);
          onError?.(error);
        }
      );

      this._subscriptions.set(robotId, { unsubscribe, telemetryRef, off });

      return () => {
        listenerSet.delete(onData);
        if (listenerSet.size === 0) {
          this.unsubscribe(robotId);
        }
      };
    } catch (err) {
      console.warn(`[TelemetryService] Unable to establish subscription for ${robotId}:`, err?.message);
      onError?.(err);
      return () => {
        listenerSet.delete(onData);
      };
    }
  }

  /**
   * Retrieves the latest cached normalized telemetry record for a robot.
   *
   * @param {string} robotId
   * @returns {object|null}
   */
  getLatest(robotId) {
    return this._latestNormalized.get(robotId) || null;
  }

  /**
   * Unsubscribes a single robot from Firebase listeners.
   */
  unsubscribe(robotId) {
    const sub = this._subscriptions.get(robotId);
    if (sub) {
      try {
        if (typeof sub.unsubscribe === 'function') {
          sub.unsubscribe();
        } else if (sub.off && sub.telemetryRef) {
          sub.off(sub.telemetryRef);
        }
      } catch {
        // Safe unsubscribe ignore
      }
      this._subscriptions.delete(robotId);
    }
    this._listeners.delete(robotId);
    this._latestNormalized.delete(robotId);
  }

  /**
   * Disposes all active subscriptions. Call on customer sign out or unmount.
   */
  dispose() {
    for (const [robotId] of this._subscriptions) {
      this.unsubscribe(robotId);
    }
    this._subscriptions.clear();
    this._listeners.clear();
    this._latestNormalized.clear();
  }
}

// Global Singleton Instance for the Customer Portal Shell
export const telemetryService = new CustomerTelemetryService();
