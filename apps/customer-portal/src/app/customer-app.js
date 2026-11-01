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
import { renderSimulationPage, bindSimulationPage } from '../pages/simulation-page.js';
import { renderNotFound } from '../pages/not-found-page.js';

export async function startCustomerApp(root) {
  let state = {
    user: null,
    profile: null,
    robots: [],
    telemetryByRobot: {},
    events: [],
    loading: false,
    error: null,
  };

  // Only telemetry listeners are recycled on data refresh
  const telemetryCleanups = [];
  const disposeTelemetry = () => telemetryCleanups.splice(0).forEach((cleanup) => {
    try {
      cleanup();
    } catch {
      // Ignore cleanup error
    }
  });

  const render = (route = getRoute()) => {
    if (state.error) {
      root.innerHTML = `<main class="auth-screen"><section class="auth-card"><p class="eyebrow">Customer portal</p><h1>We could not load your account</h1><p>${state.error}</p><button class="button button-primary" id="retry">Try again</button></section></main>`;
      root.querySelector('#retry')?.addEventListener('click', () => startCustomerApp(root));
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
          await load(true);
        } catch (error) {
          root.querySelector('[data-error]').textContent = error.message;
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
        content = renderSimulationPage({ user: state.user });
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
    bindSimulationPage(root, () => render());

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
  };

  const load = async (showLoadingSkeleton = true) => {
    disposeTelemetry();
    if (showLoadingSkeleton) {
      state.loading = true;
      render();
    }
    state = { ...state, error: null, user: await getCurrentUser() };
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
    const user =
      auth.currentUser ||
      (await new Promise((resolve) => {
        import('firebase/auth').then(({ onAuthStateChanged }) => {
          const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();
            resolve(user);
          });
        });
      }));
    if (!user) return null;
    const database = await getDatabase();
    const { get, ref } = await import('firebase/database');
    const roleSnapshot = await get(ref(database, `userRoles/${user.uid}`));
    if (roleSnapshot.val() !== 'customer') {
      await signOutFirebase();
      return null;
    }
    return user;
  };

  if (!isFirebaseConfigured()) {
    state.error = 'Firebase Authentication is not configured. Configure the customer portal environment before running it.';
    render();
    return;
  }

  const auth = await getAuth();
  const { onAuthStateChanged } = await import('firebase/auth');
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      disposeTelemetry();
      state.user = null;
      state.profile = null;
      render();
    }
  });

  // Global permanent route listener for browser back/forward and hash changes
  subscribeToRoute((route) => {
    resetControllerState();
    resetProfilePageState();
    if (state.user) {
      render(route);
    }
  });

  await load(true);
}

function renderLogin() {
  return `<main class="auth-screen"><section class="auth-card"><p class="eyebrow">Sasya Innovations</p><h1>Customer portal</h1><p>Sign in to view your assigned robot and verified telemetry.</p><form><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><p class="form-error" data-error role="alert"></p><button class="button button-primary" type="submit">Sign in</button></form></section></main>`;
}
