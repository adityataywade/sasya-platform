import { getCurrentFirebaseUser, getDatabase } from '@sasya/firebase-client';
import { COMMAND_TYPES } from '../utils/robot-state.js';

const ALLOWED_COMMANDS = new Set(Object.values(COMMAND_TYPES));

/**
 * Checks if the trusted backend command API is configured.
 */
export function isCommandBackendConfigured() {
  return Boolean(import.meta.env.VITE_COMMAND_API_URL);
}

/**
 * Submits an authenticated command request to the trusted backend API.
 * The browser NEVER writes commands directly to the database.
 *
 * @param {string} robotId - Hardware identifier
 * @param {string} command - 'start' | 'pause' | 'resume' | 'stop'
 * @param {string} [idempotencyKey] - Unique request ID to prevent duplicate actions
 * @returns {Promise<object>} Backend response with commandId and initial status
 */
export async function requestRobotCommand(
  robotId,
  command,
  idempotencyKey = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
) {
  if (!ALLOWED_COMMANDS.has(command)) {
    throw new Error(`Unsupported command "${command}". Allowed commands: ${Array.from(ALLOWED_COMMANDS).join(', ')}`);
  }

  const user = await getCurrentFirebaseUser();
  if (!user) {
    throw new Error('Your session has expired. Sign in again before requesting equipment operations.');
  }

  const endpoint = import.meta.env.VITE_COMMAND_API_URL;
  if (!endpoint) {
    throw new Error(
      'Robot controls are currently disabled: The trusted backend command service (VITE_COMMAND_API_URL) is not configured in this environment.'
    );
  }

  const token = await user.getIdToken();

  let response;
  try {
    response = await fetch(`${endpoint.replace(/\/$/, '')}/robots/${encodeURIComponent(robotId)}/commands`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        command,
        requestId: idempotencyKey,
      }),
    });
  } catch (netErr) {
    throw new Error(`Could not reach trusted command service: ${netErr.message || 'Network error'}`);
  }

  if (!response.ok) {
    let errMessage = `Command rejected by server (HTTP ${response.status})`;
    try {
      const errData = await response.json();
      if (errData.message) errMessage = errData.message;
      else if (errData.error) errMessage = errData.error;
    } catch {
      // Non-JSON response fallback
    }
    throw new Error(errMessage);
  }

  return response.json();
}

/**
 * Subscribes to live command tracking in Firebase Realtime Database.
 * Customers have verified read access to /robotCommands/{robotId}/{commandId}.
 *
 * @param {string} robotId
 * @param {string} commandId
 * @param {Function} onUpdate - Receives updated command record
 * @param {Function} onError - Receives error
 * @returns {Promise<Function>} Unsubscribe function
 */
export async function subscribeToCommandStatus(robotId, commandId, onUpdate, onError) {
  if (!robotId || !commandId) return () => {};

  const database = await getDatabase();
  if (!database) return () => {};

  const { onValue, ref, off } = await import('firebase/database');
  const commandRef = ref(database, `robotCommands/${robotId}/${commandId}`);

  const callback = (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.val());
    } else {
      onUpdate(null);
    }
  };

  onValue(commandRef, callback, onError);

  return () => {
    off(commandRef, 'value', callback);
  };
}
