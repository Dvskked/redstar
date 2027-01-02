import { PlayerState } from '../entities/PlayerController';

export class DibModal {
  private modal: HTMLElement;
  private closeBtn: HTMLButtonElement;
  private cancelBtn: HTMLButtonElement;
  private acceptBtn: HTMLButtonElement;
  private isOpen = false;
  private onAccept: (() => void) | null = null;

  constructor() {
    this.modal = document.getElementById('dib-modal')!;
    this.closeBtn = document.getElementById('dib-close') as HTMLButtonElement;
    this.cancelBtn = document.getElementById('dib-cancel') as HTMLButtonElement;
    this.acceptBtn = document.getElementById('dib-accept') as HTMLButtonElement;

    this.closeBtn.addEventListener('click', () => this.hide());
    this.cancelBtn.addEventListener('click', () => this.hide());
    this.acceptBtn.addEventListener('click', () => {
      if (this.onAccept) this.onAccept();
      this.hide();
    });
  }

  get open(): boolean { return this.isOpen; }

  show(state: PlayerState, onAccept: () => void): void {
    this.onAccept = onAccept;
    this.isOpen = true;
    this.modal.classList.add('open');
    // If already accepted, tweak button
    this.acceptBtn.textContent = state.clues > 0 ? 'Misión en curso' : 'Aceptar misión';
  }

  hide(): void {
    this.isOpen = false;
    this.modal.classList.remove('open');
  }

  toggle(state: PlayerState, onAccept: () => void): void {
    if (this.isOpen) this.hide(); else this.show(state, onAccept);
  }
}
