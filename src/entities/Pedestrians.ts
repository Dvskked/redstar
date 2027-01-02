import * as THREE from 'three';
import { clamp } from '../core/Pool';
import { HALF_MAP, MAP_SIZE } from '../world/cityData';

interface Ped {
  x: number; z: number; yaw: number;
  speed: number; phase: number;
  life: number; maxLife: number;
  turnCooldown: number;
  r: number; g: number; b: number; // body color
}

const BODY_COLORS = [0x4cc9f0, 0xf72585, 0xb8f27c, 0xffd166, 0x90a8ff, 0xf0a6ff, 0x7ee0c0];

/**
 * Pedestrian NPCs rendered as 6 InstancedMeshes (body parts) for performance.
 * Minimal "Meccha Chameleon" silhouettes, no per-frame allocations.
 */
export class Pedestrians {
  readonly count: number;
  private peds: Ped[] = [];
  private scene: THREE.Scene;

  private torso: THREE.InstancedMesh;
  private head: THREE.InstancedMesh;
  private armL: THREE.InstancedMesh;
  private armR: THREE.InstancedMesh;
  private legL: THREE.InstancedMesh;
  private legR: THREE.InstancedMesh;

  // Reusable temps
  private _m = new THREE.Matrix4();
  private _q = new THREE.Quaternion();
  private _q2 = new THREE.Quaternion();
  private _s = new THREE.Vector3(1, 1, 1);
  private _p = new THREE.Vector3();
  private _axisY = new THREE.Vector3(0, 1, 0);
  private _axisX = new THREE.Vector3(1, 0, 0);
  private _axisZ = new THREE.Vector3(0, 0, 1);

  constructor(scene: THREE.Scene, count = 90) {
    this.scene = scene;
    this.count = count;

    const matBody = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: 0.8 });
    const matHead = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });

    const torsoGeo = new THREE.CapsuleGeometry(0.28, 0.38, 4, 8); torsoGeo.translate(0, 0.95, 0);
    const headGeo = new THREE.SphereGeometry(0.26, 8, 8); headGeo.translate(0, 1.62, 0);
    const armGeo = new THREE.CapsuleGeometry(0.09, 0.32, 4, 6); armGeo.translate(0, -0.22, 0);
    const legGeo = new THREE.CapsuleGeometry(0.1, 0.34, 4, 6); legGeo.translate(0, -0.24, 0);

    this.torso = new THREE.InstancedMesh(torsoGeo, matBody, count);
    this.head = new THREE.InstancedMesh(headGeo, matHead, count);
    this.armL = new THREE.InstancedMesh(armGeo, matDark, count);
    this.armR = new THREE.InstancedMesh(armGeo, matDark, count);
    this.legL = new THREE.InstancedMesh(legGeo, matDark, count);
    this.legR = new THREE.InstancedMesh(legGeo, matDark, count);

    for (const m of [this.torso, this.head, this.armL, this.armR, this.legL, this.legR]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; // small count, avoid culling bugs
      scene.add(m);
    }

    this.spawn();
  }

  private spawn(): void {
    const c = new THREE.Color();
    for (let i = 0; i < this.count; i++) {
      const x = (Math.random() - 0.5) * (MAP_SIZE - 120);
      const z = (Math.random() - 0.5) * (MAP_SIZE - 120);
      const yaw = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 1.2;
      const col = BODY_COLORS[i % BODY_COLORS.length];
      c.setHex(col);
      this.peds.push({ x, z, yaw, speed, phase: Math.random() * Math.PI * 2, life: 0, maxLife: 8 + Math.random() * 12, turnCooldown: Math.random() * 2, r: c.r, g: c.g, b: c.b });
      this.torso.setColorAt(i, c);
      // head slightly lighter
      c.multiplyScalar(1.15);
      this.head.setColorAt(i, c);
    }
    if (this.torso.instanceColor) this.torso.instanceColor.needsUpdate = true;
    if (this.head.instanceColor) this.head.instanceColor.needsUpdate = true;
  }

  update(dt: number): void {
    const limit = HALF_MAP - 40;
    for (let i = 0; i < this.count; i++) {
      const p = this.peds[i];
      p.life += dt;
      p.turnCooldown -= dt;
      p.phase += dt * p.speed * 4.5;

      // Wander: occasional turn
      if (p.turnCooldown <= 0) {
        p.yaw += (Math.random() - 0.5) * 1.2;
        p.turnCooldown = 1.5 + Math.random() * 2.5;
      }
      // Soft boundary turn
      if (p.x < -limit || p.x > limit || p.z < -limit || p.z > limit) {
        p.yaw = Math.atan2(-p.x, -p.z) + (Math.random() - 0.5) * 0.5;
      }
      p.x += Math.sin(p.yaw) * p.speed * dt;
      p.z += Math.cos(p.yaw) * p.speed * dt;
      p.x = clamp(p.x, -limit, limit);
      p.z = clamp(p.z, -limit, limit);

      const swing = Math.sin(p.phase) * 0.45;
      this._q.setFromAxisAngle(this._axisY, p.yaw);
      this._s.set(1, 1, 1);

      // Torso
      this._p.set(p.x, 0, p.z);
      this._m.compose(this._p, this._q, this._s);
      this.torso.setMatrixAt(i, this._m);

      // Head (slight bob)
      this._p.set(p.x, Math.sin(p.phase * 2) * 0.01, p.z);
      this._m.compose(this._p, this._q, this._s);
      this.head.setMatrixAt(i, this._m);

      // Arms (pivot around shoulder)
      this.writeLimb(this.armL, i, p.x, p.z, p.yaw, -0.33, 1.25, 0, swing, 0.08);
      this.writeLimb(this.armR, i, p.x, p.z, p.yaw, 0.33, 1.25, 0, -swing, -0.08);
      // Legs
      this.writeLimb(this.legL, i, p.x, p.z, p.yaw, -0.12, 0.62, 0, -swing, 0);
      this.writeLimb(this.legR, i, p.x, p.z, p.yaw, 0.12, 0.62, 0, swing, 0);
    }

    this.torso.instanceMatrix.needsUpdate = true;
    this.head.instanceMatrix.needsUpdate = true;
    this.armL.instanceMatrix.needsUpdate = true;
    this.armR.instanceMatrix.needsUpdate = true;
    this.legL.instanceMatrix.needsUpdate = true;
    this.legR.instanceMatrix.needsUpdate = true;
  }

  private writeLimb(
    mesh: THREE.InstancedMesh, i: number,
    x: number, z: number, yaw: number,
    ox: number, oy: number, oz: number,
    swingX: number, swingZ: number
  ): void {
    // local offset rotated by yaw
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wx = x + ox * cos + oz * sin;
    const wz = z - ox * sin + oz * cos;
    this._p.set(wx, oy, wz);
    // rotation = yaw * swingX * swingZ
    this._q.setFromAxisAngle(this._axisY, yaw);
    this._q2.setFromAxisAngle(this._axisX, swingX);
    this._q.multiply(this._q2);
    this._q2.setFromAxisAngle(this._axisZ, swingZ);
    this._q.multiply(this._q2);
    this._s.set(1, 1, 1);
    this._m.compose(this._p, this._q, this._s);
    mesh.setMatrixAt(i, this._m);
  }
}
