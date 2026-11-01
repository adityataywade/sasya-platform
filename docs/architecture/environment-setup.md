# Sasya Innovations — Local Development & Environment Setup

## 1. System Requirements
- **Operating System**: macOS, Linux, or Windows (PowerShell or Bash)
- **Node.js**: `v18.0.0` or later (tested up to Node.js v25)
- **npm**: `v9.0.0` or later

## 2. Installation
Clone the repository and install all monorepo dependencies:
```bash
git clone https://github.com/sasya-innovations/sasya-project.git
cd sasya-project
npm install
```

## 3. Environment Configuration
Create a local configuration file for the Customer Portal by copying the template:
```bash
cp apps/customer-portal/.env.example apps/customer-portal/.env.local
```
Edit `apps/customer-portal/.env.local`:
```env
# Set to 'demo' for local mock evaluation without live Firebase connection
# Set to 'firebase' to connect to live Firebase Realtime Database
VITE_DATA_MODE=demo

# Firebase client identifiers (Required only if VITE_DATA_MODE=firebase)
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef

# Trusted Backend Command API endpoint (Optional for UI evaluation; required for live control)
VITE_COMMAND_API_URL=
```
> **Notice**: When `VITE_COMMAND_API_URL` is empty, the Customer Portal UI remains completely operational in a read-only mode, transparently disabling start/pause/resume/stop buttons with a clear configuration badge rather than crashing or attempting forbidden direct database writes.

## 4. Running Development Servers
Start individual portals or applications:
```bash
# Customer Portal (default port 5174)
npm run dev:customer

# Public Marketing Site (default port 5173)
npm run dev:public

# Partner Portal (default port 5175)
npm run dev:partner

# Admin Operations Portal (default port 5176)
npm run dev:admin
```

## 5. Running Automated Verification Suites
```bash
# Run all automated test suites (database rules, commands, telemetry, activity, profile)
npm test

# Run ESLint check
npm run lint

# Build all applications for production verification
npm run build:all
```

