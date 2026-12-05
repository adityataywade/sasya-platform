import * as THREE from 'three';

/**
 * Builds the 3D solar-panel installation and SCR Alpha A1 Concept Model.
 * Note: Because no CAD/GLB asset exists yet, this builds a clearly identified
 * concept assembly reflecting documented hardware architecture (6063 aluminum gantry,
 * edge polyurethane rollers, helical dry-sweep brush, auxiliary PV top deck).
 */
export function buildSolarRoboticsEnvironment({ pvTexture, groundTexture, enableShadows = true }) {
  const root = new THREE.Group();
  const arrayTiltRad = THREE.MathUtils.degToRad(22);

  // ── Shared PBR Materials ────────────────────────────────────────────────────
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x62758a,
    metalness: 0.78,
    roughness: 0.36,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e3247,
    metalness: 0.65,
    roughness: 0.45,
  });

  const aluminumFrameMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd6,
    metalness: 0.82,
    roughness: 0.28,
  });

  const navyChassisMat = new THREE.MeshStandardMaterial({
    color: 0x101f30,
    metalness: 0.45,
    roughness: 0.42,
  });

  const greenAccentMat = new THREE.MeshStandardMaterial({
    color: 0x4ca83d,
    metalness: 0.25,
    roughness: 0.42,
  });

  const rollerRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1f2e3d,
    metalness: 0.12,
    roughness: 0.78,
  });

  const softGreenLedMat = new THREE.MeshStandardMaterial({
    color: 0xa7d88e,
    emissive: 0x4ca83d,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const pvGlassMat = new THREE.MeshStandardMaterial({
    map: pvTexture,
    metalness: 0.22,
    roughness: 0.14,
  });

  // ── Industrial Ground Deck ──────────────────────────────────────────────────
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTexture,
    roughness: 0.88,
    metalness: 0.12,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.25;
  ground.receiveShadow = enableShadows;
  root.add(ground);

  // ── Tilted Solar Panel Array Rig ────────────────────────────────────────────
  const arrayWidth = 8.4; // 6 modules wide
  const arrayHeight = 2.55;
  const panelCount = 6;
  const panelWidth = arrayWidth / panelCount - 0.04;

  // Support stanchions anchored to ground
  const postPositions = [-3.4, -1.15, 1.15, 3.4];
  const postGeo = new THREE.BoxGeometry(0.11, 1.65, 0.11);
  const footGeo = new THREE.BoxGeometry(0.28, 0.06, 0.28);
  postPositions.forEach((px) => {
    const post = new THREE.Mesh(postGeo, steelMat);
    post.position.set(px, -0.45, -0.15);
    post.castShadow = enableShadows;
    post.receiveShadow = enableShadows;
    root.add(post);

    const foot = new THREE.Mesh(footGeo, darkSteelMat);
    foot.position.set(px, -1.22, -0.15);
    foot.receiveShadow = enableShadows;
    root.add(foot);
  });

  // Horizontal torque tube
  const torqueTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, arrayWidth + 0.3, 16),
    steelMat
  );
  torqueTube.rotation.z = Math.PI / 2;
  torqueTube.position.set(0, 0.34, -0.15);
  torqueTube.castShadow = enableShadows;
  root.add(torqueTube);

  // Tilted PV Assembly Group
  const tiltedArrayGroup = new THREE.Group();
  tiltedArrayGroup.position.set(0, 0.42, 0);
  tiltedArrayGroup.rotation.x = arrayTiltRad;
  root.add(tiltedArrayGroup);

  // Structural rails behind panels
  const railGeo = new THREE.BoxGeometry(arrayWidth + 0.16, 0.06, 0.08);
  [-0.78, 0.78].forEach((ry) => {
    const rail = new THREE.Mesh(railGeo, steelMat);
    rail.position.set(0, ry, -0.06);
    rail.castShadow = enableShadows;
    tiltedArrayGroup.add(rail);
  });

  // Top & Bottom perimeter guide rails for the robot's edge rollers
  const guideRailGeo = new THREE.BoxGeometry(arrayWidth + 0.2, 0.05, 0.065);
  const topGuide = new THREE.Mesh(guideRailGeo, aluminumFrameMat);
  topGuide.position.set(0, arrayHeight / 2 + 0.025, 0.015);
  tiltedArrayGroup.add(topGuide);

  const bottomGuide = new THREE.Mesh(guideRailGeo, aluminumFrameMat);
  bottomGuide.position.set(0, -arrayHeight / 2 - 0.025, 0.015);
  tiltedArrayGroup.add(bottomGuide);

  // Instanced PV module glass & frames (low draw calls)
  const cellPlaneGeo = new THREE.BoxGeometry(panelWidth - 0.05, arrayHeight - 0.06, 0.028);
  const frameBackingGeo = new THREE.BoxGeometry(panelWidth, arrayHeight, 0.024);

  const cellsInstanced = new THREE.InstancedMesh(cellPlaneGeo, pvGlassMat, panelCount);
  const framesInstanced = new THREE.InstancedMesh(frameBackingGeo, aluminumFrameMat, panelCount);
  cellsInstanced.receiveShadow = enableShadows;
  framesInstanced.castShadow = enableShadows;
  framesInstanced.receiveShadow = enableShadows;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < panelCount; i += 1) {
    const xPos = -arrayWidth / 2 + (i + 0.5) * (arrayWidth / panelCount);
    dummy.position.set(xPos, 0, 0.008);
    dummy.updateMatrix();
    cellsInstanced.setMatrixAt(i, dummy.matrix);

    dummy.position.set(xPos, 0, -0.004);
    dummy.updateMatrix();
    framesInstanced.setMatrixAt(i, dummy.matrix);
  }
  tiltedArrayGroup.add(framesInstanced, cellsInstanced);

  // Subtle mineral dust layer that clears behind the robot's cleaning pass (1 draw call)
  const dustMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uRobotX: { value: -1.1 },
      uArrayWidth: { value: arrayWidth },
      uCleanTrailStart: { value: -arrayWidth / 2 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying float vWorldLocalX;
      void main() {
        vUv = uv;
        vWorldLocalX = position.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uRobotX;
      uniform float uArrayWidth;
      varying vec2 vUv;
      varying float vWorldLocalX;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        float edgeFade = smoothstep(uRobotX - 0.18, uRobotX + 0.25, vWorldLocalX);
        float grain = hash(floor(vUv * vec2(180.0, 64.0)));
        float dustBand = 0.22 + 0.16 * sin(vUv.y * 12.0 + vUv.x * 5.0) + grain * 0.12;
        float alpha = edgeFade * dustBand * 0.42;
        gl_FragColor = vec4(0.76, 0.67, 0.51, alpha);
      }
    `,
  });
  const dustOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(arrayWidth - 0.1, arrayHeight - 0.08),
    dustMaterial
  );
  dustOverlay.position.set(0, 0, 0.025);
  tiltedArrayGroup.add(dustOverlay);

  // ── SCR Alpha A1 Concept Robot (Primary Visual Subject) ─────────────────────
  const robotRoot = new THREE.Group();
  robotRoot.name = 'SCR_Alpha_A1_Concept';
  // Ride on top of the tilted PV plane
  robotRoot.position.set(-1.1, 0, 0.04);
  tiltedArrayGroup.add(robotRoot);

  // Twin vertical 6063 extruded aluminum gantry beams spanning module height
  const beamSpan = arrayHeight + 0.22;
  const beamGeo = new THREE.BoxGeometry(0.085, beamSpan, 0.075);
  [-0.22, 0.22].forEach((bx) => {
    const beam = new THREE.Mesh(beamGeo, aluminumFrameMat);
    beam.position.set(bx, 0, 0.14);
    beam.castShadow = enableShadows;
    beam.receiveShadow = enableShadows;
    robotRoot.add(beam);
  });

  // Cross-braces & Sasya Green structural accent ribs
  const braceGeo = new THREE.BoxGeometry(0.52, 0.075, 0.06);
  [-0.95, 0, 0.95].forEach((by) => {
    const brace = new THREE.Mesh(braceGeo, navyChassisMat);
    brace.position.set(0, by, 0.15);
    brace.castShadow = enableShadows;
    robotRoot.add(brace);
  });

  const accentBarGeo = new THREE.BoxGeometry(0.024, beamSpan - 0.16, 0.02);
  const accentStrip = new THREE.Mesh(accentBarGeo, greenAccentMat);
  accentStrip.position.set(0.268, 0, 0.14);
  robotRoot.add(accentStrip);

  // Central Electronics & Telemetry Enclosure (Deep Navy housing + Soft Green status bar)
  const enclosure = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.15), navyChassisMat);
  enclosure.position.set(0, 0.28, 0.22);
  enclosure.castShadow = enableShadows;
  enclosure.receiveShadow = enableShadows;
  robotRoot.add(enclosure);

  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.02), softGreenLedMat);
  statusLed.position.set(0, 0.48, 0.295);
  robotRoot.add(statusLed);

  // Onboard Auxiliary PV Deck mounted on top carriage spine
  const auxDeckFrame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.78, 0.03), aluminumFrameMat);
  auxDeckFrame.position.set(0, -0.45, 0.24);
  auxDeckFrame.rotation.y = THREE.MathUtils.degToRad(-8);
  auxDeckFrame.castShadow = enableShadows;
  robotRoot.add(auxDeckFrame);

  const auxDeckCells = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.02), pvGlassMat);
  auxDeckCells.position.set(0.004, -0.45, 0.25);
  auxDeckCells.rotation.y = THREE.MathUtils.degToRad(-8);
  robotRoot.add(auxDeckCells);

  // Top & Bottom Articulated Carriage Bogies + Dual Edge Polyurethane Rollers
  const wheels = [];
  const wheelRadius = 0.075;
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.055, 20);
  const hubGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.062, 16);
  const bogiePlateGeo = new THREE.BoxGeometry(0.62, 0.14, 0.11);

  [arrayHeight / 2 + 0.04, -(arrayHeight / 2 + 0.04)].forEach((bogieY) => {
    const bogie = new THREE.Mesh(bogiePlateGeo, navyChassisMat);
    bogie.position.set(0, bogieY, 0.11);
    bogie.castShadow = enableShadows;
    robotRoot.add(bogie);

    [-0.22, 0.22].forEach((wx) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, bogieY, 0.05);

      const tire = new THREE.Mesh(wheelGeo, rollerRubberMat);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = enableShadows;
      wheelGroup.add(tire);

      const hub = new THREE.Mesh(hubGeo, greenAccentMat);
      hub.rotation.x = Math.PI / 2;
      wheelGroup.add(hub);

      robotRoot.add(wheelGroup);
      wheels.push(wheelGroup);
    });
  });

  // Helical Microfiber Dry-Sweep Roller underneath gantry bridge
  const brushGroup = new THREE.Group();
  brushGroup.position.set(-0.02, 0, 0.032);
  robotRoot.add(brushGroup);

  const brushShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, arrayHeight - 0.14, 14),
    steelMat
  );
  brushShaft.castShadow = enableShadows;
  brushGroup.add(brushShaft);

  // Helical bristle segments along roller shaft
  const bristleRingGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.085, 14);
  const ringCount = 16;
  for (let i = 0; i < ringCount; i += 1) {
    const y = -((arrayHeight - 0.28) / 2) + (i / (ringCount - 1)) * (arrayHeight - 0.28);
    const mat = i % 2 === 0 ? greenAccentMat : softGreenLedMat;
    const ring = new THREE.Mesh(bristleRingGeo, mat);
    ring.position.set(0, y, 0);
    ring.rotation.y = i * 0.45;
    ring.scale.set(1, 1, 0.86);
    ring.castShadow = enableShadows;
    brushGroup.add(ring);
  }

  return {
    root,
    robotRoot,
    wheels,
    wheelRadius,
    brushGroup,
    dustMaterial,
    softGreenLedMat,
    travelLimitX: arrayWidth / 2 - 0.72,
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
      [
        steelMat,
        darkSteelMat,
        aluminumFrameMat,
        navyChassisMat,
        greenAccentMat,
        rollerRubberMat,
        softGreenLedMat,
        pvGlassMat,
        groundMat,
        dustMaterial,
      ].forEach((m) => m.dispose());
    },
  };
}

