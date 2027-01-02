import { PlayerState } from '../entities/PlayerController';

export class Hud {
  private moneyEl: HTMLElement;
  private timeEl: HTMLElement;
  private cluesEl: HTMLElement;
  private objectiveEl: HTMLElement;
  private interactEl: HTMLElement;
  private hpBar: HTMLElement;
  private armorBar: HTMLElement;
  private caseEl: HTMLElement;

  private lastMoney = -1;
  private lastTime = '';
  private lastClues = -1;
  private lastObjective = '';
  private lastInteract = '';
  private lastHp = -1;
  private lastArmor = -1;

  constructor() {
    this.moneyEl = document.getElementById('hud-money')!;
    this.timeEl = document.getElementById('hud-time')!;
    this.cluesEl = document.getElementById('hud-clues')!;
    this.objectiveEl = document.getElementById('hud-objective')!;
    this.interactEl = document.getElementById('interact')!;
    this.hpBar = document.getElementById('bar-hp')!;
    this.armorBar = document.getElementById('bar-armor')!;
    this.caseEl = document.getElementById('hud-case')!;
  }

  setCase(name: string): void { this.caseEl.textContent = name; }

  update(state: PlayerState, worldMinutes: number): void {
    if (state.money !== this.lastMoney) {
      this.lastMoney = state.money;
      this.moneyEl.textContent = '$' + state.money.toLocaleString('es-CO') + ' COP';
    }
    const hh = Math.floor(worldMinutes / 60) % 24;
    const mm = Math.floor(worldMinutes % 60);
    const timeStr = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    if (timeStr !== this.lastTime) {
      this.lastTime = timeStr;
      this.timeEl.textContent = timeStr;
    }
    if (state.clues !== this.lastClues) {
      this.lastClues = state.clues;
      this.cluesEl.textContent = state.clues + '/3';
    }
    if (state.objective !== this.lastObjective) {
      this.lastObjective = state.objective;
      this.objectiveEl.textContent = 'Objetivo: ' + state.objective;
    }

    const hp = Math.max(0, Math.min(100, Math.round(state.hp)));
    const ar = Math.max(0, Math.min(100, Math.round(state.armor)));
    if (hp !== this.lastHp) { this.lastHp = hp; this.hpBar.style.width = hp + '%'; }
    if (ar !== this.lastArmor) { this.lastArmor = ar; this.armorBar.style.width = ar + '%'; }

    let prompt = '';
    if (state.nearPoi) {
      prompt = state.nearPoi.id === 'dib' ? '[E] Entrar a la Sede DIB' : '[E] Inspeccionar: ' + state.nearPoi.name;
    }
    if (prompt !== this.lastInteract) {
      this.lastInteract = prompt;
      this.interactEl.style.display = prompt ? 'block' : 'none';
      this.interactEl.textContent = prompt;
    }
  }
}
