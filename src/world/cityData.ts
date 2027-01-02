// City data for "RED STAR" - Bucaramanga (DIB)
// Grid-based, data-driven. Units are meters-ish (1u ~ 1m).

export type PoiType = 'dib' | 'poi' | 'transport' | 'park';

export interface POI {
  id: string;
  name: string;
  type: PoiType;
  x: number;
  z: number;
  radius: number; // interaction radius
  color: string;
  landmark: string;
}

export interface BlockDef {
  id: string;
  // block footprint (axis-aligned box) in world coords
  x: number; z: number; w: number; d: number;
  h: number; // building height
  color: number;
  chunkX: number; chunkZ: number;
  kind: 'building' | 'park' | 'dib';
}

export interface RoadDef {
  x: number; z: number; w: number; d: number;
  dir: 'ns' | 'ew';
}

export interface PropDef {
  x: number; z: number; type: 'tree' | 'lamp'; chunkX: number; chunkZ: number;
}

export const CHUNK_SIZE = 128;
export const MAP_SIZE = 1024; // 8x8 chunks
export const HALF_MAP = MAP_SIZE / 2;
export const CHUNK_COUNT = MAP_SIZE / CHUNK_SIZE; // 8

export const PALETTE = {
  bg: 0x0b111e,
  fog: 0x1a1f4d,
  road: 0x1f2a3a,
  roadLine: 0x6f86a6,
  sidewalk: 0x2a3445,
  buildingA: 0x2b3a55,
  buildingB: 0x364766,
  buildingC: 0x23314a,
  accentCyan: 0x7ff3ff,
  accentAmber: 0xffcc66,
  park: 0x1f5a45,
  dib: 0x2a6f8f,
};

export const POIS: POI[] = [
  { id: 'dib', name: 'Sede DIB', type: 'dib', x: -120, z: -80, radius: 18, color: '#7ff3ff', landmark: 'Centro de inteligencia' },
  { id: 'casa', name: 'Casa Andrés', type: 'poi', x: -320, z: -260, radius: 10, color: '#ffcc66', landmark: 'Vivienda del agente' },
  { id: 'estadio', name: 'Estadio A. Montanini', type: 'poi', x: 260, z: 180, radius: 28, color: '#ffcc66', landmark: 'Estadio Alfonso López / Montanini' },
  { id: 'flora', name: 'Parque La Flora', type: 'park', x: 300, z: -220, radius: 26, color: '#6ee7a0', landmark: 'Zona verde norte' },
  { id: 'garcia', name: 'Parque García Rovira', type: 'park', x: -40, z: 220, radius: 22, color: '#6ee7a0', landmark: 'Parque central' },
  { id: 'cabecera', name: 'CC Cabecera', type: 'poi', x: 320, z: -40, radius: 22, color: '#ffcc66', landmark: 'Centro comercial Cabecera' },
  { id: 'metro', name: 'Estación Metrolínea', type: 'transport', x: -280, z: 120, radius: 18, color: '#ff8a5c', landmark: 'Parada principal' },
  { id: 'mirador', name: 'Mirador', type: 'poi', x: -60, z: -360, radius: 16, color: '#ffcc66', landmark: 'Mirador de la ciudad' },
];

// Helper: get chunk indices for a world position
export function chunkOf(x: number, z: number): { cx: number; cz: number } {
  const cx = Math.floor((x + HALF_MAP) / CHUNK_SIZE);
  const cz = Math.floor((z + HALF_MAP) / CHUNK_SIZE);
  return {
    cx: Math.max(0, Math.min(CHUNK_COUNT - 1, cx)),
    cz: Math.max(0, Math.min(CHUNK_COUNT - 1, cz)),
  };
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Generate road grid (avenues & streets)
export function buildRoads(): RoadDef[] {
  const roads: RoadDef[] = [];
  // Main avenues (east-west) and streets (north-south) every 128u forming blocks
  for (let i = -3; i <= 3; i++) {
    const pos = i * 128;
    roads.push({ x: 0, z: pos, w: MAP_SIZE, d: 18, dir: 'ew' }); // horizontal avenue
    roads.push({ x: pos, z: 0, w: 18, d: MAP_SIZE, dir: 'ns' }); // vertical street
  }
  // A couple of diagonal-ish feel via extra avenues
  roads.push({ x: 0, z: 64, w: MAP_SIZE, d: 12, dir: 'ew' });
  roads.push({ x: 64, z: 0, w: 12, d: MAP_SIZE, dir: 'ns' });
  return roads;
}

// Generate city blocks with buildings placed on a grid, leaving space for roads and POIs
export function buildBlocks(): BlockDef[] {
  const blocks: BlockDef[] = [];
  const colors = [PALETTE.buildingA, PALETTE.buildingB, PALETTE.buildingC];
  let id = 0;
  for (let gx = -3; gx < 3; gx++) {
    for (let gz = -3; gz < 3; gz++) {
      const baseX = gx * 128 + 64;
      const baseZ = gz * 128 + 64;
      // 2x2 buildings per block cell
      for (let bx = 0; bx < 2; bx++) {
        for (let bz = 0; bz < 2; bz++) {
          const x = baseX + (bx === 0 ? -26 : 26);
          const z = baseZ + (bz === 0 ? -26 : 26);
          // Skip if too close to a POI (leave space for landmark)
          let skip = false;
          for (const p of POIS) {
            const dx = x - p.x; const dz = z - p.z;
            if (dx * dx + dz * dz < (p.radius + 18) * (p.radius + 18)) { skip = true; break; }
          }
          if (skip) continue;
          const rnd = hash(id * 13.7);
          const w = 28 + rnd * 16;
          const d = 28 + hash(id * 7.3) * 16;
          const h = 10 + rnd * 38;
          const { cx, cz } = chunkOf(x, z);
          blocks.push({
            id: `b${id++}`, x, z, w, d, h,
            color: colors[id % colors.length],
            chunkX: cx, chunkZ: cz,
            kind: 'building',
          });
        }
      }
    }
  }
  // DIB building (special, larger)
  const dib = POIS.find(p => p.id === 'dib')!;
  const dibChunk = chunkOf(dib.x, dib.z);
  blocks.push({ id: 'dib-hq', x: dib.x, z: dib.z, w: 34, d: 28, h: 26, color: PALETTE.dib, chunkX: dibChunk.cx, chunkZ: dibChunk.cz, kind: 'dib' });
  return blocks;
}

export function buildProps(): PropDef[] {
  const props: PropDef[] = [];
  // Trees around parks
  for (const p of POIS.filter(p => p.type === 'park')) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = p.radius * (0.4 + (i % 3) * 0.18);
      const x = p.x + Math.cos(a) * r;
      const z = p.z + Math.sin(a) * r;
      const { cx, cz } = chunkOf(x, z);
      props.push({ x, z, type: 'tree', chunkX: cx, chunkZ: cz });
    }
  }
  // Lampposts along main avenues
  for (let i = -3; i <= 3; i++) {
    for (let t = -480; t <= 480; t += 64) {
      const pos = i * 128;
      for (const [x, z] of [[t, pos + 12], [pos + 12, t]] as [number, number][]) {
        const { cx, cz } = chunkOf(x, z);
        props.push({ x, z, type: 'lamp', chunkX: cx, chunkZ: cz });
      }
    }
  }
  // A few trees near Casa Andrés / Mirador
  for (const id of ['casa', 'mirador']) {
    const p = POIS.find(pp => pp.id === id)!;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = p.x + Math.cos(a) * 12;
      const z = p.z + Math.sin(a) * 12;
      const { cx, cz } = chunkOf(x, z);
      props.push({ x, z, type: 'tree', chunkX: cx, chunkZ: cz });
    }
  }
  return props;
}

// Traffic lanes (simple waypoint loops along main roads)
export interface Lane {
  id: string;
  points: { x: number; z: number }[];
  kind: 'taxi' | 'metro' | 'sedan';
}

export function buildLanes(): Lane[] {
  const y1 = -128; const y2 = 0; const y3 = 128; const y4 = 256;
  const L = -440; const R = 440;
  return [
    { id: 'taxi-ew-1', kind: 'taxi', points: [{ x: L, z: y2 - 5 }, { x: R, z: y2 - 5 }, { x: R, z: y2 - 2 }, { x: L, z: y2 - 2 }] },
    { id: 'taxi-ew-2', kind: 'taxi', points: [{ x: R, z: y3 + 5 }, { x: L, z: y3 + 5 }, { x: L, z: y3 + 2 }, { x: R, z: y3 + 2 }] },
    { id: 'sedan-ns-1', kind: 'sedan', points: [{ x: -128 - 5, z: L }, { x: -128 - 5, z: R }, { x: -128 - 2, z: R }, { x: -128 - 2, z: L }] },
    { id: 'sedan-ns-2', kind: 'sedan', points: [{ x: 128 + 5, z: R }, { x: 128 + 5, z: L }, { x: 128 + 2, z: L }, { x: 128 + 2, z: R }] },
    { id: 'metro-ew', kind: 'metro', points: [{ x: L, z: y4 - 5 }, { x: R, z: y4 - 5 }, { x: R, z: y4 - 2 }, { x: L, z: y4 - 2 }] },
    { id: 'sedan-ew-3', kind: 'sedan', points: [{ x: R, z: y1 + 5 }, { x: L, z: y1 + 5 }, { x: L, z: y1 + 2 }, { x: R, z: y1 + 2 }] },
  ];
}
