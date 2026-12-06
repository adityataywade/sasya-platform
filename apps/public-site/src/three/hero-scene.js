import * as THREE from 'three';
import { buildSolarRoboticsEnvironment } from './scr-concept-model.js';
import { configureSceneLighting } from './scene-helpers.js';

/**
 * Creates the Hero 3D Scene & Camera rig for registration inside home-webgl-manager.js.
 * Preserves adaptive framing, smooth entrance easing, directional dust wipe, and passive scroll dolly.
 */
export function createHeroSceneSetup(
  container,
  { sharedEnv, reducedMotion = false } = {}
) {
  const scene = new THREE.Scene();

  const initialWidth = Math.max(container.clientWidth, 320);
  const initialHeight = Math.max(container.clientHeight, 420);
  let isMobile = initialWidth < 860;

  const { keyLight: sunKeyLight } = configureSceneLighting(scene, {
    sharedEnv,
    bgColor: 0x101f30,
    fogDensity: 0.042,
    isMobile,
    envIntensity: 0.44,
  });

  const camera = new THREE.PerspectiveCamera(
    isMobile ? 44 : 35,
    initialWidth / initialHeight,
    0.1,
    60
  );

  const environment = buildSolarRoboticsEnvironment({
    pvTexture: sharedEnv.textures.pvTexture,
    groundTexture: sharedEnv.textures.groundTexture,
    enableShadows: sharedEnv.enableShadows,
  });
  scene.add(environment.root);

  const baseLookAt = new THREE.Vector3();
  const baseCamPos = new THREE.Vector3();
  const currentLookAt = new THREE.Vector3();
  let entranceAlpha = reducedMotion ? 1 : 0;
  let robotDirection = 1;
  let robotX = -0.35;

  const updateFramingTargets = () => {
    if (isMobile) {
      baseCamPos.set(0.3, 2.25, 8.2);
      baseLookAt.set(0.0, 0.95, 0.0);
    } else {
      baseCamPos.set(-2.4, 2.1, 6.25);
      baseLookAt.set(-1.12, 0.28, 0.0);
    }
  };
  updateFramingTargets();
  currentLookAt.copy(baseLookAt);

  return {
    element: container,
    scene,
    camera,
    clearColor: 0x101f30,
    onResize(rect) {
      isMobile = rect.width < 860;
      updateFramingTargets();
      camera.fov = isMobile ? 44 : 35;
      camera.aspect = rect.width / Math.max(rect.height, 1);
      camera.updateProjectionMatrix();
    },
    onUpdate(dt, elapsedSec, rect) {
      if (entranceAlpha < 1) {
        entranceAlpha = Math.min(1, entranceAlpha + dt / 1.45);
      }
      const ease = 1 - Math.pow(1 - entranceAlpha, 3);

      const minX = isMobile ? -2.2 : -0.6;
      const maxX = environment.travelLimitX;
      if (!reducedMotion) {
        const speed = 0.34;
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
        environment.brushGroup.rotation.y += dt * 4.5 * robotDirection;
        environment.dustMaterial.uniforms.uRobotX.value = robotX;
        environment.dustMaterial.uniforms.uDirection.value = robotDirection;
        environment.softGreenLedMat.emissiveIntensity = 0.72 + Math.sin(elapsedSec * 2.0) * 0.16;
        sunKeyLight.intensity = 2.28 + Math.sin(elapsedSec * 0.35) * 0.14;
      } else {
        environment.robotRoot.position.x = isMobile ? 0.0 : 0.75;
        environment.dustMaterial.uniforms.uRobotX.value = environment.robotRoot.position.x;
        environment.dustMaterial.uniforms.uDirection.value = 1;
      }

      const total = Math.max(rect.height, 1);
      const scrollProgress = Math.min(1, Math.max(0, -rect.top) / total);

      const startOffsetX = isMobile ? 0 : -1.4;
      const startOffsetY = 1.1;
      const startOffsetZ = 2.25;

      const scrollOrbitX = scrollProgress * (isMobile ? 0.55 : 1.35);
      const scrollElevY = scrollProgress * 0.65;
      const scrollZoomZ = scrollProgress * -0.8;

      camera.position.set(
        baseCamPos.x + (1 - ease) * startOffsetX + scrollOrbitX,
        baseCamPos.y + (1 - ease) * startOffsetY + scrollElevY,
        baseCamPos.z + (1 - ease) * startOffsetZ + scrollZoomZ
      );

      const subtleFollowX = robotX * (isMobile ? 0.1 : 0.12);
      currentLookAt.set(
        baseLookAt.x + subtleFollowX + scrollProgress * 0.32,
        baseLookAt.y - scrollProgress * 0.12,
        baseLookAt.z
      );
      camera.lookAt(currentLookAt);
    },
    onDispose() {
      environment.dispose();
    },
  };
}
