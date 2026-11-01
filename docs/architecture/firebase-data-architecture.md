# Sasya Innovations — Firebase Data Architecture

## 1. Database Model & Infrastructure
The Sasya Innovations platform uses **Firebase Realtime Database (RTDB)** as its real-time operational datastore. RTDB provides low-latency WebSocket synchronization between field robots (via IoT gateways), backend dispatchers, and web monitoring portals.

## 2. Core Realtime Database Schema (14 Paths)

### 1. `userProfiles/{uid}`
Stores customer, partner, and administrator profile metadata.
- **Fields**: `uid` (string), `email` (string), `name` (string), `phone` (string), `companyName` (string), `siteLocation` (string), `bio` (string), `notificationPreferences` (object), `updatedAt` (number).
- **Security**: Customers can read and update their own profile; cannot alter `role` or inject `assignedRobots`/`isAdmin`.

### 2. `userRoles/{uid}`
Defines authoritative system role for authentication checks.
- **Allowed values**: `"customer"` | `"partner"` | `"admin"`.
- **Security**: Strictly admin write-only; readable by self or admin.

### 3. `robots/{robotId}`
Fleet registration and equipment master catalog.
- **Fields**: `robotId` (string), `name` (string), `model` (string), `siteName` (string), `status` (string), `customerUid` (string), `commissionedDate` (number).
- **Security**: Admin write-only. Readable only by assigned customers or partners.

### 4. `robotLatest/{robotId}`
Latest reported telemetry state from the physical machine.
- **Fields**: `robotId` (string), `timestamp` (number, ms UTC), `status` (string), `position` ({ x, travelPercent, travelLengthMm }), `motors` ({ running, state, pwm }), `sensors` ({ distanceCm, temperatureC, humidityPercent }), `battery` ({ levelPercent, voltage }), `safety` ({ emergencyStopActive, hardwareInterlock }), `maintenanceStatus` (string).
- **Security**: Admin write-only (written via backend or IoT gateway). Readable only by assigned customer or partner.

### 5. `robotEvents/{robotId}/{eventId}`
Chronological operational and maintenance event log.
- **Fields**: `id` (string), `robotId` (string), `type` (string), `title` (string), `message` (string), `level` ("info"|"warn"|"error"), `timestamp` (number, ms UTC), `metadata` (object).
- **Index**: `.indexOn: ["timestamp"]`.
- **Security**: Admin write-only. Readable only by assigned customer, partner, or admin.

### 6. `robotCommands/{robotId}/{commandId}`
Queue of authenticated operational commands destined for physical equipment.
- **Fields**: `commandId` (string), `robotId` (string), `command` ("start"|"pause"|"resume"|"stop"), `requestedBy` (string UID), `requestedAt` (number, ms UTC), `status` ("pending"|"dispatched"|"acknowledged"|"executed"|"rejected"), `idempotencyKey` (string).
- **Security**: Admin write-only (enforces trusted backend creation). Readable by assigned users. Direct client writes rejected.

### 7. `robotAcks/{robotId}/{ackId}`
Firmware/gateway acknowledgements confirming physical receipt of commands.
- **Fields**: `ackId` (string), `robotId` (string), `commandId` (string), `status` ("received"|"executing"|"rejected"), `timestamp` (number, ms UTC), `details` (string).
- **Security**: Admin / trusted gateway write-only; readable by assigned users.

### 8. `commandIdempotency/{requestId}`
Distributed idempotency ledger preventing duplicate command execution.
- **Fields**: `requestId` (string), `status` (number), `body` (object), `timestamp` (number, ms UTC), `robotId` (string), `requestedBy` (string).
- **Security**: Admin write-only; protects against client tampering.

### 9. `customerRobotAccess/{uid}/{robotId}`
Mapping index for equipment assigned to a customer account.
- **Value**: `true`.
- **Security**: Admin write-only; readable by owner (`$uid === auth.uid`) or admin.

### 10. `partnerRobotAccess/{uid}/{robotId}`
Mapping index for equipment assigned to a service partner account.
- **Value**: `true` (or requestId reference).
- **Security**: Admin write-only (or partner accepting a valid assigned setup request).

### 11. `setupRequests/{requestId}`
Equipment onboarding and service requests dispatched to field partners.
- **Fields**: `requestId`, `robotId`, `status`, `createdAt`, `acceptedBy`, `acceptedAt`.
- **Security**: Admin, assigned partner, or pending partner reads. Partner can only accept pending requests.

### 12. `partnerNotifications/{uid}/{notificationId}`
Direct operational notifications for service technicians.
- **Security**: Owner and admin read; admin write.

### 13. `maintenanceTasks/{taskId}`
Service orders and scheduled maintenance inspections.
- **Fields**: `taskId`, `robotId`, `status`, `type`, `description`, `assignedPartner`, `scheduledDate`, `completedDate`, `partnerNotes`.
- **Security**: Admin and assigned partner write. Customer service views strip internal technician notes.

### 14. `auditLogs/{eventId}`
Immutable platform security and access audit trail.
- **Security**: Admin read-only, admin write-only. Completely inaccessible to non-admin roles.

### 15. `sensorData`
Raw hardware laboratory telemetry buffer for direct device debugging.
- **Security**: Admin read-only, admin write-only. Blocked from customer access.

### 16. `mediaUploads/{uid}/{uploadId}`
Signed image/video proof records stored via Cloudinary.
- **Security**: Owner and admin read; admin write.

