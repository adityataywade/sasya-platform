import assert from 'node:assert/strict';
import { normalizeLegacySensorData } from '../functions/sensor-data-bridge.js';
import { normalizeTelemetryPayload } from '../apps/customer-portal/src/services/telemetry-service.js';

const timestamp = Date.now();
const sensorData = {
  humidity_percent: 53.1,
  motor_pwm: 101,
  motor_running: true,
  motor_state: 'Running',
  temperature_c: 29.3,
  uptime_ms: 685132,
};

const bridged = normalizeLegacySensorData(sensorData, 'SCR-001', timestamp);
assert.deepEqual(bridged, {
  robotId: 'SCR-001',
  timestamp,
  humidityPercent: 53.1,
  motors: {
    pwm: 101,
    running: true,
    state: 'RUNNING',
  },
  status: 'running',
  temperatureC: 29.3,
});

const portalTelemetry = normalizeTelemetryPayload(bridged, { id: 'SCR-001' }, timestamp);
assert.equal(portalTelemetry.robotId, 'SCR-001');
assert.equal(portalTelemetry.sensors.temperatureC, 29.3);
assert.equal(portalTelemetry.sensors.humidityPercent, 53.1);
assert.equal(portalTelemetry.motors.running, true);
assert.equal(portalTelemetry.motors.pwm, 101);
assert.equal(portalTelemetry.connectivity.isLive, true);

assert.equal(
  normalizeLegacySensorData({ uptime_ms: 9000 }, 'SCR-001', timestamp),
  null,
  'Uptime by itself is not a sensor measurement'
);
assert.equal(
  normalizeLegacySensorData({ temperature_c: 100 }, 'SCR-001', timestamp),
  null,
  'Out-of-range readings are not forwarded'
);
assert.throws(
  () => normalizeLegacySensorData(sensorData, 'bad/path', timestamp),
  /valid robot ID/
);
assert.throws(
  () => normalizeLegacySensorData(sensorData, 'SCR-001', 0),
  /event timestamp/
);

console.log('✓ Legacy sensorData updates bridge to live SCR-001 portal telemetry safely');
