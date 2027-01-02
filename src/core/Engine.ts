import * as THREE from 'three';
import { Input } from './Input';
import { PALETTE } from '../world/cityData';

export type UpdateFn = (dt: number) => void;
export type Quality = 'low' | 'medium' | 'high';

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly input: Input;
  readonly clock = new THREE.Clock();
  readonly sun: THREE.DirectionalLight;
  readonly fog: THREE.FogExp2;

  private updaters: UpdateFn[] = [];
  private raf = 0;
  private elapsed = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(PALETTE.bg, 1);
    // No heavy dynamic shadows globally; keep it cheap.
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.bg);
    this.fog = new THREE.FogExp2(PALETTE.fog, 0.0032);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 900);
    this.camera.position.set(-140, 60, -40);

    // Soft ambient + directional (no shadows)
    const ambient = new THREE.AmbientLight(0x8fb6ff, 0.55);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x6fa8ff, 0x1a2233, 0.45);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xffe6b0, 1.0);
    this.sun.position.set(120, 220, 80);
    this.scene.add(this.sun);

    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(1400, 1400);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x141c2b, roughness: 1, metalness: 0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    this.scene.add(ground);

    this.input = new Input(canvas);
    window.addEventListener('resize', () => this.onResize());
  }

  onUpdate(fn: UpdateFn): void { this.updaters.push(fn); }

  get time(): number { return this.elapsed; }

  start(): void {
    this.clock.getDelta(); // reset
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      let dt = this.clock.getDelta();
      if (dt > 0.05) dt = 0.05; // clamp to avoid spiral of death
      this.elapsed += dt;
      for (let i = 0; i < this.updaters.length; i++) this.updaters[i](dt);
      this.renderer.render(this.scene, this.camera);
      this.input.endFrame();
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void { cancelAnimationFrame(this.raf); }

  applyQuality(q: Quality): void {
    const dpr = window.devicePixelRatio || 1;
    if (q === 'low') { this.renderer.setPixelRatio(Math.min(dpr, 1)); this.fog.density = 0.0042; }
    else if (q === 'high') { this.renderer.setPixelRatio(Math.min(dpr, 2)); this.fog.density = 0.0024; }
    else { this.renderer.setPixelRatio(Math.min(dpr, 1.5)); this.fog.density = 0.0032; }
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
}
