import { getDatabase } from 'firebase-admin/database';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import {
  authenticateDevice,
  isNewDevicePacket,
  normalizeDeviceTelemetry,
} from './device-telemetry-contract.js';

const deviceIngestRegistry = defineSecret('DEVICE_INGEST_REGISTRY');

export const ingestRobotTelemetry = onRequest(
  {
    region: 'us-central1',
    maxInstances: 10,
    timeoutSeconds: 10,
    secrets: [deviceIngestRegistry],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.set('Allow', 'POST').status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const contentLength = Number(req.get('content-length') || 0);
    if (contentLength > 4096) {
      res.status(413).json({ error: 'Telemetry packet is too large.' });
      return;
    }

    const deviceId = req.get('x-device-id') || '';
    let device;
    try {
      device = authenticateDevice(
        deviceId,
        req.get('authorization'),
        deviceIngestRegistry.value()
      );
    } catch (error) {
      logger.error('Device telemetry authentication configuration is invalid.', {
        message: error.message,
      });
      res.status(503).json({ error: 'Device ingestion is not configured.' });
      return;
    }

    if (!device) {
      res.status(401).json({ error: 'Device authentication failed.' });
      return;
    }

    let packet;
    try {
      packet = normalizeDeviceTelemetry(req.body, device.robotId);
    } catch (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    try {
      const latestRef = getDatabase().ref(`robotLatest/${device.robotId}`);
      const result = await latestRef.transaction((current) => {
        if (!isNewDevicePacket(current, packet.deviceBootId, packet.sequence)) return;
        const next = {
          ...(current && typeof current === 'object' ? current : {}),
          ...packet.record,
          deviceBootId: packet.deviceBootId,
          deviceSequence: packet.sequence,
        };
        delete next.simulationSource;
        delete next.simulationSessionId;
        return next;
      });

      if (!result.committed) {
        res.status(409).json({ error: 'Duplicate or out-of-order packet.' });
        return;
      }

      res.status(202).json({
        accepted: true,
        robotId: device.robotId,
        timestamp: result.snapshot.child('timestamp').val(),
      });
    } catch (error) {
      logger.error('Failed to store device telemetry.', {
        robotId: device.robotId,
        message: error.message,
      });
      res.status(500).json({ error: 'Telemetry could not be stored.' });
    }
  }
);
