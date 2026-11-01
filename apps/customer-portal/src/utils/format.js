export const STALE_AFTER_MS = 5 * 60 * 1000;

export function dateFromTimestamp(timestamp) {
  if (!Number.isFinite(Number(timestamp))) return null;
  const value = Number(timestamp);
  const date = new Date(value < 1e11 ? value * 1000 : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(timestamp) {
  const date = dateFromTimestamp(timestamp);
  return date
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
    : 'Not available';
}

export function ageLabel(timestamp, now = Date.now()) {
  const date = dateFromTimestamp(timestamp);
  if (!date) return 'No report received';
  const seconds = Math.max(0, Math.floor((now - date.getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  const days = Math.floor(seconds / 86400);
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return 'Over 1 year ago';
}

export function isFresh(timestamp, now = Date.now()) {
  const date = dateFromTimestamp(timestamp);
  return Boolean(date && now - date.getTime() <= STALE_AFTER_MS);
}

export function displayValue(value, suffix = '') {
  return value === null || value === undefined || value === '' ? 'Not available' : `${value}${suffix}`;
}

export function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function customerGreetingName(user, profile) {
  const explicit = profile?.displayName || profile?.fullName || profile?.name || user?.displayName;
  if (explicit && typeof explicit === 'string' && explicit.trim()) {
    return explicit.trim();
  }
  const email = user?.email || profile?.email;
  if (email && typeof email === 'string') {
    const username = email.split('@')[0];
    const cleaned = username
      .replace(/[._\-+]/g, ' ')
      .replace(/[0-9]/g, '')
      .trim();
    if (cleaned) {
      return cleaned
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }
  return 'Customer';
}

export function formatOperationState(rawStatus) {
  const status = (rawStatus || '').toLowerCase();
  switch (status) {
    case 'cleaning':
    case 'running':
      return {
        label: 'Active Cleaning Cycle',
        description: 'Robot is actively traversing and cleaning the solar array.',
        badgeClass: 'status-running',
        isOperating: true,
      };
    case 'paused':
      return {
        label: 'Cleaning Cycle Paused',
        description: 'Operation paused. Robot is stationary on the array.',
        badgeClass: 'status-paused',
        isOperating: false,
      };
    case 'idle':
      return {
        label: 'Standby / Ready',
        description: 'Docked at home position. Ready for next scheduled run.',
        badgeClass: 'status-idle',
        isOperating: false,
      };
    case 'completed':
      return {
        label: 'Cleaning Completed',
        description: 'Last scheduled cycle completed successfully.',
        badgeClass: 'status-online',
        isOperating: false,
      };
    case 'maintenance':
      return {
        label: 'Maintenance Mode',
        description: 'Equipment is flagged for inspection or manual servicing.',
        badgeClass: 'status-warning',
        isOperating: false,
      };
    case 'offline':
      return {
        label: 'Offline / Disconnected',
        description: 'Robot controller is not transmitting telemetry.',
        badgeClass: 'status-offline',
        isOperating: false,
      };
    default:
      return {
        label: 'Status Pending',
        description: 'Waiting for device report from controller.',
        badgeClass: 'status-idle',
        isOperating: false,
      };
  }
}

export function formatConnectionState(telemetry, now = Date.now()) {
  if (!telemetry || !telemetry.timestamp) {
    return {
      state: 'offline',
      label: 'Offline',
      description: 'No telemetry stream established from robot controller.',
      badgeClass: 'status-offline',
      isOnline: false,
      isStale: false,
    };
  }

  const fresh = isFresh(telemetry.timestamp, now);
  if (fresh) {
    return {
      state: 'online',
      label: 'Live Online',
      description: 'Real-time telemetry stream verified within the last 5 minutes.',
      badgeClass: 'status-online',
      isOnline: true,
      isStale: false,
    };
  }

  return {
    state: 'stale',
    label: 'Signal Stale',
    description: 'Telemetry stream is stale. Last transmission received over 5 minutes ago.',
    badgeClass: 'status-stale',
    isOnline: false,
    isStale: true,
  };
}

export function displayTelemetryMetric(value, unit = '', emptyLabel = 'Not reported') {
  if (value === null || value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value))) {
    return emptyLabel;
  }
  return `${value}${unit}`;
}
