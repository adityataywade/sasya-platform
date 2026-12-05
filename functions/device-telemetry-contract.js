import { timingSafeEqual } from 'node:crypto';

const ROBOT_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const BOOT_ID_PATTERN = /^[a-f0-9]{16}$/i;
const STATUSES = new Set([
  'unknown',
  'idle',
  'cleaning',
  'running',
  'paused',
  'completed',
  'maintenance',
  'offline',
  'fault',
]);
const DIRECTIONS = new Set(['forward', 'reverse', 'stationary']);
const MAINTENANCE_STATES = new Set(['unknown', 'healthy', 'warning', 'critical']);
const ALLOWED_FIELDS = new Set([
  'robotId',
  'timestamp',
  'sequence',
  'deviceBootId',
  'status',
  'temperatureC',
  'humidityPercent',
  'distanceCm',
  'batteryPercent',
  'positionMm',
  'travelLengthMm',
  'direction',
  'motors',
  'safety',
  'obstacleDetected',
  'maintenanceStatus',
  'wifi',
]);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function optionalNumber(value, name, min, max) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new TypeError(`${name} must be a finite number between ${min} and ${max}, or null.`);
  }
  return value;
}

function optionalBoolean(value, name) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'boolean') {
    throw new TypeError(`${name} must be a boolean or null.`);
  }
  return value;
}

function readRegistry(registryJson) {
  let registry;
  try {
    registry = JSON.parse(registryJson);
  } catch {
    throw new Error('DEVICE_INGEST_REGISTRY must be valid JSON.');
  }
  if (!isRecord(registry)) {
    throw new Error('DEVICE_INGEST_REGISTRY must contain a device map.');
  }
  return registry;
}

function equalSecret(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  const actualBytes = Buffer.from(actual, 'utf8');
  const expectedBytes = Buffer.from(expected, 'utf8');
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export function authenticateDevice(deviceId, authorization, registryJson) {
  if (typeof deviceId !== 'string' || !DEVICE_ID_PATTERN.test(deviceId)) return null;

  const registry = readRegistry(registryJson);
  const device = registry[deviceId];
  if (
    !isRecord(device) ||
    typeof device.robotId !== 'string' ||
    !ROBOT_ID_PATTERN.test(device.robotId) ||
    typeof device.token !== 'string' ||
    device.token.length < 32
  ) {
    return null;
  }

  const match = typeof authorization === 'string'
    ? authorization.match(/^Bearer ([^\s]+)$/i)
    : null;
  if (!match || !equalSecret(match[1], device.token)) return null;

  return { robotId: device.robotId };
}

export function normalizeDeviceTelemetry(body, robotId, now = Date.now()) {
  if (!isRecord(body)) throw new TypeError('Request body must be a JSON object.');
  if (!ROBOT_ID_PATTERN.test(robotId)) throw new TypeError('Configured robot ID is invalid.');

  const unknownFields = Object.keys(body).filter((key) => !ALLOWED_FIELDS.has(key));
  if (unknownFields.length > 0) throw new TypeError(`Unsupported telemetry fields: ${unknownFields.join(', ')}.`);
  if (body.robotId !== undefined && body.robotId !== robotId) {
    throw new TypeError('Packet robotId does not match the device assignment.');
  }
  if (!Number.isSafeInteger(body.timestamp) || Math.abs(now - body.timestamp) > 120_000) {
    throw new TypeError('timestamp must be a current Unix epoch value in milliseconds.');
  }
  if (!Number.isSafeInteger(body.sequence) || body.sequence < 1) {
    throw new TypeError('sequence must be a positive safe integer.');
  }
  if (typeof body.deviceBootId !== 'string' || !BOOT_ID_PATTERN.test(body.deviceBootId)) {
    throw new TypeError('deviceBootId must be a 16-character hexadecimal identifier.');
  }

  const status = body.status ?? 'unknown';
  if (typeof status !== 'string' || !STATUSES.has(status.toLowerCase())) {
    throw new TypeError('status is not supported.');
  }

  const direction = body.direction ?? null;
  if (direction !== null && (typeof direction !== 'string' || !DIRECTIONS.has(direction.toLowerCase()))) {
    throw new TypeError('direction is not supported.');
  }

  const maintenanceStatus = body.maintenanceStatus ?? 'unknown';
  if (
    typeof maintenanceStatus !== 'string' ||
    !MAINTENANCE_STATES.has(maintenanceStatus.toLowerCase())
  ) {
    throw new TypeError('maintenanceStatus is not supported.');
  }

  const motors = body.motors ?? {};
  const safety = body.safety ?? {};
  const wifi = body.wifi ?? {};
  if (!isRecord(motors) || !isRecord(safety) || !isRecord(wifi)) {
    throw new TypeError('motors, safety, and wifi must be JSON objects when provided.');
  }

  const obstacleValue = body.obstacleDetected ?? safety.obstacleDetected;
  const timestamp = Math.trunc(now);

  return {
    record: {
      robotId,
      timestamp,
      isSimulated: false,
      status: status.toLowerCase(),
      temperatureC: optionalNumber(body.temperatureC, 'temperatureC', -20, 80),
      humidityPercent: optionalNumber(body.humidityPercent, 'humidityPercent', 0, 100),
      distanceCm: optionalNumber(body.distanceCm, 'distanceCm', 0, 500),
      batteryPercent: optionalNumber(body.batteryPercent, 'batteryPercent', 0, 100),
      positionMm: optionalNumber(body.positionMm, 'positionMm', 0, 200_000),
      travelLengthMm: optionalNumber(body.travelLengthMm, 'travelLengthMm', 100, 200_000),
      direction: direction === null ? null : direction.toLowerCase(),
      obstacleDetected: optionalBoolean(obstacleValue, 'obstacleDetected'),
      safety: {
        emergencyStopActive: optionalBoolean(safety.emergencyStopActive, 'safety.emergencyStopActive'),
        obstacleDetected: optionalBoolean(obstacleValue, 'safety.obstacleDetected'),
      },
      motors: {
        running: optionalBoolean(motors.running, 'motors.running'),
        state: typeof motors.state === 'string' && motors.state.trim()
          ? motors.state.trim().toUpperCase().slice(0, 32)
          : null,
        pwm: optionalNumber(motors.pwm, 'motors.pwm', 0, 255),
      },
      maintenanceStatus: maintenanceStatus.toLowerCase(),
      wifi: {
        connected: optionalBoolean(wifi.connected, 'wifi.connected'),
        rssi: optionalNumber(wifi.rssi, 'wifi.rssi', -120, 0),
      },
    },
    deviceBootId: body.deviceBootId,
    sequence: body.sequence,
  };
}

export function isNewDevicePacket(current, deviceBootId, sequence) {
  if (!isRecord(current) || current.deviceBootId !== deviceBootId) return true;
  return !Number.isSafeInteger(current.deviceSequence) || sequence > current.deviceSequence;
}
