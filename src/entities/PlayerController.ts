import * as THREE from 'three';
import { Input } from '../core/Input';
import { clamp, damp } from '../core/Pool';
import { ChameleonRig } from './chameleonRig';
import { POIS } from '../world/cityData';
import type { POI } from '../world/cityData';
import type { Collider } from '../world/CityBuilder';

export type CamMode = 'follow' | 'tactical';

export interface PlayerState {
  money: number;
  clues: number;
  objective: string;
  nearPoi: POI | null;
  hp: number;
  armor: number;
}

export class PlayerController {
  readonly rig: ChameleonRig;
  readonly state: PlayerState = { money: 250000, clues: 0, objective: 'Dirígete a la Sede DIB para recibir el informe.', nearPoi: null, hp: 100, armor: 35 };
  mode: CamMode = 'follow';
  sensitivity = 1;

  private velY = 0;
  private grounded = true;
  private speed = 0;
  private fallStartY = 0;
  private wasGrounded = true;
  private hitCooldown = 0;
  private spawn = new THREE.Vector3(-160, 0, -40);

  private camYaw = Math.PI * 0.25;
  private camPitch = 0.32;
  private camDist = 18;
  private camTarget = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private camDesired = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();
  private moveDir = new THREE.Vector3();

  private _axis = { x: 0, z: 0 };
  private _camFwd = new THREE.Vector3();
  private _camRight = new THREE.Vector3();
  private _up = new THREE.Vector3(0, 1, 0);

  constructor(rig: ChameleonRig, private input: Input, private camera: THREE.PerspectiveCamera, private colliders: Collider[]) {
    this.rig = rig;
    this.rig.position.copy(this.spawn);
    this.rig.rotationY = Math.PI * 0.5;
    this.camTarget.copy(this.rig.position);
  }

  get position(): THREE.Vector3 { return this.rig.position; }

  resetPosition(): void {
    this.rig.position.copy(this.spawn);
    this.velY = 0; this.speed = 0; this.grounded = true;
    this.state.hp = Math.max(this.state.hp, 60);
    this.camTarget.copy(this.rig.position);
  }

  applyDamage(amount: number): void {
    if (this.hitCooldown > 0 || amount <= 0) return;
    let dmg = amount;
    if (this.state.armor > 0) {
      const absorbed = Math.min(this.state.armor, dmg * 0.6);
      this.state.armor = Math.max(0, this.state.armor - absorbed);
      dmg -= absorbed;
    }
    this.state.hp = Math.max(0, this.state.hp - dmg);
    this.hitCooldown = 0.6;
    if (this.state.hp <= 0) this.respawn();
  }

  private respawn(): void {
    this.state.hp = 70;
    this.state.armor = Math.max(this.state.armor, 15);
    this.rig.position.copy(this.spawn);
    this.velY = 0; this.speed = 0; this.grounded = true;
    this.hitCooldown = 1.2;
    this.state.objective = 'Recuperado en punto seguro. Retoma la misión.';
  }

  update(dt: number): void {
    if (this.input.pressed('c')) this.mode = this.mode === 'follow' ? 'tactical' : 'follow';
    if (this.hitCooldown > 0) this.hitCooldown -= dt;
    this.updateCameraOrbit();
    this.updateMovement(dt);
    this.updateCamera(dt);
    this.updateInteraction();
  }

  private updateCameraOrbit(): void {
    if (this.input.pointerDown) {
      this.camYaw -= this.input.pointerDX * 0.005 * this.sensitivity;
      this.camPitch -= this.input.pointerDY * 0.004 * this.sensitivity;
    }
    this.camPitch = clamp(this.camPitch, 0.12, 1.15);
    if (this.input.wheelDelta !== 0) {
      this.camDist += this.input.wheelDelta * 0.02;
      this.camDist = clamp(this.camDist, 7, 55);
    }
  }

  private updateMovement(dt: number): void {
    this._axis.x = 0; this._axis.z = 0;
    this.input.moveAxis(this._axis);
    const running = this.input.down('shift');
    const maxSpeed = running ? 9.2 : 4.8;
    const accel = this.grounded ? 38 : 10;
    const friction = this.grounded ? 10 : 1.5;

    // Camera-relative direction: forward is where camera looks (toward target), projected on XZ
    this.camera.getWorldDirection(this._camFwd);
    this._camFwd.y = 0;
    if (this._camFwd.lengthSq() < 0.0001) this._camFwd.set(0, 0, -1);
    this._camFwd.normalize();
    this._camRight.crossVectors(this._camFwd, this._up).normalize();

    // Input: W => axis.z = -1, so forward contribution is -axis.z
    this.moveDir.set(0, 0, 0);
    this.moveDir.addScaledVector(this._camFwd, -this._axis.z);
    this.moveDir.addScaledVector(this._camRight, this._axis.x);
    const hasInput = this.moveDir.lengthSq() > 0.0001;
    if (hasInput) this.moveDir.normalize();

    const targetSpeed = hasInput ? maxSpeed : 0;
    this.speed = damp(this.speed, targetSpeed, hasInput ? accel * 0.25 : friction, dt);
    if (this.speed < 0.02) this.speed = 0;

    if (hasInput) {
      const targetYaw = Math.atan2(this.moveDir.x, this.moveDir.z);
      let dy = targetYaw - this.rig.rotationY;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.rig.rotationY += dy * Math.min(1, dt * 12);
    }

    // Horizontal move with slide: try X then Z
    if (this.speed > 0) {
      const dx = (hasInput ? this.moveDir.x : Math.sin(this.rig.rotationY)) * this.speed * dt;
      const dz = (hasInput ? this.moveDir.z : Math.cos(this.rig.rotationY)) * this.speed * dt;
      if (hasInput) {
        this.rig.position.x += dx; this.resolveCollisions();
        this.rig.position.z += dz; this.resolveCollisions();
      }
    }

    // Jump / gravity
    if (this.grounded && this.input.pressed(' ')) {
      this.velY = 7.8;
      this.grounded = false;
      this.fallStartY = this.rig.position.y;
    }
    if (this.grounded) this.fallStartY = this.rig.position.y;
    this.wasGrounded = this.grounded;
    this.velY -= 20 * dt;
    if (this.velY < -30) this.velY = -30;
    this.rig.position.y += this.velY * dt;
    if (this.rig.position.y <= 0) {
      // landing
      if (!this.wasGrounded) {
        const fallDist = this.fallStartY - this.rig.position.y;
        if (fallDist > 6) this.applyDamage((fallDist - 6) * 6);
      }
      this.rig.position.y = 0;
      this.velY = 0;
      this.grounded = true;
    } else {
      // landed on top of a collider?
      const top = this.groundHeightAt(this.rig.position.x, this.rig.position.z);
      if (this.velY <= 0 && this.rig.position.y <= top && this.fallStartY >= top - 0.1) {
        if (!this.wasGrounded) {
          const fallDist = this.fallStartY - top;
          if (fallDist > 6) this.applyDamage((fallDist - 6) * 6);
        }
        this.rig.position.y = top;
        this.velY = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
    }

    this.rig.update(dt, hasInput ? this.speed : 0, this.grounded);
  }

  private groundHeightAt(x: number, z: number): number {
    // Small platforms aren't used now; buildings are solid walls. Keep 0.
    // (Future: allow standing on low props by returning collider.h when inside footprint)
    let h = 0;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.h > 3) continue; // only low props could be standable
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
        if (c.h > h) h = c.h;
      }
    }
    return h;
  }

  private resolveCollisions(): void {
    const r = 0.72;
    let px = this.rig.position.x;
    let pz = this.rig.position.z;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (this.rig.position.y > c.h + 0.4) continue;
      const nx = clamp(px, c.minX, c.maxX);
      const nz = clamp(pz, c.minZ, c.maxZ);
      const dx = px - nx;
      const dz = pz - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r && d2 > 0.00001) {
        const d = Math.sqrt(d2);
        const push = r - d;
        px += (dx / d) * push;
        pz += (dz / d) * push;
      } else if (d2 <= 0.00001) {
        const left = px - c.minX; const right = c.maxX - px;
        const down = pz - c.minZ; const up = c.maxZ - pz;
        const minPen = Math.min(left, right, down, up);
        if (minPen === left) px = c.minX - r;
        else if (minPen === right) px = c.maxX + r;
        else if (minPen === down) pz = c.minZ - r;
        else pz = c.maxZ + r;
      }
    }
    this.rig.position.x = clamp(px, -490, 490);
    this.rig.position.z = clamp(pz, -490, 490);
  }

  private updateCamera(dt: number): void {
    this.camTarget.lerp(this.rig.position, 1 - Math.exp(-6 * dt));
    if (this.mode === 'tactical') {
      this.lookTarget.set(this.camTarget.x, 0, this.camTarget.z);
      this.camPos.set(this.camTarget.x + 0.1, 95, this.camTarget.z + 28);
      this.camera.position.lerp(this.camPos, 1 - Math.exp(-4 * dt));
      this.camera.lookAt(this.lookTarget);
      return;
    }
    const yaw = this.camYaw;
    const pitch = this.camPitch;
    const dist = this.camDist;
    const cosP = Math.cos(pitch);
    this.camDesired.set(
      this.camTarget.x + Math.sin(yaw) * cosP * dist,
      this.camTarget.y + 2.5 + Math.sin(pitch) * dist,
      this.camTarget.z + Math.cos(yaw) * cosP * dist
    );
    // Simple camera collision: pull camera in if desired point is inside a building volume
    const safeDist = this.safeCameraDistance(this.camTarget, this.camDesired, dist);
    const k = safeDist / Math.max(dist, 0.001);
    this.camPos.set(
      this.camTarget.x + (this.camDesired.x - this.camTarget.x) * k,
      this.camTarget.y + 2.5 + (this.camDesired.y - (this.camTarget.y + 2.5)) * k,
      this.camTarget.z + (this.camDesired.z - this.camTarget.z) * k
    );
    this.camera.position.lerp(this.camPos, 1 - Math.exp(-6 * dt));
    this.lookTarget.set(this.camTarget.x, this.camTarget.y + 1.8, this.camTarget.z);
    this.camera.lookAt(this.lookTarget);
  }

  private safeCameraDistance(target: THREE.Vector3, desired: THREE.Vector3, maxDist: number): number {
    // Sample along the ray and stop if inside a collider AABB (with margin)
    const steps = 10;
    let safe = maxDist;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const x = target.x + (desired.x - target.x) * t;
      const y = (target.y + 2.5) + (desired.y - (target.y + 2.5)) * t;
      const z = target.z + (desired.z - target.z) * t;
      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        if (y > c.h + 0.5) continue;
        if (x > c.minX - 0.6 && x < c.maxX + 0.6 && z > c.minZ - 0.6 && z < c.maxZ + 0.6) {
          safe = Math.min(safe, maxDist * (s - 1) / steps);
          return Math.max(2.5, safe);
        }
      }
    }
    return safe;
  }

  private updateInteraction(): void {
    let nearest: POI | null = null;
    let best = 9999;
    const px = this.rig.position.x;
    const pz = this.rig.position.z;
    for (let i = 0; i < POIS.length; i++) {
      const p = POIS[i];
      const dx = px - p.x; const dz = pz - p.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d < p.radius && d < best) { best = d; nearest = p; }
    }
    this.state.nearPoi = nearest;
  }
}
