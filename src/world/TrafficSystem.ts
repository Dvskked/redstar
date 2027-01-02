import * as THREE from 'three';
import { buildLanes, Lane, POIS } from './cityData';
import { TMP } from '../core/Pool';

interface Car {
  laneIndex: number;
  t: number; // distance along lane polyline
  speed: number;
}

interface LaneRuntime {
  lane: Lane;
  points: { x: number; z: number }[];
  segLen: number[];
  total: number;
}

/** Simple traffic on waypoint loops using InstancedMesh per vehicle kind. */
export class TrafficSystem {
  private scene: THREE.Scene;
  private lanes: LaneRuntime[] = [];
  private cars: Car[] = [];
  private meshes: Map<string, THREE.InstancedMesh> = new Map();
  private carKind: string[] = []; // parallel to cars: kind
  private kindIndex: Map<string, number[]> = new Map(); // kind -> car indices
  // Reusable
  private _pos = new THREE.Vector3();
  private _dir = new THREE.Vector3();
  private _look = new THREE.Vector3();
  private _quat = new THREE.Quaternion();
  private _scale = new THREE.Vector3();
  private _up = new THREE.Vector3(0, 1, 0);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const lanes = buildLanes();
    for (const lane of lanes) this.lanes.push(this.buildLaneRuntime(lane));
    this.spawnCars();
    this.buildMeshes();
  }

  private buildLaneRuntime(lane: Lane): LaneRuntime {
    const pts = lane.points;
    const segLen: number[] = [];
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      segLen.push(len);
      total += len;
    }
    return { lane, points: pts, segLen, total };
  }

  private spawnCars(): void {
    // Spawn a few cars per lane
    for (let li = 0; li < this.lanes.length; li++) {
      const lr = this.lanes[li];
      const count = lr.lane.kind === 'metro' ? 2 : 4;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * lr.total;
        const base = lr.lane.kind === 'metro' ? 7 : lr.lane.kind === 'taxi' ? 11 : 9;
        const speed = base + (i % 2) * 1.5;
        this.cars.push({ laneIndex: li, t, speed });
        this.carKind.push(lr.lane.kind);
      }
    }
    // Build kind index
    for (let i = 0; i < this.cars.length; i++) {
      const k = this.carKind[i];
      let arr = this.kindIndex.get(k); if (!arr) { arr = []; this.kindIndex.set(k, arr); }
      arr.push(i);
    }
  }

  private buildMeshes(): void {
    const defs: Record<string, { color: number; emissive: number; w: number; h: number; d: number }> = {
      taxi:   { color: 0xf2c230, emissive: 0x332800, w: 2.1, h: 1.5, d: 4.2 },
      metro:  { color: 0xd64545, emissive: 0x2a0a0a, w: 2.6, h: 2.4, d: 8.5 },
      sedan:  { color: 0x7a8a9e, emissive: 0x0a0f18, w: 2.0, h: 1.4, d: 4.0 },
    };
    for (const [kind, def] of Object.entries(defs)) {
      const indices = this.kindIndex.get(kind);
      if (!indices || indices.length === 0) continue;
      const geo = new THREE.BoxGeometry(def.w, def.h, def.d);
      geo.translate(0, def.h / 2, 0);
      const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, metalness: 0.2, emissive: def.emissive, emissiveIntensity: 0.4 });
      const mesh = new THREE.InstancedMesh(geo, mat, indices.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(mesh);
      this.meshes.set(kind, mesh);
    }
  }

  /** Traffic light phase: green for EW, red for NS (alternating). */
  private ewGreen(time: number): boolean {
    return Math.floor(time / 8) % 2 === 0; // 8s phases
  }

  /** Returns impact speed (>0) if a car overlaps the point (XZ). No allocations. */
  hitTest(x: number, z: number, radius: number): number {
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      const lr = this.lanes[car.laneIndex];
      this.sampleLane(lr, car.t, this._pos, this._dir);
      const dx = x - this._pos.x;
      const dz = z - this._pos.z;
      // rough car footprint
      const rr = radius + (lr.lane.kind === 'metro' ? 2.2 : 1.4);
      if (dx * dx + dz * dz < rr * rr) return car.speed;
    }
    return 0;
  }

  private isNearIntersection(x: number, z: number): boolean {
    // Major intersections around grid crossings (multiples of 128 near y=0/128/256 and x=-128/128)
    const gx = Math.abs(((x % 128) + 128) % 128);
    const gz = Math.abs(((z % 128) + 128) % 128);
    const nearX = gx < 18 || gx > 110;
    const nearZ = gz < 18 || gz > 110;
    return nearX && nearZ;
  }

  private sampleLane(lr: LaneRuntime, t: number, outPos: THREE.Vector3, outDir: THREE.Vector3): void {
    let dist = t % lr.total;
    if (dist < 0) dist += lr.total;
    for (let i = 0; i < lr.points.length; i++) {
      const seg = lr.segLen[i];
      const a = lr.points[i];
      const b = lr.points[(i + 1) % lr.points.length];
      if (dist <= seg || i === lr.points.length - 1) {
        const f = seg > 0.0001 ? dist / seg : 0;
        outPos.set(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f);
        outDir.set(b.x - a.x, 0, b.z - a.z);
        if (outDir.lengthSq() < 0.0001) outDir.set(0, 0, 1);
        outDir.normalize();
        return;
      }
      dist -= seg;
    }
    const a = lr.points[0];
    outPos.set(a.x, 0, a.z);
    outDir.set(1, 0, 0);
  }

  update(dt: number, time: number): void {
    const ewGreen = this.ewGreen(time);

    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      const lr = this.lanes[car.laneIndex];
      // sample current position to decide stop
      this.sampleLane(lr, car.t, this._pos, this._dir);
      let stop = false;
      if (this.isNearIntersection(this._pos.x, this._pos.z)) {
        const laneIsEW = Math.abs(this._dir.x) > Math.abs(this._dir.z);
        if (laneIsEW !== ewGreen) {
          // approaching red: only stop if close to center of intersection band
          const gx = Math.abs(((this._pos.x % 128) + 128) % 128);
          const gz = Math.abs(((this._pos.z % 128) + 128) % 128);
          const nearCenter = (gx < 14 || gx > 114) && (gz < 14 || gz > 114);
          if (nearCenter) stop = true;
        }
      }
      if (!stop) {
        car.t += car.speed * dt;
        if (car.t >= lr.total) car.t -= lr.total;
      }
    }

    // Write instance matrices per kind
    for (const [kind, indices] of this.kindIndex) {
      const mesh = this.meshes.get(kind);
      if (!mesh) continue;
      for (let j = 0; j < indices.length; j++) {
        const car = this.cars[indices[j]];
        const lr = this.lanes[car.laneIndex];
        this.sampleLane(lr, car.t, this._pos, this._dir);
        this._look.copy(this._pos).add(this._dir);
        TMP.m4.identity();
        // Build rotation from direction
        const angle = Math.atan2(this._dir.x, this._dir.z);
        this._quat.setFromAxisAngle(this._up, angle);
        this._scale.set(1, 1, 1);
        TMP.m4.compose(this._pos, this._quat, this._scale);
        mesh.setMatrixAt(j, TMP.m4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
