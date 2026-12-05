import { getDatabase } from 'firebase-admin/database';
import { initializeApp } from 'firebase-admin/app';
import { defineString } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { onValueWritten } from 'firebase-functions/v2/database';
import { normalizeLegacySensorData } from './sensor-data-bridge.js';

export { ingestRobotTelemetry } from './device-telemetry-ingest.js';

initializeApp();

const sensorDataRobotId = defineString('SENSOR_DATA_ROBOT_ID');

export const bridgeSensorDataToRobotLatest = onValueWritten(
  { ref: '/sensorData', region: 'us-central1' },
  async (event) => {
    if (!event.data.after.exists()) return;

    const timestamp = Date.parse(event.time);
    if (!Number.isSafeInteger(timestamp) || timestamp <= 0) {
      logger.error('Ignoring sensorData update with invalid event time.', {
        eventId: event.id,
      });
      return;
    }

    const robotId = sensorDataRobotId.value().trim();
    const telemetry = normalizeLegacySensorData(
      event.data.after.val(),
      robotId,
      timestamp
    );
    if (!telemetry) {
      logger.warn('Ignoring sensorData update without valid supported readings.', {
        eventId: event.id,
        robotId,
      });
      return;
    }

    const latestRef = getDatabase().ref(`robotLatest/${robotId}`);
    const result = await latestRef.transaction((current) => {
      if (current?.timestamp >= timestamp) return;
      return { ...current, ...telemetry };
    });

    if (!result.committed) {
      logger.info('Skipped duplicate or out-of-order sensorData update.', {
        eventId: event.id,
        robotId,
      });
    }
  }
);
