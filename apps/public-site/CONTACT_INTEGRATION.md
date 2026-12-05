# Sasya Public Site — Contact & Enquiry Integration Guide (`CONTACT_INTEGRATION.md`)

**Scope:** `apps/public-site/`  
**Module:** `src/services/enquiry-service.js` & `src/components/ui.js`

---

## 1. Inspected Backend Status

Inspection of `functions/index.js`, `firebase/database.rules.json`, and `apps/public-site/.env.local` confirmed:
- **Existing Cloud Functions**: `functions/index.js` currently exports only telemetry ingestion (`ingestRobotTelemetry`, `bridgeSensorDataToRobotLatest`). No public enquiry endpoint exists yet.
- **Database Rules**: `firebase/database.rules.json` enforces default-deny (`".read": false, ".write": false`) and requires authenticated portal sessions (`auth != null`). Public website visitors cannot and must not write directly to Firebase Realtime Database.
- **Current Runtime Behavior**: When `VITE_ENQUIRY_ENDPOINT` is unset, the public site **never falsely reports delivery success**. Instead, it validates/sanitizes input, builds a formatted `mailto:adityataywade.sasya@gmail.com` draft + copyable summary, and awaits backend activation.

---

## 2. Recommended Delivery Architecture

Deploy a lightweight **Firebase 2nd-Gen HTTPS Cloud Function** (e.g., `submitPublicEnquiry`) or **Cloudflare Worker** acting as a trusted server-side relay:

1. **Client (`apps/public-site`)** sends `POST` JSON to `VITE_ENQUIRY_ENDPOINT` with `name`, `email`, `organization`, `category`, `message`, optional `installation` object (for `Product enquiries`), and optional challenge token (e.g. Cloudflare Turnstile).
2. **Server Handler** performs:
   - Strict CORS origin allowlist (`https://<sasya-public-domain>` + local dev)
   - Schema validation & length/character sanitization (rejecting CRLF in header fields)
   - Bot verification (Turnstile / reCAPTCHA server-side secret verification)
   - IP-based rate limiting / abuse throttling
   - Server-side email delivery via Resend / Postmark / SMTP and optional admin audit storage
   - Returns `{ "ok": true, "referenceId": "..." }` on HTTP `200`, or `{ "ok": false, "error": "..." }` on `4xx/5xx`.

---

## 3. Environment Variables

### Frontend (`apps/public-site/.env.local` — Public Build Time Only)
| Variable | Required | Description |
|---|---|---|
| `VITE_ENQUIRY_ENDPOINT` | Optional | Public HTTPS URL of the trusted enquiry POST endpoint (empty = safe `prepared` email fallback mode). |

> **Security Rule:** Never put `RESEND_API_KEY`, `SMTP_PASS`, `TURNSTILE_SECRET_KEY`, or Firebase Admin credentials in `VITE_*` frontend variables. Keep all private credentials strictly in Cloud Function / Worker server secrets.

### Server-Side Secrets (Backend Deployment Only)
- `ENQUIRY_RECIPIENT_EMAIL` (e.g., `adityataywade.sasya@gmail.com`)
- `MAIL_PROVIDER_API_KEY` or `SMTP_PASS`
- `TURNSTILE_SECRET_KEY` (if bot challenge is enabled)

---

## 4. Built-in Client Protections & Test Coverage

- **Validation & Sanitization**: Strips ASCII control characters, collapses CRLF in single-line fields, validates email syntax, enforces `15–2500` char messages, and collects `installation` fields only when `Product enquiries` is active.
- **Spam & Duplicate Guards**: Offscreen honeypot field, minimum interaction delay (`1200ms`), concurrent `inFlight` lock, and `60s` duplicate payload cooldown.
- **Honest Failure Handling**: HTTP `4xx/5xx` or network timeouts display an explicit failure banner with a manual `mailto:` fallback—never a fake success confirmation.
- **Automated Tests**: Run `node --test tests/enquiry-system.test.js` inside `apps/public-site/` (or `npm test -w apps/public-site`).

