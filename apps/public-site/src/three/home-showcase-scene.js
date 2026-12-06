import * as THREE from 'three';
import {
  buildSolarRoboticsEnvironment,
  VIEWER_PART_TO_SUBSYSTEMS,
  updateSubsystemVisuals,
} from './scr-concept-model.js';
import { configureSceneLighting, dampValue, dampVector3 } from './scene-helpers.js';

/**
 * Interactive Home SCR Alpha A1 3D Showcase view registered inside home-webgl-manager.js.
 * Shares the single WebGL context, supports subsystem camera focus, Explode/Assemble mode,
 * and gentle pointer drag orbit without hijacking page scroll.
 */
export function createHomeShowcaseSceneSetup(
  container,
  { sharedEnv, reducedMotion = false } = {}
) {
  const scene = new THREE.Scene();

  const initialWidth = Math.max(container.clientWidth, 320);
  const initialHeight = Math.max(container.clientHeight, 320);
  let isMobile = initialWidth < 760;

  configureSceneLighting(scene, {
    sharedEnv,
    bgColor: 0x0a1522,
    fogDensity: 0.044,
    isMobile,
    envIntensity: 0.48,
  });

  const camera = new THREE.PerspectiveCamera(
    isMobile ? 42 : 36,
    initialWidth / initialHeight,
    0.1,
    60
  );

  const environment = buildSolarRoboticsEnvironment({
    pvTexture: sharedEnv.textures.pvTexture,
    groundTexture: sharedEnv.textures.groundTexture,
    enableShadows: sharedEnv.enableShadows,
  });
  environment.robotRoot.position.x = 0.0;
  environment.dustMaterial.uniforms.uRobotX.value = 0.0;
  environment.dustMaterial.uniforms.uDirection.value = 1;
  scene.add(environment.root);

  const targetCamPos = [-2.85, 2.05, 4.95];
  const targetLookAt = [0.0, 0.35, 0.0];
  const currentCamPos = new THREE.Vector3(...targetCamPos);
  const currentLookAt = new THREE.Vector3(...targetLookAt);

  let explodeTarget = 0;
  let explodeCurrent = 0;
  let activePartId = 'overview';
  let yawOffset = 0;
  let pitchOffset = 0;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  const abortController = new AbortController();
  const { signal } = abortController;

  container.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      container.setPointerCapture?.(e.pointerId);
      container.classList.add('is-dragging');
    },
    { signal }
  );

  container.addEventListener(
    'pointermove',
    (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      yawOffset = THREE.MathUtils.clamp(yawOffset - dx * 0.0055, -0.75, 0.75);
      pitchOffset = THREE.MathUtils.clamp(pitchOffset + dy * 0.004, -0.3, 0.45);
    },
    { signal }
  );

  const endDrag = () => {
    isDragging = false;
    container.classList.remove('is-dragging');
  };
  container.addEventListener('pointerup', endDrag, { signal });
  container.addEventListener('pointercancel', endDrag, { signal });

  camera.position.copy(currentCamPos);
  camera.lookAt(currentLookAt);

  return {
    element: container,
    scene,
    camera,
    clearColor: 0x0a1522,
    setPartFocus(part) {
      if (!part) return;
      activePartId = part.id || 'overview';
      targetCamPos[0] = part.cameraPos[0];
      targetCamPos[1] = part.cameraPos[1];
      targetCamPos[2] = part.cameraPos[2];
      targetLookAt[0] = part.targetPos[0];
      targetLookAt[1] = part.targetPos[1];
      targetLookAt[2] = part.targetPos[2];
      yawOffset = 0;
      pitchOffset = 0;
    },
    setExploded(exploded) {
      explodeTarget = exploded ? 1 : 0;
    },
    resetView() {
      activePartId = 'overview';
      explodeTarget = 0;
      targetCamPos[0] = -2.85;
      targetCamPos[1] = 2.05;
      targetCamPos[2] = 4.95;
      targetLookAt[0] = 0.0;
      targetLookAt[1] = 0.35;
      targetLookAt[2] = 0.0;
      yawOffset = 0;
      pitchOffset = 0;
    },
    onResize(rect) {
      isMobile = rect.width < 760;
      camera.fov = isMobile ? 42 : 36;
      camera.aspect = rect.width / Math.max(rect.height, 1);
      camera.updateProjectionMatrix();
    },
    onUpdate(dt, elapsedSec) {
      const activeKeys = VIEWER_PART_TO_SUBSYSTEMS[activePartId] || [];
      if (reducedMotion) {
        explodeCurrent = explodeTarget;
        currentCamPos.set(...targetCamPos);
        currentLookAt.set(...targetLookAt);
      } else {
        explodeCurrent = dampValue(explodeCurrent, explodeTarget, 6.5, dt);
        dampVector3(currentCamPos, targetCamPos, 5.8, dt);
        dampVector3(currentLookAt, targetLookAt, 5.8, dt);
        environment.brushGroup.rotation.y += dt * 3.4;
        environment.softGreenLedMat.emissiveIntensity = 0.72 + Math.sin(elapsedSec * 2.2) * 0.16;
      }

      updateSubsystemVisuals(environment.subsystems, {
        explodeAmount: explodeCurrent,
        activeKeys,
        pulse: reducedMotion ? 0 : Math.sin(elapsedSec * 3.2) * 0.5 + 0.5,
      });

      const rel = currentCamPos.clone().sub(currentLookAt);
      const spherical = new THREE.Spherical().setFromVector3(rel);
      spherical.theta += yawOffset;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi - pitchOffset, 0.35, 1.42);
      const finalCam = currentLookAt.clone().add(new THREE.Vector3().setFromSpherical(spherical));

      camera.position.copy(finalCam);
      camera.lookAt(currentLookAt);
    },
    onDispose() {
      abortController.abort();
      environment.dispose();
    },
  };
}
