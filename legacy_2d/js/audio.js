/**
 * RED STAR - Audio procedural (Web Audio API)
 * Sin archivos externos. Maneja desbloqueo de AudioContext y evita fugas de nodos.
 */

(function () {
  'use strict';

  const AudioManager = {
    ctx: null,
    master: null,
    muted: false,
    unlocked: false,
    currentMood: null,
    moodTimer: null,
    moodStepIndex: 0,
    lastStepAt: 0,
    stepCooldownMs: 320,
    // Volumen base suave
    masterVolume: 0.6,

    /**
     * Inicializa el módulo y registra el desbloqueo por interacción del usuario.
     */
    init() {
      this.bindUnlockEvents();
      this.syncHudButton();
    },

    /**
     * Crea el AudioContext de forma perezosa.
     */
    ensureContext() {
      if (this.ctx) return this.ctx;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        console.warn('[Red Star Audio] Web Audio API no disponible en este navegador.');
        return null;
      }

      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.masterVolume;
        this.master.connect(this.ctx.destination);
      } catch (err) {
        console.warn('[Red Star Audio] No se pudo crear AudioContext:', err);
        this.ctx = null;
        this.master = null;
        return null;
      }

      return this.ctx;
    },

    /**
     * Intenta desbloquear/reanudar el audio (debe llamarse tras gesto de usuario).
     */
    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return Promise.resolve(false);

      if (ctx.state === 'suspended') {
        return ctx.resume().then(() => {
          this.unlocked = ctx.state === 'running';
          if (this.unlocked) this.onUnlocked();
          return this.unlocked;
        }).catch((err) => {
          // Bloqueo esperado si el navegador aún no permite audio.
          console.info('[Red Star Audio] Audio bloqueado hasta interacción del usuario.', err);
          return false;
        });
      }

      this.unlocked = ctx.state === 'running';
      if (this.unlocked) this.onUnlocked();
      return Promise.resolve(this.unlocked);
    },

    onUnlocked() {
      this.unbindUnlockEvents();
      // Si había un mood pendiente, iniciarlo.
      if (this.currentMood) {
        this._startMoodLoop(this.currentMood);
      }
      this.syncHudButton();
    },

    bindUnlockEvents() {
      this._unlockHandler = () => { this.unlock(); };
      window.addEventListener('pointerdown', this._unlockHandler, { passive: true });
      window.addEventListener('keydown', this._unlockHandler);
      window.addEventListener('touchstart', this._unlockHandler, { passive: true });
    },

    unbindUnlockEvents() {
      if (!this._unlockHandler) return;
      window.removeEventListener('pointerdown', this._unlockHandler);
      window.removeEventListener('keydown', this._unlockHandler);
      window.removeEventListener('touchstart', this._unlockHandler);
      this._unlockHandler = null;
    },

    /**
     * Estado listo para reproducir.
     */
    isReady() {
      return !!(this.ctx && this.master && this.ctx.state === 'running');
    },

    /**
     * Utilidad: crea un oscilador one-shot con envolvente y lo desconecta al terminar.
     */
    _playTone({
      freq = 440,
      type = 'sine',
      duration = 0.2,
      gain = 0.05,
      attack = 0.01,
      release = 0.08,
      detune = 0,
      when = null,
      out = null
    }) {
      if (!this.isReady() || this.muted) return null;
      const ctx = this.ctx;
      const t0 = when !== null ? when : ctx.currentTime;
      const tEnd = t0 + duration;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (detune) osc.detune.setValueAtTime(detune, t0);

      // Envolvente simple (ataque/caída) para evitar clicks y fugas.
      const peak = Math.max(0.0001, gain);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + Math.max(0.005, attack));
      g.gain.exponentialRampToValueAtTime(0.0001, Math.max(t0 + attack + 0.01, tEnd - release));

      osc.connect(g);
      g.connect(out || this.master);

      osc.onended = () => {
        try { osc.disconnect(); } catch (_) { /* noop */ }
        try { g.disconnect(); } catch (_) { /* noop */ }
      };

      osc.start(t0);
      osc.stop(tEnd + 0.02);
      return { osc, gain: g };
    },

    /**
     * Ruido breve (para pasos) usando un buffer pequeño.
     */
    _playNoise({ duration = 0.05, gain = 0.03, when = null, highpass = 900, lowpass = 2200 }) {
      if (!this.isReady() || this.muted) return null;
      const ctx = this.ctx;
      const t0 = when !== null ? when : ctx.currentTime;
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        // Ruido con caída rápida
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(highpass, t0);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpass, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      source.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(this.master);

      source.onended = () => {
        try { source.disconnect(); } catch (_) { /* noop */ }
        try { hp.disconnect(); } catch (_) { /* noop */ }
        try { lp.disconnect(); } catch (_) { /* noop */ }
        try { g.disconnect(); } catch (_) { /* noop */ }
      };

      source.start(t0);
      source.stop(t0 + duration + 0.01);
      return source;
    },

    // --------------------------------------------------------
    // Estados de ánimo (música/ambiente procedural)
    // --------------------------------------------------------
    setMood(mood) {
      const allowed = ['calm', 'tension', 'redstar'];
      const next = allowed.includes(mood) ? mood : 'calm';
      this.currentMood = next;
      this.moodStepIndex = 0;

      // Si aún no está desbloqueado, solo guardamos el mood pendiente.
      if (!this.isReady()) {
        this.syncHudButton();
        return;
      }
      this._startMoodLoop(next);
      this.syncHudButton();
    },

    _stopMoodLoop() {
      if (this.moodTimer) {
        window.clearInterval(this.moodTimer);
        this.moodTimer = null;
      }
    },

    _startMoodLoop(mood) {
      this._stopMoodLoop();

      // Un toque inicial suave según el mood.
      this._playMoodTick(mood);

      const interval = mood === 'calm' ? 2400 : mood === 'tension' ? 3200 : 4200;
      this.moodTimer = window.setInterval(() => {
        this._playMoodTick(mood);
      }, interval);
    },

    _playMoodTick(mood) {
      if (!this.isReady() || this.muted) return;
      if (mood === 'calm') this._moodCalmTick();
      else if (mood === 'tension') this._moodTensionTick();
      else if (mood === 'redstar') this._moodRedStarTick();
    },

    _moodCalmTick() {
      // Piano/pad suave: notas sueltas en una escala menor suave.
      const notes = [220.00, 261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 261.63]; // A3 C4 E4 G4 C5 ...
      const freq = notes[this.moodStepIndex % notes.length];
      this.moodStepIndex++;

      const ctx = this.ctx;
      const now = ctx.currentTime;
      // Capa tipo pad
      this._playTone({ freq, type: 'sine', duration: 1.4, gain: 0.018, attack: 0.08, release: 0.5, when: now });
      // Armónico suave tipo "piano eléctrico" muy discreto
      this._playTone({ freq: freq * 2, type: 'triangle', duration: 0.5, gain: 0.004, attack: 0.01, release: 0.2, when: now + 0.01 });
    },

    _moodTensionTick() {
      // Graves lentos y pulsos bajos.
      const notes = [55.00, 58.27, 55.00, 61.74]; // A1, Bb1, A1, B1
      const freq = notes[this.moodStepIndex % notes.length];
      this.moodStepIndex++;

      const now = this.ctx.currentTime;
      this._playTone({ freq, type: 'sine', duration: 1.8, gain: 0.035, attack: 0.12, release: 0.6, when: now });
      this._playTone({ freq: freq * 2, type: 'triangle', duration: 0.9, gain: 0.008, attack: 0.05, release: 0.3, when: now + 0.05 });
      // Pulso muy bajo
      this._playTone({ freq: 42, type: 'sine', duration: 0.25, gain: 0.02, attack: 0.01, release: 0.12, when: now });
    },

    _moodRedStarTick() {
      // Acorde disonante/grave sutil (cluster).
      const base = 65.41; // C2
      const now = this.ctx.currentTime;
      const cluster = [base, base * 1.06, base * 1.5, base * 1.58]; // disonancia + quinta/tensión
      for (let i = 0; i < cluster.length; i++) {
        this._playTone({
          freq: cluster[i],
          type: i < 2 ? 'sine' : 'triangle',
          duration: 1.6,
          gain: 0.012,
          attack: 0.08,
          release: 0.7,
          when: now + i * 0.02,
          detune: (i - 1.5) * 4
        });
      }
      // Un "tic" agudo muy leve para inquietud
      this._playTone({ freq: 932.33, type: 'sine', duration: 0.08, gain: 0.0035, attack: 0.005, release: 0.05, when: now + 0.12 });
    },

    // --------------------------------------------------------
    // SFX
    // --------------------------------------------------------
    playStep() {
      if (!this.isReady() || this.muted) return;
      const nowMs = performance.now();
      if (nowMs - this.lastStepAt < this.stepCooldownMs) return;
      this.lastStepAt = nowMs;

      const t = this.ctx.currentTime;
      // Paso suave: ruido corto filtrado + toque grave mínimo.
      this._playNoise({ duration: 0.045, gain: 0.028, when: t, highpass: 700, lowpass: 2600 });
      this._playTone({ freq: 110 + Math.random() * 20, type: 'sine', duration: 0.06, gain: 0.01, attack: 0.005, release: 0.04, when: t });
    },

    playInteract() {
      if (!this.isReady() || this.muted) return;
      const t = this.ctx.currentTime;
      // Bip limpio al examinar/hablar.
      this._playTone({ freq: 880, type: 'sine', duration: 0.09, gain: 0.03, attack: 0.005, release: 0.05, when: t });
      this._playTone({ freq: 1320, type: 'sine', duration: 0.06, gain: 0.012, attack: 0.005, release: 0.04, when: t + 0.03 });
    },

    playClue() {
      if (!this.isReady() || this.muted) return;
      const t = this.ctx.currentTime;
      // Acorde corto al recoger pista (sensación de descubrimiento).
      const freqs = [523.25, 659.25, 783.99]; // C5 E5 G5
      for (let i = 0; i < freqs.length; i++) {
        this._playTone({ freq: freqs[i], type: 'triangle', duration: 0.28, gain: 0.018, attack: 0.01, release: 0.16, when: t + i * 0.02 });
      }
      this._playTone({ freq: 1046.5, type: 'sine', duration: 0.18, gain: 0.008, attack: 0.01, release: 0.12, when: t + 0.06 });
    },

    // --------------------------------------------------------
    // Mute / UI
    // --------------------------------------------------------
    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        const t = this.ctx.currentTime;
        const target = this.muted ? 0.0001 : this.masterVolume;
        try {
          this.master.gain.cancelScheduledValues(t);
          this.master.gain.setValueAtTime(this.master.gain.value || 0.0001, t);
          this.master.gain.exponentialRampToValueAtTime(target, t + 0.05);
        } catch (_) {
          this.master.gain.value = this.muted ? 0 : this.masterVolume;
        }
      }
      this.syncHudButton();
      return this.muted;
    },

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : this.masterVolume;
      this.syncHudButton();
    },

    syncHudButton() {
      const btn = document.getElementById('btn-audio');
      if (!btn) return;
      const label = this.muted ? 'Audio: OFF' : 'Audio: ON';
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(!this.muted));
      btn.classList.toggle('audio-off', this.muted);
      btn.title = this.muted ? 'Activar audio (M)' : 'Silenciar audio (M)';
    }
  };

  window.AudioManager = AudioManager;
  // Alias conveniente
  window.GameAudio = AudioManager;

  // Enganchar a window.RedStar.audio si ya existe o cuando esté disponible.
  if (window.RedStar && typeof window.RedStar === 'object') {
    window.RedStar.audio = AudioManager;
    window.RedStar.Audio = AudioManager;
  } else {
    // main.js creará RedStar; dejamos un intento diferido seguro.
    window.addEventListener('DOMContentLoaded', () => {
      if (window.RedStar && typeof window.RedStar === 'object') {
        window.RedStar.audio = AudioManager;
        window.RedStar.Audio = AudioManager;
      }
    });
  }
})();
