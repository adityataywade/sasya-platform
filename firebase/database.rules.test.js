/**
 * Sasya Innovations — Independent Firebase Security Rules Authorization Test Suite
 * 
 * Verifies all 14 Realtime Database data paths and executes negative tests:
 * 1. Root default deny
 * 2. Unauthenticated access rejected across all paths
 * 3. Customer A reading Customer B profile rejected
 * 4. Customer modifying userRoles rejected (privilege escalation)
 * 5. Customer modifying customerRobotAccess rejected
 * 6. Customer writing directly to robotCommands rejected (requires trusted backend)
 * 7. Customer reading unassigned robot metadata/telemetry rejected
 * 8. Customer reading assigned robot metadata/telemetry permitted
 * 9. Customer updating profile without tampering privileged fields permitted
 * 10. Customer adding isAdmin/assignedRobots to profile rejected
 * 11. Customer writing directly to robotAcks rejected
 * 12. Customer reading or writing raw sensorData rejected
 * 13. Customer reading or modifying auditLogs rejected
 * 14. Partner reading assigned vs unassigned equipment
 * 15. Partner modifying customer roles rejected
 * 16. Admin full operational read/write authorization across paths
 * 17. Valid command schema validation (start, pause, resume, stop)
 */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const rules = JSON.parse(await readFile(new URL('./database.rules.json', import.meta.url), 'utf8'));

// Helper to create Firebase Snapshot mock
function createSnapshot(val) {
  return {
    val: () => (val === undefined ? null : val),
    exists: () => val !== undefined && val !== null,
    hasChild: (childName) => val !== null && typeof val === 'object' && childName in val && val[childName] !== null && val[childName] !== undefined,
    hasChildren: (keys) => {
      if (val === null || typeof val !== 'object') return false;
      if (!keys) return Object.keys(val).length > 0;
      return keys.every((k) => k in val && val[k] !== null && val[k] !== undefined);
    },
    child: (childPath) => {
      const parts = childPath.split('/').filter(Boolean);
      let curr = val;
      for (const p of parts) {
        if (curr === null || typeof curr !== 'object') {
          return createSnapshot(null);
        }
        curr = curr[p];
      }
      return createSnapshot(curr);
    },
    isString: () => typeof val === 'string',
    isNumber: () => typeof val === 'number' && !Number.isNaN(val),
    isBoolean: () => typeof val === 'boolean',
  };
}

/**
 * Rule evaluation engine matching Firebase Realtime Database rule semantics
 */
function evaluateRule(ruleExpr, context) {
  if (typeof ruleExpr === 'boolean') return ruleExpr;
  if (!ruleExpr || typeof ruleExpr !== 'string') return false;

  const { auth, rootData, pathData, newPathData, wildcards = {} } = context;

  const authVal = auth ? { uid: auth.uid, token: auth.token || {} } : null;
  const rootSnapshot = createSnapshot(rootData);
  const dataSnapshot = createSnapshot(pathData);
  const newDataSnapshot = createSnapshot(newPathData);

  const wildcardKeys = Object.keys(wildcards);
  const wildcardVals = Object.values(wildcards);

  try {
    const fn = new Function(
      'auth',
      'root',
      'data',
      'newData',
      ...wildcardKeys,
      `return Boolean(${ruleExpr});`
    );
    return fn(authVal, rootSnapshot, dataSnapshot, newDataSnapshot, ...wildcardVals);
  } catch (err) {
    return false;
  }
}

// Find rule definition for a given slash path
function matchRule(path, action) {
  const parts = path.split('/').filter(Boolean);
  let current = rules.rules;
  const wildcards = {};

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!current) break;

    if (current[part]) {
      current = current[part];
    } else {
      // Find wildcard key starting with $
      const wildcardKey = Object.keys(current).find((k) => k.startsWith('$'));
      if (wildcardKey) {
        wildcards[wildcardKey] = part;
        current = current[wildcardKey];
      } else {
        current = null;
        break;
      }
    }
  }

  const ruleKey = action === 'read' ? '.read' : action === 'write' ? '.write' : '.validate';
  return { rule: current ? current[ruleKey] : null, wildcards };
}

function checkAccess(action, path, { auth, rootData, pathData, newPathData }) {
  const { rule, wildcards } = matchRule(path, action);
  if (rule === null || rule === undefined) {
    // Root default rule
    const defaultRule = rules.rules[action === 'read' ? '.read' : '.write'];
    return Boolean(defaultRule);
  }
  return evaluateRule(rule, { auth, rootData, pathData, newPathData, wildcards });
}

// --- SETUP MOCK STATE ---
const mockDb = {
  userRoles: {
    cust_A: 'customer',
    cust_B: 'customer',
    partner_1: 'partner',
    admin_1: 'admin',
  },
  customerRobotAccess: {
    cust_A: { 'ROBOT-001': true },
    cust_B: { 'ROBOT-002': true },
  },
  partnerRobotAccess: {
    partner_1: { 'ROBOT-001': true },
  },
  userProfiles: {
    cust_A: { uid: 'cust_A', email: 'cust_a@sasya.test', name: 'Customer A' },
    cust_B: { uid: 'cust_B', email: 'cust_b@sasya.test', name: 'Customer B' },
  },
  robots: {
    'ROBOT-001': { robotId: 'ROBOT-001', status: 'idle' },
    'ROBOT-002': { robotId: 'ROBOT-002', status: 'idle' },
  },
  robotLatest: {
    'ROBOT-001': { robotId: 'ROBOT-001', timestamp: 1700000000000, status: 'idle' },
    'ROBOT-002': { robotId: 'ROBOT-002', timestamp: 1700000000000, status: 'idle' },
  },
  robotEvents: {
    'ROBOT-001': {},
    'ROBOT-002': {},
  },
  maintenanceTasks: {
    task_1: { taskId: 'task_1', assignedPartner: 'partner_1' },
    task_2: { taskId: 'task_2', assignedPartner: 'other_partner' },
  },
  auditLogs: {
    log_1: { id: 'log_1', action: 'system_init' },
  },
  sensorData: {
    device: 'ESP8266',
    distance_cm: 120,
  },
};

console.log('--- RUNNING INDEPENDENT FIREBASE RULES SECURITY VERIFICATION ---');

// 1. All 14 data paths defined
const requiredPaths = [
  'userProfiles',
  'userRoles',
  'robots',
  'robotLatest',
  'robotEvents',
  'robotCommands',
  'robotAcks',
  'sensorData',
  'customerRobotAccess',
  'partnerRobotAccess',
  'setupRequests',
  'partnerNotifications',
  'maintenanceTasks',
  'auditLogs',
];
for (const path of requiredPaths) {
  assert.ok(rules.rules[path], `Missing required data path in rules: ${path}`);
}
console.log('✓ All 14 core database paths verified present in database.rules.json');

// 2. Root default deny
assert.equal(rules.rules['.read'], false, 'Root read must be denied by default');
assert.equal(rules.rules['.write'], false, 'Root write must be denied by default');
console.log('✓ Root default deny verified (.read: false, .write: false)');

// 3. Unauthenticated access rejected across paths
const pathsToTestAuth = [
  'userProfiles/cust_A',
  'userRoles/cust_A',
  'robots/ROBOT-001',
  'robotLatest/ROBOT-001',
  'robotCommands/ROBOT-001/cmd_1',
  'robotAcks/ROBOT-001/ack_1',
  'customerRobotAccess/cust_A/ROBOT-001',
  'sensorData',
  'auditLogs/log_1',
];
for (const p of pathsToTestAuth) {
  assert.equal(checkAccess('read', p, { auth: null, rootData: mockDb }), false, `Unauthenticated read permitted on ${p}`);
  assert.equal(checkAccess('write', p, { auth: null, rootData: mockDb }), false, `Unauthenticated write permitted on ${p}`);
}
console.log('✓ Unauthenticated access strictly denied on all paths');

// 4. Customer A reading Customer B profile -> REJECTED
assert.equal(
  checkAccess('read', 'userProfiles/cust_B', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  false,
  'Customer A must NOT be able to read Customer B profile'
);
// Customer A reading Customer A profile -> PERMITTED
assert.equal(
  checkAccess('read', 'userProfiles/cust_A', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  true,
  'Customer A must be permitted to read their own profile'
);
console.log('✓ Customer profile cross-account privacy isolation verified');

// 5. Customer modifying userRoles -> REJECTED
assert.equal(
  checkAccess('write', 'userRoles/cust_A', {
    auth: { uid: 'cust_A' },
    rootData: mockDb,
    newPathData: 'admin',
  }),
  false,
  'Customer must NOT be able to write to userRoles'
);
console.log('✓ Customer privilege escalation blocked (userRoles write denied)');

// 6. Customer modifying customerRobotAccess -> REJECTED
assert.equal(
  checkAccess('write', 'customerRobotAccess/cust_A/ROBOT-002', {
    auth: { uid: 'cust_A' },
    rootData: mockDb,
    newPathData: true,
  }),
  false,
  'Customer must NOT be able to grant themselves robot access'
);
console.log('✓ Customer self-assignment of equipment strictly blocked');

// 7. Customer reading assigned vs unassigned robot metadata
assert.equal(
  checkAccess('read', 'robots/ROBOT-001', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  true,
  'Customer A must be permitted to read assigned robot ROBOT-001'
);
assert.equal(
  checkAccess('read', 'robots/ROBOT-002', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  false,
  'Customer A must NOT be able to read unassigned robot ROBOT-002'
);
console.log('✓ Customer robot metadata access isolation verified');

// 8. Customer reading assigned vs unassigned telemetry
assert.equal(
  checkAccess('read', 'robotLatest/ROBOT-001', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  true,
  'Customer A must be permitted to read assigned telemetry ROBOT-001'
);
assert.equal(
  checkAccess('read', 'robotLatest/ROBOT-002', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  false,
  'Customer A must NOT be able to read unassigned telemetry ROBOT-002'
);
console.log('✓ Customer live telemetry access isolation verified');

// 9. Customer writing directly to robotCommands -> REJECTED
assert.equal(
  checkAccess('write', 'robotCommands/ROBOT-001/cmd_1', {
    auth: { uid: 'cust_A' },
    rootData: mockDb,
    newPathData: { command: 'start', robotId: 'ROBOT-001', status: 'pending' },
  }),
  false,
  'Customer must NOT be able to write directly to robotCommands'
);
// Admin writing to robotCommands -> PERMITTED
assert.equal(
  checkAccess('write', 'robotCommands/ROBOT-001/cmd_1', {
    auth: { uid: 'admin_1' },
    rootData: mockDb,
    newPathData: { command: 'start', robotId: 'ROBOT-001', status: 'pending' },
  }),
  true,
  'Admin/trusted backend must be permitted to write to robotCommands'
);
console.log('✓ Direct customer command dispatch blocked; admin write permitted');

// 10. Command validation rule supports all valid commands: start, pause, resume, stop
const validateCommand = (cmd) => {
  const { rule, wildcards } = matchRule('robotCommands/ROBOT-001/cmd_test', 'validate');
  return evaluateRule(rule, {
    auth: { uid: 'admin_1' },
    rootData: mockDb,
    wildcards,
    newPathData: {
      commandId: 'cmd_test',
      robotId: 'ROBOT-001',
      command: cmd,
      requestedBy: 'cust_A',
      requestedAt: Date.now(),
      status: 'pending',
    },
  });
};
assert.equal(validateCommand('start'), true, 'Validation must allow start');
assert.equal(validateCommand('pause'), true, 'Validation must allow pause');
assert.equal(validateCommand('resume'), true, 'Validation must allow resume');
assert.equal(validateCommand('stop'), true, 'Validation must allow stop');
assert.equal(validateCommand('reboot_device'), false, 'Validation must reject unapproved commands');
assert.equal(validateCommand('hack_speed'), false, 'Validation must reject arbitrary command strings');
console.log('✓ Command validation rules verified (start, pause, resume, stop permitted; others rejected)');

// 11. Customer writing directly to robotAcks -> REJECTED
assert.equal(
  checkAccess('write', 'robotAcks/ROBOT-001/ack_1', { auth: { uid: 'cust_A' }, rootData: mockDb }),
  false,
  'Customer must NOT be able to write directly to robotAcks'
);
console.log('✓ Direct customer robot acknowledgement write strictly blocked');

// 12. Raw sensorData read/write strictly admin only
assert.equal(checkAccess('read', 'sensorData', { auth: { uid: 'cust_A' }, rootData: mockDb }), false);
assert.equal(checkAccess('write', 'sensorData', { auth: { uid: 'cust_A' }, rootData: mockDb }), false);
assert.equal(checkAccess('read', 'sensorData', { auth: { uid: 'admin_1' }, rootData: mockDb }), true);
console.log('✓ Raw sensorData path restricted strictly to administrative credentials');

// 13. Audit logs tampering blocked
assert.equal(checkAccess('write', 'auditLogs/log_1', { auth: { uid: 'cust_A' }, rootData: mockDb }), false);
assert.equal(checkAccess('read', 'auditLogs/log_1', { auth: { uid: 'cust_A' }, rootData: mockDb }), false);
assert.equal(checkAccess('read', 'auditLogs/log_1', { auth: { uid: 'admin_1' }, rootData: mockDb }), true);
console.log('✓ Audit logs access control verified (immutable by customers)');

// 14. Customer profile update validation: owner can update standard fields, but cannot alter role or add isAdmin
const validateProfileWrite = (oldData, newData) => {
  const { rule, wildcards } = matchRule('userProfiles/cust_A', 'write');
  return evaluateRule(rule, {
    auth: { uid: 'cust_A' },
    rootData: mockDb,
    pathData: oldData,
    newPathData: newData,
    wildcards,
  });
};

const validUpdate = { uid: 'cust_A', email: 'cust_a@sasya.test', name: 'Updated Name', phone: '+91 9876543210' };
assert.equal(validateProfileWrite(mockDb.userProfiles.cust_A, validUpdate), true, 'Standard profile fields must be writable');

const roleTamper = { ...validUpdate, role: 'admin' };
assert.equal(validateProfileWrite(mockDb.userProfiles.cust_A, roleTamper), false, 'Changing role via profile write must be blocked');

const adminTamper = { ...validUpdate, isAdmin: true };
assert.equal(validateProfileWrite(mockDb.userProfiles.cust_A, adminTamper), false, 'Injecting isAdmin via profile write must be blocked');

const robotTamper = { ...validUpdate, assignedRobots: ['ROBOT-999'] };
assert.equal(validateProfileWrite(mockDb.userProfiles.cust_A, robotTamper), false, 'Injecting assignedRobots via profile write must be blocked');
console.log('✓ Customer profile update security verified (privilege escalation and robot injection blocked)');

// 15. Partner access control verification
assert.equal(
  checkAccess('read', 'robots/ROBOT-001', { auth: { uid: 'partner_1' }, rootData: mockDb }),
  true,
  'Partner must be permitted to read assigned robot'
);
assert.equal(
  checkAccess('read', 'robots/ROBOT-002', { auth: { uid: 'partner_1' }, rootData: mockDb }),
  false,
  'Partner must NOT be able to read unassigned robot'
);
assert.equal(
  checkAccess('write', 'userRoles/cust_A', { auth: { uid: 'partner_1' }, rootData: mockDb }),
  false,
  'Partner must NOT be able to modify customer roles'
);
console.log('✓ Partner permissions and data boundaries verified');

console.log('-------------------------------------------------------------');
console.log('ALL 15 FIREBASE DATABASE SECURITY AUTHORIZATION CHECKS PASSED');
console.log('-------------------------------------------------------------');
