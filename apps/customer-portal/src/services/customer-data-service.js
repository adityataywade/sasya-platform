import { getDatabase, getCurrentFirebaseUser } from '@sasya/firebase-client';
import { normalizeTelemetryPayload } from './telemetry-service.js';
import { simulationService } from './simulation-service.js';

async function databaseOrThrow() {
  const [database, user] = await Promise.all([getDatabase(), getCurrentFirebaseUser()]);
  if (!database || !user) throw new Error('Sign in to access your assigned equipment.');
  return { database, user };
}

export async function getCustomerProfile() {
  const { database, user } = await databaseOrThrow();
  const { get, ref } = await import('firebase/database');
  try {
    const snapshot = await get(ref(database, `userProfiles/${user.uid}`));
    const data = snapshot.exists() ? snapshot.val() : {};
    return {
      uid: user.uid,
      email: user.email,
      displayName: data.displayName || data.fullName || data.name || user.displayName || null,
      company: data.company || data.organization || null,
      phone: data.phone || null,
      ...data,
    };
  } catch {
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || null,
    };
  }
}

export async function getAssignedRobots() {
  const [database, user] = await Promise.all([getDatabase(), getCurrentFirebaseUser()]);
  let assigned = [];

  if (!database || !user) {
    if (!simulationService.isSimulationEnabled()) {
      throw new Error('Sign in to access your assigned equipment.');
    }
  } else {
    const { get, ref } = await import('firebase/database');
    const accessSnapshot = await get(ref(database, `customerRobotAccess/${user.uid}`));
    const access = accessSnapshot.val() || {};
    const ids = Object.entries(access).filter(([, allowed]) => allowed === true).map(([id]) => id);
    const records = await Promise.all(ids.map(async (robotId) => {
      const snapshot = await get(ref(database, `robots/${robotId}`));
      return snapshot.exists() ? { id: robotId, ...snapshot.val() } : null;
    }));
    assigned = records.filter(Boolean);
  }

  // If Simulation Lab is enabled, include the virtual SCR Alpha A1 robot for founder testing
  if (simulationService.isSimulationEnabled()) {
    const simRobot = simulationService.getSimulatedRobotRecord();
    if (!assigned.some((r) => r.id === simRobot.id)) {
      assigned.push(simRobot);
    }
  }

  return assigned;
}

export async function subscribeToTelemetry(robotId, onData, onError, robotRecord = null) {
  // Safety Isolation: Route simulated robot to the Virtual Simulation Service
  if (robotId === 'SIM-SCR-001' || robotId.startsWith('SIM-')) {
    return simulationService.subscribeTelemetry(onData);
  }

  const { database } = await databaseOrThrow();
  const { onValue, ref } = await import('firebase/database');
  return onValue(
    ref(database, `robotLatest/${robotId}`),
    (snapshot) => {
      const raw = snapshot.exists() ? snapshot.val() : null;
      onData(normalizeTelemetryPayload(raw, robotRecord));
    },
    onError
  );
}

export async function getEvents(robotId, limit = 20, endBeforeTimestamp = null) {
  // Safety Isolation: Return virtual event timeline for simulated equipment
  if (robotId === 'SIM-SCR-001' || robotId.startsWith('SIM-')) {
    return simulationService.getEvents(limit);
  }

  const { database } = await databaseOrThrow();
  const { get, endAt, limitToLast, orderByChild, query, ref } = await import('firebase/database');
  let snapshot;
  try {
    let q = query(ref(database, `robotEvents/${robotId}`), orderByChild('timestamp'));
    if (endBeforeTimestamp != null && Number.isFinite(Number(endBeforeTimestamp))) {
      q = query(q, endAt(Number(endBeforeTimestamp) - 1));
    }
    q = query(q, limitToLast(limit));
    snapshot = await get(q);
  } catch (error) {
    if (error?.message && (error.message.includes('Index not defined') || error.message.includes('indexOn'))) {
      snapshot = await get(ref(database, `robotEvents/${robotId}`));
    } else {
      throw error;
    }
  }
  const events = [];
  if (snapshot?.exists()) {
    snapshot.forEach((child) => events.push({ id: child.key, ...child.val() }));
  }
  return events.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0)).slice(0, limit);
}

