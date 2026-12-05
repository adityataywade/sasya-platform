import assert from 'node:assert/strict';
import {
  authenticateDevice,
  isNewDevicePacket,
  normalizeDeviceTelemetry,
} from './device-telemetry-contract.js';

const now = Date.now();
const token = 'a'.repeat(64);
const registry = JSON.stringify({
  'esp32-scr-001': {
    robotId: 'SCR-001',
    token,
  },
});
const body = {
  timestamp: now,
  sequence: 1,
  deviceBootId: '0123456789abcdef',
  status: 'unknown',
  temperatureC: 31.5,
  humidityPercent: 45,
  distanceCm: 25,
  obstacleDetected: false,
  batteryPercent: null,
  positionMm: null,
  travelLengthMm: null,
  direction: null,
  motors: { running: null, state: null, pwm: null },
  safety: { emergencyStopActive: null },
  maintenanceStatus: 'unknown',
  wifi: { connected: true, rssi: -58 },
};

assert.deepEqual(
  authenticateDevice('esp32-scr-001', `Bearer ${token}`, registry),
  { robotId: 'SCR-001' }
);
assert.equal(authenticateDevice('esp32-scr-001', 'Bearer wrong-token', registry), null);
assert.equal(authenticateDevice('unknown-device', `Bearer ${token}`, registry), null);
assert.throws(() => authenticateDevice('esp32-scr-001', `Bearer ${token}`, '{'), /valid JSON/);

const packet = normalizeDeviceTelemetry(body, 'SCR-001', now);
assert.equal(packet.record.robotId, 'SCR-001');
assert.equal(packet.record.timestamp, now);
assert.equal(packet.record.isSimulated, false);
assert.equal(packet.record.temperatureC, 31.5);
assert.equal(packet.record.humidityPercent, 45);
assert.equal(packet.record.distanceCm, 25);
assert.equal(packet.record.safety.emergencyStopActive, null);
assert.equal(packet.record.motors.running, null);
assert.equal(packet.record.batteryPercent, null);
assert.equal(packet.sequence, 1);
assert.equal(isNewDevicePacket(null, packet.deviceBootId, packet.sequence), true);
assert.equal(isNewDevicePacket({
  deviceBootId: packet.deviceBootId,
  deviceSequence: 1,
}, packet.deviceBootId, 1), false);
assert.equal(isNewDevicePacket({
  deviceBootId: packet.deviceBootId,
  deviceSequence: 1,
}, packet.deviceBootId, 2), true);
assert.equal(isNewDevicePacket({
  deviceBootId: 'fedcba9876543210',
  deviceSequence: 99,
}, packet.deviceBootId, 1), true);

assert.throws(
  () => normalizeDeviceTelemetry({ ...body, temperatureC: 100 }, 'SCR-001', now),
  /temperatureC must be/
);
assert.throws(
  () => normalizeDeviceTelemetry({ ...body, timestamp: now - 121_000 }, 'SCR-001', now),
  /current Unix epoch/
);
assert.throws(
  () => normalizeDeviceTelemetry({ ...body, robotId: 'SCR-002' }, 'SCR-001', now),
  /does not match/
);
assert.throws(
  () => normalizeDeviceTelemetry({ ...body, isSimulated: true }, 'SCR-001', now),
  /Unsupported telemetry fields/
);

console.log('✓ Device telemetry ingestion authenticates devices, validates packets, and rejects replayed sequences');
