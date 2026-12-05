import assert from 'node:assert/strict';
import { renderDesktopSidebar } from '../apps/customer-portal/src/components/desktop-sidebar.js';
import { renderBottomNav } from '../apps/customer-portal/src/components/bottom-nav.js';
import { renderDashboard } from '../apps/customer-portal/src/pages/dashboard-page.js';
import { renderActivity } from '../apps/customer-portal/src/pages/activity-page.js';
import { renderProfile } from '../apps/customer-portal/src/pages/profile-page.js';
import { renderRobotDetail } from '../apps/customer-portal/src/pages/robot-detail-page.js';
import { renderRobots } from '../apps/customer-portal/src/pages/robots-page.js';
import { simulationService } from '../apps/customer-portal/src/services/simulation-service.js';
import { normalizeTelemetryPayload } from '../apps/customer-portal/src/services/telemetry-service.js';
import { formatConnectionState, formatOperationState } from '../apps/customer-portal/src/utils/format.js';

const now = Date.now();
const robot = {
  id: 'SCR-001',
  name: 'Solar Cleaner 1',
  model: 'SCR Alpha A1',
  status: 'idle',
};
const telemetry = normalizeTelemetryPayload({ timestamp: now, status: 'idle' }, robot, now);

assert.equal(formatConnectionState({ timestamp: now, status: 'offline' }, now).state, 'offline');
assert.equal(formatConnectionState({ timestamp: now, status: 'idle' }, now).label, 'Online');
assert.equal(formatOperationState('unknown').label, 'Status unavailable');
assert.equal(telemetry.safety.emergencyStopActive, null);
assert.equal(telemetry.diagnostics.maintenanceStatus, 'unknown');

const dashboard = renderDashboard({
  robots: [robot],
  telemetryByRobot: { [robot.id]: telemetry },
  user: { email: 'customer@example.com' },
});
assert.match(dashboard, /Emergency stop/);
assert.match(dashboard, /Not confirmed/);
assert.match(dashboard, /Some status details are not available yet/);
assert.doesNotMatch(dashboard, /All Systems Operating Normally|Nominal \/ Circuit Closed|Travel Path Clear/);

const robotList = renderRobots([robot], { [robot.id]: telemetry });
assert.match(robotList, /Safety status not confirmed/);
assert.doesNotMatch(robotList, /Safety loop nominal/);

const robotDetail = renderRobotDetail(robot, telemetry, []);
assert.match(robotDetail, /Not confirmed/);
assert.match(robotDetail, /Not reported/);
assert.doesNotMatch(robotDetail, /Loop Closed|Path Clear|All mechanical subsystems nominal/);

const activity = renderActivity({ robots: [robot], events: [] });
assert.match(activity, /Review cleaning runs, important robot updates, and service records/);

const profile = renderProfile({ uid: 'customer-uid', email: 'customer@example.com' }, [], {});
assert.match(profile, /Customer account/);
assert.match(profile, /Service partner not assigned/);
assert.match(profile, /Email and text alerts are not available yet/);
assert.doesNotMatch(profile, /Verified Customer|Active Coverage|Quarterly Periodic Check/);

simulationService.setSimulationEnabled(false);
assert.doesNotMatch(renderDesktopSidebar({ activeTab: 'dashboard' }), /Simulation Lab/);
assert.doesNotMatch(renderBottomNav('dashboard'), /Sim Lab/);

simulationService.setSimulationEnabled(true);
assert.match(renderDesktopSidebar({ activeTab: 'dashboard' }), /Simulation Lab/);
assert.match(renderBottomNav('dashboard'), /Sim Lab/);
simulationService.setSimulationEnabled(false);

console.log('✓ Customer portal status wording, unconfirmed safety, and simulation navigation verified');
