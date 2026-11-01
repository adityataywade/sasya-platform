/**
 * Customer Portal Router
 * Handles hash-based routing with support for parameterized routes,
 * browser history (back/forward), and not-found fallback.
 */

export function parseRoute(hashString = window.location.hash) {
  const clean = (hashString || '').replace(/^#\/?/, '').trim();
  const segments = clean.split('/').filter(Boolean);

  if (segments.length === 0 || segments[0] === 'dashboard') {
    return { name: 'dashboard', params: {}, path: 'dashboard', activeTab: 'dashboard' };
  }

  if (segments[0] === 'robots') {
    if (segments.length === 1) {
      return { name: 'robots', params: {}, path: 'robots', activeTab: 'robots' };
    }
    return {
      name: 'robot-detail',
      params: { id: decodeURIComponent(segments[1]) },
      path: `robots/${segments[1]}`,
      activeTab: 'robots',
    };
  }

  if (segments[0] === 'activity') {
    return { name: 'activity', params: {}, path: 'activity', activeTab: 'activity' };
  }

  if (segments[0] === 'profile') {
    return { name: 'profile', params: {}, path: 'profile', activeTab: 'profile' };
  }

  if (segments[0] === 'simulation') {
    return { name: 'simulation', params: {}, path: 'simulation', activeTab: 'simulation' };
  }

  return { name: 'not-found', params: {}, path: clean, activeTab: null };
}

export function getRoute() {
  return parseRoute(window.location.hash);
}

export function navigate(path) {
  const target = path.replace(/^#\/?/, '');
  const newHash = `#/${target}`;
  if (window.location.hash !== newHash) {
    window.location.hash = newHash;
  }
}

export function subscribeToRoute(callback) {
  const handleChange = () => callback(getRoute());
  window.addEventListener('hashchange', handleChange);
  return () => window.removeEventListener('hashchange', handleChange);
}
