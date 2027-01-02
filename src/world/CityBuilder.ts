import * as THREE from 'three';
import { ChunkManager } from '../core/ChunkManager';
import { TMP } from '../core/Pool';
import {
  BlockDef, PropDef, POIS, PALETTE, CHUNK_SIZE, HALF_MAP, CHUNK_COUNT, MAP_SIZE,
  buildBlocks, buildRoads, buildProps,
} from './cityData';

export interface Collider {
  minX: number; minZ: number; maxX: number; maxZ: number; h: number;
}

/** Builds the static city: roads, buildings (instanced per chunk), props, POI markers. */
export class CityBuilder {
  readonly colliders: Collider[] = [];
  readonly poiMarkers: THREE.Object3D[] = [];
  private scene: THREE.Scene;
  private chunkGroups: Map<string, THREE.Group> = new Map();

  constructor(scene: THREE.Scene, chunkManager: ChunkManager) {
    this.scene = scene;
    this.buildGround();
    this.buildRoadMeshes();
    const blocks = buildBlocks();
    const props = buildProps();
    this.buildBuildingChunks(blocks);
    this.buildPropChunks(props);
    this.buildPoiMarkers();

    // Hook chunk visibility
    chunkManager.onChange((cx, cz, active) => {
      const g = this.chunkGroups.get(cx + ',' + cz);
      if (g) g.visible = active;
    });
  }

  /** Call once after ChunkManager initial update isn't possible; we sync manually. */
  syncVisibility(chunkManager: ChunkManager): void {
    for (let cz = 0; cz < CHUNK_COUNT; cz++) {
      for (let cx = 0; cx < CHUNK_COUNT; cx++) {
        const g = this.chunkGroups.get(cx + ',' + cz);
        if (g) g.visible = chunkManager.isActive(cx, cz);
      }
    }
  }

  private ensureChunkGroup(cx: number, cz: number): THREE.Group {
    const key = cx + ',' + cz;
    let g = this.chunkGroups.get(key);
    if (!g) {
      g = new THREE.Group();
      g.name = `chunk-${key}`;
      g.visible = false;
      this.scene.add(g);
      this.chunkGroups.set(key, g);
    }
    return g;
  }

  private buildGround(): void {
    // Sidewalk slabs per block cell for visual rhythm (few meshes)
    const mat = new THREE.MeshStandardMaterial({ color: PALETTE.sidewalk, roughness: 1 });
    const geo = new THREE.PlaneGeometry(100, 100);
    for (let gx = -3; gx < 3; gx++) {
      for (let gz = -3; gz < 3; gz++) {
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(gx * 128 + 64, 0.01, gz * 128 + 64);
        this.scene.add(m);
      }
    }
  }

  private buildRoadMeshes(): void {
    const mat = new THREE.MeshStandardMaterial({ color: PALETTE.road, roughness: 0.95, metalness: 0.05 });
    for (const r of buildRoads()) {
      const geo = new THREE.PlaneGeometry(r.w, r.d);
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(r.x, 0.02, r.z);
      this.scene.add(m);
    }
    // Center line accents (cyan/amber subtle) - a few thin strips
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x3a4f6a });
    for (let i = -3; i <= 3; i++) {
      const pos = i * 128;
      const h = new THREE.Mesh(new THREE.PlaneGeometry(MAP_SIZE, 0.7), lineMat);
      h.rotation.x = -Math.PI / 2; h.position.set(0, 0.03, pos);
      this.scene.add(h);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(0.7, MAP_SIZE), lineMat);
      v.rotation.x = -Math.PI / 2; v.position.set(pos, 0.03, 0);
      this.scene.add(v);
    }
  }

  private buildBuildingChunks(blocks: BlockDef[]): void {
    // Group blocks by chunk
    const byChunk = new Map<string, BlockDef[]>();
    for (const b of blocks) {
      const k = b.chunkX + ',' + b.chunkZ;
      let arr = byChunk.get(k); if (!arr) { arr = []; byChunk.set(k, arr); }
      arr.push(b);
      // collision box
      this.colliders.push({
        minX: b.x - b.w / 2, maxX: b.x + b.w / 2,
        minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2,
        h: b.h,
      });
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    // translate so base sits on y=0
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1 });

    for (const [key, list] of byChunk) {
      const [cx, cz] = key.split(',').map(Number);
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      const color = new THREE.Color();
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        TMP.m4.identity();
        TMP.scale.set(b.w, b.h, b.d);
        TMP.m4.compose(TMP.v1.set(b.x, 0, b.z), TMP.q.identity(), TMP.scale);
        mesh.setMatrixAt(i, TMP.m4);
        color.setHex(b.color);
        // Slight emissive tint for DIB building via brighter vertex color
        if (b.kind === 'dib') color.lerp(new THREE.Color(PALETTE.accentCyan), 0.25);
        mesh.setColorAt(i, color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.ensureChunkGroup(cx, cz).add(mesh);

      // Roof accent for DIB
      for (const b of list) {
        if (b.kind !== 'dib') continue;
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(b.w * 0.7, 0.6, b.d * 0.7),
          new THREE.MeshStandardMaterial({ color: PALETTE.accentCyan, emissive: 0x1a6f8f, emissiveIntensity: 0.8, roughness: 0.4 })
        );
        roof.position.set(b.x, b.h + 0.3, b.z);
        this.ensureChunkGroup(cx, cz).add(roof);
      }
    }
  }

  private buildPropChunks(props: PropDef[]): void {
    const byChunk = new Map<string, PropDef[]>();
    for (const p of props) {
      const k = p.chunkX + ',' + p.chunkZ;
      let arr = byChunk.get(k); if (!arr) { arr = []; byChunk.set(k, arr); }
      arr.push(p);
    }
    // Trees: trunk (cylinder) + crown (sphere) as two instanced meshes per chunk
    const trunkGeo = new THREE.CylinderGeometry(0.5, 0.7, 2.2, 6);
    trunkGeo.translate(0, 1.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: 1 });
    const crownGeo = new THREE.SphereGeometry(2.2, 7, 6);
    crownGeo.translate(0, 3.6, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2f7a55, roughness: 1 });
    // Lamps: pole + head
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 5, 6);
    poleGeo.translate(0, 2.5, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x6b7c93, roughness: 0.6, metalness: 0.4 });
    const headGeo = new THREE.SphereGeometry(0.35, 6, 6);
    headGeo.translate(0, 5.1, 0);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffcc66, emissiveIntensity: 1.5, roughness: 0.3 });

    for (const [key, list] of byChunk) {
      const [cx, cz] = key.split(',').map(Number);
      const trees = list.filter(p => p.type === 'tree');
      const lamps = list.filter(p => p.type === 'lamp');
      const group = this.ensureChunkGroup(cx, cz);

      if (trees.length > 0) {
        const tMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
        const cMesh = new THREE.InstancedMesh(crownGeo, crownMat, trees.length);
        for (let i = 0; i < trees.length; i++) {
          const p = trees[i];
          const s = 0.8 + (Math.abs(Math.sin(p.x * 1.3 + p.z)) * 0.4);
          TMP.m4.identity(); TMP.scale.set(s, s, s);
          TMP.m4.compose(TMP.v1.set(p.x, 0, p.z), TMP.q.identity(), TMP.scale);
          tMesh.setMatrixAt(i, TMP.m4);
          cMesh.setMatrixAt(i, TMP.m4);
        }
        tMesh.instanceMatrix.needsUpdate = true;
        cMesh.instanceMatrix.needsUpdate = true;
        group.add(tMesh); group.add(cMesh);
      }

      if (lamps.length > 0) {
        const pMesh = new THREE.InstancedMesh(poleGeo, poleMat, lamps.length);
        const hMesh = new THREE.InstancedMesh(headGeo, headMat, lamps.length);
        for (let i = 0; i < lamps.length; i++) {
          const p = lamps[i];
          TMP.m4.identity(); TMP.scale.set(1, 1, 1);
          TMP.m4.compose(TMP.v1.set(p.x, 0, p.z), TMP.q.identity(), TMP.scale);
          pMesh.setMatrixAt(i, TMP.m4);
          hMesh.setMatrixAt(i, TMP.m4);
        }
        pMesh.instanceMatrix.needsUpdate = true;
        hMesh.instanceMatrix.needsUpdate = true;
        group.add(pMesh); group.add(hMesh);
      }
    }
  }

  private buildPoiMarkers(): void {
    for (const poi of POIS) {
      // Ground ring (cyan/amber accent) - cheap visual cue
      const ringGeo = new THREE.RingGeometry(poi.radius * 0.6, poi.radius * 0.7, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(poi.color), transparent: true, opacity: 0.6, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(poi.x, 0.06, poi.z);
      this.scene.add(ring);
      this.poiMarkers.push(ring);

      // Vertical beacon for DIB / key POIs
      if (poi.type === 'dib' || poi.type === 'transport') {
        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 10, 8),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(poi.color), transparent: true, opacity: 0.35 })
        );
        beacon.position.set(poi.x, 5, poi.z);
        this.scene.add(beacon);
        this.poiMarkers.push(beacon);
      }
    }
  }
}
