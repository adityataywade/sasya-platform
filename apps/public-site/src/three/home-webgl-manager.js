import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createHeroTextures } from './procedural-textures.js';

/**
 * Single shared WebGLRenderer host for the Home page.
 * Renders 3D views (such as the Home Hero) using viewport/scissor clipping
 * inside ONE WebGL context to conserve GPU memory and avoid context loss on mobile.
 */
export function createHomeWebGLManager(canvasHost, { reducedMotion = false, onError = () => {} } = {}) {
  const isLowPowerDevice =
    (typeof navigator !== 'undefined' &&
      ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        navigator.connection?.saveData)) ||
    false;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isLowPowerDevice,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onError(err);
    return null;
  }

  const abortController = new AbortController();
  const { signal } = abortController;

  const getHostSize = () => {
    const rect = canvasHost.getBoundingClientRect();
    return {
      vw: Math.max(1, Math.round(rect.width || window.innerWidth)),
      vh: Math.max(1, Math.round(rect.height || window.innerHeight)),
    };
  };

  const getDpr = (vw) =>
    Math.min(window.devicePixelRatio || 1, vw < 860 || isLowPowerDevice ? 1.5 : 2);

  const initialHost = getHostSize();
  renderer.setPixelRatio(getDpr(initialHost.vw));
  renderer.setSize(initialHost.vw, initialHost.vh, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.autoClear = false;

  const enableShadows = !isLowPowerDevice;
  renderer.shadowMap.enabled = enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.className = 'home-webgl-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  canvasHost.appendChild(renderer.domElement);

  let pmremGenerator = null;
  let envRenderTarget = null;
  let envTexture = null;

  if (!isLowPowerDevice) {
    pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    envTexture = envRenderTarget.texture;
    roomEnv.dispose();
  }

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const textures = createHeroTextures(maxAniso);

  const views = new Map();
  let rafId = 0;
  let isDisposed = false;
  let lastNow = performance.now();

  const hasVisibleView = () => {
    for (const view of views.values()) {
      if (view.isVisible) return true;
    }
    return false;
  };

  const renderFrame = (now = performance.now()) => {
    if (isDisposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const elapsedSec = now * 0.001;

    const { vw, vh } = getHostSize();

    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();

    for (const view of views.values()) {
      const rect = view.element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.bottom <= 0 || rect.top >= vh) {
        continue;
      }

      view.onUpdate?.(dt, elapsedSec, rect);

      const left = Math.round(rect.left);
      const bottom = Math.round(vh - rect.bottom);
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);

      const scissorLeft = Math.max(0, left);
      const scissorBottom = Math.max(0, bottom);
      const scissorRight = Math.min(vw, left + width);
      const scissorTop = Math.min(vh, bottom + height);
      const scissorW = scissorRight - scissorLeft;
      const scissorH = scissorTop - scissorBottom;

      if (scissorW <= 0 || scissorH <= 0) continue;

      renderer.setViewport(left, bottom, width, height);
      renderer.setScissor(scissorLeft, scissorBottom, scissorW, scissorH);
      renderer.setScissorTest(true);
      renderer.setClearColor(view.clearColor ?? 0x101f30, 1);
      renderer.clear(true, true, false);
      renderer.render(view.scene, view.camera);
    }

    if (!reducedMotion && !document.hidden && hasVisibleView()) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (isDisposed || reducedMotion || rafId || document.hidden || !hasVisibleView()) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(renderFrame);
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const handleResize = () => {
    if (isDisposed) return;
    const { vw, vh } = getHostSize();
    renderer.setPixelRatio(getDpr(vw));
    renderer.setSize(vw, vh, false);
    for (const view of views.values()) {
      const rect = view.element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        view.onResize?.(rect);
      }
    }
    renderFrame();
  };

  window.addEventListener('resize', handleResize, { passive: true, signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stopLoop();
      else startLoop();
    },
    { signal }
  );

  renderer.domElement.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      stopLoop();
      onError(new Error('WebGL context lost'));
    },
    { signal }
  );

  return {
    sharedEnv: {
      envTexture,
      textures,
      enableShadows,
      isLowPowerDevice,
    },
    registerView(id, { element, scene, camera, clearColor, onUpdate, onResize, onDispose }) {
      const entry = {
        id,
        element,
        scene,
        camera,
        clearColor,
        onUpdate,
        onResize,
        onDispose,
        isVisible: false,
        observer: null,
      };

      const observer = new IntersectionObserver(
        (entries) => {
          entry.isVisible = Boolean(entries[0]?.isIntersecting);
          if (entry.isVisible) {
            renderFrame();
            startLoop();
          } else if (!hasVisibleView()) {
            stopLoop();
          }
        },
        { threshold: 0.01, rootMargin: '100px 0px' }
      );
      observer.observe(element);
      entry.observer = observer;
      views.set(id, entry);

      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        onResize?.(rect);
      }
      renderFrame();

      return () => {
        observer.disconnect();
        views.delete(id);
        onDispose?.();
        if (!hasVisibleView()) stopLoop();
      };
    },
    requestRender() {
      if (!rafId) {
        renderFrame();
      }
    },
    destroy() {
      if (isDisposed) return;
      isDisposed = true;
      stopLoop();
      abortController.abort();
      for (const view of views.values()) {
        view.observer?.disconnect();
        view.onDispose?.();
      }
      views.clear();
      textures.dispose();
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

