import { getAuth, getDatabase, isFirebaseConfigured, signInWithFirebase, signOutFirebase } from '@sasya/firebase-client';
import { getAssignedRobots, getCustomerProfile, getEvents, subscribeToTelemetry } from '../services/customer-data-service.js';
import { subscribeToRoute, getRoute, navigate } from './router.js';
import { renderShell, bindShell } from '../components/app-shell.js';
import { renderDashboard } from '../pages/dashboard-page.js';
import { renderRobots } from '../pages/robots-page.js';
import { renderRobotDetail } from '../pages/robot-detail-page.js';
import { bindRobotMotionView } from '../components/robot-motion-view.js';
import { bindControlPanel, resetControllerState } from '../components/control-panel.js';
import { renderActivity, bindActivityPage } from '../pages/activity-page.js';
import { renderProfile, bindProfilePage, resetProfilePageState } from '../pages/profile-page.js';
import { renderSimulationPage, bindSimulationPage, unbindSimulationPage } from '../pages/simulation-page.js';
import { renderNotFound } from '../pages/not-found-page.js';
import { simulationService } from '../services/simulation-service.js';

export async function startCustomerApp(root) {
  let authInitialized = false;
  let state = {
    user: null,
    profile: null,
    robots: [],
    telemetryByRobot: {},
    events: [],
    loading: true,
    error: null,
  };

  // Only telemetry listeners are recycled on data refresh
  const telemetryCleanups = [];
  const disposeTelemetry = () => {
    unbindSimulationPage();
    telemetryCleanups.splice(0).forEach((cleanup) => {
      try {
        cleanup();
      } catch {
        // Ignore cleanup error
      }
    });
  };

  const cleanupMediaElements = () => {
    if (!root) return;
    try {
      const videos = root.querySelectorAll('video');
      videos.forEach((video) => {
        try {
          video.pause();
          video.removeAttribute('src');
          video.load();
        } catch {
          // Teardown safety
        }
      });
    } catch {
      // Query safety
    }
  };

  let isRendering = false;
  let renderPending = false;
  let pendingRoute = null;

  const render = (route = getRoute()) => {
    if (isRendering) {
      renderPending = true;
      pendingRoute = route;
      return;
    }
    isRendering = true;
    try {
      cleanupMediaElements();

      if (state.error) {
        console.error('[CustomerPortal] Customer account data could not be loaded:', state.error);
        root.innerHTML = `<main class="auth-screen"><section class="auth-card"><p class="eyebrow">Customer portal</p><h1>We could not load your account</h1><p>Please check your connection and try again. If the problem continues, contact your service partner.</p><button class="button button-primary" id="retry">Try again</button></section></main>`;
        root.querySelector('#retry')?.addEventListener('click', () => {
          state.error = null;
          load(true);
        });
        return;
      }

      // Do not flash the login form while the session is being restored or while loading initial data
      if (!authInitialized || (state.loading && !state.user)) {
        root.innerHTML = renderAuthRestoringScreen();
        return;
      }

      if (!state.user) {
        root.innerHTML = renderLogin();
        root.querySelector('form')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const button = root.querySelector('button');
          button.disabled = true;
          try {
            const session = await signInWithFirebase(form.get('email'), form.get('password'));
            if (session.role !== 'customer') {
              await signOutFirebase();
              throw new Error('This account is not permitted to use the customer portal.');
            }
            authInitialized = true;
            await load(true);
          } catch (error) {
            console.warn('[CustomerPortal] Sign-in failed:', error);
            root.querySelector('[data-error]').textContent =
              error.message === 'This account is not permitted to use the customer portal.'
                ? error.message
                : 'We could not sign you in. Check your email and password, then try again.';
            button.disabled = false;
          }
        });
        return;
      }

    let content;
    switch (route.name) {
      case 'dashboard':
        content = renderDashboard({
          robots: state.robots,
          telemetryByRobot: state.telemetryByRobot,
          events: state.events,
          user: state.user,
          profile: state.profile,
          loading: state.loading,
        });
        break;
      case 'robots':
        content = renderRobots(state.robots, state.telemetryByRobot);
        break;
      case 'robot-detail': {
        const robotId = route.params?.id;
        const robot = state.robots.find((r) => r.id === robotId);
        const telemetry = robot ? state.telemetryByRobot[robot.id] : null;
        const robotEvents = robot ? (state.eventsByRobot?.[robot.id] || []) : [];
        content = renderRobotDetail(robot, telemetry, robotEvents, state.user);
        break;
      }
      case 'activity':
        content = renderActivity({
          events: state.events,
          robots: state.robots,
          user: state.user,
          profile: state.profile,
          loading: state.loading,
          error: state.error,
        });
        break;
      case 'profile':
        content = renderProfile(state.user, state.robots, state.profile);
        break;
      case 'simulation':
        content = simulationService.isSimulationEnabled()
          ? renderSimulationPage({ user: state.user })
          : renderNotFound(route.path);
        break;
      case 'not-found':
      default:
        content = renderNotFound(route.path);
        break;
    }

    root.innerHTML = renderShell({
      route,
      user: state.user,
      profile: state.profile,
      content,
    });

    bindShell(
      root,
      async () => {
        try {
          await signOutFirebase();
        } finally {
          disposeTelemetry();
          state.user = null;
          state.profile = null;
          render();
        }
      },
      (targetRoute) => {
        navigate(targetRoute);
        render(getRoute());
      }
    );

    // Wire interactive view tabs in robot motion view
    bindRobotMotionView(root);

    // Wire industrial robot control panel
    bindControlPanel(root, () => render());

    // Wire activity history tab navigation, filters, and pagination
    bindActivityPage(root, () => render());

    // Wire customer profile editing, password changes, notifications, and logout confirmation
    bindProfilePage(root, {
      user: state.user,
      profile: state.profile,
      robots: state.robots,
      onRefresh: async () => {
        try {
          state.profile = await getCustomerProfile();
        } catch {
          // Preserve local profile if offline
        }
        render();
      },
    });

    // Wire SCR Alpha A1 simulation lab controls & telemetry subscription
    if (simulationService.isSimulationEnabled()) {
      bindSimulationPage(root, () => render());
    }

    // Wire refresh buttons
    root.querySelector('#dashboard-refresh-action')?.addEventListener('click', () => {
      load(false);
    });
    root.querySelector('#activity-refresh-action')?.addEventListener('click', () => {
      load(false);
    });
    root.querySelector('#robots-refresh-action')?.addEventListener('click', () => {
      load(false);
    });
    root.querySelector('#robot-detail-refresh-action')?.addEventListener('click', () => {
      load(false);
    });
    } finally {
      isRendering = false;
      if (renderPending) {
        renderPending = false;
        const nextRoute = pendingRoute || getRoute();
        pendingRoute = null;
        queueMicrotask(() => render(nextRoute));
      }
    }
  };

  const load = async (showLoadingSkeleton = true) => {
    disposeTelemetry();
    if (showLoadingSkeleton) {
      state.loading = true;
      render();
    }
    state = { ...state, error: null, user: await getCurrentUser() };
    authInitialized = true;
    if (!state.user) {
      state.loading = false;
      render();
      return;
    }
    try {
      const [robots, profile] = await Promise.all([
        getAssignedRobots(),
        getCustomerProfile(),
      ]);
      state.robots = robots;
      state.profile = profile;

      const eventsByRobot = {};
      await Promise.all(
        state.robots.map(async (robot) => {
          try {
            const evts = await getEvents(robot.id, 25);
            eventsByRobot[robot.id] = evts;
          } catch {
            eventsByRobot[robot.id] = [];
          }
        })
      );
      state.eventsByRobot = eventsByRobot;
      state.events = Object.values(eventsByRobot)
        .flat()
        .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));

      state.loading = false;
      render();

      for (const robot of state.robots) {
        subscribeToTelemetry(
          robot.id,
          (telemetry) => {
            state.telemetryByRobot[robot.id] = telemetry;
            render();
          },
          (error) => {
            state.error = error.message;
            render();
          },
          robot
        ).then((unsubscribe) => telemetryCleanups.push(unsubscribe));
      }
    } catch (error) {
      state.loading = false;
      state.error = error.message;
      render();
    }
  };

  const getCurrentUser = async () => {
    if (!isFirebaseConfigured()) return null;
    const auth = await getAuth();
    if (!auth) return null;

    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }

    const user =
      auth.currentUser ||
      (await new Promise((resolve) => {
        import('firebase/auth').then(({ onAuthStateChanged }) => {
          const unsubscribe = onAuthStateChanged(auth, (u) => {
            unsubscribe();
            resolve(u);
          });
        });
      }));

    if (!user) return null;

    try {
      const database = await getDatabase();
      if (database) {
        const { get, ref } = await import('firebase/database');
        const roleSnapshot = await get(ref(database, `userRoles/${user.uid}`));
        const role = roleSnapshot.val();
        if (role && role !== 'customer') {
          console.warn('[CustomerPortal] User account is not assigned to customer portal:', role);
          await signOutFirebase();
          return null;
        }
      }
    } catch (err) {
      console.warn('[CustomerPortal] Role verification check deferred:', err.message);
    }

    return user;
  };

  if (!isFirebaseConfigured()) {
    console.error('[CustomerPortal] Firebase Authentication is not configured.');
    state.error = 'Customer sign-in is temporarily unavailable.';
    render();
    return;
  }

  const auth = await getAuth();
  if (auth) {
    const { onAuthStateChanged } = await import('firebase/auth');
    onAuthStateChanged(auth, (user) => {
      // Only react to auth changes after initial session has settled
      if (!authInitialized) return;
      if (!user && state.user) {
        disposeTelemetry();
        state.user = null;
        state.profile = null;
        render();
      }
    });
  }

  // Global permanent route listener for browser back/forward and hash changes
  subscribeToRoute((route) => {
    resetControllerState();
    resetProfilePageState();
    unbindSimulationPage();
    if (state.user) {
      render(route);
    }
  });

  await load(true);
}

function renderAuthRestoringScreen() {
  return `
    <main class="auth-screen">
      <section class="auth-card" style="text-align: center; padding: 48px 32px;" aria-busy="true" aria-label="Restoring secure customer session">
        <img src="/assets/sasya.png" alt="Sasya Innovations" style="height: 44px; width: auto; margin: 0 auto 20px; display: block;" />
        <p class="eyebrow" style="color: var(--brand-accent, #2d7a66); margin-bottom: 8px;">Customer Portal</p>
        <h1 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 12px; color: var(--text-primary, #0f172a);">Restoring secure session…</h1>
        <p style="color: var(--text-secondary, #64748b); font-size: 0.9rem; margin-bottom: 24px; line-height: 1.5;">
          Connecting to verified telemetry and loading your solar robot array…
        </p>
        <div class="loading-spinner" style="margin: 0 auto; width: 32px; height: 32px; border: 3px solid rgba(23,61,50,0.15); border-top-color: var(--brand-primary, #173d32); border-radius: 50%; animation: spin 0.8s linear infinite;" aria-hidden="true"></div>
      </section>
    </main>
  `;
}

function renderLogin() {
  return `<main class="auth-screen"><section class="auth-card"><p class="eyebrow">Sasya Innovations</p><h1>Customer portal</h1><p>Sign in to view your robot and recent cleaning activity.</p><form><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><p class="form-error" data-error role="alert"></p><button class="button button-primary" type="submit">Sign in</button></form></section></main>`;
}
