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
        label: 'Cleaning',
        description: 'The robot is cleaning your solar panels.',
        badgeClass: 'status-running',
        isOperating: true,
      };
    case 'moving_forward':
      return {
        label: 'Moving Forward',
        description: 'The robot is moving forward across the solar panels.',
        badgeClass: 'status-running',
        isOperating: true,
      };
    case 'moving_backward':
    case 'moving_reverse':
      return {
        label: 'Moving Reverse',
        description: 'The robot is moving in reverse across the solar panels.',
        badgeClass: 'status-running',
        isOperating: true,
      };
    case 'moving':
      return {
        label: 'Moving',
        description: 'The robot is moving across the solar panels.',
        badgeClass: 'status-running',
        isOperating: true,
      };
    case 'paused':
      return {
        label: 'Paused',
        description: 'Cleaning is paused.',
        badgeClass: 'status-paused',
        isOperating: false,
      };
    case 'stopped':
      return {
        label: 'Stopped',
        description: 'The robot is stopped.',
        badgeClass: 'status-idle',
        isOperating: false,
      };
    case 'idle':
      return {
        label: 'Ready',
        description: 'Waiting for the next scheduled cleaning.',
        badgeClass: 'status-idle',
        isOperating: false,
      };
    case 'fault':
      return {
        label: 'Needs attention',
        description: 'The robot reported a fault condition.',
        badgeClass: 'status-offline',
        isOperating: false,
      };
    case 'completed':
      return {
        label: 'Cleaning complete',
        description: 'The last cleaning run is complete.',
        badgeClass: 'status-online',
        isOperating: false,
      };
    case 'maintenance':
      return {
        label: 'Service needed',
        description: 'Your service partner may need to check the robot.',
        badgeClass: 'status-warning',
        isOperating: false,
      };
    case 'offline':
      return {
        label: 'Offline',
        description: 'The robot is not currently sending updates.',
        badgeClass: 'status-offline',
        isOperating: false,
      };
    default:
      return {
        label: 'Status unavailable',
        description: 'The robot has not reported its current status.',
        badgeClass: 'status-idle',
        isOperating: false,
      };
  }
}

export function formatConnectionState(telemetry, now = Date.now()) {
  if (!telemetry || !telemetry.timestamp) {
    return {
      state: 'offline',
      label: 'No connection',
      description: 'No update has been received from this robot.',
      badgeClass: 'status-offline',
      isOnline: false,
      isStale: false,
    };
  }

  const reportedStatus = String(telemetry.connectivity?.status || telemetry.status || telemetry.state || '').toLowerCase();
  if (reportedStatus === 'offline') {
    return {
      state: 'offline',
      label: 'Offline',
      description: 'The robot reports that it is offline.',
      badgeClass: 'status-offline',
      isOnline: false,
      isStale: false,
    };
  }

  const fresh = isFresh(telemetry.timestamp, now);
  if (fresh) {
    return {
      state: 'online',
      label: 'Online',
      description: 'The robot sent an update recently.',
      badgeClass: 'status-online',
      isOnline: true,
      isStale: false,
    };
  }

  return {
    state: 'stale',
    label: 'Update delayed',
    description: 'The robot has not sent a recent update.',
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

export function formatPumpStatus(pumpOn) {
  if (pumpOn === true) return 'ON';
  if (pumpOn === false) return 'OFF';
  return 'Not reported';
}

export function resolveDisplayOperationStatus(telemetry, robot = null, conn = null) {
  const connection = conn || formatConnectionState(telemetry);
  if (!telemetry) return 'offline';
  if (connection.isStale) return 'offline';

  const machineState = telemetry?.operation?.state;
  if (
    connection.isOnline &&
    (machineState === 'fault' || machineState === 'maintenance' || machineState === 'offline')
  ) {
    return machineState;
  }

  if (connection.isOnline) {
    return telemetry?.operation?.reportedStatus || machineState || telemetry?.status || robot?.status || 'unknown';
  }

  if (telemetry?.operation?.reportedStatus) {
    return telemetry.operation.reportedStatus;
  }

  return 'offline';
}
