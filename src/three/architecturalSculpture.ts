import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';

export type FinishPreset = 'cobalt' | 'brass' | 'titanium';

export interface PavilionPart {
  object: THREE.Object3D;
  baseY: number;
  baseRadial: THREE.Vector3;
  explodeDelta: THREE.Vector3;
}

export interface PavilionAssembly {
  group: THREE.Group;
  parts: PavilionPart[];
  outerGimbal: THREE.Mesh;
  innerGimbal: THREE.Mesh;
  coreKnot: THREE.Mesh;
  beaconInstanced: THREE.InstancedMesh;
  beaconCount: number;
  applyFinish: (finish: FinishPreset) => void;
  updateExplode: (amount: number) => void;
  updateAnimation: (elapsed: number, explodeAmount: number) => void;
  dispose: () => void;
}

const _beaconMatrix = new THREE.Matrix4();
const _beaconPos = new THREE.Vector3();
const _beaconQuat = new THREE.Quaternion();
const _beaconScale = new THREE.Vector3(1, 1, 1);

function createOctagonShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createButtressShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0.45, 0);
  shape.lineTo(1.58, 0);
  shape.lineTo(1.42, 0.34);
  shape.lineTo(0.75, 1.15);
  shape.lineTo(0.45, 1.15);
  shape.closePath();
  return shape;
}

export function createKineticPavilion(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): PavilionAssembly {
  const group = new THREE.Group();
  group.name = 'NeevexKineticPavilion';
  const parts: PavilionPart[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Shared PBR material palette with strong roughness/metalness contrast
  const plinthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#131b2e'),
    roughness: 0.78,
    metalness: 0.14,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8d4e8'),
    map: textures.brushedMetal,
    roughnessMap: textures.metalRoughness,
    roughness: 0.34,
    metalness: 0.88,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4263EB'),
    roughness: 0.28,
    metalness: 0.72,
    emissive: new THREE.Color('#1a2b70'),
    emissiveIntensity: 0.35,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9f7aea'),
    roughness: 0.18,
    metalness: 0.94,
    emissive: new THREE.Color('#2c1854'),
    emissiveIntensity: 0.25,
  });
  const prismMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b6ccff'),
    roughness: 0.08,
    metalness: 0.04,
    ior: 1.52,
    thickness: isSoftwareGl ? 0 : 0.65,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.32 : 1,
    envMapIntensity: 1.35,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#74b9ff'),
    roughness: 0.22,
    metalness: 0.78,
    emissive: new THREE.Color('#3b82f6'),
    emissiveIntensity: 0.75,
  });

  materials.push(plinthMat, collarMat, accentMat, coreMat, prismMat, beaconMat);

  // 1. Stepped octagonal base plinth grounded at y = 0
  const plinthGeo = new THREE.ExtrudeGeometry(createOctagonShape(2.15), {
    depth: 0.32,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  geometries.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.set(0, 0.06, 0);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);
  parts.push({
    object: plinthMesh,
    baseY: 0.06,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(0, -0.35, 0),
  });

  // 2. Lathe-turned metallic stator collar
  const lathePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.48, 0.0),
    new THREE.Vector2(1.48, 0.14),
    new THREE.Vector2(1.22, 0.22),
    new THREE.Vector2(1.18, 0.36),
    new THREE.Vector2(0.86, 0.44),
    new THREE.Vector2(0.86, 0.56),
    new THREE.Vector2(0.0, 0.56),
  ];
  const collarGeo = new THREE.LatheGeometry(lathePoints, 48);
  geometries.push(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.set(0, 0.42, 0);
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  group.add(collarMesh);
  parts.push({
    object: collarMesh,
    baseY: 0.42,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(0, 0.15, 0),
  });

  // 3. Four radial structural buttress fins
  const buttressGeo = new THREE.ExtrudeGeometry(createButtressShape(), {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  buttressGeo.translate(0, 0, -0.055);
  geometries.push(buttressGeo);

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(buttressGeo, collarMat);
    fin.rotation.y = angle;
    fin.position.set(0, 0.44, 0);
    fin.castShadow = true;
    fin.receiveShadow = true;
    group.add(fin);
    parts.push({
      object: fin,
      baseY: 0.44,
      baseRadial: new THREE.Vector3(0, 0, 0),
      explodeDelta: new THREE.Vector3(
        Math.cos(angle) * 0.72,
        0.24,
        -Math.sin(angle) * 0.72
      ),
    });
  }

  // 4. Central vertical telemetry spire
  const spireGeo = new THREE.CylinderGeometry(0.16, 0.28, 2.3, 24);
  geometries.push(spireGeo);
  const spireMesh = new THREE.Mesh(spireGeo, accentMat);
  spireMesh.position.set(0, 1.95, 0);
  spireMesh.castShadow = true;
  group.add(spireMesh);
  parts.push({
    object: spireMesh,
    baseY: 1.95,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(0, 0.7, 0),
  });

  // 5. Inner kinetic core torus knot
  const coreGeo = new THREE.TorusKnotGeometry(0.56, 0.14, 128, 20, 2, 3);
  geometries.push(coreGeo);
  const coreKnot = new THREE.Mesh(coreGeo, coreMat);
  coreKnot.position.set(0, 2.38, 0);
  coreKnot.castShadow = true;
  group.add(coreKnot);
  parts.push({
    object: coreKnot,
    baseY: 2.38,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(0, 1.35, 0),
  });

  // 6. Optical prism crown enclosure
  const prismGeo = new THREE.OctahedronGeometry(1.06, 0);
  geometries.push(prismGeo);
  const prismMesh = new THREE.Mesh(prismGeo, prismMat);
  prismMesh.position.set(0, 2.38, 0);
  prismMesh.scale.set(1, 1.18, 1);
  group.add(prismMesh);
  parts.push({
    object: prismMesh,
    baseY: 2.38,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(0, 2.05, 0),
  });

  // 7. Articulated orbital gimbal rings
  const outerRingGeo = new THREE.TorusGeometry(1.52, 0.048, 20, 96);
  const innerRingGeo = new THREE.TorusGeometry(1.26, 0.036, 18, 84);
  geometries.push(outerRingGeo, innerRingGeo);

  const outerGimbal = new THREE.Mesh(outerRingGeo, collarMat);
  outerGimbal.position.set(0, 2.38, 0);
  outerGimbal.rotation.set(Math.PI * 0.28, 0.2, 0);
  outerGimbal.castShadow = true;
  group.add(outerGimbal);
  parts.push({
    object: outerGimbal,
    baseY: 2.38,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(-0.75, 1.15, 0.45),
  });

  const innerGimbal = new THREE.Mesh(innerRingGeo, accentMat);
  innerGimbal.position.set(0, 2.38, 0);
  innerGimbal.rotation.set(-Math.PI * 0.34, 0.5, 0);
  innerGimbal.castShadow = true;
  group.add(innerGimbal);
  parts.push({
    object: innerGimbal,
    baseY: 2.38,
    baseRadial: new THREE.Vector3(0, 0, 0),
    explodeDelta: new THREE.Vector3(0.75, 1.55, -0.45),
  });

  // 8. Instanced telemetry beacons orbiting the pavilion
  const beaconCount = 24;
  const beaconGeo = new THREE.IcosahedronGeometry(0.068, 0);
  geometries.push(beaconGeo);
  const beaconInstanced = new THREE.InstancedMesh(beaconGeo, beaconMat, beaconCount);
  beaconInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(beaconInstanced);

  const updateBeaconInstances = (elapsed: number, explodeAmount: number) => {
    const radius = 1.92 + explodeAmount * 0.82;
    for (let i = 0; i < beaconCount; i++) {
      const t = (i / beaconCount) * Math.PI * 2 + elapsed * 0.42;
      const yWave = 2.38 + Math.sin(t * 2 + elapsed * 1.1) * 0.38 + explodeAmount * 0.7;
      _beaconPos.set(Math.cos(t) * radius, yWave, Math.sin(t) * radius);
      _beaconQuat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t);
      _beaconMatrix.compose(_beaconPos, _beaconQuat, _beaconScale);
      beaconInstanced.setMatrixAt(i, _beaconMatrix);
    }
    beaconInstanced.instanceMatrix.needsUpdate = true;
    beaconInstanced.computeBoundingSphere();
  };

  updateBeaconInstances(0, 0);

  const updateExplode = (amount: number) => {
    const clamped = Math.max(0, Math.min(1, amount));
    for (const part of parts) {
      part.object.position.set(
        part.baseRadial.x + part.explodeDelta.x * clamped,
        part.baseY + part.explodeDelta.y * clamped,
        part.baseRadial.z + part.explodeDelta.z * clamped
      );
    }
  };

  const applyFinish = (finish: FinishPreset) => {
    if (finish === 'cobalt') {
      collarMat.color.set('#c8d4e8');
      accentMat.color.set('#4263EB');
      accentMat.emissive.set('#1a2b70');
      coreMat.color.set('#9f7aea');
      coreMat.emissive.set('#2c1854');
      beaconMat.color.set('#74b9ff');
      beaconMat.emissive.set('#3b82f6');
      prismMat.color.set('#b6ccff');
    } else if (finish === 'brass') {
      collarMat.color.set('#e6c58b');
      accentMat.color.set('#d97706');
      accentMat.emissive.set('#5c2d05');
      coreMat.color.set('#fde68a');
      coreMat.emissive.set('#78350f');
      beaconMat.color.set('#fcd34d');
      beaconMat.emissive.set('#f59e0b');
      prismMat.color.set('#fef3c7');
    } else {
      collarMat.color.set('#e2e8f0');
      accentMat.color.set('#0ea5e9');
      accentMat.emissive.set('#0c4a6e');
      coreMat.color.set('#f1f5f9');
      coreMat.emissive.set('#1e293b');
      beaconMat.color.set('#38bdf8');
      beaconMat.emissive.set('#0284c7');
      prismMat.color.set('#e0f2fe');
    }
  };

  return {
    group,
    parts,
    outerGimbal,
    innerGimbal,
    coreKnot,
    beaconInstanced,
    beaconCount,
    applyFinish,
    updateExplode,
    updateAnimation: (elapsed: number, explodeAmount: number) => {
      coreKnot.rotation.y = elapsed * 0.55;
      coreKnot.rotation.x = Math.sin(elapsed * 0.4) * 0.22;
      outerGimbal.rotation.z = elapsed * 0.36;
      innerGimbal.rotation.z = -elapsed * 0.52;
      prismMesh.rotation.y = -elapsed * 0.25;
      updateBeaconInstances(elapsed, explodeAmount);
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
