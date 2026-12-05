import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createHeroTextures } from './procedural-textures.js';
import { buildSolarRoboticsEnvironment } from './scr-concept-model.js';

const DEFAULT_CAMERA = {
  pos: new THREE.Vector3(-3.1, 2.25, 5.4),
  target: new THREE.Vector3(0.0, 0.35, 0.0),
};

const PART_LOCAL_ANCHORS = {
  chassis: new THREE.Vector3(0.0, 0.25, 0.16),
  brush: new THREE.Vector3(-0.04, 0.0, 0.06),
  drive: new THREE.Vector3(0.0, 1.31, 0.08),
  electronics: new THREE.Vector3(0.0, 0.28, 0.31),
  power: new THREE.Vector3(0.0, -0.45, 0.28),
};

/**
 * Mounts the interactive Three.js SCR Alpha A1 Concept Inspector.
 * Supports rotate, button/optional-wheel zoom, camera reset, subsystem focus highlights,
 * sweep motion toggle, reduced-motion static rendering, and full resource disposal.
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
  scene.background = new THREE.Color(0x0d1a29);
  scene.fog = new THREE.FogExp2(0x0d1a29, 0.042);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
  camera.position.copy(DEFAULT_CAMERA.pos);

  if (!isLowPower) {
    pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.45;
    roomEnv.dispose();
  }

  const hemiLight = new THREE.HemisphereLight(0x95bee0, 0x101f30, 0.78);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.35);
  keyLight.position.set(5.4, 7.0, 5.6);
  if (enableShadows) {
    keyLight.castShadow = true;
    const shadowSize = isMobile ? 512 : 1024;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa7d88e, 0.9);
  rimLight.position.set(-5.2, 3.2, -4.2);
  scene.add(rimLight);

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  textures = createHeroTextures(maxAniso);
  environment = buildSolarRoboticsEnvironment({
    pvTexture: textures.pvTexture,
    groundTexture: textures.groundTexture,
    enableShadows,
  });
  environment.robotRoot.position.x = 0.0;
  environment.dustMaterial.uniforms.uRobotX.value = 0.0;
  scene.add(environment.root);

  // Subtle 3D focus ring attached inside robotRoot for component highlight
  const ringGeo = new THREE.RingGeometry(0.16, 0.205, 32);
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
  // Keep wheel zoom off by default so page scroll is never hijacked
  controls.enableZoom = false;
  controls.minDistance = 2.1;
  controls.maxDistance = 10.5;
  controls.minPolarAngle = THREE.MathUtils.degToRad(18);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(84);
  controls.target.copy(DEFAULT_CAMERA.target);
  controls.update();

  // Animation & Tween State
  let isVisible = true;
  let isSweeping = !reducedMotion;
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
      cameraTween.progress = Math.min(1, cameraTween.progress + dt * 1.9);
      const t = 1 - Math.pow(1 - cameraTween.progress, 3);
      camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, t);
      controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, t);
      if (cameraTween.progress >= 1) {
        cameraTween = null;
      }
    }

    if (isSweeping && !reducedMotion) {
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
    }

    if (focusReticle.visible) {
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
      const anchor = PART_LOCAL_ANCHORS[part.id];
      if (anchor) {
        focusReticle.position.copy(anchor);
        focusReticle.visible = true;
      } else {
        focusReticle.visible = false;
      }
      // Adjust target X by current robotX so camera centers on the robot cleanly
      const offsetTarget = [part.targetPos[0] + robotX, part.targetPos[1], part.targetPos[2]];
      const offsetCam = [part.cameraPos[0] + robotX, part.cameraPos[1], part.cameraPos[2]];
      tweenCameraTo(offsetCam, offsetTarget);
    },
    resetCamera() {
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

