# ESP32 Sensor-to-Website Integration and Test Guide

This guide is for the Sasya electronics and web teams integrating a physical robot
with the customer portal.

## 1. Important implementation status

- The repository contains a standalone **ESP8266** sensor dashboard at
  `apps/admin-portal/src/esp8266-sensor-dashboard.html`. It polls the legacy
  `/sensorData.json` REST path every three seconds. It is not the authenticated
  customer portal.
- The customer portal subscribes to
  `robotLatest/{robotId}` through Firebase Authentication and displays assigned
  equipment only.
- Current database rules allow only an authenticated `admin` role to write
  `robotLatest` and `sensorData`. The new `ingestRobotTelemetry` HTTPS function
  authenticates a device-specific token, maps that device to one server-assigned
  robot ID, validates its packet, and writes `/robotLatest/{robotId}` with the
  Firebase Admin SDK. Do not make either database path publicly writable.
- A sensor-only ESP32 Arduino sketch is provided at
  `firmware/esp32/esp32-telemetry.ino`. It assumes a classic ESP32 DevKit, DHT22,
  and HC-SR04 wiring shown below. It does not control motors. Confirm the exact
  board, sensors, input conditioning, and wiring with the electronics lead.
- The legacy `/sensorData` bridge remains for existing tests and old writers;
  new ESP32 firmware should use the authenticated HTTPS function directly.

## 2. Source repository, branches, and what belongs where

The GitHub repository for this checkout is
[`adityataywade/sasya-platform`](https://github.com/adityataywade/sasya-platform).
Git branches contain source code and configuration templates; **sensor readings,
robot configuration, user accounts, and commands belong in Firebase, not in Git
branches**.

| Branch | Purpose |
| --- | --- |
| `main` | Release branch. The GitHub Pages workflow builds and deploys when code is pushed here. Only merge tested changes. |
| `feature/<short-description>` | Recommended branch for new web, firmware, gateway, or documentation work. Make small commits and open a PR to `main`. |
| `fix/<short-description>` | Recommended branch for a specific defect. Open a PR to `main`. |
| `test/<short-description>` | Optional short-lived integration/testing work. It does not deploy the site unless the workflow is deliberately changed. |

The `task-*` branches visible in a developer's local clone are task work, not
Firebase environments or persistent hardware data stores. A branch is available
on GitHub only after it has been pushed. The only configured automatic website
deployment trigger is a push to `main` (or manual workflow dispatch).

Keep `.env.local`, Wi-Fi passwords, device tokens, service-account credentials,
and real customer data out of Git. Commit `.env.example` templates only.

## 3. Firebase project and data paths

### Project URL

The standalone ESP8266 dashboard currently hardcodes this RTDB URL:

```text
https://sasya-production-default-rtdb.firebaseio.com
```

The customer portal does not hardcode that URL. It reads
`VITE_FIREBASE_DATABASE_URL` from `apps/customer-portal/.env.local`. Before
testing, compare the URL and project ID in that local file with the Firebase
Console project selected by the project owner. Do not assume the standalone
dashboard's hard-coded project is the correct project for a new deployment.

### Operational paths

| RTDB path | Purpose | Current access |
| --- | --- | --- |
| `/robots/{robotId}` | Robot registry record (`robotId`, `status`, and equipment metadata). | Admin writes; assigned customer/partner and admin reads. |
| `/customerRobotAccess/{uid}/{robotId}` | Marks a robot as assigned to a customer (`true`). | Admin writes; owner/admin reads. |
| `/partnerRobotAccess/{uid}/{robotId}` | Partner assignment. | Admin or the constrained setup-acceptance flow writes; owner/admin reads. |
| `/robotLatest/{robotId}` | **Production portal's latest telemetry record.** Updated by the trusted ingestion function for each new reading. | Admin/function writes; assigned user/admin reads. |
| `/robotEvents/{robotId}/{eventId}` | Historical events, not the high-frequency latest sensor sample. | Admin writes; assigned user/admin reads. |
| `/sensorData` | Legacy raw ESP8266 experiment and optional bridge input. | Admin reads/writes only. Not the new ESP32 write path. |

The rule for `/robotLatest/{robotId}` currently requires `robotId` to match the
path and `timestamp` to be a number. The web normalizer additionally expects
`timestamp` in Unix epoch milliseconds for freshness checks; timestamps older
than five minutes are considered stale.

### Portal-compatible sample

After a valid device packet, the function writes a record like this to
`/robotLatest/SCR-001` (the robot ID comes from the server-side device registry):

```json
{
  "robotId": "SCR-001",
  "timestamp": 1796385600000,
  "isSimulated": false,
  "status": "unknown",
  "temperatureC": 31.2,
  "humidityPercent": 48,
  "distanceCm": 24.5,
  "obstacleDetected": false,
  "motors": {
    "running": null,
    "state": null,
    "pwm": null
  },
  "safety": {
    "emergencyStopActive": null
  },
  "batteryPercent": null,
  "positionMm": null
}
```

The function replaces the timestamp with its receive time, validates the device
timestamp, and adds a sequence/boot marker. Missing measurements stay `null`;
they are never turned into zero. The provided sketch marks motor, battery, and
position readings as unknown because it has no confirmed feedback wiring for
those values. Only report `emergencyStopActive: false` after the conditioned
hardware input has been electrically verified.

The current normalizer reads environmental fields at the record root
(`temperatureC`, `humidityPercent`, `distanceCm`) or the legacy root keys
(`temperature_c`, `humidity_percent`, `distance_cm`). It reads motor state from
`motors.{running,state,pwm}` or legacy root keys such as `motor_running` and
`motor_pwm`. It reads position as root `positionMm`, `travelLengthMm`, and
`direction`; position remains uncalibrated if those are missing. Do not assume
that a nested `sensors.{temperatureC,distanceCm}` object is currently consumed
by the portal.

The legacy `/sensorData` rules whitelist `device`, the underscore sensor and
motor fields, `wifi_connected`, `timestamp`, and `uptime_ms`. The bridge ignores
uptime because it is not a sensor reading. This path remains admin-write-only.

## 4. ESP32 bench wiring (example only)

The repository specifies an HC-SR04 distance sensor and DHT22 temperature /
humidity sensor for the earlier ESP8266 prototype. Confirm the exact ESP32
board, sensor modules, and voltage ratings with the electronics lead before
connecting anything. GPIO numbers below are an example for a classic ESP32
DevKit; board revisions and ESP32 variants differ.

| Example device | ESP32 connection | Notes |
| --- | --- | --- |
| DHT22 VCC | 3V3 | Check the sensor/module's rated supply. |
| DHT22 GND | GND | Common ground. |
| DHT22 DATA | GPIO4 | Add a 4.7–10 kΩ pull-up to 3V3 if the module does not already have one. |
| HC-SR04 VCC | 5V/VIN supply | Do not assume the ESP32 3V3 pin can power every module. |
| HC-SR04 GND | GND | Share ground with the ESP32 when using a non-isolated level interface. |
| HC-SR04 TRIG | GPIO23 | Confirm the sensor accepts a 3.3 V trigger. |
| HC-SR04 ECHO | GPIO18 through a divider | HC-SR04 ECHO may be 5 V. Use a level shifter or a divider (for example 1 kΩ from ECHO to the GPIO node and 2 kΩ from that node to GND) so the ESP32 input never exceeds its rating. |
| E-stop status | GPIO27 through a suitable isolated/conditioned input | The physical E-stop must independently remove/disable motor power; firmware is not the safety interlock. |

Use a suitable motor driver; never connect a motor, relay coil, battery, or
5 V signal directly to an ESP32 GPIO. Keep motor power off during sensor-only
checks. Use a fused/current-limited bench supply and an accessible physical
E-stop for controlled motor checks. A battery-voltage ADC divider must be
calculated for the maximum fully charged battery voltage, input protection, and
the selected ADC pin; never connect a battery directly to an ESP32 ADC input.

## 5. Device-to-Firebase data flow

The recommended ESP32 flow is:

```text
ESP32 -> HTTPS POST with device token
      -> ingestRobotTelemetry Cloud Function
      -> validate device/robot mapping and packet
      -> /robotLatest/SCR-001 -> authenticated customer portal
```

The device ID and token are looked up in the Functions secret
`DEVICE_INGEST_REGISTRY`. The firmware does not choose the target robot path.
For each robot, create a unique random token and map its device ID to the
provisioned robot ID. Do not reuse the sample token or store the registry secret
in Git.

The sketch requires the ESP32 Arduino core, ArduinoJson, and the Adafruit DHT
sensor library (with its Adafruit Unified Sensor dependency). It validates the
Cloud Function TLS certificate and refuses to send credentials unless
`INGEST_URL` starts with `https://`.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
firebase use <confirmed-project-id>
firebase functions:secrets:set DEVICE_INGEST_REGISTRY
```

When prompted for the secret value, enter a JSON registry like this, replacing
the placeholder with the generated token:

```json
{
  "esp32-scr-001": {
    "robotId": "SCR-001",
    "token": "replace-with-a-random-64-character-hex-token"
  }
}
```

Then deploy the function:

```powershell
firebase deploy --only functions:ingestRobotTelemetry --project <confirmed-project-id>
```

Copy the HTTPS URL printed by deployment into the local, ignored
`firmware/esp32/secrets.h` file (create it from `secrets.example.h`). Use the
same device ID and token as the registry. Never put Wi-Fi credentials, device
tokens, or Firebase Admin credentials in committed code. The function uses
Firebase Admin server-side; the RTDB rules remain closed to device writes.
Cloud Functions deployment may require a billing-enabled Firebase project.

## 6. Firmware behavior requirements

- Connect to the approved Wi-Fi network using locally provisioned secrets.
  Keep passwords out of source control and serial logs.
- The provided sketch synchronizes time with NTP because TLS certificate
  validation depends on a valid clock. It sends a new sequence number per boot
  and packet; the function rejects duplicate/out-of-order packets.
- Sample at the documented five-second bench interval. The sketch performs
  blocking HTTP and is for sensor-only tests; do not call it from a motor or
  safety control loop. Integrate network work in a separate, lower-priority
  task when adding it to the full robot firmware.
- Send measured values with explicit units and finite numeric values. Preserve
  missing/unavailable readings as absent/null, not zero.
- Send the provisioned device ID in `X-Device-Id`; the server maps it to the
  robot ID. Do not let the device select an arbitrary robot path.
- Retry transient network failures with bounded backoff; do not replay an old
  packet as if it were current. Report upload result and Wi-Fi state locally.
- Read the hardware E-stop state independently of the web connection. A network
  outage must never disable the physical stop circuit.
- Begin with actuators disabled. Verify sensors and telemetry before enabling
  motor control.

## 7. Configure the web portal for live RTDB

1. Create `apps/customer-portal/.env.local` from
   `apps/customer-portal/.env.example`.
2. Set `VITE_DATA_MODE=firebase` and copy the correct Firebase web app values,
   including `VITE_FIREBASE_DATABASE_URL`, from the approved Firebase project.
   These are client configuration values, not admin credentials.
3. Restart the Vite dev server after changing environment values:
   `npm run dev:customer`.
4. In Firebase, provision an authenticated test user with role `customer`,
   create `/robots/SCR-001` with at least `robotId` and `status`, and grant that
   user's UID `/customerRobotAccess/{uid}/SCR-001 = true`.
5. Ensure the corresponding RTDB security rules are deployed to that same
   project. Do not disable auth or assignment checks to make the screen appear.
6. Sign in as that customer and open the assigned robot in the customer portal.
   The portal listens to `/robotLatest/SCR-001`; data only at `/sensorData` will
   not appear there.

For a contract-only web test before the device endpoint is deployed, an
authorized admin may write a current sample to `/robotLatest/SCR-001` using the
Firebase Console or a trusted admin tool. Use a non-production test robot and
remove test data afterward. This verifies database-to-portal rendering only; it
does not verify ESP32 delivery or the HTTPS function.

## 8. Final end-to-end test plan

Record the firmware build, ESP32 board revision, sensor models, robot ID,
Firebase project ID, function URL, test time, and test result. Never
include credentials in the test report.

| Stage | Test | Pass criteria |
| --- | --- | --- |
| 1. Electrical inspection | With power off, verify sensor supply, common ground/isolators, ECHO level shifting, fuse, and disconnected motor output. | No 5 V or battery-level signal can reach an ESP32 GPIO; physical E-stop independently interrupts motor enable/power. |
| 2. Sensor firmware | Boot ESP32 with motor disabled; read DHT22 and HC-SR04 over serial. | Plausible readings with correct units; sensor failure is shown as unavailable, not zero; no watchdog resets. |
| 3. Device network | Join approved Wi-Fi and synchronize time. | Device reports connected state and a valid increasing epoch-ms timestamp; credentials are not printed. |
| 4. Device authentication | Send one valid packet, then an invalid token, mismatched robot ID, and duplicate sequence. | Valid authorized packet is accepted; invalid, mismatched, duplicate, and out-of-order packets are rejected without changing another robot's record. |
| 5. Firebase path | Inspect `/robotLatest/SCR-001` in the approved RTDB project. | `robotId` matches the path, timestamp is numeric and current, accepted sensor values and motor/safety fields match the device reading. No admin credential is present in firmware. |
| 6. Portal live update | Sign in as the assigned test customer and watch the robot detail/dashboard. Change a sensor stimulus and send a new packet. | The same robot's displayed measurement updates without a page reload; values and units match; no simulated data is mistaken for physical data. |
| 7. Data isolation | Sign in as an unassigned customer; attempt to read the test robot. Attempt direct unauthenticated RTDB write. | Unassigned read and unauthenticated writes are denied by RTDB rules. |
| 8. Missing sensor | Disconnect/fault one sensor safely and send the packet. | That reading is blank/unavailable, never fabricated as 0; remaining sensors continue to update. |
| 9. Stale/offline | Stop device reporting and wait over five minutes, then restore Wi-Fi. | Portal marks telemetry stale/offline after the stale threshold; a new valid packet restores live status. |
| 10. E-stop and actuators | With a supervised, guarded motor bench setup, activate the physical E-stop, then test software controls separately. | Hardware E-stop stops/disables the actuator independent of Wi-Fi/software; portal reports the E-stop only when confirmed; no motor starts from telemetry testing. |

Do not call the physical-to-website integration complete until stages 1–10 pass
on the approved hardware and Firebase project. A seeded record with
`isSimulated: true` or `simulationSource` is test data, not proof of ESP32
delivery. The new function writes `isSimulated: false` and removes stale
simulation markers after an authenticated device packet is accepted.

## 9. Repository checks before merging

Run these from the repository root on the integration branch:

```powershell
npm test
npm run lint
npm run build:all
```

All commands must pass before opening/merging the PR to `main`. These checks
verify repository software; they do not replace the physical tests above.
