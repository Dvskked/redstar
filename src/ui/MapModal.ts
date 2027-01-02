import { POIS, buildBlocks, MAP_SIZE, HALF_MAP, PoiType } from '../world/cityData';
import type { BlockDef, POI } from '../world/cityData';

export class MapModal {
  private modal: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private closeBtn: HTMLButtonElement;
  private zoomLabel: HTMLElement;
  private blocks: BlockDef[];
  private zoom = 1;
  private panX = 0;
  private panY = 0;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private filters: Record<PoiType, boolean> = { dib: true, poi: true, transport: true, park: true };
  private isOpen = false;
  private playerX = 0;
  private playerZ = 0;
  // scratch
  private _ptA = { x: 0, y: 0 };
  private _ptB = { x: 0, y: 0 };

  constructor() {
    this.modal = document.getElementById('map-modal')!;
    this.canvas = document.getElementById('map-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.closeBtn = document.getElementById('map-close') as HTMLButtonElement;
    this.zoomLabel = document.getElementById('map-zoom-label')!;
    this.blocks = buildBlocks();

    this.closeBtn.addEventListener('click', () => this.hide());
    this.modal.addEventListener('click', (e) => { if (e.target === this.modal) this.hide(); });

    // Filters
    const inputs = this.modal.querySelectorAll<HTMLInputElement>('input[data-filter]');
    inputs.forEach((inp) => {
      inp.addEventListener('change', () => {
        const k = inp.dataset.filter as PoiType;
        this.filters[k] = inp.checked;
        if (this.isOpen) this.render();
      });
    });

    // Zoom with wheel
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      this.zoom = Math.max(0.5, Math.min(3, this.zoom * factor));
      this.zoomLabel.textContent = `Zoom ${this.zoom.toFixed(1)}x`;
      this.render();
    }, { passive: false });

    // Pan drag
    this.canvas.addEventListener('pointerdown', (e) => { this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY; this.canvas.setPointerCapture(e.pointerId); });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.isOpen) return;
      this.panX += e.clientX - this.lastX;
      this.panY += e.clientY - this.lastY;
      this.lastX = e.clientX; this.lastY = e.clientY;
      this.render();
    });

    window.addEventListener('resize', () => { if (this.isOpen) this.resize(); });
  }

  get open(): boolean { return this.isOpen; }

  toggle(playerX: number, playerZ: number): void {
    if (this.isOpen) this.hide(); else this.show(playerX, playerZ);
  }

  show(playerX: number, playerZ: number): void {
    this.playerX = playerX; this.playerZ = playerZ;
    this.isOpen = true;
    this.modal.classList.add('open');
    this.resize();
  }

  hide(): void {
    this.isOpen = false;
    this.modal.classList.remove('open');
  }

  setPlayer(x: number, z: number): void { this.playerX = x; this.playerZ = z; }

  private resize(): void {
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }

  private worldToScreen(x: number, z: number, out: { x: number; y: number }): { x: number; y: number } {
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    const w = rect.width; const h = rect.height;
    const base = Math.min(w, h) * 0.9 * this.zoom;
    const scale = base / MAP_SIZE;
    out.x = w / 2 + (x * scale) + this.panX;
    out.y = h / 2 + (z * scale) + this.panY;
    return out;
  }

  render(): void {
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    const w = rect.width; const h = rect.height;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a101c';
    ctx.fillRect(0, 0, w, h);

    const base = Math.min(w, h) * 0.9 * this.zoom;
    const scale = base / MAP_SIZE;
    const a = this._ptA;
    const b = this._ptB;

    // Road grid
    ctx.strokeStyle = '#1e2d42';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      const wx = i * 128;
      this.worldToScreen(wx, -HALF_MAP, a); this.worldToScreen(wx, HALF_MAP, b);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      this.worldToScreen(-HALF_MAP, wx, a); this.worldToScreen(HALF_MAP, wx, b);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // Blocks
    for (let i = 0; i < this.blocks.length; i++) {
      const bl = this.blocks[i];
      this.worldToScreen(bl.x - bl.w / 2, bl.z - bl.d / 2, a);
      ctx.fillStyle = bl.kind === 'dib' ? '#1f6a86' : '#22324a';
      ctx.fillRect(a.x, a.y, bl.w * scale, bl.d * scale);
    }

    // POIs (filtered)
    for (let i = 0; i < POIS.length; i++) {
      const p = POIS[i];
      if (!this.filters[p.type]) continue;
      this.worldToScreen(p.x, p.z, a);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(a.x, a.y, p.radius * scale, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(a.x, a.y, p.type === 'dib' ? 5 : 4, 0, Math.PI * 2); ctx.fill();
      if (this.zoom >= 0.8 || p.type === 'dib') {
        ctx.fillStyle = '#d7e7ff';
        ctx.font = '11px Segoe UI, sans-serif';
        ctx.fillText(p.name, a.x + 7, a.y - 6);
      }
    }

    // Player
    this.worldToScreen(this.playerX, this.playerZ, a);
    ctx.fillStyle = '#7ff3ff';
    ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#7ff3ff';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.fillText('Andrés', a.x + 8, a.y + 4);

    ctx.fillStyle = 'rgba(180,200,225,0.6)';
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillText('Grid 128u = 1 cuadra', 10, h - 10);
    ctx.restore();
  }
}
