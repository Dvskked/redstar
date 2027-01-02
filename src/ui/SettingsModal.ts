export type Quality = 'low' | 'medium' | 'high';

export interface GameSettings {
  quality: Quality;
  sensitivity: number;
  volume: number;
}

const KEY = 'redstar_settings_v1';
const DEFAULTS: GameSettings = { quality: 'medium', sensitivity: 1, volume: 0.7 };

export class SettingsModal {
  private modal: HTMLElement;
  private qualityEl: HTMLSelectElement;
  private sensEl: HTMLInputElement;
  private volEl: HTMLInputElement;
  private isOpen = false;
  settings: GameSettings;
  onApply: ((s: GameSettings) => void) | null = null;
  onResetPosition: (() => void) | null = null;

  constructor() {
    this.modal = document.getElementById('settings-modal')!;
    this.qualityEl = document.getElementById('set-quality') as HTMLSelectElement;
    this.sensEl = document.getElementById('set-sens') as HTMLInputElement;
    this.volEl = document.getElementById('set-volume') as HTMLInputElement;
    this.settings = this.load();
    this.syncUI();

    document.getElementById('settings-close')!.addEventListener('click', () => this.hide());
    document.getElementById('settings-save')!.addEventListener('click', () => { this.readUI(); this.save(); this.apply(); this.hide(); });
    document.getElementById('btn-reset-pos')!.addEventListener('click', () => { if (this.onResetPosition) this.onResetPosition(); this.hide(); });
    document.getElementById('btn-settings')!.addEventListener('click', () => this.toggle());
    this.modal.addEventListener('click', (e) => { if (e.target === this.modal) this.hide(); });
  }

  get open(): boolean { return this.isOpen; }

  toggle(): void { if (this.isOpen) this.hide(); else this.show(); }
  show(): void { this.syncUI(); this.isOpen = true; this.modal.classList.add('open'); }
  hide(): void { this.isOpen = false; this.modal.classList.remove('open'); }

  apply(): void { if (this.onApply) this.onApply(this.settings); }

  private syncUI(): void {
    this.qualityEl.value = this.settings.quality;
    this.sensEl.value = String(this.settings.sensitivity);
    this.volEl.value = String(this.settings.volume);
  }
  private readUI(): void {
    this.settings.quality = (this.qualityEl.value as Quality) || 'medium';
    this.settings.sensitivity = parseFloat(this.sensEl.value) || 1;
    this.settings.volume = parseFloat(this.volEl.value) || 0.7;
  }
  private load(): GameSettings {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULTS };
      const p = JSON.parse(raw) as Partial<GameSettings>;
      return {
        quality: p.quality === 'low' || p.quality === 'high' ? p.quality : 'medium',
        sensitivity: typeof p.sensitivity === 'number' ? p.sensitivity : 1,
        volume: typeof p.volume === 'number' ? p.volume : 0.7,
      };
    } catch { return { ...DEFAULTS }; }
  }
  private save(): void { try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* ignore */ } }
}
