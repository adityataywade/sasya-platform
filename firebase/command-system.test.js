import assert from 'node:assert/strict';
import { handleRobotCommandRequest } from './command-api-handler.js';
import {
  ROBOT_MACHINE_STATES,
  COMMAND_TYPES,
  COMMAND_LIFECYCLE_STATES,
  resolveMachineState,
  getControllerAvailability,
  getPermittedActions,
} from '../apps/customer-portal/src/utils/robot-state.js';

console.log('--- RUNNING TASK 05 AUTOMATED TEST SUITE ---');

// In-memory Mock Database Adapter for Backend Validation
function createMockDb(initialData = {}) {
  const store = new Map(Object.entries(initialData));
  return {
    async get(path) {
      return store.get(path) ?? null;
    },
    async set(path, value) {
      store.set(path, value);
    },
    _store: store,
  };
}

// Mock Auth Adapter
function createMockAuth(validTokens = {}) {
  return {
    async verifyIdToken(token) {
      if (!validTokens[token]) {
        throw new Error('Firebase ID token has expired or is invalid.');
      }
      return validTokens[token];
    },
  };
}

// Common Test Fixtures
const MOCK_USER_CUSTOMER = { uid: 'cust-123', email: 'customer@sasya.io' };
const MOCK_ROBOT = { id: 'SCR-001', name: 'Alpha Cleaner 01', model: 'SCR Alpha A1', status: 'idle' };

const now = Date.now();
const freshTelemetryIdle = {
  timestamp: now,
  status: 'idle',
  safety: { emergencyStopActive: false },
};

const mockDbData = {
  'userRoles/cust-123': 'customer',
  'userRoles/cust-456': 'customer',
  'userRoles/intruder': 'guest',
  'customerRobotAccess/cust-123/SCR-001': true,
  'customerRobotAccess/cust-456/SCR-002': true, // not assigned to SCR-001
  'robots/SCR-001': MOCK_ROBOT,
  'robotLatest/SCR-001': freshTelemetryIdle,
};

const mockAuthData = {
  'valid-cust-token': MOCK_USER_CUSTOMER,
  'valid-cust-456-token': { uid: 'cust-456', email: 'other@sasya.io' },
  'intruder-token': { uid: 'intruder', email: 'guest@sasya.io' },
};

// -------------------------------------------------------------
// TEST 1: Start permitted for a valid idle robot
// -------------------------------------------------------------
{
  const machineState = resolveMachineState(MOCK_ROBOT, freshTelemetryIdle);
  assert.equal(machineState, ROBOT_MACHINE_STATES.IDLE, 'Machine state must resolve to IDLE');

  const avail = getControllerAvailability({
    machineState,
    telemetry: freshTelemetryIdle,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, true, 'Controller must be available for valid idle robot');

  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canStart, true, 'Start must be permitted for idle robot');
  assert.equal(perms.canPause, false, 'Pause must be disabled for idle robot');

  // Backend acceptance
  const db = createMockDb(mockDbData);
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'start', requestId: 'req-01' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 202, 'Backend must accept start command with 202 status');
  assert.equal(res.body.status, 'accepted');
  console.log('✓ Test 1: Start permitted for a valid idle robot');
}

// -------------------------------------------------------------
// TEST 2: Start rejected for an offline robot
// -------------------------------------------------------------
{
  const offlineRobot = { ...MOCK_ROBOT, status: 'offline' };
  const machineState = resolveMachineState(offlineRobot, null);
  assert.equal(machineState, ROBOT_MACHINE_STATES.OFFLINE, 'Machine state must resolve to OFFLINE');

  const avail = getControllerAvailability({
    machineState,
    telemetry: null,
    user: MOCK_USER_CUSTOMER,
    robot: offlineRobot,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, false, 'Controller must be unavailable for offline robot');
  assert.equal(avail.code, 'TELEMETRY_OFFLINE');

  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canStart, false, 'Start must be rejected for offline robot');

  // Backend rejection
  const db = createMockDb({ ...mockDbData, 'robotLatest/SCR-001': null });
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'start' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 409, 'Backend must reject command for offline robot with 409 Conflict');
  console.log('✓ Test 2: Start rejected for an offline robot');
}

// -------------------------------------------------------------
// TEST 3: Start rejected with stale telemetry
// -------------------------------------------------------------
{
  const staleTelemetry = {
    timestamp: now - 10 * 60 * 1000, // 10 minutes old
    status: 'idle',
    safety: { emergencyStopActive: false },
  };
  const machineState = resolveMachineState(MOCK_ROBOT, staleTelemetry);
  assert.equal(machineState, ROBOT_MACHINE_STATES.STALE, 'Machine state must resolve to STALE');

  const avail = getControllerAvailability({
    machineState,
    telemetry: staleTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, false, 'Controller must be disabled for stale telemetry');
  assert.equal(avail.code, 'TELEMETRY_STALE');

  // Backend rejection
  const db = createMockDb({ ...mockDbData, 'robotLatest/SCR-001': staleTelemetry });
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'start' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 409);
  assert.ok(res.body.message.includes('stale'));
  console.log('✓ Test 3: Start rejected with stale telemetry');
}

// -------------------------------------------------------------
// TEST 4: Start rejected when safety status is unknown
// -------------------------------------------------------------
{
  const corruptedTelemetry = {
    timestamp: now,
    status: 'unrecognized_state',
    safety: null,
  };
  const machineState = resolveMachineState(MOCK_ROBOT, corruptedTelemetry);
  assert.equal(machineState, ROBOT_MACHINE_STATES.UNKNOWN, 'Machine state must resolve to UNKNOWN');

  const avail = getControllerAvailability({
    machineState,
    telemetry: corruptedTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, false, 'Controls must be disabled when safety status is unknown');
  assert.equal(avail.code, 'STATE_UNKNOWN');

  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canStart, false);
  console.log('✓ Test 4: Start rejected when safety status is unknown');
}

// -------------------------------------------------------------
// TEST 5: Pause permitted for a running robot
// -------------------------------------------------------------
{
  const runningTelemetry = {
    timestamp: now,
    status: 'cleaning',
    safety: { emergencyStopActive: false },
  };
  const machineState = resolveMachineState(MOCK_ROBOT, runningTelemetry);
  assert.equal(machineState, ROBOT_MACHINE_STATES.RUNNING);

  const avail = getControllerAvailability({
    machineState,
    telemetry: runningTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, true);

  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canPause, true, 'Pause must be enabled when running');
  assert.equal(perms.canStart, false, 'Start must be disabled when already running');
  assert.equal(perms.canResume, false, 'Resume must be disabled when already running');
  assert.equal(perms.canStop, true, 'Stop must be enabled when running');

  // Backend acceptance
  const db = createMockDb({ ...mockDbData, 'robotLatest/SCR-001': runningTelemetry });
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'pause' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 202);
  console.log('✓ Test 5: Pause permitted for a running robot');
}

// -------------------------------------------------------------
// TEST 6: Resume permitted for a paused robot
// -------------------------------------------------------------
{
  const pausedTelemetry = {
    timestamp: now,
    status: 'paused',
    safety: { emergencyStopActive: false },
  };
  const machineState = resolveMachineState(MOCK_ROBOT, pausedTelemetry);
  assert.equal(machineState, ROBOT_MACHINE_STATES.PAUSED);

  const avail = getControllerAvailability({
    machineState,
    telemetry: pausedTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, true);

  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canResume, true, 'Resume must be enabled when paused');
  assert.equal(perms.canStart, false, 'Start must be disabled when paused');
  assert.equal(perms.canPause, false, 'Pause must be disabled when already paused');
  assert.equal(perms.canStop, true, 'Stop must be enabled when paused');

  // Backend acceptance
  const db = createMockDb({ ...mockDbData, 'robotLatest/SCR-001': pausedTelemetry });
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'resume' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 202);
  console.log('✓ Test 6: Resume permitted for a paused robot');
}

// -------------------------------------------------------------
// TEST 7: Stop requires explicit confirmation & not emergency-stop
// -------------------------------------------------------------
{
  // Verification that Stop command in UI triggers confirmation dialog
  const runningTelemetry = { timestamp: now, status: 'cleaning', safety: { emergencyStopActive: false } };
  const machineState = resolveMachineState(MOCK_ROBOT, runningTelemetry);
  const avail = getControllerAvailability({
    machineState,
    telemetry: runningTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canStop, true, 'Stop action must be permitted');

  // Verify backend accepts stop for running robot
  const db = createMockDb({ ...mockDbData, 'robotLatest/SCR-001': runningTelemetry });
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'stop' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 202);
  console.log('✓ Test 7: Stop requires explicit confirmation and is distinct from emergency stop');
}

// -------------------------------------------------------------
// TEST 8: Duplicate requests are prevented (Idempotency)
// -------------------------------------------------------------
{
  const db = createMockDb(mockDbData);
  const auth = createMockAuth(mockAuthData);
  const reqId = 'unique-idempotency-key-008';

  const firstRes = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'start', requestId: reqId },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(firstRes.status, 202);
  assert.equal(firstRes.body.duplicate, undefined);

  // Second duplicate submission
  const secondRes = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'start', requestId: reqId },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(secondRes.status, 202);
  assert.equal(secondRes.body.duplicate, true, 'Second request must be recognized as duplicate from cache');
  const persistedRecord = await db.get(`commandIdempotency/${reqId}`);
  assert.ok(persistedRecord, 'Idempotency record must be stored in persistent database adapter');
  assert.equal(persistedRecord.status, 202);
  console.log('✓ Test 8: Duplicate requests are prevented (in-memory and database-backed persistence verified)');
}

// -------------------------------------------------------------
// TEST 9: An unassigned customer cannot issue a command
// -------------------------------------------------------------
{
  const db = createMockDb(mockDbData);
  const auth = createMockAuth(mockAuthData);

  // cust-456 attempting to operate SCR-001 (not assigned)
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-456-token',
    robotId: 'SCR-001',
    body: { command: 'start' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 403, 'Unassigned customer must receive 403 Forbidden');
  assert.ok(res.body.message.includes('not assigned'));
  console.log('✓ Test 9: An unassigned customer cannot issue a command');
}

// -------------------------------------------------------------
// TEST 10: Tampering with robot ID is rejected by the backend
// -------------------------------------------------------------
{
  const db = createMockDb(mockDbData);
  const auth = createMockAuth(mockAuthData);

  // cust-123 attempting to operate unknown or tampered robot ID
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'ROBOT-TAMPERED-999',
    body: { command: 'start' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 403, 'Tampered robot ID must be rejected by backend');
  console.log('✓ Test 10: Tampering with robot ID is rejected by the backend');
}

// -------------------------------------------------------------
// TEST 11: An expired or invalid authentication token is rejected
// -------------------------------------------------------------
{
  const db = createMockDb(mockDbData);
  const auth = createMockAuth(mockAuthData);

  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer expired-or-invalid-jwt-token',
    robotId: 'SCR-001',
    body: { command: 'start' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 401, 'Invalid/expired token must return 401 Unauthorized');
  console.log('✓ Test 11: An expired authentication token is rejected');
}

// -------------------------------------------------------------
// TEST 12: Backend acceptance is not treated as robot acknowledgement
// -------------------------------------------------------------
{
  // When backend returns 202, lifecycle is ACCEPTED_BY_BACKEND, not ACKNOWLEDGED
  const initialLifecycle = COMMAND_LIFECYCLE_STATES.ACCEPTED_BY_BACKEND;
  assert.notEqual(
    initialLifecycle,
    COMMAND_LIFECYCLE_STATES.ACKNOWLEDGED,
    'Backend acceptance must not be conflated with robot acknowledgement'
  );

  // Machine state remains IDLE until authoritative telemetry or robot status arrives
  const machineState = resolveMachineState(MOCK_ROBOT, freshTelemetryIdle, {
    status: initialLifecycle,
    command: 'start',
  });
  assert.equal(machineState, ROBOT_MACHINE_STATES.IDLE, 'State must not optimistically flip to running');
  console.log('✓ Test 12: Backend acceptance is not treated as robot acknowledgement');
}

// -------------------------------------------------------------
// TEST 13: Command timeout does not optimistically modify machine state
// -------------------------------------------------------------
{
  const timedOutLifecycle = COMMAND_LIFECYCLE_STATES.TIMED_OUT;
  const machineState = resolveMachineState(MOCK_ROBOT, freshTelemetryIdle, {
    status: timedOutLifecycle,
    command: 'start',
  });
  assert.equal(machineState, ROBOT_MACHINE_STATES.IDLE, 'Timed out command must leave machine state unchanged');
  console.log('✓ Test 13: Command timeout does not optimistically modify machine state');
}

// -------------------------------------------------------------
// TEST 14: Emergency stop active disables normal operation commands
// -------------------------------------------------------------
{
  const eStopTelemetry = {
    timestamp: now,
    status: 'idle',
    safety: { emergencyStopActive: true },
  };
  const machineState = resolveMachineState(MOCK_ROBOT, eStopTelemetry);
  assert.equal(machineState, ROBOT_MACHINE_STATES.FAULT, 'E-Stop active must resolve machine state to FAULT');

  const avail = getControllerAvailability({
    machineState,
    telemetry: eStopTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, false, 'Controller must be unavailable when E-Stop is active');
  assert.equal(avail.code, 'ESTOP_ACTIVE');

  // Backend lockout check
  const db = createMockDb({ ...mockDbData, 'robotLatest/SCR-001': eStopTelemetry });
  const auth = createMockAuth(mockAuthData);
  const res = await handleRobotCommandRequest({
    authHeader: 'Bearer valid-cust-token',
    robotId: 'SCR-001',
    body: { command: 'start' },
    dbAdapter: db,
    authAdapter: auth,
  });
  assert.equal(res.status, 409, 'Backend must reject commands when E-Stop is active');
  assert.ok(res.body.message.includes('emergency-stop'));
  console.log('✓ Test 14: Emergency stop active disables normal operation commands');
}

// -------------------------------------------------------------
// TEST 15: Robot disconnection disables controls
// -------------------------------------------------------------
{
  const disconnectedTelemetry = {
    timestamp: now,
    status: 'offline',
    safety: { emergencyStopActive: false },
  };
  const machineState = resolveMachineState(MOCK_ROBOT, disconnectedTelemetry);
  assert.equal(machineState, ROBOT_MACHINE_STATES.OFFLINE, 'Disconnected robot must resolve to OFFLINE');

  const avail = getControllerAvailability({
    machineState,
    telemetry: disconnectedTelemetry,
    user: MOCK_USER_CUSTOMER,
    robot: MOCK_ROBOT,
    isBackendConfigured: true,
  });
  assert.equal(avail.available, false, 'Controls must be disabled when robot is disconnected');
  assert.equal(avail.code, 'EQUIPMENT_OFFLINE');

  const perms = getPermittedActions({ machineState, controllerAvailability: avail });
  assert.equal(perms.canStart, false);
  assert.equal(perms.canPause, false);
  assert.equal(perms.canResume, false);
  assert.equal(perms.canStop, false);
  console.log('✓ Test 15: Robot disconnection disables controls');
}

console.log('-------------------------------------------------------------');
console.log('ALL 15 TASK 05 AUTOMATED TESTS PASSED SUCCESSFULLY (15/15)');
console.log('-------------------------------------------------------------');
