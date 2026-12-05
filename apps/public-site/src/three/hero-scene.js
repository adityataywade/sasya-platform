import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createHeroTextures } from './procedural-textures.js';
import { buildSolarRoboticsEnvironment } from './scr-concept-model.js';

/**
 * Mounts the responsive, lazy-loaded Three.js hero experience into `container`.
 * Guarantees clean resource disposal, adaptive rendering quality, reduced-motion
 * static rendering, and non-blocking scroll/navigation behavior.
 */
export async function mountHero3D(
  container,
  {
    modelUrl = '',
    reducedMotion = false,
    onReady = () => {},
    onError = () => {},
  } = {}
) {
  if (!container) return { destroy: () => {} };

  const isLowPowerDevice =
    (typeof navigator !== 'undefined' &&
      ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        navigator.connection?.saveData)) ||
    false;

  const abortController = new AbortController();
  const { signal } = abortController;

  let renderer;
  let pmremGenerator;
  let envRenderTarget;
  let textures;
  let environment;
  let resizeObserver;
  let intersectionObserver;
  let rafId = 0;
  let isDisposed = false;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isLowPowerDevice,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onError(err);
    return { destroy: () => {} };
  }

  const getViewportProfile = () => {
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 420);
    const isMobile = width < 860;
    return { width, height, isMobile };
  };

  let { width, height, isMobile } = getViewportProfile();

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile || isLowPowerDevice ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const enableShadows = !isLowPowerDevice;
  renderer.shadowMap.enabled = enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.className = 'hero-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101f30);
  scene.fog = new THREE.FogExp2(0x101f30, 0.044);

  const camera = new THREE.PerspectiveCamera(isMobile ? 44 : 36, width / height, 0.1, 60);

  // Subtle metallic & PV glass reflections without external HDRI downloads
  if (!isLowPowerDevice) {
    pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.42;
    roomEnv.dispose();
  }

  // Lighting Setup: Solar Key + Cool Skylight + Sasya Green Rim
  const hemiLight = new THREE.HemisphereLight(0x88b4d8, 0x101f30, 0.72);
  scene.add(hemiLight);

  const sunKeyLight = new THREE.DirectionalLight(0xfff2dc, 2.35);
  sunKeyLight.position.set(5.8, 7.2, 6.0);
  if (enableShadows) {
    sunKeyLight.castShadow = true;
    const shadowSize = isMobile ? 512 : 1024;
    sunKeyLight.shadow.mapSize.set(shadowSize, shadowSize);
    sunKeyLight.shadow.camera.near = 1;
    sunKeyLight.shadow.camera.far = 22;
    sunKeyLight.shadow.camera.left = -6;
    sunKeyLight.shadow.camera.right = 6;
    sunKeyLight.shadow.camera.top = 4.5;
    sunKeyLight.shadow.camera.bottom = -4.5;
    sunKeyLight.shadow.bias = -0.0005;
  }
  scene.add(sunKeyLight);

  const rimLight = new THREE.DirectionalLight(0xa7d88e, 0.85);
  rimLight.position.set(-5.5, 3.0, -4.5);
  scene.add(rimLight);

  // Procedural Textures & Concept Model (or future CAD GLB)
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  textures = createHeroTextures(maxAniso);
  environment = buildSolarRoboticsEnvironment({
    pvTexture: textures.pvTexture,
    groundTexture: textures.groundTexture,
    enableShadows,
  });
  scene.add(environment.root);

  if (modelUrl) {
    try {
      const { loadOptionalRobotGLB } = await import('./model-loader.js');
      const gltf = await loadOptionalRobotGLB(modelUrl);
      if (gltf?.scene && !isDisposed) {
        environment.robotRoot.visible = false;
        environment.root.add(gltf.scene);
      }
    } catch {
      // Keep concept model active on optional GLB failure
    }
  }

  // Camera & Animation State (no unnecessary cursor-following)
  const baseLookAt = new THREE.Vector3();
  const baseCamPos = new THREE.Vector3();
  const currentLookAt = new THREE.Vector3();
  let scrollProgress = 0;
  let isVisible = true;
  let entranceAlpha = reducedMotion ? 1 : 0;
  let robotDirection = 1;
  let robotX = -0.35;
  let lastTimestamp = performance.now();

  const updateFramingTargets = () => {
    if (isMobile) {
      // Look slightly above the array so the robot frames cleanly below mobile hero copy
      baseCamPos.set(0.35, 2.35, 8.6);
      baseLookAt.set(0.0, 1.05, 0.0);
    } else {
      // Three-quarter view from left-front; robot stays framed on the right side
      baseCamPos.set(-2.35, 2.15, 6.45);
      baseLookAt.set(-1.15, 0.28, 0.0);
    }
  };
  updateFramingTargets();
  currentLookAt.copy(baseLookAt);

  const applyCameraAndMotion = (dt, elapsedSec) => {
    // 1. Entrance easing (cubic ease-out)
    if (entranceAlpha < 1) {
      entranceAlpha = Math.min(1, entranceAlpha + dt / 1.45);
    }
    const ease = 1 - Math.pow(1 - entranceAlpha, 3);

    // 2. Smooth robot traversal along PV rail (stopped when reducedMotion is active)
    const minX = isMobile ? -2.2 : -0.6;
    const maxX = environment.travelLimitX;
    if (!reducedMotion) {
      const speed = 0.32; // calm, controlled engineering motion
      const prevX = robotX;
      robotX += robotDirection * speed * dt;
      if (robotX > maxX) {
        robotX = maxX;
        robotDirection = -1;
      } else if (robotX < minX) {
        robotX = minX;
        robotDirection = 1;
      }
      const deltaX = robotX - prevX;
      environment.robotRoot.position.x = robotX;

      const wheelAngleDelta = deltaX / environment.wheelRadius;
      environment.wheels.forEach((wheel) => {
        wheel.rotation.z -= wheelAngleDelta;
      });
      environment.brushGroup.rotation.y += dt * 4.2 * robotDirection;
      environment.dustMaterial.uniforms.uRobotX.value = robotX;
      environment.softGreenLedMat.emissiveIntensity = 0.72 + Math.sin(elapsedSec * 2.0) * 0.16;

      // Subtle solar-key lighting warmth shift
      sunKeyLight.intensity = 2.28 + Math.sin(elapsedSec * 0.35) * 0.14;
    } else {
      environment.robotRoot.position.x = isMobile ? 0.0 : 0.75;
      environment.dustMaterial.uniforms.uRobotX.value = environment.robotRoot.position.x;
    }

    // 3. Controlled entrance + passive scroll-based camera dolly/orbit
    const startOffsetX = isMobile ? 0 : -1.45;
    const startOffsetY = 1.15;
    const startOffsetZ = 2.4;

    const scrollOrbitX = scrollProgress * (isMobile ? 0.55 : 1.25);
    const scrollElevY = scrollProgress * 0.7;
    const scrollZoomZ = scrollProgress * -0.85;

    camera.position.set(
      baseCamPos.x + (1 - ease) * startOffsetX + scrollOrbitX,
      baseCamPos.y + (1 - ease) * startOffsetY + scrollElevY,
      baseCamPos.z + (1 - ease) * startOffsetZ + scrollZoomZ
    );

    const subtleFollowX = robotX * (isMobile ? 0.1 : 0.12);
    currentLookAt.set(
      baseLookAt.x + subtleFollowX + scrollProgress * 0.35,
      baseLookAt.y - scrollProgress * 0.12,
      baseLookAt.z
    );
    camera.lookAt(currentLookAt);
  };

  const renderFrame = (now = performance.now()) => {
    if (isDisposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    applyCameraAndMotion(dt, now * 0.001);
    renderer.render(scene, camera);

    if (!reducedMotion && isVisible && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (isDisposed || reducedMotion || rafId) return;
    lastTimestamp = performance.now();
    rafId = requestAnimationFrame(renderFrame);
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  // Passive scroll progress (zero scroll blocking)
  const updateScroll = () => {
    const rect = container.getBoundingClientRect();
    const total = Math.max(rect.height, 1);
    const scrolled = Math.max(0, -rect.top);
    scrollProgress = Math.min(1, scrolled / total);
    if (reducedMotion) renderFrame();
  };

  window.addEventListener('scroll', updateScroll, { passive: true, signal });

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible) {
        startLoop();
      }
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

  // Responsive resizing
  resizeObserver = new ResizeObserver(() => {
    if (isDisposed) return;
    const profile = getViewportProfile();
    width = profile.width;
    height = profile.height;
    isMobile = profile.isMobile;
    updateFramingTargets();
    camera.fov = isMobile ? 44 : 36;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile || isLowPowerDevice ? 1.5 : 2));
    renderer.setSize(width, height, false);
    if (reducedMotion) renderFrame();
  });
  resizeObserver.observe(container);

  // Pause rendering when hero scrolls out of viewport
  intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible) {
        if (reducedMotion) {
          renderFrame();
        } else {
          startLoop();
        }
      } else {
        stopLoop();
      }
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(container);

  // Initial synchronous frame + signal ready
  renderFrame();
  onReady();
  if (!reducedMotion) {
    startLoop();
  }

  return {
    destroy() {
      if (isDisposed) return;
      isDisposed = true;
      stopLoop();
      abortController.abort();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      environment?.dispose();
      textures?.dispose();
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
