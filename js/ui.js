/**
 * RED STAR - Menú principal y UI
 * Pantalla de inicio, configuración y estadísticas. Sin librerías ni assets externos.
 */

(function () {
  'use strict';

  const UI = {
    root: null,
    currentPanel: 'home',
    initialized: false,
    _lastHoverSound: 0,
    _cinematic: null,
    _dialogue: null,
    _typeTimer: null,
    _resetArmed: false,
    interiorPlan: null,

    init() {
      if (this.initialized) return;
      this.initialized = true;

      if (typeof GameState !== 'undefined') {
        GameState.inMenu = true;
        GameState.keys = {};
      }

      this.createMenu();
      this.bindButtons();
      this.initInteriorPlan();
      this.syncConfigPanel();
      this.syncHud();
      this.showPanel('home');
      this.exposeOnRedStar();
    },

    exposeOnRedStar() {
      if (window.RedStar && typeof window.RedStar === 'object') {
        window.RedStar.ui = this;
        return;
      }
      // main.js crea window.RedStar después de cargar este archivo.
      Object.defineProperty(window, 'RedStar', {
        configurable: true,
        enumerable: true,
        get() { return this._redStar; },
        set(value) {
          this._redStar = value;
          if (value && typeof value === 'object') {
            value.ui = UI;
          }
        }
      });
    },

    getAudio() {
      return (window.RedStar && window.RedStar.audio) || window.AudioManager || null;
    },

    playHover() {
      const audio = this.getAudio();
      if (!audio) return;
      const now = performance.now();
      if (now - this._lastHoverSound < 140) return;
      this._lastHoverSound = now;
      if (typeof audio.playInteract === 'function') audio.playInteract();
    },

    playClick() {
      const audio = this.getAudio();
      if (!audio) return;
      if (typeof audio.unlock === 'function') audio.unlock();
      if (typeof audio.playInteract === 'function') audio.playInteract();
    },

    createMenu() {
      const root = document.createElement('div');
      root.id = 'main-menu';
      root.className = 'main-menu';
      root.innerHTML = `
        <div class="menu-bg" aria-hidden="true">
          <div class="menu-orb menu-orb-1"></div>
          <div class="menu-orb menu-orb-2"></div>
          <div class="menu-grid"></div>
        </div>
        <div class="menu-shell">
          <div class="menu-panel glass" data-panel="home">
            <div class="menu-loading" id="menu-loading">
              <span class="loading-dot"></span> INICIANDO SISTEMA DIB...
            </div>
            <div class="menu-logo" aria-label="Red Star">
              <svg class="logo-svg" viewBox="0 0 120 120" width="92" height="92" role="img" aria-hidden="true">
                <defs>
                  <radialGradient id="rsGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#ff6b6b" stop-opacity="0.38"/>
                    <stop offset="100%" stop-color="#ff6b6b" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <circle cx="60" cy="60" r="54" fill="url(#rsGlow)"/>
                <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(111,231,255,0.35)" stroke-width="1"/>
                <circle cx="60" cy="60" r="30" fill="none" stroke="rgba(111,231,255,0.16)" stroke-width="1" stroke-dasharray="4 6"/>
                <path d="M60 26 L65.5 51 L90 51 L70 66 L77.5 90 L60 75 L42.5 90 L50 66 L30 51 L54.5 51 Z"
                      fill="rgba(211,90,90,0.9)" stroke="#ff8b8b" stroke-width="1.2"/>
                <circle cx="60" cy="60" r="3" fill="#ffe0e0"/>
              </svg>
              <div class="logo-text">
                <div class="logo-title">RED <span>STAR</span></div>
                <div class="logo-subtitle">DIB · Departamento de Investigación Bucaramanga</div>
              </div>
            </div>

            <div class="menu-divider"></div>
            <div class="menu-tagline">Investigación · Suspenso · Área Metropolitana</div>

            <div class="menu-buttons">
              <button id="menu-btn-play" class="menu-btn primary" type="button">Jugar</button>
              <button id="menu-btn-config" class="menu-btn" type="button">Configuración</button>
              <button id="menu-btn-stats" class="menu-btn" type="button">Estadísticas</button>
            </div>
            <div class="menu-footer">WASD mover · E interactuar · M mapa · C cuaderno · Esc pausa</div>
          </div>

          <div class="menu-panel glass hidden" data-panel="config">
            <div class="panel-header">
              <span class="panel-kicker">DIB · SISTEMA</span>
              <h2>Configuración</h2>
            </div>
            <div class="panel-body">
              <div class="setting-row">
                <label for="menu-volume">Volumen</label>
                <input id="menu-volume" type="range" min="0" max="100" value="60">
                <span id="menu-volume-value" class="setting-value">60%</span>
              </div>
              <div class="setting-row">
                <span>Silencio</span>
                <button id="menu-btn-mute" class="menu-btn small" type="button">Audio: ON</button>
              </div>
              <div class="setting-row">
                <span>Modo Observación</span>
                <button id="menu-btn-observation" class="menu-btn small" type="button">Normal</button>
              </div>
              <div class="setting-row">
                <span>Partida guardada</span>
                <button id="menu-btn-reset" class="menu-btn small danger" type="button">Reiniciar partida</button>
              </div>
            </div>
            <div class="menu-buttons">
              <button id="menu-btn-config-back" class="menu-btn" type="button">Volver</button>
            </div>
          </div>

          <div class="menu-panel glass hidden" data-panel="stats">
            <div class="panel-header">
              <span class="panel-kicker">DIB · EXPEDIENTE</span>
              <h2>Estadísticas</h2>
            </div>
            <div class="stats-grid">
              <div class="stat-card"><span class="stat-label">Casos resueltos</span><strong id="stat-casos">0</strong></div>
              <div class="stat-card"><span class="stat-label">Pistas halladas</span><strong id="stat-pistas">0</strong></div>
              <div class="stat-card"><span class="stat-label">Sospechosos interrogados</span><strong id="stat-sospechosos">0</strong></div>
              <div class="stat-card"><span class="stat-label">Tiempo jugado</span><strong id="stat-tiempo">00:00:00</strong></div>
            </div>
            <div class="menu-buttons">
              <button id="menu-btn-stats-back" class="menu-btn" type="button">Volver</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(root);
      this.root = root;

      // Ocultar indicador de carga tras primer frame
      requestAnimationFrame(() => {
        const loading = document.getElementById('menu-loading');
        if (loading) loading.classList.add('done');
      });
    },

    bindButtons() {
      const r = this.root;
      if (!r) return;

      // Efecto hover/click en todos los botones del menú
      r.querySelectorAll('.menu-btn, .fast-travel-item').forEach((btn) => {
        btn.addEventListener('mouseenter', () => this.playHover());
        // "Jugar" reproduce su propio sonido al iniciar (evita doble bip)
        if (btn.id !== 'menu-btn-play') {
          btn.addEventListener('click', () => this.playClick());
        }
      });

      const on = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.preventDefault(); fn(el); });
      };

      on('menu-btn-play', () => this.startGame());
      on('menu-btn-config', () => { this.syncConfigPanel(); this.showPanel('config'); });
      on('menu-btn-stats', () => { this.syncStatsPanel(); this.showPanel('stats'); });
      on('menu-btn-config-back', () => this.showPanel('home'));
      on('menu-btn-stats-back', () => this.showPanel('home'));

      on('menu-btn-mute', () => {
        const audio = this.getAudio();
        if (audio && typeof audio.toggleMute === 'function') audio.toggleMute();
        this.syncConfigPanel();
      });

      on('menu-btn-observation', () => {
        GameState.modoObservacion = !GameState.modoObservacion;
        if (window.Engine && typeof window.Engine.updateHudMode === 'function') {
          window.Engine.updateHudMode();
        }
        this.syncConfigPanel();
      });

      const volume = document.getElementById('menu-volume');
      if (volume) {
        volume.addEventListener('input', () => {
          const audio = this.getAudio();
          const val = Number(volume.value);
          const label = document.getElementById('menu-volume-value');
          if (label) label.textContent = val + '%';
          if (!audio) return;
          const maxVol = audio.maxVolume || 0.6;
          audio.masterVolume = (val / 100) * maxVol;
          if (audio.master && audio.ctx && val > 0 && audio.muted) {
            if (typeof audio.setMuted === 'function') audio.setMuted(false);
          }
          if (audio.master && audio.ctx && val === 0) {
            if (typeof audio.setMuted === 'function') audio.setMuted(true);
          } else if (audio.master && audio.ctx) {
            audio.master.gain.setTargetAtTime(audio.masterVolume, audio.ctx.currentTime, 0.02);
          }
          if (typeof audio.syncHudButton === 'function') audio.syncHudButton();
        });
      }

      // Reiniciar partida (doble confirmación, borra localStorage y recarga)
      on('menu-btn-reset', (btn) => {
        if (!this._resetArmed) {
          this._resetArmed = true;
          btn.textContent = '¿Confirmar reinicio?';
          return;
        }
        this._resetArmed = false;
        const save = (window.RedStar && window.RedStar.save) || window.SaveManager;
        if (save && typeof save.resetGame === 'function') save.resetGame();
      });

      // Botones del HUD
      on('btn-expediente', () => this.toggleExpediente());
      on('btn-map', () => {
        if (window.MapManager && typeof window.MapManager.toggleFastTravel === 'function') {
          window.MapManager.toggleFastTravel();
        }
      });
      on('btn-expediente-close', () => this.toggleExpediente(false));

      // Botones de cinemática
      on('btn-cinematic-skip', () => this.skipCinematic());
      on('btn-cinematic-next', () => this.nextCinematic());

      // Teclado para cinemáticas, diálogos y expediente (Tab)
      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (key === 'tab') {
          e.preventDefault();
          if (!GameState.inMenu && !this._cinematic && !this._dialogue) {
            this.toggleExpediente();
          }
          return;
        }
        if (this._cinematic) {
          if (['enter', ' ', 'e'].includes(key)) {
            e.preventDefault();
            this.nextCinematic();
          } else if (key === 'escape') {
            e.preventDefault();
            this.skipCinematic();
          }
          return;
        }
        if (this._dialogue && key === 'escape') {
          e.preventDefault();
          this.closeDialogue();
        }
      });
    },

    showPanel(name) {
      this.currentPanel = name;
      if (name !== 'config' && this._resetArmed) {
        this._resetArmed = false;
        const resetBtn = document.getElementById('menu-btn-reset');
        if (resetBtn) resetBtn.textContent = 'Reiniciar partida';
      }
      if (!this.root) return;
      this.root.querySelectorAll('.menu-panel').forEach((p) => {
        p.classList.toggle('hidden', p.dataset.panel !== name);
      });
    },

    startGame() {
      const audio = this.getAudio();
      if (audio) {
        if (typeof audio.unlock === 'function') audio.unlock();
        if (typeof audio.playInteract === 'function') audio.playInteract();
      }
      GameState.inMenu = false;
      GameState.paused = false;
      GameState.keys = {};
      if (this.root) this.root.classList.add('hidden');
      this.syncConfigPanel();
      this.syncHud();
      const story = (window.RedStar && window.RedStar.story) || window.StoryManager;
      if (story && typeof story.onStartGame === 'function') story.onStartGame();
      if (window.Engine) window.Engine.unstuck();
      console.info('[Red Star] Partida iniciada desde el menú principal.');
    },

    /**
     * Sincroniza dinero, estado interior/ciudad y aviso contextual de teclas.
     */
    syncHud() {
      // Durante diálogos y cinemáticas se oculta el HUD para no tapar la escena
      document.body.classList.toggle('rs-story', !!(this._cinematic || this._dialogue));

      const money = document.getElementById('hud-money');
      if (money) {
        const amount = GameState.dinero != null ? GameState.dinero : 0;
        money.textContent = '$' + amount.toLocaleString('en-US');
      }

      const caseEl = document.getElementById('hud-case');
      if (caseEl) {
        const story = (window.RedStar && window.RedStar.story) || window.StoryManager;
        const activeCase = story && typeof story.getActiveCase === 'function' ? story.getActiveCase() : null;
        if (!activeCase || (story && story.isCaseSolved && story.isCaseSolved(activeCase.id))) {
          caseEl.textContent = 'Casos cerrados: ' + ((GameState.stats && GameState.stats.casosResueltos) || 0);
        } else {
          const found = activeCase.requiredClues.filter((id) => story.tienePista(id)).length;
          caseEl.textContent = 'Caso 1 · ' + found + '/' + activeCase.requiredClues.length + ' pistas';
        }
      }

      const zone = document.getElementById('hud-zone');
      if (zone) {
        zone.textContent = GameState.interiorActual
          ? 'Interior: ' + (window.MapManager && window.MapManager.getCurrentZone()
              ? (window.MapManager.getCurrentZone().shortName || window.MapManager.getCurrentZone().name)
              : GameState.interiorActual)
          : 'Ciudad: Bucaramanga';
        zone.classList.toggle('interior-active', !!GameState.interiorActual);
      }

      // Alternar minimapa de la ciudad y plano del interior en el HUD
      const cityMap = document.getElementById('minimap-wrap');
      const planWrap = document.getElementById('interior-plan-wrap');
      if (cityMap) cityMap.classList.toggle('hidden', !!GameState.interiorActual);
      if (planWrap) planWrap.classList.toggle('hidden', !GameState.interiorActual);

      const hint = document.getElementById('hud-hint');
      if (hint) {
        let text = '';
        const engine = window.Engine;
        if (engine && engine.contextHint) {
          text = engine.contextHint;
        } else if (engine) {
          const door = engine.getActiveDoorway && engine.getActiveDoorway();
          if (door) {
            text = '[E] ' + (door.interiorExit ? 'Salir' : 'Entrar') + ' · ' + door.name;
          } else if (GameState.enVehiculo) {
            text = '[F] Bajar del auto  ·  WASD conducir';
          } else if (engine.nearVehicle && engine.nearVehicle()) {
            text = '[F] Subir al auto';
          } else if (engine.nearShop && engine.nearShop()) {
            text = '[B] Comprar auto básico ($1000)';
          } else {
            const npc = engine.getNearestNPC && engine.getNearestNPC();
            if (npc) text = '[E] Hablar con ' + npc.name;
          }
        }
        hint.textContent = text;
        hint.classList.toggle('hidden', !text);
      }
    },

    syncConfigPanel() {
      const audio = this.getAudio();
      const volInput = document.getElementById('menu-volume');
      const volLabel = document.getElementById('menu-volume-value');
      const muteBtn = document.getElementById('menu-btn-mute');
      const obsBtn = document.getElementById('menu-btn-observation');

      if (volInput && audio) {
        const maxVol = audio.maxVolume || 0.6;
        const pct = Math.round(((audio.masterVolume || 0) / maxVol) * 100);
        volInput.value = String(Math.max(0, Math.min(100, pct)));
        if (volLabel) volLabel.textContent = volInput.value + '%';
      }
      if (muteBtn) {
        const muted = audio ? !!audio.muted : false;
        muteBtn.textContent = muted ? 'Audio: OFF' : 'Audio: ON';
        muteBtn.classList.toggle('audio-off', muted);
      }
      if (obsBtn) {
        obsBtn.textContent = GameState.modoObservacion ? 'Rápido' : 'Normal';
        obsBtn.classList.toggle('active', !!GameState.modoObservacion);
      }
    },

    syncStatsPanel() {
      const s = GameState.stats || {};
      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
      set('stat-casos', s.casosResueltos || 0);
      set('stat-pistas', s.pistasHalladas || 0);
      set('stat-sospechosos', s.sospechososInterrogados || 0);
      set('stat-tiempo', this.formatTime(s.tiempoJugado || 0));
    },

    formatTime(seconds) {
      const total = Math.floor(seconds);
      const h = Math.floor(total / 3600);
      const m = Math.floor((total % 3600) / 60);
      const s = total % 60;
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(h)}:${pad(m)}:${pad(s)}`;
    },

    // --------------------------------------------------------
    // Cinemáticas, diálogos y expediente
    // --------------------------------------------------------
    isOverlayActive() {
      const cinematic = document.getElementById('cinematic');
      const dialogue = document.getElementById('dialogue');
      const expediente = document.getElementById('expediente');
      return !!(this._cinematic || this._dialogue
        || document.querySelector('.rs-modal:not(.hidden)')
        || (cinematic && !cinematic.classList.contains('hidden'))
        || (dialogue && !dialogue.classList.contains('hidden'))
        || (expediente && !expediente.classList.contains('hidden')));
    },

    _escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    _typewrite(el, text, done) {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
      this._typeEl = el || null;
      this._typeText = String(text || '');
      this._typeDone = typeof done === 'function' ? done : null;
      if (!el) {
        this._finishTypewrite();
        return;
      }
      el.textContent = '';
      let i = 0;
      this._typeTimer = setInterval(() => {
        i += 2;
        el.textContent = this._typeText.slice(0, i);
        if (i >= this._typeText.length) this._finishTypewrite();
      }, 18);
    },

    _finishTypewrite() {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
      if (this._typeEl) this._typeEl.textContent = this._typeText;
      const done = this._typeDone;
      this._typeDone = null;
      if (done) done();
    },

    showCinematic(lines, onDone, opts) {
      this.cancelCinematic();
      if (!Array.isArray(lines) || !lines.length) {
        if (typeof onDone === 'function') onDone();
        return false;
      }
      const el = document.getElementById('cinematic');
      if (!el) {
        if (typeof onDone === 'function') onDone();
        return false;
      }
      this._cinematic = {
        lines: lines.slice(),
        index: 0,
        onDone: typeof onDone === 'function' ? onDone : null,
        kicker: (opts && opts.kicker) || 'DIB · CINEMÁTICA',
        poses: (opts && opts.poses) || [],
        typing: false
      };
      el.classList.remove('hidden');
      el.setAttribute('aria-hidden', 'false');
      GameState.keys = {};
      this._renderCinematicLine();
      return true;
    },

    _renderCinematicLine() {
      const c = this._cinematic;
      if (!c) return;
      const kicker = document.getElementById('cinematic-kicker');
      const textEl = document.getElementById('cinematic-text');
      const nextBtn = document.getElementById('btn-cinematic-next');
      if (kicker) kicker.textContent = c.kicker;
      if (nextBtn) nextBtn.textContent = c.index === c.lines.length - 1 ? 'Finalizar' : 'Continuar';
      const art = document.getElementById('cinematic-pose');
      const pose = c.poses[c.index];
      if (art) {
        art.classList.toggle('hidden', !pose);
        if (pose) window.Sprites.paint(art, pose[0], pose[0] === 'redstar_shadow' ? 2 : (pose[2] || 2), pose[1]);
      }
      c.typing = true;
      this._typewrite(textEl, c.lines[c.index], () => { c.typing = false; });
    },

    nextCinematic() {
      const c = this._cinematic;
      if (!c) return;
      if (c.typing) {
        this._finishTypewrite();
        return;
      }
      c.index += 1;
      if (c.index >= c.lines.length) this.finishCinematic(true);
      else this._renderCinematicLine();
    },

    skipCinematic() {
      if (!this._cinematic) return;
      this.finishCinematic(true);
    },

    cancelCinematic() {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
      this._typeDone = null;
      this._cinematic = null;
      const el = document.getElementById('cinematic');
      if (el) {
        el.classList.add('hidden');
        el.setAttribute('aria-hidden', 'true');
      }
    },

    finishCinematic(runCallback) {
      const c = this._cinematic;
      this.cancelCinematic();
      if (runCallback && c && typeof c.onDone === 'function') c.onDone();
    },

    showDialogue(data) {
      if (!data) return false;
      const el = document.getElementById('dialogue');
      if (!el) {
        if (data.options) {
          const fallback = data.options.find((o) => !o.disabled && o.onSelect);
          if (fallback) fallback.onSelect();
        }
        return false;
      }
      this._dialogue = data;
      const speaker = document.getElementById('dialogue-speaker');
      const role = document.getElementById('dialogue-role');
      const textEl = document.getElementById('dialogue-text');
      const optionsEl = document.getElementById('dialogue-options');
      const npcArt = document.getElementById('dialogue-portrait');
      if (npcArt) {
        npcArt.classList.toggle('hidden', !data.sprite);
        if (data.sprite) window.Sprites.paint(npcArt, data.sprite, 1, data.expression || 0);
      }
      const heroArt = document.getElementById('dialogue-hero');
      if (heroArt) {
        const deducing = (data.options || []).some((o) => !o.disabled && /contradecir|obs/i.test(o.id || ''));
        window.Sprites.paint(heroArt, 'andres', 1, deducing ? 3 : 2);
      }
      if (data.recordId && window.DibDatabase) window.DibDatabase.record(data.recordId, data.text);
      if (speaker) speaker.textContent = data.speaker || 'Desconocido';
      if (role) role.textContent = data.role || '';
      if (optionsEl) optionsEl.innerHTML = '';

      (data.options || []).forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dialogue-option';
        if (/contradecir|arrestar|lectura|observaci/i.test(opt.id || '')) btn.classList.add('special');
        btn.disabled = !!opt.disabled;

        const label = document.createElement('span');
        label.textContent = opt.label;
        btn.appendChild(label);
        if (opt.disabled && opt.hint) {
          const hint = document.createElement('span');
          hint.className = 'dialogue-option-hint';
          hint.textContent = opt.hint;
          btn.appendChild(hint);
        }
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          this.playClick();
          const cb = opt.onSelect;
          this.closeDialogue();
          if (typeof cb === 'function') cb();
        });
        if (optionsEl) optionsEl.appendChild(btn);
      });

      el.classList.remove('hidden');
      el.setAttribute('aria-hidden', 'false');
      GameState.keys = {};
      this._typewrite(textEl, data.text || '', null);
      return true;
    },

    closeDialogue() {
      clearInterval(this._typeTimer);
      this._typeTimer = null;
      this._typeDone = null;
      this._dialogue = null;
      const el = document.getElementById('dialogue');
      if (el) {
        el.classList.add('hidden');
        el.setAttribute('aria-hidden', 'true');
      }
    },

    toggleExpediente(forceOpen) {
      const el = document.getElementById('expediente');
      if (!el) return false;
      const shouldOpen = forceOpen === true ? true : (forceOpen === false ? false : el.classList.contains('hidden'));
      if (shouldOpen) {
        this.renderExpediente();
        el.classList.remove('hidden');
        el.setAttribute('aria-hidden', 'false');
        GameState.keys = {};
      } else {
        el.classList.add('hidden');
        el.setAttribute('aria-hidden', 'true');
      }
      return shouldOpen;
    },

    renderExpediente() {
      const story = (window.RedStar && window.RedStar.story) || window.StoryManager;
      const activeCase = story && typeof story.getActiveCase === 'function' ? story.getActiveCase() : null;
      const kicker = document.getElementById('expediente-kicker');
      const title = document.getElementById('expediente-title');
      const body = document.getElementById('expediente-body');
      if (!body) return;
      if (kicker) kicker.textContent = activeCase ? 'DIB · ' + activeCase.code : 'DIB · EXPEDIENTE';
      if (title) title.textContent = activeCase ? activeCase.title : 'Sin caso activo';

      let html = '';
      if (activeCase) {
        const foundCount = activeCase.requiredClues.filter((id) => story.tienePista(id)).length;
        html += '<div class="expediente-summary">'
          + '<strong>' + this._escapeHtml(activeCase.subtitle) + '</strong><br>'
          + this._escapeHtml(activeCase.resumen)
          + '<br><br>Sospechoso principal: <strong>' + this._escapeHtml(activeCase.suspect.name) + '</strong>'
          + ' · Pistas: ' + foundCount + '/' + activeCase.requiredClues.length
          + (story.isCaseSolved && story.isCaseSolved(activeCase.id) ? ' · <strong>RESUELTO</strong>' : '')
          + '</div>';

        html += '<div class="expediente-section-title">Pistas físicas</div>';
        activeCase.clues.forEach((clue) => {
          const found = story.tienePista(clue.id);
          html += '<div class="clue-card' + (found ? '' : ' locked') + (clue.redStar && found ? ' redstar' : '') + '">'
            + '<div class="clue-card-title">' + this._escapeHtml(found ? clue.titulo : 'Pista sin registrar')
            + '<span class="clue-zone">' + this._escapeHtml(clue.zona) + '</span></div>'
            + '<div class="clue-card-text">' + this._escapeHtml(found ? clue.texto : 'Explora este lugar y pulsa E para registrar la evidencia.') + '</div>'
            + '</div>';
        });

        html += '<div class="expediente-section-title">Notas de Red Star</div>';
        html += '<div class="expediente-note">'
          + (GameState.flags && GameState.flags.estrellaRoja
              ? this._escapeHtml(activeCase.notaRedStar)
              : 'Aún no has encontrado la marca. Mantén los ojos abiertos: la estrella roja suele aparecer donde el DIB no quiere mirar.')
          + '</div>';
      } else {
        html += '<div class="expediente-summary">No hay casos abiertos en este momento. Las notas de Red Star siguen en el tablero de Andrés.</div>';
      }

      const otherClues = (GameState.pistas || []).filter((p) => (activeCase ? p.caseId !== activeCase.id : true));
      if (otherClues.length) {
        html += '<div class="expediente-section-title">Otros registros</div>';
        otherClues.forEach((p) => {
          html += '<div class="clue-card"><div class="clue-card-title">'
            + this._escapeHtml(p.titulo || p.id) + '</div><div class="clue-card-text">'
            + this._escapeHtml(p.texto || '') + '</div></div>';
        });
      }
      body.innerHTML = html;
    },

    // --------------------------------------------------------
    // Plano de interior (HUD estilo GTA San Andreas)
    // --------------------------------------------------------
    initInteriorPlan() {
      const canvas = document.getElementById('interior-plan-canvas');
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      this.interiorPlan = { canvas, ctx, width: 220, height: 180, dpr: 1 };
      this._sizeInteriorPlan();
      if (!this._interiorPlanResizeBound) {
        this._interiorPlanResizeBound = true;
        window.addEventListener('resize', () => this._sizeInteriorPlan());
      }
    },

    _sizeInteriorPlan() {
      const plan = this.interiorPlan;
      if (!plan) return;
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      let width = 220;
      let height = 180;
      if (typeof plan.canvas.getBoundingClientRect === 'function') {
        const rect = plan.canvas.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          width = Math.round(rect.width);
          height = Math.round(rect.height);
        }
      }
      if (plan.width === width && plan.height === height && plan.dpr === dpr
          && plan.canvas.width === Math.round(width * dpr)
          && plan.canvas.height === Math.round(height * dpr)) return;
      plan.width = width;
      plan.height = height;
      plan.dpr = dpr;
      plan.canvas.width = Math.round(width * dpr);
      plan.canvas.height = Math.round(height * dpr);
      plan.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    drawInteriorPlan() {
      const wrap = document.getElementById('interior-plan-wrap');
      const zone = window.MapManager && typeof window.MapManager.getCurrentZone === 'function'
        ? window.MapManager.getCurrentZone() : null;
      if (!GameState.interiorActual || !zone) {
        if (wrap) wrap.classList.add('hidden');
        return;
      }
      if (wrap) wrap.classList.remove('hidden');
      if (!this.interiorPlan) {
        if (document.getElementById('interior-plan-canvas')) this.initInteriorPlan();
        if (!this.interiorPlan) return;
      }
      this._sizeInteriorPlan();

      const { canvas, ctx, width, height } = this.interiorPlan;
      const scale = Math.min((width - 14) / zone.width, (height - 14) / zone.height);
      const ox = (width - zone.width * scale) / 2;
      const oy = (height - zone.height * scale) / 2;
      const theme = zone.theme || {};

      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#09131f';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = theme.floorA || '#142030';
      ctx.fillRect(ox, oy, zone.width * scale, zone.height * scale);

      // Habitaciones con nombre y tono propio
      const rooms = zone.rooms || [];
      for (let i = 0; i < rooms.length; i++) {
        const r = rooms[i];
        ctx.fillStyle = r.floor || theme.floorB || '#182634';
        ctx.fillRect(ox + r.x * scale, oy + r.y * scale, r.w * scale, r.h * scale);
        ctx.strokeStyle = 'rgba(150, 200, 225, 0.14)';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(ox + r.x * scale, oy + r.y * scale, r.w * scale, r.h * scale);
        if (r.name) {
          ctx.save();
          ctx.font = '6px "Consolas", monospace';
          ctx.fillStyle = 'rgba(205, 232, 245, 0.55)';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(r.name.toUpperCase(), ox + r.x * scale + 3, oy + r.y * scale + 3);
          ctx.restore();
        }
      }

      // Muebles y muros (mismo trazado que el mapa del interior)
      const obstacles = GameState.blocks || zone.obstacles || [];
      for (let i = 0; i < obstacles.length; i++) {
        const b = obstacles[i];
        const bx = ox + b.x * scale;
        const by = oy + b.y * scale;
        const bw = Math.max(1, b.w * scale);
        const bh = Math.max(1, b.h * scale);
        if (b.type === 'wall') {
          ctx.fillStyle = '#8ab0c9';
          ctx.fillRect(bx, by, bw, bh);
        } else {
          ctx.fillStyle = 'rgba(120, 145, 170, 0.35)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = 'rgba(170, 200, 225, 0.25)';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(bx, by, bw, bh);
        }
      }

      // Salida claramente señalizada
      const doorways = GameState.doorways || [];
      for (let i = 0; i < doorways.length; i++) {
        const d = doorways[i];
        const dx = ox + (d.x + d.w / 2) * scale;
        const dy = oy + (d.y + d.h / 2) * scale;
        ctx.save();
        ctx.fillStyle = d.color || theme.accent || '#6fe7ff';
        ctx.fillRect(ox + d.x * scale, oy + d.y * scale, Math.max(3, d.w * scale), Math.max(3, d.h * scale));
        ctx.font = 'bold 9px "Consolas", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('▼ SALIDA', dx, dy - 3);
        ctx.restore();
      }

      // NPCs del interior (puntos por rol)
      const roleColors = {
        policia: '#7fbaff', vendedor: '#ffb87a', sospechoso: '#d35a5a',
        testigo: '#9ad0a8', informante: '#ffd38a', dib: '#6fe7ff'
      };
      const npcs = GameState.npcs || [];
      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        ctx.fillStyle = roleColors[npc.role] || '#c9d8e8';
        ctx.beginPath();
        ctx.arc(ox + npc.x * scale, oy + npc.y * scale, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Andrés + orientación
      const px = ox + GameState.player.x * scale;
      const py = oy + GameState.player.y * scale;
      const angle = Math.atan2(GameState.player.dirY, GameState.player.dirX);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = '#eef8ff';
      ctx.strokeStyle = '#6fe7ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(5, 0); ctx.lineTo(-3, -3.5); ctx.lineTo(-3, 3.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(111, 231, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 0.5, oy + 0.5, zone.width * scale - 1, zone.height * scale - 1);
      ctx.font = 'bold 8px "Consolas", monospace';
      ctx.fillStyle = 'rgba(111, 231, 255, 0.75)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('N', width - 6, 4);
      ctx.restore();

      const label = document.getElementById('interior-plan-label');
      if (label) label.textContent = 'PLANO · ' + (zone.shortName || zone.name).toUpperCase();
      const roomEl = document.getElementById('interior-plan-room');
      if (roomEl) {
        const room = window.MapManager && typeof window.MapManager.roomAt === 'function'
          ? window.MapManager.roomAt(GameState.player.x, GameState.player.y) : null;
        roomEl.textContent = (room ? room.name : 'Interior') + '  ·  ▼ Salida';
      }
      canvas.dataset.zone = zone.id;
    },

    // API pública para futuros módulos
    open() {
      if (!this.root) return;
      GameState.inMenu = true;
      GameState.keys = {};
      this.root.classList.remove('hidden');
      const play = document.getElementById('menu-btn-play');
      if (play) play.textContent = 'Continuar';
      this.showPanel('home');
    },

    close() {
      this.startGame();
    }
  };

  window.UIManager = UI;
  window.GameUI = UI;
  UI.init();
})();
