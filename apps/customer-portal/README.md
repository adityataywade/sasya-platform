# Customer portal

This app is the customer-only frontend. It requires Firebase Authentication and
never falls back to demo users. Realtime Database rules scope reads to the
authenticated user's server-managed `customerRobotAccess` assignments.

## Data contract status

The following fields are proposed and **awaiting hardware/R&D confirmation**:

- `robotLatest/{robotId}.timestamp`: Unix timestamp in milliseconds (seconds are
  also tolerated by the display formatter).
- `status`: `idle`, `running`, `paused`, `completed`, `fault`, `offline`, or
  another server-approved state.
- `positionMm` and `travelLengthMm`: calibrated measured values, not estimates.
- `direction`: reported direction only; the UI does not infer it.
- `capabilities`: server-approved `canStart`, `canResume`, `canPause`, and
  `canStop` booleans.
- `safety.emergencyStopActive`, `cycleId`, and command acknowledgement fields.

The rail view remains stationary when position is absent, invalid, stale, or
disconnected. It does not use a timer to invent movement or completion.

## Command contract

`POST {VITE_COMMAND_API_URL}/robots/{robotId}/commands` accepts `{ "command":
"start" | "pause" | "stop" }`, an authenticated Firebase ID token, and an
`Idempotency-Key`. The trusted backend must validate identity, customer role,
assignment, telemetry freshness, capabilities, safety interlocks, state
transitions, and audit history. The browser never writes `robotCommands`.

The endpoint and firmware acknowledgement protocol are not implemented or
approved by this frontend. A `202 Accepted` response is treated only as service
acceptance, not as proof that the robot moved.
