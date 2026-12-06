import * as THREE from 'three';

/**
 * Collision-free separation vectors in robotRoot local space
 * (+X along array, +Y up panel slope, +Z outward normal from glass).
 */
export const SUBSYSTEM_EXPLODE_VECTORS = {
  chassis: new THREE.Vector3(0, 0, 0.34),
  cleaning: new THREE.Vector3(-0.62, 0, 0.28),
  driveTop: new THREE.Vector3(0, 0.42, 0.24),
  driveBottom: new THREE.Vector3(0, -0.42, 0.24),
  pcbCore: new THREE.Vector3(0.06, 0.16, 0.62),
  electronicsLid: new THREE.Vector3(0.12, 0.24, 0.96),
  powerDeck: new THREE.Vector3(0.52, -0.28, 0.56),
  sensors: new THREE.Vector3(0.48, 0.32, 0.8),
};

export const VIEWER_PART_TO_SUBSYSTEMS = {
  overview: [],
  chassis: ['chassis'],
  brush: ['cleaning'],
  drive: ['driveTop', 'driveBottom'],
  electronics: ['pcbCore', 'electronicsLid', 'sensors'],
  power: ['powerDeck'],
};

/**
 * Applies smooth exploded-view offsets and restrained Soft Green emissive highlights
 * to isolated SCR Alpha A1 subsystems without mutating rest alignments.
 */
export function updateSubsystemVisuals(subsystems, { explodeAmount = 0, activeKeys = [], pulse = 0 } = {}) {
  if (!subsystems) return;
  const activeSet = new Set(activeKeys);

  Object.entries(subsystems).forEach(([key, entry]) => {
    const offset = SUBSYSTEM_EXPLODE_VECTORS[key];
    if (offset) {
      entry.group.position.set(
        entry.restPos.x + offset.x * explodeAmount,
        entry.restPos.y + offset.y * explodeAmount,
        entry.restPos.z + offset.z * explodeAmount
      );
    }

    const isHighlighted = activeSet.has(key);
    entry.materials.forEach((mat, idx) => {
      const base = entry.baseEmissive[idx];
      if (!mat.emissive || !base) return;
      if (isHighlighted) {
        mat.emissive.setHex(0x4ca83d);
        mat.emissiveIntensity = Math.max(base.intensity, 0.26 + pulse * 0.1);
      } else {
        mat.emissive.copy(base.color);
        mat.emissiveIntensity = base.intensity;
      }
    });
  });
}

/**
 * Builds the 3D solar-panel installation and SCR Alpha A1 Concept Model.
 *
 * All subsystem groups and materials are isolated and mechanically aligned with zero
 * mesh interpenetration when assembled:
 * - chassis        (Chassis_Frame)         z = 0.13, y ∈ [-1.24, +1.24]
 * - cleaning       (Cleaning_Mechanism)    z = 0.04, aligned beneath chassis with end-bearings
 * - driveTop       (Drive_System_Top)      y = +1.315, clamping top beam end & riding top guide rail
 * - driveBottom    (Drive_System_Bottom)   y = -1.315, clamping bottom beam end & riding bottom guide rail
 * - pcbCore        (Controller_PCB)        z = 0.195, mounted inside recessed backplate tray
 * - electronicsLid (Electronics_Cover)     z = 0.255, outer protective cowl clearing PCB cleanly
 * - powerDeck      (Auxiliary_PV_Deck)     z = 0.21, y = -0.52 below electronics housing
 * - sensors        (Sensors_Connectivity)  mounted on dedicated lateral brackets outside gantry beams
 */
export function buildSolarRoboticsEnvironment({ pvTexture, groundTexture, enableShadows = true }) {
  const root = new THREE.Group();
  const arrayTiltRad = THREE.MathUtils.degToRad(22);

  const trackedMaterials = [];
  const trackMat = (mat) => {
    trackedMaterials.push(mat);
    return mat;
  };
  const makeMat = (params) => trackMat(new THREE.MeshStandardMaterial(params));

  // ── Solar Array & Ground Materials ──────────────────────────────────────────
  const steelMat = makeMat({ color: 0x62758a, metalness: 0.78, roughness: 0.34 });
  const darkSteelMat = makeMat({ color: 0x1e3247, metalness: 0.65, roughness: 0.45 });
  const arrayAluminumMat = makeMat({ color: 0xc8d2dc, metalness: 0.85, roughness: 0.24 });
  const arrayPvMat = makeMat({ map: pvTexture, metalness: 0.25, roughness: 0.12 });
  const groundMat = makeMat({ map: groundTexture, roughness: 0.88, metalness: 0.12 });

  // ── Industrial Ground Deck ──────────────────────────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.25;
  ground.receiveShadow = enableShadows;
  root.add(ground);

  // ── Tilted Solar Panel Array Rig ────────────────────────────────────────────
  const arrayWidth = 8.4;
  const arrayHeight = 2.55;
  const panelCount = 6;
  const panelWidth = arrayWidth / panelCount - 0.04;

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

  const torqueTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, arrayWidth + 0.3, 16),
    steelMat
  );
  torqueTube.rotation.z = Math.PI / 2;
  torqueTube.position.set(0, 0.34, -0.15);
  torqueTube.castShadow = enableShadows;
  root.add(torqueTube);

  const tiltedArrayGroup = new THREE.Group();
  tiltedArrayGroup.position.set(0, 0.42, 0);
  tiltedArrayGroup.rotation.x = arrayTiltRad;
  root.add(tiltedArrayGroup);

  const railGeo = new THREE.BoxGeometry(arrayWidth + 0.16, 0.06, 0.08);
  [-0.78, 0.78].forEach((ry) => {
    const rail = new THREE.Mesh(railGeo, steelMat);
    rail.position.set(0, ry, -0.06);
    rail.castShadow = enableShadows;
    tiltedArrayGroup.add(rail);
  });

  const guideRailGeo = new THREE.BoxGeometry(arrayWidth + 0.2, 0.05, 0.065);
  const topGuide = new THREE.Mesh(guideRailGeo, arrayAluminumMat);
  topGuide.position.set(0, arrayHeight / 2 + 0.025, 0.015);
  tiltedArrayGroup.add(topGuide);

  const bottomGuide = new THREE.Mesh(guideRailGeo, arrayAluminumMat);
  bottomGuide.position.set(0, -arrayHeight / 2 - 0.025, 0.015);
  tiltedArrayGroup.add(bottomGuide);

  const cellPlaneGeo = new THREE.BoxGeometry(panelWidth - 0.05, arrayHeight - 0.06, 0.028);
  const frameBackingGeo = new THREE.BoxGeometry(panelWidth, arrayHeight, 0.024);

  const cellsInstanced = new THREE.InstancedMesh(cellPlaneGeo, arrayPvMat, panelCount);
  const framesInstanced = new THREE.InstancedMesh(frameBackingGeo, arrayAluminumMat, panelCount);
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

  const dustMaterial = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uRobotX: { value: -1.1 },
        uDirection: { value: 1.0 },
        uArrayWidth: { value: arrayWidth },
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
        uniform float uDirection;
        uniform float uArrayWidth;
        varying vec2 vUv;
        varying float vWorldLocalX;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          // Wipe ahead of brush travel direction so return passes look natural
          float signedDist = (vWorldLocalX - uRobotX) * uDirection;
          float edgeFade = smoothstep(-0.18, 0.28, signedDist);
          float grain = hash(floor(vUv * vec2(180.0, 64.0)));
          float dustBand = 0.22 + 0.16 * sin(vUv.y * 12.0 + vUv.x * 5.0) + grain * 0.12;
          float alpha = edgeFade * dustBand * 0.44;
          gl_FragColor = vec4(0.76, 0.67, 0.51, alpha);
        }
      `,
    })
  );
  const dustOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(arrayWidth - 0.1, arrayHeight - 0.08),
    dustMaterial
  );
  dustOverlay.position.set(0, 0, 0.025);
  tiltedArrayGroup.add(dustOverlay);

  // ── SCR Alpha A1 Concept Robot (Mechanically Aligned Hierarchy) ─────────────
  const robotRoot = new THREE.Group();
  robotRoot.name = 'SCR_Alpha_A1_Concept';
  robotRoot.position.set(-1.1, 0, 0.04);
  tiltedArrayGroup.add(robotRoot);

  // 1. Chassis & Structural Frame (6063 Aluminum Gantry, z ∈ [0.095, 0.165], y ∈ [-1.24, +1.24])
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'Chassis_Frame';
  robotRoot.add(chassisGroup);

  const chassisBeamMat = makeMat({ color: 0xc2ccd6, metalness: 0.82, roughness: 0.28 });
  const chassisBraceMat = makeMat({ color: 0x101f30, metalness: 0.45, roughness: 0.42 });
  const chassisAccentMat = makeMat({ color: 0x4ca83d, metalness: 0.25, roughness: 0.42 });

  const beamSpan = 2.48; // cleanly terminates into top & bottom bogie plates at y = ±1.245
  const beamGeo = new THREE.BoxGeometry(0.08, beamSpan, 0.07);
  [-0.22, 0.22].forEach((bx) => {
    const beam = new THREE.Mesh(beamGeo, chassisBeamMat);
    beam.position.set(bx, 0, 0.13);
    beam.castShadow = enableShadows;
    beam.receiveShadow = enableShadows;
    chassisGroup.add(beam);
  });

  const braceGeo = new THREE.BoxGeometry(0.52, 0.07, 0.055);
  [-0.98, 0.02, 0.98].forEach((by) => {
    const brace = new THREE.Mesh(braceGeo, chassisBraceMat);
    brace.position.set(0, by, 0.132);
    brace.castShadow = enableShadows;
    chassisGroup.add(brace);
  });

  // Recessed electronics mounting tray attached to front face of chassis (z ∈ [0.16, 0.175])
  const mountTray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.015), chassisBraceMat);
  mountTray.position.set(0, 0.34, 0.168);
  chassisGroup.add(mountTray);

  const accentStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, beamSpan - 0.1, 0.02),
    chassisAccentMat
  );
  accentStrip.position.set(0.27, 0, 0.13);
  chassisGroup.add(accentStrip);

  // 2. Cleaning Mechanism (Helical Microfiber Dry-Sweep Roller, z = 0.042, centered under gantry)
  const brushGroup = new THREE.Group();
  brushGroup.name = 'Cleaning_Mechanism';
  brushGroup.position.set(-0.02, 0, 0.042);
  robotRoot.add(brushGroup);

  const brushShaftMat = makeMat({ color: 0x62758a, metalness: 0.78, roughness: 0.36 });
  const brushPrimaryMat = makeMat({ color: 0x4ca83d, metalness: 0.22, roughness: 0.48 });
  const brushSecondaryMat = makeMat({
    color: 0xa7d88e,
    emissive: 0x4ca83d,
    emissiveIntensity: 0.18,
    roughness: 0.42,
  });

  const brushShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, arrayHeight - 0.14, 14),
    brushShaftMat
  );
  brushShaft.castShadow = enableShadows;
  brushGroup.add(brushShaft);

  // End-bearing collars aligning shaft cleanly into bogie housings
  const collarGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.05, 16);
  [-(arrayHeight / 2 - 0.09), arrayHeight / 2 - 0.09].forEach((cy) => {
    const collar = new THREE.Mesh(collarGeo, brushShaftMat);
    collar.position.set(0, cy, 0);
    brushGroup.add(collar);
  });

  const bristleRingGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.082, 14);
  const ringCount = 16;
  for (let i = 0; i < ringCount; i += 1) {
    const y = -((arrayHeight - 0.32) / 2) + (i / (ringCount - 1)) * (arrayHeight - 0.32);
    const mat = i % 2 === 0 ? brushPrimaryMat : brushSecondaryMat;
    const ring = new THREE.Mesh(bristleRingGeo, mat);
    ring.position.set(0, y, 0);
    ring.rotation.y = i * 0.45;
    ring.scale.set(1, 1, 0.86);
    ring.castShadow = enableShadows;
    brushGroup.add(ring);
  }

  // 3. Drive & Movement System (Upper & Lower Bogies clamping beam ends at y = ±1.315, z = 0.05..0.18)
  const topDriveGroup = new THREE.Group();
  topDriveGroup.name = 'Drive_System_Top';
  robotRoot.add(topDriveGroup);

  const bottomDriveGroup = new THREE.Group();
  bottomDriveGroup.name = 'Drive_System_Bottom';
  robotRoot.add(bottomDriveGroup);

  const bogieMat = makeMat({ color: 0x101f30, metalness: 0.45, roughness: 0.42 });
  const rollerRubberMat = makeMat({ color: 0x1f2e3d, metalness: 0.12, roughness: 0.78 });
  const rollerHubMat = makeMat({ color: 0x4ca83d, metalness: 0.28, roughness: 0.4 });

  const wheels = [];
  const wheelRadius = 0.072;
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.052, 20);
  const hubGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.058, 16);
  const bogiePlateGeo = new THREE.BoxGeometry(0.62, 0.14, 0.095);

  [
    { y: arrayHeight / 2 + 0.04, targetGroup: topDriveGroup },
    { y: -(arrayHeight / 2 + 0.04), targetGroup: bottomDriveGroup },
  ].forEach(({ y: bogieY, targetGroup }) => {
    const bogie = new THREE.Mesh(bogiePlateGeo, bogieMat);
    bogie.position.set(0, bogieY, 0.13);
    bogie.castShadow = enableShadows;
    targetGroup.add(bogie);

    [-0.22, 0.22].forEach((wx) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, bogieY, 0.052);

      const tire = new THREE.Mesh(wheelGeo, rollerRubberMat);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = enableShadows;
      wheelGroup.add(tire);

      const hub = new THREE.Mesh(hubGeo, rollerHubMat);
      hub.rotation.x = Math.PI / 2;
      wheelGroup.add(hub);

      targetGroup.add(wheelGroup);
      wheels.push(wheelGroup);
    });
  });

  // 4. Electronics & Controller (PCB mounted cleanly in front of tray at z = 0.19, Cover clears PCB at z = 0.235..0.305)
  const pcbCoreGroup = new THREE.Group();
  pcbCoreGroup.name = 'Controller_PCB';
  pcbCoreGroup.position.set(0, 0.34, 0.192);
  robotRoot.add(pcbCoreGroup);

  const pcbSubstrateMat = makeMat({ color: 0x1b4d3e, metalness: 0.18, roughness: 0.55 });
  const mcuChipMat = makeMat({ color: 0x182635, metalness: 0.55, roughness: 0.35 });
  const tracePinMat = makeMat({ color: 0xc9b36e, metalness: 0.85, roughness: 0.25 });

  const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.018), pcbSubstrateMat);
  pcbBoard.castShadow = enableShadows;
  pcbCoreGroup.add(pcbBoard);

  const mcuModule = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.022), mcuChipMat);
  mcuModule.position.set(0, 0.05, 0.02);
  pcbCoreGroup.add(mcuModule);

  const driverIc = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.018), tracePinMat);
  driverIc.position.set(0, -0.14, 0.018);
  pcbCoreGroup.add(driverIc);

  // Protective outer cowl positioned cleanly in front of PCB components (back face z = 0.226 > pcb front 0.223)
  const electronicsLidGroup = new THREE.Group();
  electronicsLidGroup.name = 'Electronics_Cover';
  electronicsLidGroup.position.set(0, 0.34, 0.268);
  robotRoot.add(electronicsLidGroup);

  const enclosureMat = makeMat({ color: 0x101f30, metalness: 0.45, roughness: 0.42 });
  const softGreenLedMat = makeMat({
    color: 0xa7d88e,
    emissive: 0x4ca83d,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const enclosure = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.084), enclosureMat);
  enclosure.castShadow = enableShadows;
  enclosure.receiveShadow = enableShadows;
  electronicsLidGroup.add(enclosure);

  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.022, 0.016), softGreenLedMat);
  statusLed.position.set(0, 0.2, 0.048);
  electronicsLidGroup.add(statusLed);

  // 5. Power / Auxiliary PV Deck (Mounted cleanly below electronics bay: y ∈ [-0.90, -0.14], z = 0.185..0.22)
  const powerDeckGroup = new THREE.Group();
  powerDeckGroup.name = 'Auxiliary_PV_Deck';
  powerDeckGroup.position.set(0, -0.52, 0.205);
  powerDeckGroup.rotation.y = THREE.MathUtils.degToRad(-6);
  robotRoot.add(powerDeckGroup);

  const powerFrameMat = makeMat({ color: 0xc2ccd6, metalness: 0.82, roughness: 0.28 });
  const powerCellsMat = makeMat({ map: pvTexture, metalness: 0.22, roughness: 0.14 });

  const auxDeckFrame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.74, 0.028), powerFrameMat);
  auxDeckFrame.castShadow = enableShadows;
  powerDeckGroup.add(auxDeckFrame);

  const auxDeckCells = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.68, 0.018), powerCellsMat);
  auxDeckCells.position.set(0.004, 0, 0.012);
  powerDeckGroup.add(auxDeckCells);

  // 6. Sensors & Connectivity (Mounted on lateral brackets outside gantry beams at x = ±0.325, zero penetration)
  const sensorGroup = new THREE.Group();
  sensorGroup.name = 'Sensors_Connectivity';
  robotRoot.add(sensorGroup);

  const sensorHousingMat = makeMat({ color: 0x243d58, metalness: 0.55, roughness: 0.36 });
  const transducerMat = makeMat({ color: 0xadbcc9, metalness: 0.85, roughness: 0.22 });
  const antennaMat = makeMat({ color: 0x182838, metalness: 0.4, roughness: 0.5 });

  // Leading-edge ultrasonic transducer pod + bracket (clear of accentStrip at x=0.27)
  const ultraBracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.03), sensorHousingMat);
  ultraBracket.position.set(0.305, 0.56, 0.14);
  sensorGroup.add(ultraBracket);

  const ultraPod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.068), sensorHousingMat);
  ultraPod.position.set(0.355, 0.56, 0.165);
  ultraPod.castShadow = enableShadows;
  sensorGroup.add(ultraPod);

  const eyeGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.028, 16);
  [-0.05, 0.05].forEach((ey) => {
    const eye = new THREE.Mesh(eyeGeo, transducerMat);
    eye.rotation.z = Math.PI / 2;
    eye.position.set(0.4, 0.56 + ey, 0.165);
    sensorGroup.add(eye);
  });

  // Left-rail environmental DHT22-style vented sensor pod (clear of left beam at x = -0.22)
  const envBracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), sensorHousingMat);
  envBracket.position.set(-0.285, 0.18, 0.14);
  sensorGroup.add(envBracket);

  const envPod = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.058), sensorHousingMat);
  envPod.position.set(-0.335, 0.18, 0.16);
  envPod.castShadow = enableShadows;
  sensorGroup.add(envPod);

  // Compact telemetry antenna stub mounted cleanly above electronics enclosure
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 0.22, 12), antennaMat);
  antenna.position.set(-0.21, 0.74, 0.25);
  sensorGroup.add(antenna);

  const createSubsystemEntry = (group, materials, anchorLocal) => ({
    group,
    materials,
    restPos: group.position.clone(),
    restRot: group.rotation.clone(),
    anchorLocal: anchorLocal.clone(),
    baseEmissive: materials.map((m) => ({
      color: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
      intensity: m.emissiveIntensity ?? 0,
    })),
  });

  const subsystems = {
    chassis: createSubsystemEntry(
      chassisGroup,
      [chassisBeamMat, chassisBraceMat, chassisAccentMat],
      new THREE.Vector3(-0.22, -0.05, 0.14)
    ),
    cleaning: createSubsystemEntry(
      brushGroup,
      [brushShaftMat, brushPrimaryMat, brushSecondaryMat],
      new THREE.Vector3(0, -0.25, 0.02)
    ),
    driveTop: createSubsystemEntry(
      topDriveGroup,
      [bogieMat, rollerRubberMat, rollerHubMat],
      new THREE.Vector3(0.18, arrayHeight / 2 + 0.04, 0.12)
    ),
    driveBottom: createSubsystemEntry(
      bottomDriveGroup,
      [bogieMat, rollerRubberMat, rollerHubMat],
      new THREE.Vector3(0.18, -(arrayHeight / 2 + 0.04), 0.12)
    ),
    electronicsLid: createSubsystemEntry(
      electronicsLidGroup,
      [enclosureMat],
      new THREE.Vector3(0, 0, 0.05)
    ),
    pcbCore: createSubsystemEntry(
      pcbCoreGroup,
      [pcbSubstrateMat, mcuChipMat, tracePinMat],
      new THREE.Vector3(0, 0, 0.02)
    ),
    powerDeck: createSubsystemEntry(
      powerDeckGroup,
      [powerFrameMat, powerCellsMat],
      new THREE.Vector3(0, 0, 0.02)
    ),
    sensors: createSubsystemEntry(
      sensorGroup,
      [sensorHousingMat, transducerMat, antennaMat],
      new THREE.Vector3(0.36, 0.56, 0.17)
    ),
  };

  return {
    root,
    tiltedArrayGroup,
    robotRoot,
    wheels,
    wheelRadius,
    brushGroup,
    dustMaterial,
    softGreenLedMat,
    subsystems,
    travelLimitX: arrayWidth / 2 - 0.72,
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
      trackedMaterials.forEach((m) => m.dispose());
    },
  };
}
