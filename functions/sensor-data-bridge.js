const SENSOR_FIELDS = [
  ['temperature_c', 'temperatureC', -20, 80],
  ['humidity_percent', 'humidityPercent', 0, 100],
  ['distance_cm', 'distanceCm', 0, 500],
  ['motor_pwm', 'pwm', 0, 255],
];

export function normalizeLegacySensorData(sensorData, robotId, timestamp) {
  if (!sensorData || typeof sensorData !== 'object' || Array.isArray(sensorData)) {
    return null;
  }
  if (typeof robotId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(robotId)) {
    throw new TypeError('A valid robot ID is required.');
  }
  if (!Number.isSafeInteger(timestamp) || timestamp <= 0) {
    throw new TypeError('A positive integer event timestamp is required.');
  }

  const telemetry = {
    robotId,
    timestamp,
  };
  let hasMeasurement = false;

  for (const [sourceKey, targetKey, min, max] of SENSOR_FIELDS) {
    const value = sensorData[sourceKey];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      continue;
    }

    if (targetKey === 'pwm') {
      telemetry.motors = { ...telemetry.motors, pwm: value };
    } else {
      telemetry[targetKey] = value;
    }
    hasMeasurement = true;
  }

  if (typeof sensorData.motor_running === 'boolean') {
    telemetry.motors = {
      ...telemetry.motors,
      running: sensorData.motor_running,
    };
    telemetry.status = sensorData.motor_running ? 'running' : 'idle';
    hasMeasurement = true;
  }

  if (typeof sensorData.motor_state === 'string' && sensorData.motor_state.trim()) {
    telemetry.motors = {
      ...telemetry.motors,
      state: sensorData.motor_state.trim().toUpperCase(),
    };
    hasMeasurement = true;
  }

  if (typeof sensorData.wifi_connected === 'boolean') {
    telemetry.wifi = { connected: sensorData.wifi_connected };
  }

  return hasMeasurement ? telemetry : null;
}
