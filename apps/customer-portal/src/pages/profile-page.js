/**
 * Sasya Innovations — Customer Profile & Account Management Page
 * 
 * Provides an industrial-grade account settings and security management experience:
 * 1. Compact Account Overview with verified identity, real email verification badge, and reliable metadata.
 * 2. Dedicated Personal Information card with inline field validation, edit/save/cancel, and unsaved changes safety.
 * 3. Separate Registered Solar Facility card displaying installation details and equipment assignment integrity.
 * 4. Persisted operational notification preferences with transparent gateway status.
 * 5. Multi-option Account Security section: Firebase email verification, password update, reset email, and safe sign-out.
 * 6. Verified customer support and field partner service channels.
 */

import { escapeHtml } from '../utils/html.js';
import {
  CUSTOMER_SUPPORT_INFO,
  updateCustomerProfile,
  updateCustomerNotificationPreferences,
  changeCustomerPassword,
  sendCustomerEmailVerification,
  sendCustomerPasswordResetEmail,
  getAccountSessionInfo,
  validateProfileInput,
} from '../services/profile-service.js';

// Interactive UI state for profile page
let profileUiState = {
  isEditingProfile: false,
  isChangingPassword: false,
  showLogoutConfirm: false,
  showCurrentPw: false,
  showNewPw: false,
  showConfirmPw: false,
  profileMessage: null, // { type: 'success' | 'error', text: string }
  fieldErrors: {},      // { displayName?: string, phone?: string, company?: string }
  passwordMessage: null,
  notifMessage: null,
  securityMessage: null,
  isSavingProfile: false,
  isSavingPassword: false,
  isSavingNotif: false,
  isSendingVerification: false,
  isSendingReset: false,
};

/**
 * Resets interactive page state
 */
export function resetProfilePageState() {
  profileUiState = {
    isEditingProfile: false,
    isChangingPassword: false,
    showLogoutConfirm: false,
    showCurrentPw: false,
    showNewPw: false,
    showConfirmPw: false,
    profileMessage: null,
    fieldErrors: {},
    passwordMessage: null,
    notifMessage: null,
    securityMessage: null,
    isSavingProfile: false,
    isSavingPassword: false,
    isSavingNotif: false,
    isSendingVerification: false,
    isSendingReset: false,
  };
}

/**
 * Calculates display initials from full name or email
 */
function getInitials(name, email) {
  if (name && typeof name === 'string' && name.trim()) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && typeof email === 'string') {
    return email.slice(0, 2).toUpperCase();
  }
  return 'CS';
}

/**
 * Main render function for Customer Profile & Account page
 * 
 * @param {Object} user - Authenticated Firebase user
 * @param {Array} robots - Customer's assigned robots
 * @param {Object|null} profile - Customer profile record from RTDB
 * @param {Object} [options] - Optional render state overrides
 * @returns {string} Rendered HTML string
 */
export function renderProfile(user, robots = [], profile = null, options = {}) {
  if (options.isEditingProfile !== undefined) {
    profileUiState.isEditingProfile = Boolean(options.isEditingProfile);
  }
  if (options.isChangingPassword !== undefined) {
    profileUiState.isChangingPassword = Boolean(options.isChangingPassword);
  }

  const sessionInfo = getAccountSessionInfo(user);
  const displayName = profile?.displayName || profile?.fullName || profile?.name || user?.displayName || 'Authorized Customer';
  const email = user?.email || profile?.email || 'customer@sasya.io';
  const phone = profile?.phone || '';
  const company = profile?.company || profile?.organization || '';
  const address = profile?.address || '';
  const city = profile?.city || '';
  const state = profile?.state || '';
  const postalCode = profile?.postalCode || '';

  // Assigned installation sites from verified equipment
  const siteNames = Array.from(
    new Set(robots.map((r) => r.siteName || r.installationSite).filter(Boolean))
  );
  const primarySite = siteNames[0] || 'Registered Solar Installation';

  // Certified Service Partner from assigned equipment
  const partnerName = robots.find((r) => r.partnerName)?.partnerName || 'Sasya Authorized Partner Network';

  // Customer notification preferences
  const notifPrefs = profile?.notificationPreferences || {
    cycleCompleted: true,
    robotOffline: true,
    robotFault: true,
    maintenanceReminder: true,
  };

  const initials = getInitials(displayName, email);
  const isEmailVerified = Boolean(user?.emailVerified);

  return `
    <div class="profile-page-container">
      <!-- ── PAGE HEADER ──────────────────────────────────────── -->
      <header class="profile-header-section">
        <div class="page-intro">
          <p class="eyebrow">Customer Account & Facility Settings</p>
          <h1>Account Settings</h1>
          <p>Manage your contact identity, notification subscriptions, and security credentials for your authorized solar facility.</p>
        </div>
      </header>

      <!-- ── 1. ACCOUNT OVERVIEW (COMPACT ENTERPRISE HERO) ────── -->
      <section class="card profile-overview-card" aria-label="Customer Account Identity">
        <div class="profile-overview-layout">
          <div class="profile-avatar-initials" aria-hidden="true">
            <span>${escapeHtml(initials)}</span>
          </div>

          <div class="profile-identity-cluster">
            <div class="profile-name-row">
              <h2>${escapeHtml(displayName)}</h2>
              <span class="profile-badge-role">Verified Customer</span>
              <span class="status-badge ${isEmailVerified ? 'status-active' : 'status-warning'}" title="${isEmailVerified ? 'Firebase email verified' : 'Pending verification'}">
                <span class="status-dot"></span>
                ${isEmailVerified ? 'Email Verified' : 'Pending Verification'}
              </span>
              <span class="status-badge status-neutral">
                Account Active
              </span>
            </div>

            <p class="profile-email-line">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
              <span>${escapeHtml(email)}</span>
            </p>

            <div class="profile-session-tags">
              ${
                sessionInfo?.customerSince
                  ? `<span class="profile-session-tag">Customer Since: <strong>${escapeHtml(sessionInfo.customerSince)}</strong></span>`
                  : `<span class="profile-session-tag">Account Status: <strong>Active</strong></span>`
              }
              <span class="profile-session-tag">Last Sign-in: <strong>${escapeHtml(sessionInfo?.lastAuthenticated || 'Active Session')}</strong></span>
              <span class="profile-session-tag">Assigned Fleet: <strong>${robots.length} ${robots.length === 1 ? 'Cleaning Robot' : 'Cleaning Robots'}</strong></span>
            </div>
          </div>
        </div>
      </section>

      <!-- ── 2. PERSONAL INFORMATION (DEDICATED SECTION) ──────── -->
      <section class="card profile-section-card" id="personal-info-section" aria-label="Personal Information">
        <div class="section-heading-with-action">
          <div>
            <p class="eyebrow">Profile Identity</p>
            <h2>Personal Information</h2>
          </div>
          ${
            !profileUiState.isEditingProfile
              ? `
            <button class="button button-secondary button-sm" id="btn-edit-profile" type="button">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
              Edit Details
            </button>
          `
              : ''
          }
        </div>

        ${
          profileUiState.profileMessage
            ? `
          <div class="notice-banner is-${profileUiState.profileMessage.type}" role="alert">
            <span>${escapeHtml(profileUiState.profileMessage.text)}</span>
          </div>
        `
            : ''
        }

        ${
          !profileUiState.isEditingProfile
            ? `
          <!-- Read-only Personal Details Grid -->
          <div class="profile-details-grid">
            <div class="profile-detail-cell">
              <span class="detail-label">Full Name</span>
              <strong class="detail-value">${escapeHtml(displayName)}</strong>
              <small class="detail-hint">Primary account holder name</small>
            </div>

            <div class="profile-detail-cell">
              <span class="detail-label">Mobile / Contact Phone</span>
              <strong class="detail-value">${phone ? escapeHtml(phone) : '<span class="empty-state-text">Not provided</span>'}</strong>
              <small class="detail-hint">Field service arrival and emergency dispatch contact</small>
            </div>

            <div class="profile-detail-cell full-width">
              <span class="detail-label">Company / Organisation</span>
              <strong class="detail-value">${company ? escapeHtml(company) : '<span class="empty-state-text">Not provided</span>'}</strong>
              <small class="detail-hint">Registered solar asset entity</small>
            </div>
          </div>
        `
            : `
          <!-- Profile Edit Form -->
          <form id="form-edit-profile" class="profile-edit-form" novalidate>
            <div class="form-grid-two">
              <div class="form-field ${profileUiState.fieldErrors?.displayName ? 'has-error' : ''}">
                <label for="input-displayName">Full Name <span class="required-mark">*</span></label>
                <input
                  id="input-displayName"
                  name="displayName"
                  type="text"
                  required
                  minlength="2"
                  maxlength="70"
                  class="text-input"
                  value="${escapeHtml(displayName)}"
                  autocomplete="name"
                />
                ${
                  profileUiState.fieldErrors?.displayName
                    ? `<span class="field-error-msg">${escapeHtml(profileUiState.fieldErrors.displayName)}</span>`
                    : `<span class="field-hint">Used for official inspection logs and service tickets.</span>`
                }
              </div>

              <div class="form-field ${profileUiState.fieldErrors?.phone ? 'has-error' : ''}">
                <label for="input-phone">Mobile / Contact Phone</label>
                <input
                  id="input-phone"
                  name="phone"
                  type="tel"
                  class="text-input"
                  value="${escapeHtml(phone)}"
                  placeholder="+91 98200 12345"
                  autocomplete="tel"
                />
                ${
                  profileUiState.fieldErrors?.phone
                    ? `<span class="field-error-msg">${escapeHtml(profileUiState.fieldErrors.phone)}</span>`
                    : `<span class="field-hint">Include country code for SMS delivery (e.g. +91 98200 12345).</span>`
                }
              </div>

              <div class="form-field full-width ${profileUiState.fieldErrors?.company ? 'has-error' : ''}">
                <label for="input-company">Company or Organisation</label>
                <input
                  id="input-company"
                  name="company"
                  type="text"
                  maxlength="100"
                  class="text-input"
                  value="${escapeHtml(company)}"
                  placeholder="e.g. Maharashtra Solar Energy Ltd."
                  autocomplete="organization"
                />
                ${
                  profileUiState.fieldErrors?.company
                    ? `<span class="field-error-msg">${escapeHtml(profileUiState.fieldErrors.company)}</span>`
                    : `<span class="field-hint">Registered solar asset ownership company or plant operator.</span>`
                }
              </div>
            </div>

            <div class="form-actions-row">
              <button
                class="button button-secondary"
                id="btn-cancel-profile"
                type="button"
                ${profileUiState.isSavingProfile ? 'disabled' : ''}
              >
                Cancel
              </button>
              <button
                class="button button-primary"
                id="btn-save-profile"
                type="submit"
                ${profileUiState.isSavingProfile ? 'disabled' : ''}
              >
                ${profileUiState.isSavingProfile ? 'Saving Changes…' : 'Save Personal Details'}
              </button>
            </div>
          </form>
        `
        }
      </section>

      <!-- ── 3. REGISTERED SOLAR FACILITY (DEDICATED SECTION) ──── -->
      <section class="card profile-section-card" id="facility-info-section" aria-label="Registered Solar Facility">
        <div class="section-heading-with-action">
          <div>
            <p class="eyebrow">Installation & Site Records</p>
            <h2>Registered Solar Facility</h2>
          </div>
          <a
            href="mailto:${escapeHtml(CUSTOMER_SUPPORT_INFO.officialEmail)}?subject=${encodeURIComponent(`Facility Information Correction Request - ${displayName}`)}&body=${encodeURIComponent(`Customer Name: ${displayName}\nCustomer Email: ${email}\nSolar Facility: ${primarySite}\n\nRequested Correction Details:\n`)}"
            class="button button-ghost button-sm"
            id="btn-request-correction"
            title="Request facility or address update through Sasya Operations"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            Request Information Correction
          </a>
        </div>

        <div class="facility-security-notice">
          <div class="notice-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div>
            <strong>Verified Facility Records</strong>
            <p>
              To ensure mechanical safety boundaries and hardware warranty compliance, robot assignments and registered plant addresses are managed centrally by Sasya Engineering. Direct client editing is protected.
            </p>
          </div>
        </div>

        <div class="profile-details-grid">
          <div class="profile-detail-cell">
            <span class="detail-label">Primary Solar Facility</span>
            <strong class="detail-value">${escapeHtml(primarySite)}</strong>
            <small class="detail-hint">${siteNames.length > 1 ? `${siteNames.length} registered sites` : 'Verified plant installation'}</small>
          </div>

          <div class="profile-detail-cell">
            <span class="detail-label">Certified Service Partner</span>
            <strong class="detail-value">${escapeHtml(partnerName)}</strong>
            <small class="detail-hint">Authorized on-site servicing & quarterly maintenance</small>
          </div>

          <div class="profile-detail-cell">
            <span class="detail-label">Physical Array Address</span>
            <strong class="detail-value">${address ? escapeHtml(address) : '<span class="empty-state-text">Registered with Plant Operations</span>'}</strong>
            <small class="detail-hint">Rooftop or ground-mount array location</small>
          </div>

          <div class="profile-detail-cell">
            <span class="detail-label">City, State & Postal Code</span>
            <strong class="detail-value">
              ${city || state ? `${escapeHtml(city)}${city && state ? ', ' : ''}${escapeHtml(state)} ${escapeHtml(postalCode)}`.trim() : '<span class="empty-state-text">Not provided</span>'}
            </strong>
            <small class="detail-hint">Regional electrical inspection zone</small>
          </div>
        </div>

        ${
          robots.length > 0
            ? `
          <div class="assigned-robots-chips-row">
            <span class="chips-label">Assigned Cleaning Equipment (${robots.length}):</span>
            ${robots
              .map(
                (r) => `
              <a href="#/robots/${encodeURIComponent(r.id)}" class="robot-summary-chip" title="Inspect ${escapeHtml(r.name || r.id)}">
                <span class="chip-dot"></span>
                <strong>${escapeHtml(r.name || r.id)}</strong> (${escapeHtml(r.id)})
              </a>
            `
              )
              .join('')}
          </div>
        `
            : `
          <div class="empty-robots-notice">
            <span class="empty-state-text">No cleaning robots currently provisioned to this facility. Contact your administrator to assign hardware.</span>
          </div>
        `
        }
      </section>

      <!-- ── 4. OPERATIONAL NOTIFICATION PREFERENCES ──────────── -->
      <section class="card profile-section-card" id="notification-preferences-section" aria-label="Notification Preferences">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Telemetry Subscriptions</p>
            <h2>Operational Notifications</h2>
          </div>
        </div>

        <div class="notification-gateway-notice">
          <div class="notice-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </div>
          <div>
            <strong>Automated Notification Service Status</strong>
            <p>
              Direct email and SMS notification dispatch is currently in technical integration. Your saved preferences below are persisted securely and will automatically activate as soon as the external dispatch gateway is deployed.
            </p>
          </div>
        </div>

        ${
          profileUiState.notifMessage
            ? `
          <div class="notice-banner is-${profileUiState.notifMessage.type}" role="alert">
            <span>${escapeHtml(profileUiState.notifMessage.text)}</span>
          </div>
        `
            : ''
        }

        <form id="form-notifications" class="settings-options-list">
          <label class="settings-option-item" for="toggle-cycleCompleted">
            <div>
              <strong>Cleaning Run Completion Summaries</strong>
              <p class="subtle">Receive run duration and panel count summary when an autonomous cycle completes.</p>
            </div>
            <input
              id="toggle-cycleCompleted"
              name="cycleCompleted"
              type="checkbox"
              class="toggle-checkbox"
              ${notifPrefs.cycleCompleted ? 'checked' : ''}
            />
          </label>

          <label class="settings-option-item" for="toggle-robotOffline">
            <div>
              <strong>Equipment Offline & Telemetry Loss Alerts</strong>
              <p class="subtle">Notify if cleaning robot ceases telemetry transmission for over 5 minutes.</p>
            </div>
            <input
              id="toggle-robotOffline"
              name="robotOffline"
              type="checkbox"
              class="toggle-checkbox"
              ${notifPrefs.robotOffline ? 'checked' : ''}
            />
          </label>

          <label class="settings-option-item" for="toggle-robotFault">
            <div>
              <strong>Safety Interlock & Obstacle Obstruction Alerts</strong>
              <p class="subtle">Immediate alert if an ultrasonic sensor detects persistent track blockage or emergency stop trips.</p>
            </div>
            <input
              id="toggle-robotFault"
              name="robotFault"
              type="checkbox"
              class="toggle-checkbox"
              ${notifPrefs.robotFault ? 'checked' : ''}
            />
          </label>

          <label class="settings-option-item" for="toggle-maintenanceReminder">
            <div>
              <strong>Periodic Maintenance & Servicing Reminders</strong>
              <p class="subtle">Advance notices before scheduled quarterly brush, wiper, and track maintenance visits.</p>
            </div>
            <input
              id="toggle-maintenanceReminder"
              name="maintenanceReminder"
              type="checkbox"
              class="toggle-checkbox"
              ${notifPrefs.maintenanceReminder ? 'checked' : ''}
            />
          </label>

          <div class="notif-actions-row">
            <button
              class="button button-secondary button-sm"
              type="submit"
              ${profileUiState.isSavingNotif ? 'disabled' : ''}
            >
              ${profileUiState.isSavingNotif ? 'Saving Preferences…' : 'Save Notification Preferences'}
            </button>
          </div>
        </form>
      </section>

      <!-- ── 5. ACCOUNT SECURITY & CREDENTIALS ────────────────── -->
      <section class="card profile-section-card" id="security-section" aria-label="Account Security">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Authentication & Access</p>
            <h2>Account Security & Credentials</h2>
          </div>
        </div>

        <p class="card-lead">
          Manage your sign-in email, password, and active session. Passwords are encrypted directly through Firebase Authentication and are never stored in database records.
        </p>

        ${
          profileUiState.securityMessage
            ? `
          <div class="notice-banner is-${profileUiState.securityMessage.type}" role="alert">
            <span>${escapeHtml(profileUiState.securityMessage.text)}</span>
          </div>
        `
            : ''
        }

        ${
          profileUiState.passwordMessage
            ? `
          <div class="notice-banner is-${profileUiState.passwordMessage.type}" role="alert">
            <span>${escapeHtml(profileUiState.passwordMessage.text)}</span>
          </div>
        `
            : ''
        }

        <!-- Primary Email & Verification Card -->
        <div class="security-email-box">
          <div class="security-email-meta">
            <span class="sec-label">Primary Sign-in Email</span>
            <div class="email-with-badge">
              <strong class="sec-value font-mono">${escapeHtml(email)}</strong>
              <span class="status-badge ${isEmailVerified ? 'status-active' : 'status-warning'}">
                ${isEmailVerified ? 'Verified' : 'Verification Required'}
              </span>
            </div>
            <small class="detail-hint">Primary Firebase Authentication identity. Email changes require administrative re-provisioning.</small>
          </div>

          ${
            !isEmailVerified
              ? `
            <div class="security-email-action">
              <button
                class="button button-secondary button-sm"
                id="btn-send-verification"
                type="button"
                ${profileUiState.isSendingVerification ? 'disabled' : ''}
              >
                ${profileUiState.isSendingVerification ? 'Sending…' : 'Send Verification Link'}
              </button>
            </div>
          `
              : ''
          }
        </div>

        ${
          !profileUiState.isChangingPassword
            ? `
          <div class="security-overview-box">
            <div class="security-meta-item">
              <span class="sec-label">Authentication Method</span>
              <strong class="sec-value">Firebase Email / Password</strong>
            </div>
            <div class="security-meta-item">
              <span class="sec-label">Last Authenticated</span>
              <strong class="sec-value">${escapeHtml(sessionInfo?.lastAuthenticated || 'Active Session')}</strong>
            </div>
            <div class="security-meta-actions-group">
              <button class="button button-secondary button-sm" id="btn-show-password-form" type="button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                Change Account Password
              </button>
              <button
                class="button button-ghost button-sm"
                id="btn-send-password-reset"
                type="button"
                ${profileUiState.isSendingReset ? 'disabled' : ''}
                title="Send a secure password reset link to ${escapeHtml(email)}"
              >
                ${profileUiState.isSendingReset ? 'Sending Email…' : 'Send Password Reset Link'}
              </button>
            </div>
          </div>
        `
            : `
          <!-- Password Change Form -->
          <form id="form-change-password" class="password-change-form" novalidate>
            <div class="form-field">
              <label for="input-current-pw">Current Password <span class="required-mark">*</span></label>
              <div class="password-input-wrap">
                <input
                  id="input-current-pw"
                  name="currentPassword"
                  type="${profileUiState.showCurrentPw ? 'text' : 'password'}"
                  required
                  class="text-input"
                  autocomplete="current-password"
                  placeholder="Enter current password"
                />
                <button
                  type="button"
                  class="pw-toggle-btn"
                  id="btn-toggle-current-pw"
                  title="Toggle password visibility"
                >
                  ${profileUiState.showCurrentPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div class="form-field">
              <label for="input-new-pw">New Password <span class="required-mark">*</span></label>
              <div class="password-input-wrap">
                <input
                  id="input-new-pw"
                  name="newPassword"
                  type="${profileUiState.showNewPw ? 'text' : 'password'}"
                  required
                  minlength="8"
                  class="text-input"
                  autocomplete="new-password"
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  class="pw-toggle-btn"
                  id="btn-toggle-new-pw"
                  title="Toggle password visibility"
                >
                  ${profileUiState.showNewPw ? 'Hide' : 'Show'}
                </button>
              </div>
              <span class="field-hint">Must contain at least 8 characters. Avoid simple sequences.</span>
            </div>

            <div class="form-field">
              <label for="input-confirm-pw">Confirm New Password <span class="required-mark">*</span></label>
              <div class="password-input-wrap">
                <input
                  id="input-confirm-pw"
                  name="confirmPassword"
                  type="${profileUiState.showConfirmPw ? 'text' : 'password'}"
                  required
                  minlength="8"
                  class="text-input"
                  autocomplete="new-password"
                  placeholder="Re-enter new password"
                />
                <button
                  type="button"
                  class="pw-toggle-btn"
                  id="btn-toggle-confirm-pw"
                  title="Toggle password visibility"
                >
                  ${profileUiState.showConfirmPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div class="form-actions-row">
              <button
                class="button button-secondary"
                id="btn-cancel-password"
                type="button"
                ${profileUiState.isSavingPassword ? 'disabled' : ''}
              >
                Cancel
              </button>
              <button
                class="button button-primary"
                type="submit"
                ${profileUiState.isSavingPassword ? 'disabled' : ''}
              >
                ${profileUiState.isSavingPassword ? 'Updating Password…' : 'Update Password'}
              </button>
            </div>
          </form>
        `
        }

        <!-- ── Sign Out Action ─────────────────────────────────── -->
        <div class="logout-cluster">
          <div class="logout-cluster-info">
            <strong>Active Session Sign Out</strong>
            <p>Disconnects active telemetry streams and signs your session out on this device.</p>
          </div>

          ${
            !profileUiState.showLogoutConfirm
              ? `
            <button class="button button-danger" id="btn-request-logout" type="button">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              Sign Out
            </button>
          `
              : `
            <div class="logout-confirm-box" role="alert">
              <span>Sign out of customer portal on this device?</span>
              <div class="confirm-btn-row">
                <button class="button button-ghost button-sm" id="btn-cancel-logout" type="button">
                  Cancel
                </button>
                <button class="button button-danger button-sm" data-action="sign-out" id="logout-button" type="button">
                  Confirm Sign Out
                </button>
              </div>
            </div>
          `
          }
        </div>
      </section>

      <!-- ── 6. VERIFIED CUSTOMER SUPPORT ─────────────────────── -->
      <section class="card profile-section-card" id="support-section" aria-label="Customer Support">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Sasya Care</p>
            <h2>Technical Support & Service</h2>
          </div>
        </div>

        <div class="support-grid">
          <div class="support-card-item">
            <div class="support-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
            </div>
            <div>
              <span class="support-kicker">Verified Support Email</span>
              <strong class="support-contact">
                <a href="mailto:${escapeHtml(CUSTOMER_SUPPORT_INFO.officialEmail)}" class="text-link">
                  ${escapeHtml(CUSTOMER_SUPPORT_INFO.officialEmail)}
                </a>
              </strong>
              <p class="support-desc">Official engineering & customer enquiry channel.</p>
            </div>
          </div>

          <div class="support-card-item">
            <div class="support-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
              </svg>
            </div>
            <div>
              <span class="support-kicker">Certified Field Service</span>
              <strong class="support-contact">${escapeHtml(partnerName)}</strong>
              <p class="support-desc">Direct on-site inspection, brush replacement, and emergency dispatch.</p>
            </div>
          </div>
        </div>

        <div class="support-hours-note">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>Support Hours: ${escapeHtml(CUSTOMER_SUPPORT_INFO.portalHours)} · Critical field safety halts should use the hardware emergency stop in the Robot Cockpit.</span>
        </div>
      </section>
    </div>
  `;
}

/**
 * Binds DOM event listeners for Profile & Account view.
 * Handles edit profile, password change, reset emails, notification toggles, and logout.
 * 
 * @param {HTMLElement} root - DOM root element
 * @param {Object} context - { user, profile, robots, onRefresh }
 */
export function bindProfilePage(root, context = {}) {
  if (!root) return;
  const { user, onRefresh } = context;

  // 1. Enter Edit Profile Mode
  root.querySelector('#btn-edit-profile')?.addEventListener('click', () => {
    profileUiState.isEditingProfile = true;
    profileUiState.profileMessage = null;
    profileUiState.fieldErrors = {};
    if (typeof onRefresh === 'function') onRefresh();
  });

  // 2. Cancel Edit Profile Mode (Restores clean read-only state)
  root.querySelector('#btn-cancel-profile')?.addEventListener('click', () => {
    profileUiState.isEditingProfile = false;
    profileUiState.profileMessage = null;
    profileUiState.fieldErrors = {};
    if (typeof onRefresh === 'function') onRefresh();
  });

  // 3. Submit Profile Form
  root.querySelector('#form-edit-profile')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const rawDisplayName = formData.get('displayName');
    const rawPhone = formData.get('phone');
    const rawCompany = formData.get('company');

    const updates = {
      displayName: rawDisplayName,
      phone: rawPhone,
      company: rawCompany,
    };

    // Client-side pre-validation
    const validation = validateProfileInput(updates);
    if (!validation.valid) {
      profileUiState.fieldErrors = validation.fieldErrors || {};
      profileUiState.profileMessage = {
        type: 'error',
        text: validation.errors[0] || 'Please correct the highlighted fields.',
      };
      if (typeof onRefresh === 'function') onRefresh();
      return;
    }

    profileUiState.fieldErrors = {};
    profileUiState.isSavingProfile = true;
    profileUiState.profileMessage = null;
    if (typeof onRefresh === 'function') onRefresh();

    try {
      await updateCustomerProfile(updates, user);
      profileUiState.isEditingProfile = false;
      profileUiState.profileMessage = {
        type: 'success',
        text: 'Your personal details have been successfully updated.',
      };
    } catch (err) {
      profileUiState.profileMessage = {
        type: 'error',
        text: err.message || 'Could not update profile. Please verify your inputs.',
      };
    } finally {
      profileUiState.isSavingProfile = false;
      if (typeof onRefresh === 'function') onRefresh();
    }
  });

  // 4. Send Email Verification Link
  root.querySelector('#btn-send-verification')?.addEventListener('click', async () => {
    profileUiState.isSendingVerification = true;
    profileUiState.securityMessage = null;
    if (typeof onRefresh === 'function') onRefresh();

    try {
      const res = await sendCustomerEmailVerification(user);
      profileUiState.securityMessage = {
        type: 'success',
        text: res.message,
      };
    } catch (err) {
      profileUiState.securityMessage = {
        type: 'error',
        text: err.message || 'Could not send verification email.',
      };
    } finally {
      profileUiState.isSendingVerification = false;
      if (typeof onRefresh === 'function') onRefresh();
    }
  });

  // 5. Send Password Reset Link
  root.querySelector('#btn-send-password-reset')?.addEventListener('click', async () => {
    profileUiState.isSendingReset = true;
    profileUiState.securityMessage = null;
    if (typeof onRefresh === 'function') onRefresh();

    try {
      const res = await sendCustomerPasswordResetEmail(user);
      profileUiState.securityMessage = {
        type: 'success',
        text: res.message,
      };
    } catch (err) {
      profileUiState.securityMessage = {
        type: 'error',
        text: err.message || 'Could not send password reset email.',
      };
    } finally {
      profileUiState.isSendingReset = false;
      if (typeof onRefresh === 'function') onRefresh();
    }
  });

  // 6. Notification Preferences Form
  root.querySelector('#form-notifications')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const prefs = {
      cycleCompleted: formData.has('cycleCompleted'),
      robotOffline: formData.has('robotOffline'),
      robotFault: formData.has('robotFault'),
      maintenanceReminder: formData.has('maintenanceReminder'),
    };

    profileUiState.isSavingNotif = true;
    profileUiState.notifMessage = null;
    if (typeof onRefresh === 'function') onRefresh();

    try {
      await updateCustomerNotificationPreferences(prefs, user);
      profileUiState.notifMessage = {
        type: 'success',
        text: 'Operational notification preferences saved successfully.',
      };
    } catch (err) {
      profileUiState.notifMessage = {
        type: 'error',
        text: err.message || 'Could not save notification preferences.',
      };
    } finally {
      profileUiState.isSavingNotif = false;
      if (typeof onRefresh === 'function') onRefresh();
    }
  });

  // 7. Open Password Form
  root.querySelector('#btn-show-password-form')?.addEventListener('click', () => {
    profileUiState.isChangingPassword = true;
    profileUiState.passwordMessage = null;
    if (typeof onRefresh === 'function') onRefresh();
  });

  // 8. Cancel Password Form
  root.querySelector('#btn-cancel-password')?.addEventListener('click', () => {
    profileUiState.isChangingPassword = false;
    profileUiState.passwordMessage = null;
    if (typeof onRefresh === 'function') onRefresh();
  });

  // 9. Password Visibility Toggles
  root.querySelector('#btn-toggle-current-pw')?.addEventListener('click', () => {
    profileUiState.showCurrentPw = !profileUiState.showCurrentPw;
    if (typeof onRefresh === 'function') onRefresh();
  });

  root.querySelector('#btn-toggle-new-pw')?.addEventListener('click', () => {
    profileUiState.showNewPw = !profileUiState.showNewPw;
    if (typeof onRefresh === 'function') onRefresh();
  });

  root.querySelector('#btn-toggle-confirm-pw')?.addEventListener('click', () => {
    profileUiState.showConfirmPw = !profileUiState.showConfirmPw;
    if (typeof onRefresh === 'function') onRefresh();
  });

  // 10. Submit Password Change Form
  root.querySelector('#form-change-password')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const currentPw = formData.get('currentPassword') || '';
    const newPw = formData.get('newPassword') || '';
    const confirmPw = formData.get('confirmPassword') || '';

    if (newPw !== confirmPw) {
      profileUiState.passwordMessage = {
        type: 'error',
        text: 'New password and confirmation do not match. Please verify.',
      };
      if (typeof onRefresh === 'function') onRefresh();
      return;
    }

    profileUiState.isSavingPassword = true;
    profileUiState.passwordMessage = null;
    if (typeof onRefresh === 'function') onRefresh();

    try {
      await changeCustomerPassword(currentPw, newPw, user);
      profileUiState.isChangingPassword = false;
      profileUiState.passwordMessage = {
        type: 'success',
        text: 'Your password has been securely updated.',
      };
    } catch (err) {
      profileUiState.passwordMessage = {
        type: 'error',
        text: err.message || 'Could not update password.',
      };
    } finally {
      profileUiState.isSavingPassword = false;
      if (typeof onRefresh === 'function') onRefresh();
    }
  });

  // 11. Logout Confirmation Toggles
  root.querySelector('#btn-request-logout')?.addEventListener('click', () => {
    profileUiState.showLogoutConfirm = true;
    if (typeof onRefresh === 'function') onRefresh();
  });

  root.querySelector('#btn-cancel-logout')?.addEventListener('click', () => {
    profileUiState.showLogoutConfirm = false;
    if (typeof onRefresh === 'function') onRefresh();
  });
}
