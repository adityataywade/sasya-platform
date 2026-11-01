/**
 * Trusted Backend Command Handler (Reference & Cloud Function Engine)
 *
 * Implements the 12 strict security, identity, role, safety, and state validations
 * required before any command can be queued for a physical robot.
 *
 * This handler runs ONLY on a trusted server / Firebase Functions environment
 * using administrative credentials. It is never executed in the customer browser.
 */

const ALLOWED_COMMANDS = new Set(['start', 'pause', 'resume', 'stop']);
const STALE_THRESHOLD_MS = 5 * 60 * 1000;

// In-memory idempotency cache for fast-path deduplication
const idempotencyCache = new Map();

/**
 * Validates and processes a customer command request.
 *
 * @param {object} params
 * @param {string} params.authHeader - "Bearer <token>"
 * @param {string} params.robotId - Target equipment identifier
 * @param {object} params.body - Request payload ({ command, requestId })
 * @param {object} [params.headers] - Request headers (including Idempotency-Key)
 * @param {object} params.dbAdapter - Admin database access interface
 * @param {object} params.authAdapter - Admin authentication verifyIdToken interface
 * @returns {Promise<{ status: number, body: object }>} HTTP response representation
 */
export async function handleRobotCommandRequest({
  authHeader,
  robotId,
  body,
  headers = {},
  dbAdapter,
  authAdapter,
}) {
  // 1. Verify Authorization Header format
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      status: 401,
      body: { error: 'Unauthorized', message: 'Missing or malformed Authorization header with Bearer token.' },
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      status: 401,
      body: { error: 'Unauthorized', message: 'Empty bearer token supplied.' },
    };
  }

  // 2. Cryptographically verify Firebase ID token
  let decodedUser;
  try {
    decodedUser = await authAdapter.verifyIdToken(idToken);
  } catch (err) {
    return {
      status: 401,
      body: { error: 'Unauthorized', message: `Invalid or expired session token: ${err.message || 'Token verification failed'}` },
    };
  }

  const uid = decodedUser.uid;

  // 3. Validate Idempotency (prevent duplicate submissions across containers and restarts)
  const requestId = headers['idempotency-key'] || headers['Idempotency-Key'] || body?.requestId;
  if (requestId) {
    // 3a. Fast path: check in-memory cache
    if (idempotencyCache.has(requestId)) {
      const cached = idempotencyCache.get(requestId);
      return {
        status: cached.status,
        body: { ...cached.body, duplicate: true },
      };
    }

    // 3b. Distributed path: check persistent storage (e.g. Firebase RTDB commandIdempotency)
    if (dbAdapter && typeof dbAdapter.get === 'function') {
      try {
        const persisted = await dbAdapter.get(`commandIdempotency/${requestId}`);
        if (persisted && (Date.now() - (persisted.timestamp || 0) < 60000)) {
          // Re-populate memory cache
          idempotencyCache.set(requestId, { status: persisted.status, body: persisted.body });
          return {
            status: persisted.status,
            body: { ...persisted.body, duplicate: true },
          };
        }
      } catch (err) {
        // Fall back gracefully if persistent lookup fails
      }
    }
  }

  // 4. Validate allowed command types
  const command = (body?.command || '').toLowerCase().trim();
  if (!ALLOWED_COMMANDS.has(command)) {
    return {
      status: 400,
      body: {
        error: 'Bad Request',
        message: `Command "${command}" is invalid. Permitted actions: ${Array.from(ALLOWED_COMMANDS).join(', ')}.`,
      },
    };
  }

  // 5. Verify User Role from database
  const userRole = await dbAdapter.get(`userRoles/${uid}`);
  if (userRole !== 'customer' && userRole !== 'admin') {
    return {
      status: 403,
      body: { error: 'Forbidden', message: 'Customer role authorization required to issue equipment control commands.' },
    };
  }

  // 6. Verify Customer Robot Access Assignment
  if (userRole !== 'admin') {
    const isAssigned = await dbAdapter.get(`customerRobotAccess/${uid}/${robotId}`);
    if (isAssigned !== true) {
      return {
        status: 403,
        body: { error: 'Forbidden', message: `Access denied: Robot ${robotId} is not assigned to customer account ${uid}.` },
      };
    }
  }

  // 7. Verify Equipment exists
  const robotRecord = await dbAdapter.get(`robots/${robotId}`);
  if (!robotRecord) {
    return {
      status: 404,
      body: { error: 'Not Found', message: `Equipment ${robotId} was not found in registered fleet registry.` },
    };
  }

  // 8. Validate Live Telemetry & Freshness
  const latestTelemetry = await dbAdapter.get(`robotLatest/${robotId}`);
  if (!latestTelemetry || latestTelemetry.timestamp === null || latestTelemetry.timestamp === undefined) {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: 'Command rejected: Equipment is currently offline and has reported no recent telemetry.',
      },
    };
  }

  const now = Date.now();
  const packetAge = now - Number(latestTelemetry.timestamp);
  if (packetAge > STALE_THRESHOLD_MS) {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: `Command rejected: Telemetry is stale (${Math.round(packetAge / 60000)}m old). Commands require fresh signal within 5 minutes.`,
      },
    };
  }

  // 9. Validate Hardware Safety & Emergency Stop
  const isEStopActive = Boolean(
    latestTelemetry.safety?.emergencyStopActive === true ||
    latestTelemetry.emergencyStopActive === true
  );
  if (isEStopActive) {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: 'Safety lockout: Physical emergency-stop circuit is tripped on-site. All commands are strictly prohibited.',
      },
    };
  }

  // 10. Validate Machine State & Transition Rules
  const rawStatus = (latestTelemetry.status || robotRecord.status || 'unknown').toLowerCase();
  if (rawStatus === 'fault' || latestTelemetry.maintenanceStatus === 'critical') {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: 'Command rejected: Machine is currently in a hardware fault condition.',
      },
    };
  }

  if (command === 'start' && !['idle', 'online', 'completed'].includes(rawStatus)) {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: `Cannot start cleaning: Machine is currently in "${rawStatus}" state (expected "idle").`,
      },
    };
  }

  if (command === 'pause' && !['cleaning', 'running'].includes(rawStatus)) {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: `Cannot pause: No active cleaning cycle in progress (current state: "${rawStatus}").`,
      },
    };
  }

  if (command === 'resume' && rawStatus !== 'paused') {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: `Cannot resume: Machine is not in a paused state (current state: "${rawStatus}").`,
      },
    };
  }

  if (command === 'stop' && !['cleaning', 'running', 'paused'].includes(rawStatus)) {
    return {
      status: 409,
      body: {
        error: 'Conflict',
        message: `Cannot stop: Machine has no active or paused operation to halt.`,
      },
    };
  }

  // 11. Generate trusted Command ID & Write to Queue
  const commandId = `cmd_${now}_${Math.random().toString(36).slice(2, 9)}`;
  const commandRecord = {
    commandId,
    robotId,
    command,
    requestedBy: uid,
    requestedAt: now,
    status: 'pending',
    idempotencyKey: requestId || null,
  };

  await dbAdapter.set(`robotCommands/${robotId}/${commandId}`, commandRecord);

  // 12. Record Audit Event in Verified Event Log
  const eventId = `evt_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const auditEvent = {
    id: eventId,
    robotId,
    type: 'command_requested',
    title: `Command Dispatched: ${command.toUpperCase()}`,
    message: `Customer ${decodedUser.email || uid} requested ${command.toUpperCase()} via secure portal.`,
    level: command === 'stop' ? 'warn' : 'info',
    timestamp: now,
    metadata: {
      commandId,
      requestedBy: uid,
      command,
    },
  };
  await dbAdapter.set(`robotEvents/${robotId}/${eventId}`, auditEvent);

  const response = {
    status: 202,
    body: {
      success: true,
      commandId,
      command,
      status: 'accepted',
      message: `Command "${command}" accepted by trusted backend. Queued for robot acknowledgement.`,
      requestedAt: now,
    },
  };

  // Cache idempotency response for 60 seconds (both in-memory and persistent RTDB storage)
  if (requestId) {
    idempotencyCache.set(requestId, response);
    const timer = setTimeout(() => idempotencyCache.delete(requestId), 60000);
    if (typeof timer?.unref === 'function') timer.unref();

    if (dbAdapter && typeof dbAdapter.set === 'function') {
      try {
        await dbAdapter.set(`commandIdempotency/${requestId}`, {
          status: response.status,
          body: response.body,
          timestamp: now,
          robotId,
          requestedBy: uid,
        });
      } catch (err) {
        // Silently continue if persistent idempotency write fails
      }
    }
  }

  return response;
}
