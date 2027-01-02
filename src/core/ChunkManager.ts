import { CHUNK_COUNT, CHUNK_SIZE, HALF_MAP } from '../world/cityData';

export type ChunkListener = (cx: number, cz: number, active: boolean) => void;

/**
 * Tracks which chunks are active around a focus point.
 * Chunk coords are 0..CHUNK_COUNT-1. Uses numeric keys to avoid allocations.
 */
export class ChunkManager {
  radius: number;
  private active = new Set<number>();
  private listeners: ChunkListener[] = [];
  private next = new Set<number>();
  private lastFx = 99999;
  private lastFz = 99999;

  constructor(radius = 2) {
    this.radius = radius;
  }

  onChange(fn: ChunkListener): void { this.listeners.push(fn); }
  setRadius(r: number): void { this.radius = Math.max(1, Math.min(4, r | 0)); this.lastFx = 99999; }

  private key(cx: number, cz: number): number { return cz * CHUNK_COUNT + cx; }

  /** Update active chunks based on world position. Returns true if changed. */
  update(focusX: number, focusZ: number): boolean {
    const ccx = Math.floor((focusX + HALF_MAP) / CHUNK_SIZE);
    const ccz = Math.floor((focusZ + HALF_MAP) / CHUNK_SIZE);
    if (ccx === this.lastFx && ccz === this.lastFz) return false;
    this.lastFx = ccx; this.lastFz = ccz;
    const r = this.radius;
    this.next.clear();
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const cx = ccx + dx;
        const cz = ccz + dz;
        if (cx < 0 || cz < 0 || cx >= CHUNK_COUNT || cz >= CHUNK_COUNT) continue;
        this.next.add(this.key(cx, cz));
      }
    }
    let changed = false;
    // Deactivate chunks that left
    for (const k of this.active) {
      if (!this.next.has(k)) {
        this.active.delete(k);
        const cx = k % CHUNK_COUNT;
        const cz = (k / CHUNK_COUNT) | 0;
        for (let i = 0; i < this.listeners.length; i++) this.listeners[i](cx, cz, false);
        changed = true;
      }
    }
    // Activate new chunks
    for (const k of this.next) {
      if (!this.active.has(k)) {
        this.active.add(k);
        const cx = k % CHUNK_COUNT;
        const cz = (k / CHUNK_COUNT) | 0;
        for (let i = 0; i < this.listeners.length; i++) this.listeners[i](cx, cz, true);
        changed = true;
      }
    }
    return changed;
  }

  isActive(cx: number, cz: number): boolean {
    return this.active.has(this.key(cx, cz));
  }
}
