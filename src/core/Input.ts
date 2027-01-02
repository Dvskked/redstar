// Keyboard + pointer input state. No allocations in queries.
export class Input {
  readonly keys = new Set<string>();
  readonly justPressed = new Set<string>();
  pointerDown = false;
  pointerDX = 0;
  pointerDY = 0;
  wheelDelta = 0;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('pointerdown', (e) => { this.pointerDown = true; canvas.setPointerCapture(e.pointerId); });
    window.addEventListener('pointerup', () => { this.pointerDown = false; });
    window.addEventListener('pointermove', (e) => {
      if (!this.pointerDown) return;
      this.pointerDX += e.movementX;
      this.pointerDY += e.movementY;
    });
    canvas.addEventListener('wheel', (e) => { this.wheelDelta += e.deltaY; }, { passive: true });
    // prevent context menu on canvas
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    const k = e.key.toLowerCase();
    if (down) {
      if (!this.keys.has(k)) this.justPressed.add(k);
      this.keys.add(k);
    } else {
      this.keys.delete(k);
    }
    // avoid page scroll on space/arrows
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  }

  down(key: string): boolean { return this.keys.has(key.toLowerCase()); }
  pressed(key: string): boolean { return this.justPressed.has(key.toLowerCase()); }

  /** Call once per frame AFTER reading input. */
  endFrame(): void {
    this.justPressed.clear();
    this.pointerDX = 0;
    this.pointerDY = 0;
    this.wheelDelta = 0;
  }

  /** Movement axis from WASD/arrows. Writes into out (x,z). */
  moveAxis(out: { x: number; z: number }): void {
    let x = 0; let z = 0;
    if (this.down('a') || this.down('arrowleft')) x -= 1;
    if (this.down('d') || this.down('arrowright')) x += 1;
    if (this.down('w') || this.down('arrowup')) z -= 1;
    if (this.down('s') || this.down('arrowdown')) z += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { out.x = x / len; out.z = z / len; }
    else { out.x = x; out.z = z; }
  }
}
