# Sasya Innovations — Command System Architecture

## 1. Overview
The Sasya Command System manages operational controls (Start, Pause, Resume, Stop) for physical solar cleaning robots. Controlling multi-kilogram moving machinery on rooftop solar arrays carries inherent physical safety risks; therefore, commands must follow a rigorous, secure, and multi-stage lifecycle.

## 2. The 4-Phase Command Lifecycle
The system strictly distinguishes between customer intent and physical reality:
```
+------------------+         +--------------------+         +-------------------+         +---------------------+
| 1. Customer      | ------> | 2. Backend         | ------> | 3. Robot Firmware | ------> | 4. Physical Machine |
|    Request       | (HTTP)  |    Acceptance      | (RTDB)  |    Acknowledgement| (GPIO)  |    Actuation        |
| (control-panel)  |         | (handleCommandReq) |         | (robotAcks)       |         | (Brush / Stepper)   |
+------------------+         +--------------------+         +-------------------+         +---------------------+
```
1. **Customer Request**: Initiated in the browser. Emits an HTTPS request with the user's Firebase ID token and an `Idempotency-Key` header.
2. **Backend Acceptance (HTTP 202)**: The trusted backend validates identity, permissions, telemetry freshness, machine state, and physical safety interlocks. If valid, the backend creates a `pending` record in `robotCommands/{robotId}/{commandId}`. **HTTP 202 confirms acceptance into the queue; it is NOT proof of robot movement.**
3. **Firmware Acknowledgement**: The robot IoT gateway receives the command from the queue, checks local hardware endstops, and writes an entry to `robotAcks/{robotId}/{ackId}` with status `"acknowledged"`.
4. **Physical Actuation**: Stepper motors rotate, the cleaning brush spins, and new coordinates are emitted in live telemetry via `robotLatest/{robotId}`.

## 3. The 12 Backend Validation Checks
`firebase/command-api-handler.js` executes 12 strict security, safety, and business rules before queueing any command:
1. **Authorization Header**: Verifies `Bearer <idToken>` exists and is well-formed.
2. **Cryptographic Token Verification**: Decodes and verifies the Firebase ID token using Firebase Admin Auth.
3. **Distributed Idempotency**: Evaluates `Idempotency-Key` across in-memory cache and persistent RTDB `commandIdempotency/{requestId}` to reject duplicate submissions.
4. **Command Whitelist**: Permitted actions are strictly `start`, `pause`, `resume`, `stop`.
5. **Role Verification**: Confirms caller has `customer` or `admin` role in `userRoles/{uid}`.
6. **Access Assignment**: Verifies the customer is explicitly assigned to the robot in `customerRobotAccess/{uid}/{robotId}`.
7. **Fleet Registry**: Verifies equipment exists in `robots/{robotId}`.
8. **Telemetry Freshness**: Verifies the robot has reported telemetry within the last 5 minutes.
9. **Emergency Stop Interlock**: Checks `safety.emergencyStopActive`. If tripped on-site, commands are strictly blocked.
10. **State Transition Logic**:
    - `start`: Machine must be in `idle`, `online`, or `completed` state.
    - `pause`: Machine must be in `cleaning` or `running` state.
    - `resume`: Machine must be in `paused` state.
    - `stop`: Machine must be in `cleaning`, `running`, or `paused` state.
11. **Trusted Queue Generation**: Generates cryptographically secure `commandId` and writes to `robotCommands/{robotId}/{commandId}` with `status: 'pending'`.
12. **Audit Event Log**: Records an immutable audit log entry in `robotEvents/{robotId}/{eventId}`.

## 4. Idempotency Architecture
- **Problem**: In containerized serverless deployments (Firebase Cloud Functions, Google Cloud Run), container recycling and horizontal scaling cause in-memory caches to lose state, exposing the system to duplicate command execution.
- **Solution**: Two-tiered idempotency:
  1. *Tier 1 (L1)*: Fast-path in-memory `Map` (sub-millisecond deduplication of concurrent browser clicks).
  2. *Tier 2 (L2)*: Persistent database-backed ledger in `commandIdempotency/{requestId}` with 60-second retention window. Any cold-started container checks RTDB before executing.

## 5. Physical Safety & Emergency Stop
- **Independent Hardware Circuit**: The physical emergency-stop (E-Stop) switch is a normally-closed (NC) physical circuit cutting actuator motor power directly.
- **Controller Lockout**: When the hardware E-Stop is active, the customer controller is locked with a prominent safety alert.
- **Controlled Stop vs Emergency Stop**: Normal "Stop" performs a controlled motor decrescendo and brush spin-down. It is never confused with or presented as an emergency stop.

