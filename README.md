# Sasya Innovations Platform

Autonomous solar panel cleaning robotics monitoring and fleet management platform.

This monorepo contains four independently buildable web applications alongside shared domain libraries, security rules, and backend command execution engines.

## Applications
- **Customer Portal** (`apps/customer-portal`) — Production equipment monitoring, real-time SVG/2.5D Operational Digital Twin, physical prototype verification, automated cleaning cycle history, and account settings. Mounted at `/customer/`.
- **Public Marketing Site** (`apps/public-site`) — Public company information and SCR Alpha A1 product showcase. Mounted at `/`.
- **Partner Portal** (`apps/partner-portal`) — Field setup and maintenance technician portal. Mounted at `/partner/`.
- **Admin Portal** (`apps/admin-portal`) — SCR Control Hub for fleet-wide administrative management. Mounted at `/admin/`.

## Shared Packages
- `@sasya/domain-models` (`packages/domain-models`) — Canonical domain entities and data structures.
- `@sasya/firebase-client` (`packages/firebase-client`) — Firebase Auth and Realtime Database connection wrappers.
- `@sasya/telemetry-service` (`packages/telemetry-service`) — Normalization, unit conversion, and telemetry data contracts.
- `@sasya/auth-service` (`packages/auth-service`) — Authentication state and session managers.
- `@sasya/shared-ui` (`packages/shared-ui`) — Shared CSS design tokens, responsive cards, and navigation primitives.
- `@sasya/portal-ui` (`packages/portal-ui`) — Portal UI building blocks.
- `@sasya/cloudinary-client` (`packages/cloudinary-client`) — Signed image upload client.

## Engineering Architecture Documentation
Comprehensive developer documentation is available in `docs/architecture/`:
- [Customer Portal Architecture](./docs/architecture/customer-portal-architecture.md)
- [Firebase Data Architecture](./docs/architecture/firebase-data-architecture.md)
- [Telemetry Data Contract & ESP8266 IoT Architecture](./docs/architecture/telemetry-data-contract.md)
- [ESP32 Sensor-to-Website Integration and Test Guide](./docs/architecture/esp32-sensor-to-website.md)
- [Command System Architecture](./docs/architecture/command-system-architecture.md)
- [Security & Permissions Architecture](./docs/architecture/security-and-permissions.md)
- [Production Deployment & Release Guide](./docs/architecture/production-deployment-guide.md)
- [Environment Setup & Local Development](./docs/architecture/environment-setup.md)

## Quick Start

### Installation
```bash
npm install
```

### Development Servers
```bash
# Customer Portal (default port 5174)
npm run dev:customer

# Public Site (default port 5173)
npm run dev:public

# Partner Portal (default port 5175)
npm run dev:partner

# Admin Operations Portal (default port 5176)
npm run dev:admin
```

### Verification & Automated Testing
```bash
# Execute complete automated test suite (88 passing tests across 6 suites)
npm test

# Run ESLint check
npm run lint

# Build all applications for production (minified esbuild, sourcemaps disabled)
npm run build:all
```

## Hardware & IoT Telemetry Architecture (ESP8266)
- **Microcontroller**: Sasya's electronics team utilizes the **ESP8266** microcontroller (Tensilica L106 single-core, ~80KB RAM).
- **Transport**: Telemetry communicates via lightweight MQTT or local HTTP to a field gateway, which authenticates with Firebase Realtime Database via HTTPS.
- **No Fabricated Data**: Missing sensor fields remain `null`. Stale telemetry (>5 minutes old) freezes the Digital Twin and locks control buttons.
- **Physical Safety**: The hardware emergency-stop circuit is an independent physical interlock cutting motor power on-site. Software Stop is a controlled cycle cancellation, never confused with emergency stop.

## Security & Deployment
- Database access is strictly governed by `firebase/database.rules.json`.
- Direct client writes to `robotCommands` are forbidden by database security rules. Commands must be queued via the trusted backend handler (`firebase/command-api-handler.js`).
- GitHub Pages automatically deploys changes on `main` via `.github/workflows/deploy-pages.yml`.
