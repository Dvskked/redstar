import * as THREE from 'three';
import { lerp } from '../core/Pool';

export type PoseName = 'idle' | 'walk' | 'run' | 'crouch' | 'handsUp' | 'knocked';

export interface RigOptions {
  bodyColor: number;
  accentColor?: number;
  headColor?: number;
  scale?: number;
  badge?: boolean; // DIB badge/halo
}

export interface ChameleonRig {
  group: THREE.Group;
  setPose(name: PoseName): void;
  /** Update animation. dt clamped by caller. moveSpeed drives walk/run blend. */
  update(dt: number, moveSpeed: number, grounded: boolean): void;
  /** For external placement */
  position: THREE.Vector3;
  rotationY: number;
}

interface PoseDef {
  torsoY: number;
  torsoRotX: number;
  headY: number;
  headRotX: number;
  armL: { x: number; z: number };
  armR: { x: number; z: number };
  legL: { x: number; z: number };
  legR: { x: number; z: number };
  crouch: number; // 0..1
}

const POSES: Record<PoseName, PoseDef> = {
  idle:     { torsoY: 1.05, torsoRotX: 0,    headY: 1.95, headRotX: 0,    armL: { x: 0.05, z: 0.12 },  armR: { x: 0.05, z: -0.12 }, legL: { x: 0, z: 0.04 },    legR: { x: 0, z: -0.04 },  crouch: 0 },
  walk:     { torsoY: 1.02, torsoRotX: 0.08, headY: 1.92, headRotX: 0.05, armL: { x: 0.55, z: 0.10 },  armR: { x: -0.55, z: -0.10 },legL: { x: -0.55, z: 0.02 },legR: { x: 0.55, z: -0.02 },crouch: 0 },
  run:      { torsoY: 1.00, torsoRotX: 0.18, headY: 1.88, headRotX: 0.08, armL: { x: 0.95, z: 0.12 },  armR: { x: -0.95, z: -0.12 },legL: { x: -0.9, z: 0.02 }, legR: { x: 0.9, z: -0.02 }, crouch: 0 },
  crouch:   { torsoY: 0.72, torsoRotX: 0.25, headY: 1.45, headRotX: 0.18, armL: { x: 0.25, z: 0.15 },  armR: { x: 0.25, z: -0.15 }, legL: { x: -0.35, z: 0.10 },legR: { x: 0.35, z: -0.10 },crouch: 1 },
  handsUp:  { torsoY: 1.05, torsoRotX: 0,    headY: 1.95, headRotX: -0.05,armL: { x: -2.8, z: 0.25 },  armR: { x: -2.8, z: -0.25 }, legL: { x: 0, z: 0.04 },    legR: { x: 0, z: -0.04 },  crouch: 0 },
  knocked:  { torsoY: 0.35, torsoRotX: -1.2, headY: 0.75, headRotX: -0.4, armL: { x: -1.2, z: 0.5 },   armR: { x: -1.0, z: -0.5 },  legL: { x: 0.2, z: 0.15 },  legR: { x: -0.2, z: -0.15 },crouch: 1 },
};

function makeMat(color: number, rough = 0.65, metal = 0.05): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

/**
 * Creates a "Meccha Chameleon" style character rig.
 * Simple rounded shapes, no textures, articulated pivots.
 */
export function createChameleonRig(opts: RigOptions): ChameleonRig {
  const scale = opts.scale ?? 1;
  const bodyColor = opts.bodyColor;
  const accent = opts.accentColor ?? 0x7ff3ff;
  const headColor = opts.headColor ?? bodyColor;

  const group = new THREE.Group();
  group.name = 'chameleon-rig';

  // Torso (capsule) - rounded figurine feel
  const torsoGeo = new THREE.CapsuleGeometry(0.38 * scale, 0.55 * scale, 6, 10);
  const torso = new THREE.Mesh(torsoGeo, makeMat(bodyColor));
  torso.position.y = 1.05 * scale;
  torso.castShadow = false;
  group.add(torso);

  // Belly/accent plate
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.26 * scale, 8, 8),
    makeMat(accent, 0.5, 0.1)
  );
  belly.position.set(0, 1.0 * scale, 0.22 * scale);
  belly.scale.set(1, 1.1, 0.6);
  group.add(belly);

  // Head (sphere)
  const headGeo = new THREE.SphereGeometry(0.34 * scale, 12, 10);
  const head = new THREE.Mesh(headGeo, makeMat(headColor));
  head.position.y = 1.95 * scale;
  group.add(head);

  // Eyes (small dark spheres) - cheap personality
  const eyeGeo = new THREE.SphereGeometry(0.05 * scale, 6, 6);
  const eyeMat = makeMat(0x0b111e, 0.3, 0.2);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.11 * scale, 2.0 * scale, 0.29 * scale);
  group.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.11 * scale, 2.0 * scale, 0.29 * scale);
  group.add(eyeR);

  // Visor/accent stripe
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.36 * scale, 0.08 * scale, 0.1 * scale),
    makeMat(accent, 0.3, 0.3)
  );
  visor.position.set(0, 2.03 * scale, 0.28 * scale);
  group.add(visor);

  // Badge / halo for Andrés (DIB)
  if (opts.badge) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42 * scale, 0.035 * scale, 8, 24),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85 })
    );
    halo.position.set(0, 2.45 * scale, 0);
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
    // small chest badge
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * scale, 0.12 * scale, 0.04 * scale),
      new THREE.MeshBasicMaterial({ color: 0xffcc66 })
    );
    badge.position.set(0, 1.25 * scale, 0.36 * scale);
    group.add(badge);
  }

  // Arms (pivoted at shoulder)
  const armGeo = new THREE.CapsuleGeometry(0.11 * scale, 0.45 * scale, 4, 8);
  armGeo.translate(0, -0.28 * scale, 0); // pivot at top
  const armMat = makeMat(bodyColor);

  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.45 * scale, 1.45 * scale, 0);
  const armL = new THREE.Mesh(armGeo, armMat);
  armLPivot.add(armL);
  group.add(armLPivot);

  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.45 * scale, 1.45 * scale, 0);
  const armR = new THREE.Mesh(armGeo, armMat);
  armRPivot.add(armR);
  group.add(armRPivot);

  // Hands (small spheres)
  const handGeo = new THREE.SphereGeometry(0.12 * scale, 6, 6);
  const handMat = makeMat(headColor);
  const handL = new THREE.Mesh(handGeo, handMat); handL.position.y = -0.58 * scale; armL.add(handL);
  const handR = new THREE.Mesh(handGeo, handMat); handR.position.y = -0.58 * scale; armR.add(handR);

  // Legs (pivoted at hip)
  const legGeo = new THREE.CapsuleGeometry(0.13 * scale, 0.45 * scale, 4, 8);
  legGeo.translate(0, -0.28 * scale, 0);
  const legMat = makeMat(0x2a3550, 0.75, 0.05);

  const legLPivot = new THREE.Group();
  legLPivot.position.set(-0.16 * scale, 0.72 * scale, 0);
  const legL = new THREE.Mesh(legGeo, legMat);
  legLPivot.add(legL);
  group.add(legLPivot);

  const legRPivot = new THREE.Group();
  legRPivot.position.set(0.16 * scale, 0.72 * scale, 0);
  const legR = new THREE.Mesh(legGeo, legMat);
  legRPivot.add(legR);
  group.add(legRPivot);

  // Feet
  const footGeo = new THREE.SphereGeometry(0.14 * scale, 6, 6);
  footGeo.scale(1, 0.6, 1.4);
  const footMat = makeMat(0x1a2233, 0.8, 0.1);
  const footL = new THREE.Mesh(footGeo, footMat); footL.position.set(0, -0.6 * scale, 0.05 * scale); legL.add(footL);
  const footR = new THREE.Mesh(footGeo, footMat); footR.position.set(0, -0.6 * scale, 0.05 * scale); legR.add(footR);

  // Animation state
  let current: PoseName = 'idle';
  let target: PoseName = 'idle';
  // current interpolated pose values
  const s = { ...clonePose(POSES.idle) };
  let walkPhase = 0;

  function clonePose(p: PoseDef): PoseDef {
    return { torsoY: p.torsoY, torsoRotX: p.torsoRotX, headY: p.headY, headRotX: p.headRotX,
      armL: { x: p.armL.x, z: p.armL.z }, armR: { x: p.armR.x, z: p.armR.z },
      legL: { x: p.legL.x, z: p.legL.z }, legR: { x: p.legR.x, z: p.legR.z }, crouch: p.crouch };
  }

  function applyPose(p: PoseDef): void {
    torso.position.y = p.torsoY * scale;
    torso.rotation.x = p.torsoRotX;
    belly.position.y = (p.torsoY - 0.05) * scale;
    belly.position.z = 0.22 * scale * Math.cos(p.torsoRotX);
    head.position.y = p.headY * scale - (p.crouch * 0.1 * scale);
    head.rotation.x = p.headRotX;
    eyeL.position.y = (p.headY + 0.05) * scale - (p.crouch * 0.1 * scale);
    eyeR.position.y = (p.headY + 0.05) * scale - (p.crouch * 0.1 * scale);
    visor.position.y = (p.headY + 0.08) * scale - (p.crouch * 0.1 * scale);
    armLPivot.rotation.x = p.armL.x;
    armLPivot.rotation.z = p.armL.z;
    armRPivot.rotation.x = p.armR.x;
    armRPivot.rotation.z = p.armR.z;
    legLPivot.rotation.x = p.legL.x;
    legLPivot.rotation.z = p.legL.z;
    legRPivot.rotation.x = p.legR.x;
    legRPivot.rotation.z = p.legR.z;
    // crouch squash
    const sy = 1 - p.crouch * 0.18;
    torso.scale.set(1, sy, 1);
  }

  function blendPose(out: PoseDef, a: PoseDef, b: PoseDef, t: number): void {
    out.torsoY = lerp(a.torsoY, b.torsoY, t);
    out.torsoRotX = lerp(a.torsoRotX, b.torsoRotX, t);
    out.headY = lerp(a.headY, b.headY, t);
    out.headRotX = lerp(a.headRotX, b.headRotX, t);
    out.armL.x = lerp(a.armL.x, b.armL.x, t); out.armL.z = lerp(a.armL.z, b.armL.z, t);
    out.armR.x = lerp(a.armR.x, b.armR.x, t); out.armR.z = lerp(a.armR.z, b.armR.z, t);
    out.legL.x = lerp(a.legL.x, b.legL.x, t); out.legL.z = lerp(a.legL.z, b.legL.z, t);
    out.legR.x = lerp(a.legR.x, b.legR.x, t); out.legR.z = lerp(a.legR.z, b.legR.z, t);
    out.crouch = lerp(a.crouch, b.crouch, t);
  }

  // Temp pose for walk cycle
  const tmpPose: PoseDef = clonePose(POSES.idle);

  function update(dt: number, moveSpeed: number, grounded: boolean): void {
    // Pick target pose from movement
    if (!grounded) {
      target = 'idle'; // airborne simple
    } else if (target === 'handsUp' || target === 'knocked' || target === 'crouch') {
      // keep explicit pose until changed
    } else if (moveSpeed > 6.5) {
      target = 'run';
    } else if (moveSpeed > 0.3) {
      target = 'walk';
    } else {
      target = 'idle';
    }

    const base = POSES[target];
    // Add walk/run swing
    tmpPose.torsoY = base.torsoY; tmpPose.torsoRotX = base.torsoRotX;
    tmpPose.headY = base.headY; tmpPose.headRotX = base.headRotX;
    tmpPose.armL.x = base.armL.x; tmpPose.armL.z = base.armL.z;
    tmpPose.armR.x = base.armR.x; tmpPose.armR.z = base.armR.z;
    tmpPose.legL.x = base.legL.x; tmpPose.legL.z = base.legL.z;
    tmpPose.legR.x = base.legR.x; tmpPose.legR.z = base.legR.z;
    tmpPose.crouch = base.crouch;

    if ((target === 'walk' || target === 'run') && moveSpeed > 0.2) {
      const freq = target === 'run' ? 10 : 7;
      walkPhase += dt * freq;
      const swing = Math.sin(walkPhase);
      const amp = target === 'run' ? 0.95 : 0.55;
      tmpPose.armL.x = swing * amp;
      tmpPose.armR.x = -swing * amp;
      tmpPose.legL.x = -swing * amp;
      tmpPose.legR.x = swing * amp;
      tmpPose.torsoY = base.torsoY + Math.abs(Math.sin(walkPhase)) * 0.03;
    } else if (target === 'idle') {
      // subtle breathing
      walkPhase += dt * 2;
      tmpPose.torsoY = base.torsoY + Math.sin(walkPhase) * 0.008;
    }

    // Smooth blend
    const k = 1 - Math.exp(-10 * dt);
    blendPose(s, s, tmpPose, k);
    applyPose(s);
    current = target;
  }

  return {
    group,
    position: group.position,
    get rotationY() { return group.rotation.y; },
    set rotationY(v: number) { group.rotation.y = v; },
    setPose(name: PoseName) { target = name; },
    update,
  };
}
