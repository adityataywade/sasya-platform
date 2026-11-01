# Sasya Innovations — Security & Permissions Architecture

## 1. Role-Based Access Control (RBAC)
The Sasya platform enforces strict three-tier role separation:

| Role | Permitted Actions | Prohibited Actions |
| :--- | :--- | :--- |
| **Customer** | View assigned equipment, monitor telemetry, request start/pause/resume/stop, view sanitized cleaning history, edit personal profile | Direct writes to `robotCommands`, reading unassigned robots/telemetry, role changes, viewing technician private notes |
| **Partner** | Accept assigned setup requests, view assigned robot telemetry, update assigned maintenance tasks, upload service photos | Customer role modification, reading unrelated customer data, unassigned equipment control |
| **Admin** | Full fleet management, user provisioning, assigning robot access, writing commands, reviewing audit logs, system diagnostics | Bypassing audit logs |

## 2. Authentication & Identity
- **Firebase Authentication**: Session identity established via verified email/password.
- **Token Verification**: ID tokens verified cryptographically by backend using official public key rotations.
- **Client Session Cleanup**: On logout, `auth-service` and `customer-app.js` trigger `unsubscribeAll()` to immediately terminate all active Realtime Database listeners, preventing session hijacking or stale memory leakage.

## 3. Realtime Database Security Rules Verification
All paths in `firebase/database.rules.json` are governed by declarative security rules:
- **Default Deny**: Root `.read: false` and `.write: false`.
- **Ownership Scoping**: `userProfiles/{uid}` readable/writable only by owner (`auth.uid === $uid`) or admin.
- **Privilege Escalation Prevention**: `userProfiles/{uid}` writes strictly forbid injecting or altering `role`, `assignedRobots`, or `isAdmin`.
- **Role Authority**: `userRoles/{uid}` is strictly admin write-only.
- **Assignment Integrity**: `customerRobotAccess` and `partnerRobotAccess` are admin write-only.
- **Queue Protection**: `robotCommands` can only be written by admin/backend; clients can only read commands for their assigned equipment.

## 4. Defense-in-Depth against Frontend Vulnerabilities
- **Cross-Site Scripting (XSS)**: All dynamically generated DOM strings (equipment names, site locations, customer bios, telemetry tags, activity messages) are sanitized through `escapeHtml()` in `apps/customer-portal/src/utils/html.js` prior to insertion.
- **URL Parameter Tampering**: Visiting an unassigned robot URL directly (e.g. `#/robots/SCR-UNKNOWN`) triggers authorization boundary checks in `customer-data-service.js`, displaying an unauthorized access warning and preventing data subscription.
- **Information Leakage**: Internal service labor costs, private technician diagnostics, and internal partner contact details stored in `maintenanceTasks` are strictly stripped by `activity-service.js` before reaching the customer UI.

## 5. Secrets Hygiene & Environment Security
- **Public Client Keys**: The browser environment requires public Firebase identifiers (`apiKey`, `authDomain`, `databaseURL`, `projectId`). These identify the project but do not grant administrative privileges.
- **Private Backend Secrets**: Firebase Service Account private keys (`serviceAccountKey.json`), Cloudinary signing secrets, and database admin credentials must never be committed to Git or bundled into client code.
- **Gitignore Protection**: `.env`, `.env.local`, `*-service-account*.json`, and `*serviceAccountKey*.json` are strictly excluded from version control in root `.gitignore`.

