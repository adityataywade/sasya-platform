import * as THREE from 'three';

/**
 * Configures shared industrial robotics lighting, fog, and PMREM reflections
 * across Home Hero, Home Showcase, and Product Inspector scenes.
 */
export function configureSceneLighting(
  scene,
  {
    sharedEnv = {},
    bgColor = 0x101f30,
    fogDensity = 0.042,
    isMobile = false,
    envIntensity = 0.45,
  } = {}
) {
  scene.background = new THREE.Color(bgColor);
  scene.fog = new THREE.FogExp2(bgColor, fogDensity);

  if (sharedEnv?.envTexture) {
    scene.environment = sharedEnv.envTexture;
    scene.environmentIntensity = envIntensity;
  }

  const hemiLight = new THREE.HemisphereLight(0x95bee0, 0x101f30, 0.78);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff3de, 2.35);
  keyLight.position.set(5.6, 7.2, 5.8);
  if (sharedEnv?.enableShadows) {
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

  const rimLight = new THREE.DirectionalLight(0xa7d88e, 0.92);
  rimLight.position.set(-5.4, 3.1, -4.4);
  scene.add(rimLight);

  return { hemiLight, keyLight, rimLight };
}

/**
 * Frame-rate-independent exponential scalar damping.
 */
export function dampValue(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/**
 * Frame-rate-independent exponential Vector3 damping toward [x, y, z].
 */
export function dampVector3(vec, targetArr, lambda, dt) {
  const alpha = 1 - Math.exp(-lambda * dt);
  vec.x = THREE.MathUtils.lerp(vec.x, targetArr[0], alpha);
  vec.y = THREE.MathUtils.lerp(vec.y, targetArr[1], alpha);
  vec.z = THREE.MathUtils.lerp(vec.z, targetArr[2], alpha);
}
