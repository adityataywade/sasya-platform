/**
 * =======================================================================
 * Sasya Customer Portal — Virtual Robot Simulation Service
 * =======================================================================
 * Software-only digital twin simulator for the SCR Alpha A1 robot.
 * 
 * Provides:
 * 1. Deterministic synthetic telemetry generation conforming to Canonical Schema v1.
 * 2. Virtual robot command receiver (Start, Pause, Resume, Stop).
 * 3. 4-Stage simulated command acknowledgement and state transitions.
 * 4. Realistic horizontal rail travel (0 to 15,000 mm) with auto-dock return.
 * 5. Simulation safety isolation (never touches production robot paths or real hardware).
 * 6. Live data-flow monitor and JSON export for founder demonstrations.
 * =======================================================================
 */

import { normalizeTelemetryPayload } from './telemetry-service.js';
import { getDatabase } from '@sasya/firebase-client';

const IS_PRODUCTION_BUILD = typeof import.meta !== 'undefined' && import.meta.env?.PROD === true;

export const SIM_ROBOT_ID = 'SIM-SCR-001';
export const SIM_ARRAY_LENGTH_MM = 15000;
export const SIM_STEP_DISTANCE_MM = 500; // Traversal advance per tick
export const SIM_TICK_INTERVAL_MS = 1000; // 1 second update cycle

export const SIM_LIFECYCLE_STATES = {
  IDLE: 'IDLE',
  STARTING: 'STARTING',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  RESUMING: 'RESUMING',
  STOPPING: 'STOPPING',
  STOPPED: 'STOPPED',
};

export const SIM_ROBOT_RECORD = {
  id: SIM_ROBOT_ID,
  name: 'SCR Alpha A1 (Virtual Simulation)',
  model: 'SCR Alpha A1 Operational Twin',
  serialNumber: 'SIM-2026-A1-001',
  firmwareVersion: 'v1.4.0-sim',
  installedDate: '2026-03-01',
  status: 'idle',
  isSimulated: true,
  installationSite: 'Photovoltaic Array #1 (Simulation String)',
  siteName: 'Photovoltaic Array #1 (Simulation String)',
  arrayLengthMm: SIM_ARRAY_LENGTH_MM,
  travelLengthMm: SIM_ARRAY_LENGTH_MM,
  capacityKwp: 125,
  panelsCount: 48,
  panelModel: 'Monocrystalline 540W Bifacial',
  tiltDegrees: 18,
  maintenanceStatus: 'healthy',
};

class SimulationService {
  constructor() {
    this.enabled = !IS_PRODUCTION_BUILD;
    this.sessionId = this._generateSessionId();
    this.lifecycle = SIM_LIFECYCLE_STATES.IDLE;
    this.connectionState = 'connected'; // 'connected' | 'offline'
    this.operationalState = 'idle'; // 'idle' | 'running' | 'paused' | 'stopped' | 'offline'
    this.direction = 'stationary'; // 'forward' | 'reverse' | 'stationary'
    this.positionMm = 0;
    this.travelLengthMm = SIM_ARRAY_LENGTH_MM;
    this.brushRpm = 0;
    this.brushCurrentA = 0;
    this.drivePwm = 0;
    this.temperatureC = 34.2;
    this.humidityPercent = 46.5;
    this.batteryPercent = 98;
    this.eStopActive = false;
    this.obstacleDetected = false;
    this.lastTelemetryTimestamp = null;
    this.telemetryCount = 0;
    this.commandCount = 0;

    this.timerId = null;
    this.telemetryListeners = new Set();
    this.stateListeners = new Set();
    this.eventListeners = new Set();
    this.commandSubscribers = new Map(); // commandId -> Set<callback>

    this.eventLog = [];
    this.telemetryHistory = [];
    this.commandHistory = new Map();
    this.idempotencyCache = new Map(); // requestId -> timestamp

    // Log session creation
    if (this.isSimulationEnabled()) {
      this._logEvent({
        source: 'Simulation Lab',
        destination: 'Virtual Robot',
        eventType: 'Simulation Session Initialized',
        result: 'Session Active',
        details: `Session ID: ${this.sessionId} · Simulated Robot: ${SIM_ROBOT_ID}`,
      });
    }
  }

  _generateSessionId() {
    const rand = Math.random().toString(36).slice(2, 8);
    return `sim-session-${Date.now()}-${rand}`;
  }

  isSimulationEnabled() {
    if (IS_PRODUCTION_BUILD) {
      return false;
    }
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ENABLE_SIMULATION === 'false') {
      return false;
    }
    return this.enabled;
  }

  setSimulationEnabled(val) {
    this.enabled = !IS_PRODUCTION_BUILD && Boolean(val);
    this._notifyStateChange();
  }

  getSimulatedRobotRecord() {
    return {
      ...SIM_ROBOT_RECORD,
      status: this.operationalState,
    };
  }

  getSimulationState() {
    const percent = Math.min(Math.max(Math.round((this.positionMm / this.travelLengthMm) * 100), 0), 100);
    return {
      sessionId: this.sessionId,
      robotId: SIM_ROBOT_ID,
      isSimulated: true,
      lifecycle: this.lifecycle,
      connectionState: this.connectionState,
      operationalState: this.operationalState,
      direction: this.direction,
      positionMm: this.positionMm,
      travelLengthMm: this.travelLengthMm,
      percent,
      brushRpm: this.brushRpm,
      brushCurrentA: this.brushCurrentA,
      drivePwm: this.drivePwm,
      temperatureC: this.temperatureC,
      humidityPercent: this.humidityPercent,
      batteryPercent: this.batteryPercent,
      eStopActive: this.eStopActive,
      emergencyStopActive: this.eStopActive,
      obstacleDetected: this.obstacleDetected,
      lastTelemetryTimestamp: this.lastTelemetryTimestamp,
      telemetryCount: this.telemetryCount,
      commandCount: this.commandCount,
      deviceSource: 'Virtual SCR Alpha A1 Controller (Firmware Emulation)',
    };
  }

  _generateRawTelemetryPacket() {
    const now = Date.now();
    const isOnline = this.connectionState === 'connected';

    if (!isOnline) {
      return {
        schemaVersion: 1,
        robotId: SIM_ROBOT_ID,
        timestamp: this.lastTelemetryTimestamp || now - 60000,
        operationalState: 'offline',
        connectivity: {
          status: 'offline',
          isLive: false,
          isStale: true,
        },
        positionMm: this.positionMm,
        travelLengthMm: this.travelLengthMm,
        batteryPercent: this.batteryPercent,
        panelTemperatureC: this.temperatureC,
        ambientHumidityPercent: this.humidityPercent,
        brushMotorRpm: 0,
        brushMotorCurrentA: 0,
        driveMotorPwm: 0,
        direction: 'stationary',
        eStopActive: this.eStopActive,
        emergencyStopActive: this.eStopActive,
        obstacleDetected: this.obstacleDetected,
        isSimulated: true,
        simulationSessionId: this.sessionId,
        simulationSource: 'Virtual SCR Alpha A1 Controller (Firmware Emulation)',
      };
    }

    return {
      schemaVersion: 1,
      robotId: SIM_ROBOT_ID,
      timestamp: now,
      operationalState: this.operationalState,
      batteryPercent: this.batteryPercent,
      positionMm: this.positionMm,
      travelLengthMm: this.travelLengthMm,
      brushMotorRpm: this.brushRpm,
      brushMotorCurrentA: this.brushCurrentA,
      driveMotorPwm: this.drivePwm,
      panelTemperatureC: this.temperatureC,
      ambientHumidityPercent: this.humidityPercent,
      eStopActive: this.eStopActive,
      emergencyStopActive: this.eStopActive,
      obstacleDetected: this.obstacleDetected,
      direction: this.direction,
      isSimulated: true,
      simulationSessionId: this.sessionId,
      simulationSource: 'Virtual SCR Alpha A1 Controller (Firmware Emulation)',
    };
  }

  getLatestTelemetry() {
    const raw = this._generateRawTelemetryPacket();
    return normalizeTelemetryPayload(raw, this.getSimulatedRobotRecord());
  }

  /**
   * Dispatches and mirrors telemetry to subscribers and Firebase (if connected).
   */
  async _dispatchTelemetry() {
    this.lastTelemetryTimestamp = Date.now();
    this.telemetryCount += 1;

    const raw = this._generateRawTelemetryPacket();
    const normalized = normalizeTelemetryPayload(raw, this.getSimulatedRobotRecord());

    // Record in history (max 30 items)
    this.telemetryHistory.unshift(normalized);
    if (this.telemetryHistory.length > 30) {
      this.telemetryHistory.pop();
    }

    // Mirror to Firebase testing environment if connected
    this._writeToFirebaseTestEnv(raw);

    // Notify in-process listeners
    this.telemetryListeners.forEach((listener) => {
      try {
        listener(normalized);
      } catch (err) {
        console.warn('[SimulationService] Telemetry listener error:', err?.message);
      }
    });

    this._notifyStateChange();
  }

  async _writeToFirebaseTestEnv(rawPayload) {
    try {
      const database = await getDatabase();
      if (!database) return;
      const { ref, set } = await import('firebase/database');

      // 1. Write to isolated simulation namespace
      await set(ref(database, `simulationTelemetry/${this.sessionId}/latest`), rawPayload);

      // 2. Touch simulation session heartbeat
      await set(ref(database, `simulationSessions/${this.sessionId}/lastHeartbeat`), Date.now());
    } catch {
      // In demo mode or offline test environment, silently ignore Firebase write errors
    }
  }

  _logEvent({ source, destination, eventType, result, details = '' }) {
    const now = Date.now();
    const date = new Date(now);
    const timeFormatted = date.toTimeString().split(' ')[0];

    const event = {
      id: `sim-evt-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      timeFormatted,
      source,
      destination,
      eventType,
      result,
      details,
      isSimulated: true,
      sessionId: this.sessionId,
      robotId: SIM_ROBOT_ID,
    };

    this.eventLog.unshift(event);
    if (this.eventLog.length > 100) {
      this.eventLog.pop();
    }

    // Mirror to Firebase test path if configured
    this._writeEventToFirebase(event);

    this.eventListeners.forEach((listener) => {
      try {
        listener(event, this.eventLog);
      } catch (err) {
        console.warn('[SimulationService] Event listener error:', err?.message);
      }
    });
  }

  async _writeEventToFirebase(event) {
    try {
      const database = await getDatabase();
      if (!database) return;
      const { ref, set } = await import('firebase/database');
      await set(ref(database, `simulationEvents/${this.sessionId}/${event.id}`), event);
    } catch {
      // Fallback in demo mode
    }
  }

  _notifyStateChange() {
    const state = this.getSimulationState();
    this.stateListeners.forEach((listener) => {
      try {
        listener(state);
      } catch (err) {
        console.warn('[SimulationService] State listener error:', err?.message);
      }
    });
  }

  /**
   * Internal simulation physics/telemetry tick.
   * Runs once per second while simulation is active.
   */
  _onTick() {
    if (this.connectionState !== 'connected') {
      return;
    }

    if (this.lifecycle === SIM_LIFECYCLE_STATES.RUNNING) {
      // Advance horizontal movement
      if (this.direction === 'forward') {
        this.positionMm += SIM_STEP_DISTANCE_MM;
        if (this.positionMm >= this.travelLengthMm) {
          this.positionMm = this.travelLengthMm;
          this.direction = 'reverse';
          this._logEvent({
            source: 'Virtual Robot',
            destination: 'Customer Portal',
            eventType: 'Row Boundary Reached',
            result: 'Auto-Reverse Engaged',
            details: `Reached array end (${this.travelLengthMm} mm). Engaging reverse travel back to dock.`,
          });
        }
      } else if (this.direction === 'reverse') {
        this.positionMm -= SIM_STEP_DISTANCE_MM;
        if (this.positionMm <= 0) {
          this.positionMm = 0;
          this.direction = 'forward';
          this._logEvent({
            source: 'Virtual Robot',
            destination: 'Customer Portal',
            eventType: 'Docking Complete',
            result: 'Carriage at Home Position',
            details: `Returned to array origin (0 mm). Ready for subsequent clean pass.`,
          });
        }
      }

      // Small realistic fluctuations in simulated sensors
      this.temperatureC = Math.round((34.0 + Math.sin(Date.now() / 10000) * 1.5) * 10) / 10;
      this.humidityPercent = Math.round((46.0 + Math.cos(Date.now() / 12000) * 2.0) * 10) / 10;
    }

    this._dispatchTelemetry();
  }

  /**
   * Starts or resumes the periodic telemetry loop.
   */
  _ensureTimerRunning() {
    if (this.timerId) return;
    this.timerId = setInterval(() => this._onTick(), SIM_TICK_INTERVAL_MS);
  }

  _clearTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  // =========================================================================
  // SIMULATION LAB LIFECYCLE CONTROLS
  // =========================================================================

  startSimulation() {
    if (this.connectionState === 'offline') {
      throw new Error('Cannot start simulation: Virtual device link is currently marked OFFLINE.');
    }

    if (this.lifecycle === SIM_LIFECYCLE_STATES.RUNNING) {
      return; // Already running
    }

    this.lifecycle = SIM_LIFECYCLE_STATES.STARTING;
    this.operationalState = 'running';
    this.direction = this.positionMm >= this.travelLengthMm ? 'reverse' : 'forward';
    this.brushRpm = 180;
    this.brushCurrentA = 1.8;
    this.drivePwm = 210;

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Simulation Started',
      result: 'Motors Engaged',
      details: `Roller brush: 180 RPM · Drive PWM: 210 · Direction: ${this.direction}`,
    });

    this.lifecycle = SIM_LIFECYCLE_STATES.RUNNING;
    this._ensureTimerRunning();
    this._dispatchTelemetry();
  }

  pauseSimulation() {
    if (this.lifecycle !== SIM_LIFECYCLE_STATES.RUNNING) {
      return;
    }

    this.lifecycle = SIM_LIFECYCLE_STATES.PAUSED;
    this.operationalState = 'paused';
    this.brushRpm = 0;
    this.brushCurrentA = 0;
    this.drivePwm = 0;
    this.direction = 'stationary';

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Simulation Paused',
      result: 'Motion Frozen',
      details: `Carriage position frozen at ${this.positionMm} mm (${Math.round((this.positionMm / this.travelLengthMm) * 100)}%). Drive cut.`,
    });

    this._dispatchTelemetry();
  }

  resumeSimulation() {
    if (this.lifecycle !== SIM_LIFECYCLE_STATES.PAUSED) {
      return;
    }

    this.lifecycle = SIM_LIFECYCLE_STATES.RESUMING;
    this.operationalState = 'running';
    this.direction = this.positionMm >= this.travelLengthMm ? 'reverse' : 'forward';
    this.brushRpm = 180;
    this.brushCurrentA = 1.8;
    this.drivePwm = 210;

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Simulation Resumed',
      result: 'Motion Resumed',
      details: `Resumed traverse from ${this.positionMm} mm. Roller brush spun up to 180 RPM.`,
    });

    this.lifecycle = SIM_LIFECYCLE_STATES.RUNNING;
    this._ensureTimerRunning();
    this._dispatchTelemetry();
  }

  stopSimulation() {
    this.lifecycle = SIM_LIFECYCLE_STATES.STOPPING;
    this.operationalState = 'stopped';
    this.brushRpm = 0;
    this.brushCurrentA = 0;
    this.drivePwm = 0;
    this.direction = 'stationary';

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Simulation Stopped',
      result: 'Cycle Terminated',
      details: `Traverse drive stopped at ${this.positionMm} mm. Telemetry ticker held.`,
    });

    this.lifecycle = SIM_LIFECYCLE_STATES.STOPPED;
    this._clearTimer();
    this._dispatchTelemetry();
  }

  resetSimulation() {
    this._clearTimer();
    this.sessionId = this._generateSessionId();
    this.lifecycle = SIM_LIFECYCLE_STATES.IDLE;
    this.connectionState = 'connected';
    this.operationalState = 'idle';
    this.direction = 'stationary';
    this.positionMm = 0;
    this.brushRpm = 0;
    this.brushCurrentA = 0;
    this.drivePwm = 0;
    this.telemetryCount = 0;
    this.commandCount = 0;
    this.eventLog = [];
    this.telemetryHistory = [];
    this.commandHistory.clear();
    this.idempotencyCache.clear();

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Simulation Reset',
      result: 'State Reset to Origin',
      details: `Carriage returned to 0 mm. New session started: ${this.sessionId}`,
    });

    this._dispatchTelemetry();
  }

  simulateDeviceOffline() {
    this.connectionState = 'offline';
    this.operationalState = 'offline';
    this.direction = 'stationary';
    this.brushRpm = 0;
    this.drivePwm = 0;

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Simulated Network Disconnection',
      result: 'Device Offline',
      details: `Telemetry link severed. Realtime Database subscription will report stale/offline.`,
    });

    this._dispatchTelemetry();
  }

  restoreDeviceConnection() {
    this.connectionState = 'connected';
    this.operationalState = this.lifecycle === SIM_LIFECYCLE_STATES.RUNNING ? 'running' : 'idle';

    this._logEvent({
      source: 'Simulation Lab',
      destination: 'Virtual Robot',
      eventType: 'Network Connection Restored',
      result: 'Device Online',
      details: `Simulated telemetry link re-established with virtual controller.`,
    });

    if (this.lifecycle === SIM_LIFECYCLE_STATES.RUNNING) {
      this._ensureTimerRunning();
    }
    this._dispatchTelemetry();
  }

  // =========================================================================
  // VIRTUAL ROBOT COMMAND RECEIVER & PROCESSOR
  // =========================================================================

  /**
   * Processes command dispatches originating from the Customer Portal Controller.
   *
   * @param {string} command - 'start' | 'pause' | 'resume' | 'stop'
   * @param {string} requestedBy - User UID
   * @param {string} idempotencyKey - Request UUID
   * @returns {Promise<object>} Command response record
   */
  async processVirtualCommand(command, requestedBy = 'demo-user', idempotencyKey = null) {
    this.commandCount += 1;
    const now = Date.now();

    // 1. Idempotency Check
    if (idempotencyKey && this.idempotencyCache.has(idempotencyKey)) {
      const existing = this.idempotencyCache.get(idempotencyKey);
      if (now - existing < 2000) {
        throw new Error(`Duplicate command request suppressed: ${command} is already being processed.`);
      }
    }
    if (idempotencyKey) {
      this.idempotencyCache.set(idempotencyKey, now);
    }

    // 2. Connectivity Check
    if (this.connectionState === 'offline') {
      this._logEvent({
        source: 'Website Controller',
        destination: 'Virtual Robot',
        eventType: `Command Rejected (${command.toUpperCase()})`,
        result: 'Virtual Device Offline',
        details: `Cannot process ${command} command while simulated device is marked offline.`,
      });
      throw new Error(`Virtual robot "${SIM_ROBOT_ID}" is currently offline. Reconnect equipment before issuing commands.`);
    }

    // 3. State Transition Validation
    if (command === 'start' && this.operationalState === 'running') {
      throw new Error('Start command rejected: Cleaning cycle is already running.');
    }
    if (command === 'pause' && this.operationalState !== 'running') {
      throw new Error('Pause command rejected: Robot is not currently running a cleaning cycle.');
    }
    if (command === 'resume' && this.operationalState !== 'paused') {
      throw new Error('Resume command rejected: Robot is not in a paused state.');
    }

    const commandId = `cmd-sim-${now}-${Math.random().toString(36).slice(2, 6)}`;
    const commandRecord = {
      commandId,
      robotId: SIM_ROBOT_ID,
      command,
      requestedBy,
      requestedAt: now,
      status: 'pending',
      isSimulated: true,
      simulationSessionId: this.sessionId,
    };

    this.commandHistory.set(commandId, commandRecord);

    // Stage 1: Command Requested & Queued in Simulation Database
    this._logEvent({
      source: 'Website Controller',
      destination: 'Simulation Command Adapter',
      eventType: `Command Dispatched (${command.toUpperCase()})`,
      result: 'Accepted by Backend',
      details: `Command ID: ${commandId} · Status: pending`,
    });
    this._notifyCommandStatus(commandId, commandRecord);
    this._writeCommandToFirebase(commandRecord);

    // Stage 2: Virtual Robot receives and acknowledges command after realistic firmware latency (200ms)
    setTimeout(() => {
      commandRecord.status = 'acknowledged';
      commandRecord.acknowledgedAt = Date.now();
      this.commandHistory.set(commandId, commandRecord);

      this._logEvent({
        source: 'Simulation Command Adapter',
        destination: 'Virtual Robot Firmware',
        eventType: `Command Acknowledged (${command.toUpperCase()})`,
        result: 'Hardware ACK',
        details: `Virtual controller confirmed ${command.toUpperCase()} acceptance. Executing sequence.`,
      });
      this._notifyCommandStatus(commandId, commandRecord);
      this._writeCommandToFirebase(commandRecord);

      // Stage 3: Simulated execution and state machine transition (after 300ms)
      setTimeout(() => {
        if (command === 'start') {
          this.startSimulation();
        } else if (command === 'pause') {
          this.pauseSimulation();
        } else if (command === 'resume') {
          this.resumeSimulation();
        } else if (command === 'stop') {
          this.stopSimulation();
        }

        commandRecord.status = 'completed';
        commandRecord.completedAt = Date.now();
        this.commandHistory.set(commandId, commandRecord);

        this._logEvent({
          source: 'Virtual Robot Firmware',
          destination: 'Customer Portal',
          eventType: `Command Execution Completed (${command.toUpperCase()})`,
          result: 'State Updated',
          details: `Machine state transitioned to ${this.operationalState.toUpperCase()}. Telemetry broadcast.`,
        });
        this._notifyCommandStatus(commandId, commandRecord);
        this._writeCommandToFirebase(commandRecord);
      }, 300);

    }, 200);

    return {
      commandId,
      status: 'accepted',
      isSimulated: true,
      message: `Command "${command}" accepted by simulation adapter.`,
    };
  }

  async _writeCommandToFirebase(commandRecord) {
    try {
      const database = await getDatabase();
      if (!database) return;
      const { ref, set } = await import('firebase/database');
      await set(
        ref(database, `simulationCommands/${this.sessionId}/${commandRecord.commandId}`),
        commandRecord
      );
    } catch {
      // Demo mode fallback
    }
  }

  _notifyCommandStatus(commandId, record) {
    const subs = this.commandSubscribers.get(commandId);
    if (subs) {
      subs.forEach((cb) => {
        try {
          cb(record);
        } catch (err) {
          console.warn('[SimulationService] Command callback error:', err?.message);
        }
      });
    }
  }

  subscribeCommandStatus(commandId, callback) {
    if (!this.commandSubscribers.has(commandId)) {
      this.commandSubscribers.set(commandId, new Set());
    }
    const set = this.commandSubscribers.get(commandId);
    set.add(callback);

    // If record already exists, emit immediately
    if (this.commandHistory.has(commandId)) {
      callback(this.commandHistory.get(commandId));
    }

    return () => {
      set.delete(callback);
      if (set.size === 0) {
        this.commandSubscribers.delete(commandId);
      }
    };
  }

  // =========================================================================
  // SUBSCRIPTIONS & EVENT HISTORIES
  // =========================================================================

  subscribeTelemetry(callback) {
    this.telemetryListeners.add(callback);
    // Emit immediate packet asynchronously to avoid re-entrant synchronous recursion during UI binding
    const current = this.getLatestTelemetry();
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(() => {
        if (this.telemetryListeners.has(callback)) {
          callback(current);
        }
      });
    } else {
      setTimeout(() => {
        if (this.telemetryListeners.has(callback)) {
          callback(current);
        }
      }, 0);
    }
    return () => this.telemetryListeners.delete(callback);
  }

  subscribeState(callback) {
    this.stateListeners.add(callback);
    const current = this.getSimulationState();
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(() => {
        if (this.stateListeners.has(callback)) {
          callback(current);
        }
      });
    } else {
      setTimeout(() => {
        if (this.stateListeners.has(callback)) {
          callback(current);
        }
      }, 0);
    }
    return () => this.stateListeners.delete(callback);
  }

  subscribeEvents(callback) {
    this.eventListeners.add(callback);
    return () => this.eventListeners.delete(callback);
  }

  getEvents(limit = 25) {
    return this.eventLog.slice(0, limit).map((evt) => ({
      id: evt.id,
      robotId: SIM_ROBOT_ID,
      robotName: SIM_ROBOT_RECORD.name,
      type: evt.eventType.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      title: evt.eventType,
      message: `${evt.result}: ${evt.details || ''}`.trim(),
      timestamp: evt.timestamp,
      severity: evt.result.includes('Rejected') || evt.result.includes('Offline') ? 'warning' : 'info',
      category: 'operational',
      isSimulated: true,
      metadata: {
        source: evt.source,
        destination: evt.destination,
        sessionId: this.sessionId,
      },
    }));
  }

  exportSimulationLog() {
    return {
      sessionMetadata: {
        exportDate: new Date().toISOString(),
        sessionId: this.sessionId,
        robotId: SIM_ROBOT_ID,
        isSimulated: true,
        simulationSource: 'Virtual SCR Alpha A1 Controller (Firmware Emulation)',
        notice: 'SIMULATION DATA ONLY — NOT FROM PHYSICAL HARDWARE',
      },
      currentMetrics: this.getSimulationState(),
      eventCount: this.eventLog.length,
      events: [...this.eventLog],
      recentTelemetrySamples: [...this.telemetryHistory],
    };
  }

  destroy() {
    this._clearTimer();
    this.telemetryListeners.clear();
    this.stateListeners.clear();
    this.eventListeners.clear();
    this.commandSubscribers.clear();
  }
}

// Module singleton instance
export const simulationService = new SimulationService();
