import { POIS } from '../world/cityData';
import type { PlayerState } from '../entities/PlayerController';

type AppId = 'gps' | 'case' | 'contacts' | 'quick';

export class PhoneModal {
  private root: HTMLElement;
  private content: HTMLElement;
  private isOpen = false;
  private active: AppId = 'gps';
  onSelectPoi: ((id: string) => void) | null = null;
  onQuick: ((action: string) => void) | null = null;

  constructor() {
    this.root = document.getElementById('phone')!;
    this.content = document.getElementById('phone-content')!;
    document.getElementById('btn-phone')!.addEventListener('click', () => this.toggle());
    const btns = this.root.querySelectorAll<HTMLButtonElement>('.app-btn');
    btns.forEach((b) => b.addEventListener('click', () => {
      this.active = (b.dataset.app as AppId) || 'gps';
      btns.forEach((x) => x.classList.toggle('active', x === b));
      this.renderCurrent();
    }));
  }

  get open(): boolean { return this.isOpen; }
  toggle(): void { if (this.isOpen) this.hide(); else this.show(); }
  show(): void { this.isOpen = true; this.root.classList.add('open'); this.renderCurrent(); }
  hide(): void { this.isOpen = false; this.root.classList.remove('open'); }

  private state: PlayerState | null = null;
  private missionAccepted = false;
  setContext(state: PlayerState, missionAccepted: boolean): void { this.state = state; this.missionAccepted = missionAccepted; }
  refresh(): void { if (this.isOpen) this.renderCurrent(); }

  private renderCurrent(): void {
    if (this.active === 'gps') this.renderGps();
    else if (this.active === 'case') this.renderCase();
    else if (this.active === 'contacts') this.renderContacts();
    else this.renderQuick();
  }

  private renderGps(): void {
    const targets = ['dib', 'estadio', 'garcia', 'metro', 'cabecera'];
    const items = POIS.filter(p => targets.includes(p.id));
    this.content.innerHTML = `<h4>GPS / Puntos rápidos</h4>` + items.map(p =>
      `<div class="item" data-poi="${p.id}"><b style="color:${p.color}">●</b> ${p.name}<div style="font-size:10px;color:#7f95b2">${p.landmark}</div></div>`
    ).join('');
    this.content.querySelectorAll<HTMLElement>('[data-poi]').forEach(el => el.addEventListener('click', () => {
      const id = el.dataset.poi!;
      if (this.onSelectPoi) this.onSelectPoi(id);
      this.content.innerHTML = `<h4>GPS / Ruta marcada</h4><p style="margin:6px 0;color:#cfe2fb;">Destino fijado: <b>${POIS.find(p=>p.id===id)?.name ?? id}</b>.</p><p style="font-size:11px;color:#7f95b2;">Sigue el marcador en el radar/minimapa.</p>`;
    }));
  }

  private renderCase(): void {
    const s = this.state;
    const clues = s ? s.clues : 0;
    const status = this.missionAccepted ? (clues >= 3 ? 'Pistas completas' : 'En curso') : 'Pendiente';
    this.content.innerHTML = `<h4>Expediente RS-01</h4>
      <div style="font-size:11px;color:#9fc5ff;margin-bottom:6px;">Operación Horizonte</div>
      <div class="item">Estado: <b style="color:#7ff3ff">${status}</b></div>
      <div class="item">Pistas: <b style="color:#ffcc66">${clues}/3</b></div>
      <div class="item">Objetivo:<div style="font-size:11px;color:#b9cee8;margin-top:4px;">${s ? s.objective : '—'}</div></div>`;
  }

  private renderContacts(): void {
    this.content.innerHTML = `<h4>Contactos / Radio</h4>
      <div class="item" data-msg="Central DIB: Copiado, agente. Mantén posición y reporta novedades.">📞 Central DIB</div>
      <div class="item" data-msg="Taxi Bucaramanga: Unidad en ruta. Espera en vía principal.">🚕 Taxi</div>
      <div class="item" data-msg="Metrolínea: Próxima unidad en estación cercana. Mantén vigilancia.">🚌 Metrolínea</div>
      <div class="item" data-msg="Analista: Cruza datos del caso RS-01 con movimiento en García Rovira.">🛰️ Analista DIB</div>`;
    this.content.querySelectorAll<HTMLElement>('[data-msg]').forEach(el => el.addEventListener('click', () => {
      const msg = el.dataset.msg || '';
      this.content.innerHTML = `<h4>Radio</h4><p style="margin:6px 0;color:#dff3ff;">${msg}</p><div class="item" id="back-contacts">← Volver</div>`;
      this.content.querySelector('#back-contacts')?.addEventListener('click', () => this.renderContacts());
    }));
  }

  private renderQuick(): void {
    this.content.innerHTML = `<h4>Ajustes rápidos</h4>
      <div class="item" data-action="toggle-camera">🎥 Alternar cámara (táctica/seguimiento)</div>
      <div class="item" data-action="daynight">🌗 Cambiar ambiente (día/noche)</div>
      <div class="item" data-action="open-settings">⚙️ Abrir ajustes gráficos</div>
      <div class="item" data-action="reset-pos">📍 Restablecer posición</div>`;
    this.content.querySelectorAll<HTMLElement>('[data-action]').forEach(el => el.addEventListener('click', () => {
      const a = el.dataset.action || '';
      if (this.onQuick) this.onQuick(a);
    }));
  }
}
