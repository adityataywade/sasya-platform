# Sasya Innovations — Customer Portal Architecture

## 1. Overview & Purpose
The Customer Portal (`apps/customer-portal`) provides a clean, responsive, industrial-grade monitoring and control interface for solar power plant operators and asset owners whose cleaning operations are automated by Sasya robotic equipment.

## 2. Directory Layout & Module Responsibilities
```
apps/customer-portal/
├── index.html                   # Entry HTML shell with meta tags & root mount
├── vite.config.js               # Build configuration (minified esbuild, sourcemaps disabled)
├── public/                      # Static assets (favicons, manifest, approved prototype video)
└── src/
    ├── main.js                  # Application bootstrapper and shell orchestrator
    ├── app/
    │   └── customer-app.js      # App shell manager, routing coordinator, navigation state
    ├── components/
    │   ├── app-shell.js         # Top-level DOM structure (topbar, sidebar, content area)
    │   ├── desktop-sidebar.js   # Desktop navigation sidebar with user avatar
    │   ├── mobile-header.js     # Responsive mobile header with profile shortcut
    │   ├── bottom-nav.js        # Mobile touch-accessible navigation bar (>=44px touch targets)
    │   ├── control-panel.js     # Command controller UI with confirm modals & state lockouts
    │   └── robot-motion-view.js # SVG/2.5D Operational Digital Twin & physical prototype video
    ├── pages/
    │   ├── dashboard-page.js    # Operational overview, fleet health stats, active machines
    │   ├── robots-page.js       # Fleet equipment grid with real-time indicators
    │   ├── robot-detail-page.js # Deep-dive telemetric view, digital twin, controls, specifications
    │   ├── activity-page.js     # Cleaning history, cycle durations, maintenance tasks
    │   ├── profile-page.js      # Customer personal details, security settings, preferences
    │   └── not-found-page.js    # Graceful 404 handler
    ├── services/
    │   ├── customer-data-service.js # Equipment metadata and assignment querying
    │   ├── telemetry-service.js     # Realtime Database telemetry ingestion & subscription management
    │   ├── command-service.js       # Trusted backend API client for dispatching commands
    │   ├── activity-service.js      # Event log aggregation, cycle calculation, maintenance records
    │   └── profile-service.js       # Profile querying, validation, password updates
    └── utils/
        ├── format.js            # Date, time-ago, duration, and metric formatting utilities
        ├── html.js              # HTML escaping (escapeHtml) and safe DOM helpers
        └── robot-state.js       # Canonical state machine, availability checks, permission matrix
```

## 3. Navigation & Routing Architecture
- **Hash-based client routing**: Enables deployment to static hosting (GitHub Pages, S3, Firebase Hosting) without server rewrite configuration.
  - `#/` or `#/overview`: Executive fleet dashboard
  - `#/robots`: My Robots inventory
  - `#/robots/:id`: Machine details, Digital Twin & operational controls
  - `#/activity`: Cleaning cycle history, timeline, and customer-visible maintenance
  - `#/profile`: Customer account management & security settings
- **Route transitions**: Whenever the active route changes, all active real-time telemetry and event listeners from the previous screen are explicitly unsubscribed to prevent memory leaks and redundant network overhead.

## 4. State Management & Data Flow
1. **Authentication Session**: Initialized via `@sasya/auth-service` / Firebase Auth.
2. **Customer Equipment Filtering**: On login, `customer-data-service` fetches the customer's authorized robots (`customerRobotAccess/{uid}`). Unassigned machines are never fetched or displayed.
3. **Telemetry Streaming**: On visiting `#/robots/:id` or dashboard, `telemetry-service` subscribes to `robotLatest/{robotId}` in Firebase Realtime Database.
4. **Canonical Machine State**: The raw packet is normalized by `normalizeTelemetryPacket()` and evaluated by `resolveMachineState()` in `robot-state.js`. The resulting canonical state is shared identically across:
   - Status badges
   - Telemetry metric chips
   - Operational Digital Twin animation & carriage position
   - Hardware Controller action availability matrix
5. **Command Execution**: Controls in `control-panel.js` dispatch requests to the trusted backend via `command-service.js`. Direct database writes from the customer browser are prohibited by database security rules.

## 5. Security & Isolation Guarantee
- Dynamic content is escaped via `escapeHtml()` in `html.js` to prevent Cross-Site Scripting (XSS).
- Private technician notes and internal partner rates are filtered out in `activity-service.js` before UI rendering.
- Privilege escalation attempts on profile updates are rejected both in frontend schema checks and by Firebase Realtime Database rules.

