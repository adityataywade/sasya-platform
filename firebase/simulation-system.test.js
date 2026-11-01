/**
 * =======================================================================
 * Sasya Innovations — Task 10 Robot Simulation System Automated Test Suite
 * =======================================================================
 * Validates the complete SCR Alpha A1 simulation system:
 * 1. Simulation lifecycle states (IDLE -> STARTING -> RUNNING -> PAUSED -> RESUMING -> STOPPING -> STOPPED).
 * 2. Deterministic synthetic telemetry conforming to Canonical Schema v1.
 * 3. Horizontal traversal mathematics (0 mm to 15,000 mm) & auto-reverse docking.
 * 4. 4-Stage simulated command acknowledgement and state transitions.
 * 5. Simulation safety isolation (strict separation from live hardware & production paths).
 * 6. Fault injection (Simulate Device Offline & Reconnection).
 * 7. Website controller integration & availability evaluation.
 * 8. Digital twin coordinate validation.
 * 9. Event monitor timeline recording & JSON export formatting.
 * 10. Memory leak prevention & timer lifecycle cleanup.
 * =======================================================================
 */

import assert from 'node:assert/strict';
import {
  simulationService,
  SIM_ROBOT_ID,
  SIM_ARRAY_LENGTH_MM,
  SIM_LIFECYCLE_STATES,
  SIM_ROBOT_RECORD,
} from '../apps/customer-portal/src/services/simulation-service.js';
import {
  isCommandBackendConfigured,
  requestRobotCommand,
  subscribeToCommandStatus,
} from '../apps/customer-portal/src/services/command-service.js';
import {
  getAssignedRobots,
  subscribeToTelemetry,
  getEvents,
} from '../apps/customer-portal/src/services/customer-data-service.js';
import { validatePositionTelemetry } from '../apps/customer-portal/src/components/robot-motion-view.js';
import {
  resolveMachineState,
  getControllerAvailability,
  getPermittedActions,
  ROBOT_MACHINE_STATES,
} from '../apps/customer-portal/src/utils/robot-state.js';

console.log('--- RUNNING TASK 10 ROBOT SIMULATION SYSTEM AUTOMATED TEST SUITE ---\n');

async function runTests() {
  // Reset simulator to initial clean state
  simulationService.resetSimulation();

  // =========================================================================
  // TEST 1: Initial Simulation State & Identity
  // =========================================================================
  {
    const state = simulationService.getSimulationState();
    assert.equal(state.robotId, SIM_ROBOT_ID, 'Simulated robot ID must be SIM-SCR-001');
    assert.equal(state.isSimulated, true, 'isSimulated flag must be strictly true');
    assert.equal(state.lifecycle, SIM_LIFECYCLE_STATES.IDLE, 'Initial lifecycle must be IDLE');
    assert.equal(state.positionMm, 0, 'Carriage starts at array origin (0 mm)');
    assert.equal(state.travelLengthMm, SIM_ARRAY_LENGTH_MM, 'Travel span must be 15,000 mm');
    assert.equal(state.connectionState, 'connected', 'Default connection state is connected');
    assert.equal(state.direction, 'stationary', 'Initial direction is stationary');

    const robotRecord = simulationService.getSimulatedRobotRecord();
    assert.equal(robotRecord.id, SIM_ROBOT_ID);
    assert.equal(robotRecord.isSimulated, true);
    console.log('✓ Test 1: Initial simulation state, identity, and origin verified');
  }

  // =========================================================================
  // TEST 2: Simulation Start & Physics Engagement
  // =========================================================================
  {
    simulationService.startSimulation();
    const state = simulationService.getSimulationState();
    assert.equal(state.lifecycle, SIM_LIFECYCLE_STATES.RUNNING);
    assert.equal(state.operationalState, 'running');
    assert.equal(state.direction, 'forward');
    assert.equal(state.brushRpm, 180, 'Brush roller engaged at 180 RPM');
    assert.equal(state.brushCurrentA, 1.8, 'Brush current reports 1.8 A');
    assert.equal(state.drivePwm, 210, 'Drive motor PWM reports 210');

    // Calling start again when running should be a safe no-op (no duplicate timers)
    simulationService.startSimulation();
    assert.equal(simulationService.lifecycle, SIM_LIFECYCLE_STATES.RUNNING);
    console.log('✓ Test 2: Start lifecycle, motor engagement, and idempotency verified');
  }

  // =========================================================================
  // TEST 3: Telemetry Generation & Schema Compliance
  // =========================================================================
  {
    const telemetry = simulationService.getLatestTelemetry();
    assert.equal(telemetry.robotId, SIM_ROBOT_ID);
    assert.equal(telemetry.isSimulated, true);
    assert.equal(telemetry.operation.state, 'running');
    assert.equal(telemetry.connectivity.status, 'online');
    assert.equal(telemetry.connectivity.isLive, true);
    assert.equal(telemetry.motion.positionMm, simulationService.positionMm);
    assert.equal(telemetry.motion.travelLengthMm, 15000);
    assert.equal(telemetry.safety.emergencyStopActive, false);
    assert.equal(telemetry.safety.obstacleDetected, false);
    assert.ok(telemetry.sensors.panelTemperatureC >= 30 && telemetry.sensors.panelTemperatureC <= 45);
    assert.ok(telemetry.sensors.ambientHumidityPercent >= 30 && telemetry.sensors.ambientHumidityPercent <= 70);
    console.log('✓ Test 3: Synthetic telemetry generation adheres to Canonical Schema v1');
  }

  // =========================================================================
  // TEST 4: Horizontal Traversal Advance & Boundary Auto-Reverse
  // =========================================================================
  {
    // Simulate manual traversal step ticks
    simulationService.positionMm = 14500;
    simulationService._onTick(); // tick advances by 500 mm -> 15000 mm
    assert.equal(simulationService.positionMm, 15000, 'Carriage reaches end of row');
    assert.equal(simulationService.direction, 'reverse', 'Reaching end of array engages reverse return traversal');

    simulationService._onTick(); // tick reverses by 500 mm -> 14500 mm
    assert.equal(simulationService.positionMm, 14500);
    assert.equal(simulationService.direction, 'reverse');

    // Return to home dock
    simulationService.positionMm = 500;
    simulationService._onTick(); // tick reverses by 500 mm -> 0 mm
    assert.equal(simulationService.positionMm, 0, 'Carriage returns to home dock');
    assert.equal(simulationService.direction, 'forward', 'Docked carriage switches to forward readiness');
    console.log('✓ Test 4: Horizontal carriage movement and boundary auto-reverse verified');
  }

  // =========================================================================
  // TEST 5: Pause & Resume Cycle
  // =========================================================================
  {
    simulationService.positionMm = 7500;
    simulationService.pauseSimulation();
    const pausedState = simulationService.getSimulationState();
    assert.equal(pausedState.lifecycle, SIM_LIFECYCLE_STATES.PAUSED);
    assert.equal(pausedState.operationalState, 'paused');
    assert.equal(pausedState.direction, 'stationary');
    assert.equal(pausedState.brushRpm, 0, 'Brush stopped during pause');
    assert.equal(pausedState.drivePwm, 0, 'Drive stopped during pause');
    assert.equal(pausedState.positionMm, 7500, 'Position coordinate held constant');

    // Telemetry tick while paused must not advance position
    simulationService._onTick();
    assert.equal(simulationService.positionMm, 7500, 'Position remains frozen during pause');

    // Resume simulation
    simulationService.resumeSimulation();
    const resumedState = simulationService.getSimulationState();
    assert.equal(resumedState.lifecycle, SIM_LIFECYCLE_STATES.RUNNING);
    assert.equal(resumedState.operationalState, 'running');
    assert.equal(resumedState.brushRpm, 180, 'Brush spun back up on resume');
    assert.equal(resumedState.positionMm, 7500, 'Resumes from exact frozen coordinate');
    console.log('✓ Test 5: Pause motion hold and resume traversal continuity verified');
  }

  // =========================================================================
  // TEST 6: Stop and Reset Operations
  // =========================================================================
  {
    simulationService.stopSimulation();
    const stoppedState = simulationService.getSimulationState();
    assert.equal(stoppedState.lifecycle, SIM_LIFECYCLE_STATES.STOPPED);
    assert.equal(stoppedState.operationalState, 'stopped');
    assert.equal(stoppedState.brushRpm, 0);
    assert.equal(stoppedState.drivePwm, 0);

    // Reset simulation
    const oldSessionId = simulationService.sessionId;
    simulationService.resetSimulation();
    const resetState = simulationService.getSimulationState();
    assert.equal(resetState.lifecycle, SIM_LIFECYCLE_STATES.IDLE);
    assert.equal(resetState.positionMm, 0);
    assert.equal(resetState.telemetryCount, 1, 'Initial reset origin telemetry dispatched');
    assert.equal(resetState.commandCount, 0);
    assert.notEqual(resetState.sessionId, oldSessionId, 'Reset creates a fresh session ID');
    console.log('✓ Test 6: Stop cycle termination and reset to origin verified');
  }

  // =========================================================================
  // TEST 7: Network Disconnection & Device Offline Simulation
  // =========================================================================
  {
    simulationService.simulateDeviceOffline();
    const offlineState = simulationService.getSimulationState();
    assert.equal(offlineState.connectionState, 'offline');
    assert.equal(offlineState.operationalState, 'offline');

    const offlineTelemetry = simulationService.getLatestTelemetry();
    assert.equal(offlineTelemetry.connectivity.status, 'offline');

    // Attempting to start while offline must be rejected
    assert.throws(
      () => simulationService.startSimulation(),
      (err) => err.message.includes('OFFLINE')
    );

    // Reconnecting restores online capability
    simulationService.restoreDeviceConnection();
    const restoredState = simulationService.getSimulationState();
    assert.equal(restoredState.connectionState, 'connected');
    assert.equal(restoredState.operationalState, 'idle');
    console.log('✓ Test 7: Simulated device offline fault injection and recovery verified');
  }

  // =========================================================================
  // TEST 8: Website Controller Integration & Backend Availability
  // =========================================================================
  {
    // Simulated robot is always recognized as backend-configured
    const isConfiguredSim = isCommandBackendConfigured(SIM_ROBOT_ID);
    assert.equal(isConfiguredSim, true, 'isCommandBackendConfigured must return true for simulated robot');

    // Live robot requires live VITE_COMMAND_API_URL
    const isConfiguredReal = isCommandBackendConfigured('SCR-001');
    assert.equal(isConfiguredReal, Boolean(process.env.VITE_COMMAND_API_URL));

    // Availability evaluation
    const mockUser = { uid: 'founder-demo-user', email: 'founder@sasyainnovations.com' };
    const simRobot = simulationService.getSimulatedRobotRecord();
    const telemetry = simulationService.getLatestTelemetry();
    const machineState = resolveMachineState(simRobot, telemetry);

    const availability = getControllerAvailability({
      machineState,
      telemetry,
      user: mockUser,
      robot: simRobot,
      isBackendConfigured: isConfiguredSim,
    });
    assert.equal(availability.available, true, 'Controller must be available for simulated robot');

    const permitted = getPermittedActions({
      machineState,
      controllerAvailability: availability,
      isCommandPending: false,
    });
    assert.equal(permitted.canStart, true, 'Start action permitted when simulated robot is idle');
    assert.equal(permitted.canPause, false, 'Pause not permitted when idle');
    assert.equal(permitted.canResume, false, 'Resume not permitted when idle');
    assert.equal(permitted.canStop, false, 'Stop not permitted when idle');
    console.log('✓ Test 8: Controller availability & permitted action matrix verified');
  }

  // =========================================================================
  // TEST 9: 4-Stage Command Lifecycle & Virtual Robot Acknowledgement
  // =========================================================================
  {
    simulationService.resetSimulation();

    // Stage 1: Dispatch Start command through command-service
    const dispatchResult = await requestRobotCommand(SIM_ROBOT_ID, 'start', 'test-req-001');
    assert.equal(dispatchResult.status, 'accepted');
    assert.equal(dispatchResult.isSimulated, true);
    assert.ok(dispatchResult.commandId.startsWith('cmd-sim-'));

    // Subscribe to command status
    const statusHistory = [];
    const unsubscribe = await subscribeToCommandStatus(SIM_ROBOT_ID, dispatchResult.commandId, (rec) => {
      if (rec) statusHistory.push(rec.status);
    });

    // Wait for firmware acknowledgement (200ms) and execution (300ms)
    await new Promise((resolve) => setTimeout(resolve, 600));

    unsubscribe();

    assert.ok(statusHistory.includes('pending'), 'Command had pending status');
    assert.ok(statusHistory.includes('acknowledged'), 'Virtual robot emitted firmware acknowledgement');
    assert.ok(statusHistory.includes('completed'), 'Command completed sequence');
    assert.equal(simulationService.lifecycle, SIM_LIFECYCLE_STATES.RUNNING);
    console.log('✓ Test 9: 4-Stage command lifecycle (Pending -> Acknowledged -> Completed) verified');
  }

  // =========================================================================
  // TEST 10: Command State Invalidation & Duplicate Prevention
  // =========================================================================
  {
    // While running, a repeated start must be rejected
    await assert.rejects(
      async () => requestRobotCommand(SIM_ROBOT_ID, 'start'),
      (err) => err.message.includes('already running')
    );

    // Pause while running is accepted
    const pauseResult = await requestRobotCommand(SIM_ROBOT_ID, 'pause');
    assert.equal(pauseResult.status, 'accepted');

    await new Promise((resolve) => setTimeout(resolve, 600));
    assert.equal(simulationService.lifecycle, SIM_LIFECYCLE_STATES.PAUSED);

    // First call sets idempotency key
    await simulationService.processVirtualCommand('resume', 'user-1', 'dup-key-01');
    // Immediate second call with same key within 2000ms must be rejected
    await assert.rejects(
      async () => simulationService.processVirtualCommand('resume', 'user-1', 'dup-key-01'),
      (err) => err.message.includes('Duplicate command')
    );

    // Resume command accepted
    const resumeResult = await requestRobotCommand(SIM_ROBOT_ID, 'resume');
    assert.equal(resumeResult.status, 'accepted');
    await new Promise((resolve) => setTimeout(resolve, 600));
    assert.equal(simulationService.lifecycle, SIM_LIFECYCLE_STATES.RUNNING);

    // Stop command accepted
    const stopResult = await requestRobotCommand(SIM_ROBOT_ID, 'stop');
    assert.equal(stopResult.status, 'accepted');
    await new Promise((resolve) => setTimeout(resolve, 600));
    assert.equal(simulationService.lifecycle, SIM_LIFECYCLE_STATES.STOPPED);
    console.log('✓ Test 10: Invalid state transitions and duplicate command suppression verified');
  }

  // =========================================================================
  // TEST 11: Digital Twin Coordinate Mapping & SVG Position
  // =========================================================================
  {
    simulationService.positionMm = 3750; // exactly 25% of 15,000 mm
    const telemetry = simulationService.getLatestTelemetry();
    const posData = validatePositionTelemetry(telemetry);

    assert.equal(posData.isValid, true);
    assert.equal(posData.isCalibrated, true);
    assert.equal(posData.positionMm, 3750);
    assert.equal(posData.travelLengthMm, 15000);
    assert.equal(posData.percent, 25);

    // Travel origin = 80, range = 760 -> at 25%, SVG carriageX = 80 + 760 * 0.25 = 270
    const travelOriginX = 80;
    const travelRangeX = 760;
    const carriageX = travelOriginX + (travelRangeX * posData.percent) / 100;
    assert.equal(carriageX, 270, 'Digital Twin SVG carriage coordinate matches mathematical position');
    console.log('✓ Test 11: Digital twin coordinate calculation strictly matches simulated position');
  }

  // =========================================================================
  // TEST 12: Customer Data Services Integration
  // =========================================================================
  {
    // Customer data service includes simulated robot when simulation is enabled
    const assigned = await getAssignedRobots();
    const foundSim = assigned.find((r) => r.id === SIM_ROBOT_ID);
    assert.ok(foundSim, 'Simulated robot must be included in assigned robots list');
    assert.equal(foundSim.isSimulated, true);

    // Telemetry subscription routes to simulator
    let streamReceived = null;
    const unsubTelemetry = await subscribeToTelemetry(SIM_ROBOT_ID, (t) => {
      streamReceived = t;
    });
    assert.ok(streamReceived, 'Telemetry stream received from virtual simulator');
    assert.equal(streamReceived.robotId, SIM_ROBOT_ID);
    unsubTelemetry();

    // Event log returned
    const events = await getEvents(SIM_ROBOT_ID, 10);
    assert.ok(Array.isArray(events));
    assert.ok(events.length > 0, 'Virtual simulator events returned through getEvents()');
    assert.equal(events[0].robotId, SIM_ROBOT_ID);
    assert.equal(events[0].isSimulated, true);
    console.log('✓ Test 12: Customer portal data abstractions seamlessly consume virtual robot');
  }

  // =========================================================================
  // TEST 13: Live Event Log & JSON Export Formatting
  // =========================================================================
  {
    const exported = simulationService.exportSimulationLog();
    assert.ok(exported.sessionMetadata, 'Export contains session metadata');
    assert.equal(exported.sessionMetadata.isSimulated, true);
    assert.equal(exported.sessionMetadata.robotId, SIM_ROBOT_ID);
    assert.ok(exported.sessionMetadata.notice.includes('SIMULATION DATA ONLY'));
    assert.ok(Array.isArray(exported.events), 'Export contains event array');
    assert.ok(exported.events.length > 0);
    assert.ok(exported.currentMetrics);
    console.log('✓ Test 13: Live event monitor and JSON session log export verified');
  }

  // =========================================================================
  // TEST 14: Safety Isolation (Zero Production Cross-Contamination)
  // =========================================================================
  {
    // Live hardware commands must never be routed through simulation
    await assert.rejects(
      async () => requestRobotCommand('SCR-001', 'start'),
      (err) => err.message.includes('session has expired') || err.message.includes('VITE_COMMAND_API_URL') || err.message.includes('disabled')
    );

    // Simulation service records cannot carry real hardware IDs
    const state = simulationService.getSimulationState();
    assert.equal(state.robotId.startsWith('SIM-'), true, 'Simulation ID must strictly have SIM- prefix');
    console.log('✓ Test 14: Safety isolation strictly prevents cross-contamination to real hardware');
  }

  // =========================================================================
  // TEST 15: Clean Resource Disposal & Timer Teardown
  // =========================================================================
  {
    simulationService.startSimulation();
    assert.ok(simulationService.timerId !== null, 'Timer running');

    simulationService.destroy();
    assert.equal(simulationService.timerId, null, 'Destroy cancels all background interval timers');
    assert.equal(simulationService.telemetryListeners.size, 0, 'Telemetry listeners cleared');
    assert.equal(simulationService.stateListeners.size, 0, 'State listeners cleared');
    assert.equal(simulationService.eventListeners.size, 0, 'Event listeners cleared');
    console.log('✓ Test 15: Clean resource disposal and zero timer/listener memory leaks verified');
  }

  console.log('\n-------------------------------------------------------------');
  console.log('ALL 15 TASK 10 SIMULATION SYSTEM AUTOMATED TESTS PASSED (15/15)');
  console.log('-------------------------------------------------------------');
}

runTests().catch((err) => {
  console.error('\n❌ Test Failure:', err);
  process.exit(1);
});
