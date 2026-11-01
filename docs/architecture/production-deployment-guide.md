# Sasya Innovations — Production Deployment & Release Guide

## 1. Prerequisites & Environment Setup
- **Node.js**: Version 18.0.0 or higher.
- **Package Manager**: npm 9+ (supporting npm workspaces).
- **Hosting Environment**: Static hosting for frontends (GitHub Pages, Cloudflare Pages, Firebase Hosting, AWS S3+CloudFront).
- **Backend Environment**: Firebase Cloud Functions (Node.js 18/20 runtime) or Google Cloud Run for the Command API handler.

## 2. Pre-Deployment Verification Checklist
Before any release, execute the complete platform test and lint suites:
```bash
# 1. Run all unit, security, telemetry, and contract tests
npm test

# 2. Run ESLint across application source
npm run lint

# 3. Build customer portal bundle
npm run build:customer

# 4. Build all platform applications
npm run build:all
```
All four commands must exit with code 0 before proceeding.

## 3. Frontend Static Hosting Deployment
The platform builds four independent web applications:
```
apps/public-site       ->  dist/  (Root public marketing site)
apps/customer-portal   ->  dist/  (Mounted at /customer/)
apps/partner-portal    ->  dist/  (Mounted at /partner/)
apps/admin-portal      ->  dist/  (Mounted at /admin/)
```

### GitHub Pages (Automated CI/CD)
The workflow `.github/workflows/deploy-pages.yml` automatically triggers on push to the `main` branch:
1. Checks out repository.
2. Installs dependencies (`npm ci`).
3. Executes `npm run build:all`.
4. Assembles the multi-application bundle in `_site/`:
   - `_site/` (Public site)
   - `_site/customer/` (Customer portal)
   - `_site/partner/` (Partner portal)
   - `_site/admin/` (Admin portal)
5. Deploys to GitHub Pages via `actions/deploy-pages@v4`.

> **IMPORTANT**: The GitHub Pages workflow triggers automatically on pushes to `main`. Ensure all work is thoroughly verified on a branch before merging.

## 4. Firebase Realtime Database Rules Deployment
To deploy updated security rules to production:
```bash
# Using Firebase CLI
firebase login
firebase use <production-project-id>
firebase deploy --only database
```

## 5. Backend Command API Deployment (Firebase Cloud Functions / Cloud Run)
The reference handler `firebase/command-api-handler.js` powers the production HTTPS endpoint.
To deploy as a Firebase 2nd-gen Cloud Function:
```javascript
// functions/index.js
import { onRequest } from 'firebase-functions/v2/https';
import admin from 'firebase-admin';
import { handleRobotCommandRequest } from './command-api-handler.js';

admin.initializeApp();

export const robotCommand = onRequest({ cors: true, maxInstances: 10 }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  
  const result = await handleRobotCommandRequest({
    authHeader: req.headers.authorization,
    robotId: req.query.robotId || req.body?.robotId,
    body: req.body,
    headers: req.headers,
    dbAdapter: {
      get: (path) => admin.database().ref(path).once('value').then(s => s.val()),
      set: (path, val) => admin.database().ref(path).set(val),
    },
    authAdapter: {
      verifyIdToken: (token) => admin.auth().verifyIdToken(token),
    },
  });
  
  res.status(result.status).json(result.body);
});
```
Deploy command:
```bash
firebase deploy --only functions:robotCommand
```
Once deployed, set `VITE_COMMAND_API_URL=https://<region>-<project-id>.cloudfunctions.net/robotCommand` in `.env.local` or hosting environment variables.

## 6. Rollback Procedure
If a production issue is detected post-deployment:
1. **Frontend Static Rollback**:
   - Revert the offending commit on `main` via `git revert <commit-sha>`.
   - Push the revert to `main`. The GitHub Actions workflow will rebuild and deploy the previous known-good state.
2. **Database Rules Rollback**:
   - Run `git checkout <previous-tag> -- firebase/database.rules.json`.
   - Run `firebase deploy --only database`.
3. **Backend API Rollback**:
   - In Google Cloud Console -> Cloud Functions / Cloud Run -> Revisions, switch traffic to the previous healthy revision immediately.

