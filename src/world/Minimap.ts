import { POIS, buildBlocks, MAP_SIZE, HALF_MAP } from './cityData';
import { BlockDef } from './cityData';

export interface MinimapEntity {
  x: number; z: number; color: string; size: number;
}

/**
 * Lightweight 2D minimap rendered from cityData.
 * No per-frame allocations (reuses static block list).
 */
export class Minimap {
  private ctx: CanvasRenderingContext2D;
  private w: number;
  private h: number;
  private blocks: BlockDef[];
  private staticDrawn = false;
  // offscreen cache for static layer
  private staticCanvas: HTMLCanvasElement;
  private staticCtx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.w = canvas.width;
    this.h = canvas.height;
    this.blocks = buildBlocks();
    this.staticCanvas = document.createElement('canvas');
    this.staticCanvas.width = this.w;
    this.staticCanvas.height = this.h;
    this.staticCtx = this.staticCanvas.getContext('2d')!;
    this.drawStatic();
  }

  private worldToMap(x: number, z: number, out: { x: number; y: number }): void {
    out.x = ((x + HALF_MAP) / MAP_SIZE) * this.w;
    out.y = ((z + HALF_MAP) / MAP_SIZE) * this.h;
  }

  private drawStatic(): void {
    const ctx = this.staticCtx;
    const w = this.w; const h = this.h;
    ctx.clearRect(0, 0, w, h);
    // background
    ctx.fillStyle = '#0f1726';
    ctx.fillRect(0, 0, w, h);

    // roads (grid lines)
    ctx.strokeStyle = '#243247';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      const p = ((i * 128 + HALF_MAP) / MAP_SIZE) * w;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }

    // blocks
    for (let i = 0; i < this.blocks.length; i++) {
      const b = this.blocks[i];
      const x = ((b.x - b.w / 2 + HALF_MAP) / MAP_SIZE) * w;
      const y = ((b.z - b.d / 2 + HALF_MAP) / MAP_SIZE) * h;
      const bw = (b.w / MAP_SIZE) * w;
      const bd = (b.d / MAP_SIZE) * h;
      ctx.fillStyle = b.kind === 'dib' ? '#2e8fb0' : '#2a3a55';
      ctx.fillRect(x, y, bw, bd);
    }

    // POI dots
    for (let i = 0; i < POIS.length; i++) {
      const p = POIS[i];
      const mx = ((p.x + HALF_MAP) / MAP_SIZE) * w;
      const my = ((p.z + HALF_MAP) / MAP_SIZE) * h;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(mx, my, p.type === 'dib' ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    this.staticDrawn = true;
  }

  // Reusable point
  private _pt = { x: 0, y: 0 };

  render(playerX: number, playerZ: number, playerYaw: number): void {
    const ctx = this.ctx;
    const w = this.w; const h = this.h;
    // copy static
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.staticCanvas, 0, 0);

    // player marker
    this._pt.x = ((playerX + HALF_MAP) / MAP_SIZE) * w;
    this._pt.y = ((playerZ + HALF_MAP) / MAP_SIZE) * h;
    const px = this._pt.x;
    const py = this._pt.y;

    // view cone
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = 'rgba(127,243,255,0.15)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -18);
    ctx.lineTo(10, -18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // player dot
    ctx.fillStyle = '#7ff3ff';
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
