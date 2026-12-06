import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createHeroTextures } from './procedural-textures.js';
import {
  buildSolarRoboticsEnvironment,
  VIEWER_PART_TO_SUBSYSTEMS,
  updateSubsystemVisuals,
} from './scr-concept-model.js';
import { configureSceneLighting, dampValue } from './scene-helpers.js';

const DEFAULT_CAMERA = {
  pos: new THREE.Vector3(-3.1, 2.25, 5.4),
  target: new THREE.Vector3(0.0, 0.35, 0.0),
};

/**
 * Mounts the interactive Three.js SCR Alpha A1 Concept Inspector.
 * Supports rotate, button/optional-wheel zoom, camera reset, Explode/Assemble mode,
 * subsystem emissive focus, sweep motion toggle, reduced-motion static rendering,
 * and full resource disposal.
 */
export async function mountProductViewer3D(
  container,
  {
    modelUrl = '',
    reducedMotion = false,
    onReady = () => {},
    onError = () => {},
  } = {}
) {
  if (!container) return { destroy: () => {} };

  const isLowPower =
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
  let controls;
  let resizeObserver;
  let intersectionObserver;
  let rafId = 0;
  let isDisposed = false;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isLowPower,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    onError(err);
    return { destroy: () => {} };
  }

  const getSize = () => ({
    width: Math.max(container.clientWidth, 300),
    height: Math.max(container.clientHeight, 340),
  });

  let { width, height } = getSize();
  const isMobile = width < 760;

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile || isLowPower ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const enableShadows = !isLowPower;
  renderer.shadowMap.enabled = enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.className = 'product-viewer-canvas';
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D concept viewer for SCR Alpha A1');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
  camera.position.copy(DEFAULT_CAMERA.pos);

  let envTexture = null;
  if (!isLowPower) {
    pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    envTexture = envRenderTarget.texture;
    roomEnv.dispose();
  }

  configureSceneLighting(scene, {
    sharedEnv: { envTexture, enableShadows },
    bgColor: 0x0a1522,
    fogDensity: 0.042,
    isMobile,
    envIntensity: 0.46,
  });

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  textures = createHeroTextures(maxAniso);
  environment = buildSolarRoboticsEnvironment({
    pvTexture: textures.pvTexture,
    groundTexture: textures.groundTexture,
    enableShadows,
  });
  environment.robotRoot.position.x = 0.0;
  environment.dustMaterial.uniforms.uRobotX.value = 0.0;
  environment.dustMaterial.uniforms.uDirection.value = 1;
  scene.add(environment.root);

  // Precision 3D focus reticle linked to subsystem anchorLocal
  const ringGeo = new THREE.RingGeometry(0.14, 0.175, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xa7d88e,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const focusReticle = new THREE.Mesh(ringGeo, ringMat);
  focusReticle.visible = false;
  environment.robotRoot.add(focusReticle);

  if (modelUrl) {
    try {
      const { loadOptionalRobotGLB } = await import('./model-loader.js');
      const gltf = await loadOptionalRobotGLB(modelUrl);
      if (gltf?.scene && !isDisposed) {
        environment.robotRoot.visible = false;
        environment.root.add(gltf.scene);
      }
    } catch {
      // Retain concept visualization on optional GLB error
    }
  }

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 2.0;
  controls.maxDistance = 10.5;
  controls.minPolarAngle = THREE.MathUtils.degToRad(18);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(84);
  controls.target.copy(DEFAULT_CAMERA.target);
  controls.update();

  // Animation, Explode & Tween State
  let isVisible = true;
  let isSweeping = !reducedMotion;
  let activePartId = 'overview';
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let robotX = 0.0;
  let robotDirection = 1;
  let cameraTween = null;
  let lastNow = performance.now();

  const renderOnce = () => {
    if (isDisposed) return;
    controls.update();
    renderer.render(scene, camera);
  };

  const tweenCameraTo = (posArr, targetArr) => {
    const endPos = new THREE.Vector3(...posArr);
    const endTarget = new THREE.Vector3(...targetArr);
    if (reducedMotion) {
      camera.position.copy(endPos);
      controls.target.copy(endTarget);
      renderOnce();
      return;
    }
    cameraTween = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos,
      endTarget,
      progress: 0,
    };
  };

  const stepFrame = (now = performance.now()) => {
    if (isDisposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (cameraTween) {
      cameraTween.progress = Math.min(1, cameraTween.progress + dt * 2.1);
      const t = 1 - Math.pow(1 - cameraTween.progress, 3);
      camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, t);
      controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, t);
      if (cameraTween.progress >= 1) {
        cameraTween = null;
      }
    }

    const inspectLocked = activePartId !== 'overview' || explodeTarget > 0;

    if (isSweeping && !reducedMotion && !inspectLocked) {
      const speed = 0.36;
      const limit = environment.travelLimitX * 0.72;
      const prevX = robotX;
      robotX += robotDirection * speed * dt;
      if (robotX > limit) {
        robotX = limit;
        robotDirection = -1;
      } else if (robotX < -limit) {
        robotX = -limit;
        robotDirection = 1;
      }
      const delta = robotX - prevX;
      environment.robotRoot.position.x = robotX;
      environment.wheels.forEach((wheel) => {
        wheel.rotation.z -= delta / environment.wheelRadius;
      });
      environment.brushGroup.rotation.y += dt * 4.5 * robotDirection;
      environment.dustMaterial.uniforms.uRobotX.value = robotX;
      environment.dustMaterial.uniforms.uDirection.value = robotDirection;
    } else if (inspectLocked && !reducedMotion) {
      // Gently center carriage to x=0 so subsystem inspection & explode camera align accurately
      robotX = dampValue(robotX, 0, 5.0, dt);
      environment.robotRoot.position.x = robotX;
      environment.dustMaterial.uniforms.uRobotX.value = robotX;
      if (isSweeping) {
        environment.brushGroup.rotation.y += dt * 3.0;
      }
    }

    explodeCurrent = reducedMotion
      ? explodeTarget
      : dampValue(explodeCurrent, explodeTarget, 6.2, dt);

    const activeKeys = VIEWER_PART_TO_SUBSYSTEMS[activePartId] || [];
    updateSubsystemVisuals(environment.subsystems, {
      explodeAmount: explodeCurrent,
      activeKeys,
      pulse: reducedMotion ? 0 : Math.sin(now * 0.004) * 0.5 + 0.5,
    });

    if (focusReticle.visible && activeKeys.length > 0) {
      const entry = environment.subsystems[activeKeys[0]];
      if (entry) {
        focusReticle.position.set(
          entry.group.position.x + entry.anchorLocal.x,
          entry.group.position.y + entry.anchorLocal.y,
          entry.group.position.z + entry.anchorLocal.z + 0.08
        );
      }
      const pulse = 1 + Math.sin(now * 0.004) * 0.08;
      focusReticle.scale.set(pulse, pulse, 1);
    }

    controls.update();
    renderer.render(scene, camera);

    if (!reducedMotion && isVisible && !document.hidden) {
      rafId = requestAnimationFrame(stepFrame);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (isDisposed || reducedMotion || rafId) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(stepFrame);
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  controls.addEventListener(
    'start',
    () => {
      cameraTween = null;
    },
    { signal }
  );

  controls.addEventListener(
    'change',
    () => {
      if (reducedMotion || !rafId) {
        renderer.render(scene, camera);
      }
    },
    { signal }
  );

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stopLoop();
      else if (isVisible) startLoop();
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

  resizeObserver = new ResizeObserver(() => {
    if (isDisposed) return;
    const size = getSize();
    width = size.width;
    height = size.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 760 || isLowPower ? 1.5 : 2));
    renderer.setSize(width, height, false);
    renderOnce();
  });
  resizeObserver.observe(container);

  intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible) {
        if (reducedMotion) renderOnce();
        else startLoop();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(container);

  renderOnce();
  onReady();
  if (!reducedMotion) startLoop();

  return {
    focusPart(part) {
      if (!part) return;
      activePartId = part.id || 'overview';
      const activeKeys = VIEWER_PART_TO_SUBSYSTEMS[activePartId] || [];
      focusReticle.visible = activeKeys.length > 0;
      if (reducedMotion) {
        robotX = 0;
        environment.robotRoot.position.x = 0;
        updateSubsystemVisuals(environment.subsystems, {
          explodeAmount: explodeTarget,
          activeKeys,
          pulse: 0.5,
        });
      }
      tweenCameraTo(part.cameraPos, part.targetPos);
    },
    setExploded(exploded) {
      explodeTarget = exploded ? 1 : 0;
      if (reducedMotion) {
        explodeCurrent = explodeTarget;
        robotX = 0;
        environment.robotRoot.position.x = 0;
        updateSubsystemVisuals(environment.subsystems, {
          explodeAmount: explodeCurrent,
          activeKeys: VIEWER_PART_TO_SUBSYSTEMS[activePartId] || [],
          pulse: 0.5,
        });
        renderOnce();
      }
    },
    resetCamera() {
      activePartId = 'overview';
      focusReticle.visible = false;
      tweenCameraTo(
        [DEFAULT_CAMERA.pos.x + robotX, DEFAULT_CAMERA.pos.y, DEFAULT_CAMERA.pos.z],
        [DEFAULT_CAMERA.target.x + robotX, DEFAULT_CAMERA.target.y, DEFAULT_CAMERA.target.z]
      );
    },
    zoomBy(factor) {
      const offset = camera.position.clone().sub(controls.target);
      const nextLength = THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
      offset.setLength(nextLength);
      camera.position.copy(controls.target).add(offset);
      renderOnce();
    },
    setWheelZoom(enabled) {
      controls.enableZoom = Boolean(enabled);
    },
    setSweeping(active) {
      isSweeping = Boolean(active) && !reducedMotion;
    },
    destroy() {
      if (isDisposed) return;
      isDisposed = true;
      stopLoop();
      abortController.abort();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      controls.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      environment?.dispose();
      textures?.dispose();
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
