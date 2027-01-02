import * as THREE from 'three';

// Reusable scratch objects to avoid per-frame allocations.
export const TMP = {
  v1: new THREE.Vector3(),
  v2: new THREE.Vector3(),
  v3: new THREE.Vector3(),
  m4: new THREE.Matrix4(),
  q: new THREE.Quaternion(),
  q2: new THREE.Quaternion(),
  euler: new THREE.Euler(),
  color: new THREE.Color(),
  box3: new THREE.Box3(),
  // second matrix for composed transforms
  m4b: new THREE.Matrix4(),
  scale: new THREE.Vector3(1, 1, 1),
};

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

// Small generic pool.
export class Pool<T> {
  private free: T[] = [];
  private create: () => T;
  private reset: (item: T) => void;
  constructor(create: () => T, reset: (item: T) => void, prewarm = 0) {
    this.create = create;
    this.reset = reset;
    for (let i = 0; i < prewarm; i++) this.free.push(create());
  }
  get(): T { return this.free.pop() ?? this.create(); }
  release(item: T): void { this.reset(item); this.free.push(item); }
}
