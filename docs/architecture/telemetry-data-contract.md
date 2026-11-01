# Sasya Innovations — Telemetry Data Contract & ESP8266 IoT Architecture

## 1. Real-World Electronics Reality (ESP8266 vs ESP32)
Sasya Innovations currently utilizes the **Espressif ESP8266** microcontroller for robot prototype communications and motor actuation.
- **Microcontroller**: Tensilica L106 32-bit RISC processor (80 MHz or 160 MHz clock).
- **RAM**: ~80 KB usable DRAM. Single-core architecture.
- **Constraints**:
  - Cannot maintain continuous heavy TLS handshakes or run complex Firebase Admin / Firestore client libraries without causing Software Watchdog Timer (WDT) resets.
  - Cannot support dual-core concurrency or hardware Bluetooth Low Energy (BLE).
  - Actuation loops (stepper motor step generation and brush PWM) must not be starved of CPU cycles by network I/O.

## 2. Ingestion Architecture & Transport
To respect the ESP8266's hardware constraints, telemetry ingestion follows a robust IoT field architecture:
```
+--------------------------------------------------------+
| Physical Robot (ESP8266 NodeMCU / D1 Mini)             |
| - PWM Motor Control (Brush & Traverse Stepper)         |
| - Ultrasonic Distance Sensor (HC-SR04)                 |
| - Temperature & Humidity (DHT22)                       |
| - Endstop Switches & Hardware E-Stop Interlock         |
+--------------------------------------------------------+
                           |
                           | MQTT (port 1883) or local HTTP POST
                           v
+--------------------------------------------------------+
| Local Solar Plant IoT Gateway / Serverless Ingestor    |
| - Batches and authenticates device packets             |
| - Signs requests using Firebase Service Account / TLS  |
| - Normalizes schema & filters spurious readings        |
+--------------------------------------------------------+
                           |
                           | HTTPS / Firebase Admin SDK
                           v
+--------------------------------------------------------+
| Firebase Realtime Database (`robotLatest/{robotId}`)    |
+--------------------------------------------------------+
                           |
                           | Real-time WebSocket
                           v
+--------------------------------------------------------+
| Customer Portal Browser Client (`telemetry-service.js`)|
+--------------------------------------------------------+
```
> **Security Mandate**: Never embed Firebase service account keys, database secrets, or master tokens into ESP8266 firmware binaries or client bundle scripts.

## 3. Canonical Telemetry Packet Specification
Below is the canonical JSON packet written to `robotLatest/{robotId}`:
```json
{
  "robotId": "SCR-001",
  "timestamp": 1700000000000,
  "status": "cleaning",
  "position": {
    "x": 6250,
    "travelLengthMm": 12500,
    "travelPercent": 50.0,
    "direction": "forward"
  },
  "speed": {
    "currentMmPerSec": 150
  },
  "battery": {
    "levelPercent": 84,
    "voltage": 25.4,
    "isCharging": false
  },
  "safety": {
    "emergencyStopActive": false,
    "hardwareInterlock": true,
    "stalled": false
  },
  "sensors": {
    "distanceCm": 14.5,
    "temperatureC": 31.2,
    "humidityPercent": 48
  },
  "motors": {
    "running": true,
    "state": "RUNNING",
    "pwm": 204
  },
  "wifi": {
    "connected": true,
    "rssi": -65
  },
  "maintenanceStatus": "healthy"
}
```

## 4. Normalization & Conservative Null Handling
`packages/telemetry-service` and `apps/customer-portal/src/services/telemetry-service.js` strictly enforce conservative null handling:
- **No Fabricated Defaults**: A missing or uncalibrated travel coordinate must remain `null`—it is never defaulted to `0 mm` or assumed to be `15 m`.
- **Missing Environmental Data**: Missing temperature or humidity must remain `null` (never converted to `0 °C` or `0%`).
- **Timestamp Validation**: Packet timestamp must be a valid numeric Unix epoch timestamp in milliseconds. Packets missing timestamps or with non-numeric values are classified as `never_reported`.
- **Stale Detection Threshold**: A packet older than **5 minutes** (300,000 ms) is automatically classified as `STALE`. The UI freezes Digital Twin position animations, marks the status badge as stale, and locks command dispatches until a fresh signal arrives.
- **Safety Interlock**: If `safety.emergencyStopActive === true`, the system enters an emergency fault lock, disabling all normal start/pause/resume/stop commands.

