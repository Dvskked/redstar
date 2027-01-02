/**
 * RED STAR - Menu principal, splash y UI
 * Pantalla de carga, menu asimetrico, configuracion y estadisticas.
 */
(function () {
  'use strict';

  const UI = {
    root: null,
    currentPanel: 'home',
    currentConfigTab: 'audio',
    initialized: false,
    _lastHoverSound: 0,
    _cinematic: null,
    _dialogue: null,
    _typeTimer: null,
    _typeEl: null,
    _typeText: '',
    _typeDone: null,
    _resetArmed: false,
    _splashDone: false,
    _splashSkip: false,
    interiorPlan: null,

    init() {
      if (this.initialized) return;
      this.initialized = true;

      if (typeof GameState !== 'undefined') {
        GameState.inMenu = true;
        GameState.keys = {};
        if (!GameState.settings) {
          GameState.settings = { trafficDensity: 'normal', npcDensity: 'normal', hudScale: 'normal' };
        }
      }

      this.createMenu();
      this.bindButtons();
      this.initInteriorPlan();
      this.syncConfigPanel();
      this.syncHud();
      this.showPanel('home');
      this.exposeOnRedStar();
      this.runSplash();
    },

    exposeOnRedStar() {
      if (window.RedStar && typeof window.RedStar === 'object') {
        window.RedStar.ui = this;
        return;
      }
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

    // --------------------------------------------------------
    // Splash / carga cinematica
    // --------------------------------------------------------
    runSplash() {
      const splash = document.getElementById('splash-screen');
      if (!splash) { this._splashDone = true; return; }

      const bar = document.getElementById('splash-progress-bar');
      const pct = document.getElementById('splash-percent');
      const status = document.getElementById('splash-status');
      const skip = document.getElementById('splash-skip');
      const minMs = 2600;
      const start = performance.now();
      let progress = 0;
      let target = 0.08;
      let finished = false;

      const setProgress = (val, label) => {
        target = Math.max(target, Math.min(1, val));
        if (label && status) status.textContent = label;
      };

      const finish = () => {
        if (finished) return;
        finished = true;
        setProgress(1, 'Expediente listo.');
        if (bar) bar.style.width = '100%';
        if (pct) pct.textContent = '100%';
        setTimeout(() => {
          splash.classList.add('leaving');
          setTimeout(() => {
            splash.classList.add('hidden');
            splash.setAttribute('aria-hidden', 'true');
            this._splashDone = true;
          }, 650);
        }, 180);
      };

      const requestSkip = () => {
        if (finished) return;
        this._splashSkip = true;
        setProgress(1, 'Acceso autorizado.');
        finish();
      };

      if (skip) skip.addEventListener('click', (e) => { e.preventDefault(); requestSkip(); });
      splash.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('#splash-skip')) return;
        // click anywhere also skips after a tiny moment to avoid accidental instant skip
        if (performance.now() - start > 600) requestSkip();
      });
      window.addEventListener('keydown', (e) => {
        if (finished) return;
        if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          requestSkip();
        }
      }, { passive: false });

      this._initSplashParticles();

      // Progreso real por etapas
      setProgress(0.12, 'Inicializando sistemas...');
      const spriteKeys = ['andres', 'agente_dib', 'policia', 'civil_1', 'civil_2', 'vendedor', 'sospechoso', 'redstar_shadow'];

      const checkAssets = () => {
        if (finished) return;
        let settled = 0;
        const sheets = window.Sprites && window.Sprites.sheets ? window.Sprites.sheets : null;
        if (sheets) {
          spriteKeys.forEach((k) => { if (Object.prototype.hasOwnProperty.call(sheets, k)) settled++; });
        }
        const spriteRatio = settled / spriteKeys.length;
        if (spriteRatio > 0) setProgress(0.12 + spriteRatio * 0.48, settled < spriteKeys.length ? 'Cargando sprites...' : 'Sprites listos.');
        if (spriteRatio >= 1) setProgress(0.62, 'Cargando mapa de Bucaramanga...');

        // mapa: si MapManager ya existe, marcar
        if (window.MapManager) setProgress(Math.max(target, 0.76), 'Mapa de Bucaramanga listo.');
        // audio
        const audio = this.getAudio();
        if (audio) setProgress(Math.max(target, 0.86), 'Audio preparado.');
        // engine
        if (window.Engine && GameState && GameState.canvas) setProgress(Math.max(target, 0.92), 'Motor listo.');
      };

      const tick = () => {
        if (finished) return;
        checkAssets();
        const elapsed = performance.now() - start;
        const timeRatio = Math.min(1, elapsed / minMs);
        // no dejar que el tiempo supere mucho a la carga real, pero si ya cargo todo avanzar suave
        const floor = 0.08 + timeRatio * 0.92;
        const desired = Math.min(target, 0.98);
        progress += (Math.max(desired, floor * Math.max(target, 0.5)) - progress) * 0.08;
        // asegurar que al final llega
        if (timeRatio >= 1 && target >= 0.86) progress = Math.max(progress, 0.995);
        const shown = Math.min(0.99, Math.max(progress, 0.02));
        if (bar) bar.style.width = (shown * 100).toFixed(1) + '%';
        if (pct) pct.textContent = Math.floor(shown * 100) + '%';

        if (elapsed >= minMs && target >= 0.86) {
          finish();
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);

      // Failsafe
      setTimeout(() => { setProgress(0.92, 'Preparando escena...'); }, 2200);
      setTimeout(() => { if (!finished) finish(); }, 4200);
    },

    _initSplashParticles() {
      const canvas = document.getElementById('splash-particles');
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext('2d');
      const particles = [];
      const resize = () => {
        canvas.width = window.innerWidth || 800;
        canvas.height = window.innerHeight || 600;
      };
      resize();
      for (let i = 0; i < 70; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 1.8 + 0.2,
          a: Math.random() * 0.45 + 0.05,
          vx: (Math.random() - 0.5) * 0.18,
          vy: -Math.random() * 0.22 - 0.04,
          red: Math.random() < 0.12
        });
      }
      let running = true;
      const draw = () => {
        if (!running) return;
        const splash = document.getElementById('splash-screen');
        if (!splash || splash.classList.contains('hidden')) { running = false; return; }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width; }
          if (p.x < -10) p.x = canvas.width + 10;
          if (p.x > canvas.width + 10) p.x = -10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.red ? `rgba(255,90,90,${p.a})` : `rgba(140,210,235,${p.a * 0.7})`;
          ctx.fill();
        }
        requestAnimationFrame(draw);
      };
      window.addEventListener('resize', resize);
      requestAnimationFrame(draw);
    },

    // --------------------------------------------------------
    // Menu
    // --------------------------------------------------------
    createMenu() {
      const root = document.createElement('div');
      root.id = 'main-menu';
      root.className = 'main-menu';
      const save = (window.RedStar && window.RedStar.save) || window.SaveManager;
      let hasSave = !!(save && typeof save.hasSave === 'function' && save.hasSave());
      if (!hasSave) {
        try { hasSave = !!window.localStorage.getItem('redstar_save_v1'); } catch (_e) { hasSave = false; }
      }
      root.innerHTML = `
        <div class="menu-bg" aria-hidden="true">
          <div class="menu-city-glow"></div>
          <div class="menu-city-silhouette"></div>
          <div class="menu-rain"></div>
          <div class="menu-grain"></div>
          <div class="menu-scanlines"></div>
          <div class="menu-vignette"></div>
          <div class="menu-red-glint glint-a"></div>
          <div class="menu-red-glint glint-b"></div>
          <div class="menu-headlight"></div>
        </div>

        <div class="menu-layout">
          <aside class="menu-left">
            <div class="menu-brand">
              <div class="menu-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 120 120" width="72" height="72">
                  <defs>
                    <radialGradient id="menuGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stop-color="#ff6b6b" stop-opacity="0.4"/>
                      <stop offset="100%" stop-color="#ff6b6b" stop-opacity="0"/>
                    </radialGradient>
                  </defs>
                  <circle cx="60" cy="60" r="54" fill="url(#menuGlow)"/>
                  <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(111,231,255,0.25)" stroke-width="1"/>
                  <circle cx="60" cy="60" r="32" fill="none" stroke="rgba(111,231,255,0.12)" stroke-width="1" stroke-dasharray="4 6"/>
                  <path d="M60 26 L65.5 51 L90 51 L70 66 L77.5 90 L60 75 L42.5 90 L50 66 L30 51 L54.5 51 Z"
                        fill="rgba(211,90,90,0.9)" stroke="#ff8b8b" stroke-width="1.2"/>
                  <circle cx="60" cy="60" r="3" fill="#ffe0e0"/>
                </svg>
              </div>
              <div class="menu-brand-text">
                <div class="menu-logo-title">RED <span>STAR</span></div>
                <div class="menu-logo-sub">DIB · DEPARTAMENTO DE INVESTIGACIÓN BUCARAMANGA</div>
              </div>
            </div>

            <div class="menu-left-rule"></div>
            <div class="menu-tagline">INVESTIGACIÓN · SUSPENSO · ÁREA METROPOLITANA</div>

            <nav class="menu-nav" aria-label="Menú principal">
              <button id="menu-btn-continue" class="menu-nav-btn ${hasSave ? 'primary' : ''}" type="button" ${hasSave ? '' : 'disabled'}>
                <span class="menu-nav-label">Continuar</span>
                <span class="menu-nav-meta" id="menu-continue-meta">${hasSave ? 'Reanudar expediente' : 'Sin partida guardada'}</span>
              </button>
              <button id="menu-btn-newgame" class="menu-nav-btn ${hasSave ? '' : 'primary'}" type="button">
                <span class="menu-nav-label">Nueva Partida</span>
                <span class="menu-nav-meta">Iniciar caso desde cero</span>
              </button>
              <button id="menu-btn-config" class="menu-nav-btn" type="button">
                <span class="menu-nav-label">Configuración</span>
                <span class="menu-nav-meta">Audio, video y controles</span>
              </button>
              <button id="menu-btn-stats" class="menu-nav-btn" type="button">
                <span class="menu-nav-label">Estadísticas</span>
                <span class="menu-nav-meta">Registro del agente</span>
              </button>
              <button id="menu-btn-credits" class="menu-nav-btn" type="button">
                <span class="menu-nav-label">Créditos</span>
                <span class="menu-nav-meta">Red Star</span>
              </button>
            </nav>

            <div class="menu-left-footer">
              <span class="menu-version">v0.9 Beta · Bucaramanga</span>
              <span class="menu-save-state" id="menu-save-state">${hasSave ? '● Guardado local detectado' : '○ Sin guardado'}</span>
            </div>
          </aside>

          <section class="menu-right" aria-hidden="true">
            <div class="menu-right-inner">
              <div class="menu-scene-label">BUCARAMANGA / 23:41 / LLUVIA LIGERA</div>
              <div class="menu-scene-horizon">
                <div class="menu-skyline">
                  <span style="--h:38%;--w:7%;--x:4%"></span>
                  <span style="--h:58%;--w:6%;--x:12%"></span>
                  <span style="--h:44%;--w:8%;--x:19%"></span>
                  <span style="--h:72%;--w:5%;--x:28%"></span>
                  <span style="--h:52%;--w:9%;--x:34%"></span>
                  <span style="--h:66%;--w:6%;--x:44%"></span>
                  <span style="--h:40%;--w:8%;--x:51%"></span>
                  <span style="--h:78%;--w:5%;--x:60%"></span>
                  <span style="--h:50%;--w:10%;--x:66%"></span>
                  <span style="--h:62%;--w:6%;--x:77%"></span>
                  <span style="--h:36%;--w:9%;--x:84%"></span>
                </div>
                <div class="menu-scene-road"></div>
                <div class="menu-scene-car car-a"></div>
                <div class="menu-scene-car car-b"></div>
                <div class="menu-scene-star-pulse"></div>
              </div>
              <div class="menu-scene-caption">
                <span class="caption-line"><span class="caption-dot"></span>CANAL SEGURO DIB</span>
                <span class="caption-line muted">La ciudad no sabe lo que buscamos.</span>
              </div>
            </div>
          </section>
        </div>

        <!-- Modal de configuración / paneles -->
        <div id="menu-modal" class="menu-modal hidden" aria-hidden="true">
          <div class="menu-modal-backdrop" id="menu-modal-backdrop"></div>
          <div class="menu-modal-panel glass" role="dialog" aria-modal="true" aria-label="Panel de menú">
            <div class="menu-modal-head">
              <div>
                <span class="panel-kicker" id="menu-modal-kicker">DIB // SISTEMA</span>
                <h2 id="menu-modal-title">Configuración</h2>
              </div>
              <button id="menu-modal-close" class="menu-icon-btn" type="button" aria-label="Cerrar">✕</button>
            </div>

            <div class="menu-modal-body" data-panel="config">
              <div class="config-tabs" role="tablist" aria-label="Secciones de configuración">
                <button class="config-tab active" type="button" role="tab" data-tab="audio">Audio</button>
                <button class="config-tab" type="button" role="tab" data-tab="video">Video/UI</button>
                <button class="config-tab" type="button" role="tab" data-tab="controles">Controles</button>
                <button class="config-tab" type="button" role="tab" data-tab="partida">Partida</button>
              </div>

              <div class="config-pane" data-pane="audio">
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <label for="menu-volume">Volumen general</label>
                    <span class="setting-desc">Ajusta la mezcla del audio procedural.</span>
                  </div>
                  <div class="setting-control setting-control-range">
                    <input id="menu-volume" type="range" min="0" max="100" value="60">
                    <span id="menu-volume-value" class="setting-value">60%</span>
                  </div>
                </div>
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Silencio</span>
                    <span class="setting-desc">Silencia o reactiva todo el audio.</span>
                  </div>
                  <div class="setting-control">
                    <button id="menu-btn-mute" class="switch" type="button" role="switch" aria-checked="true">
                      <span class="switch-knob"></span>
                    </button>
                    <span id="menu-mute-label" class="setting-inline-label">ON</span>
                  </div>
                </div>
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Ambiente de ciudad</span>
                    <span class="setting-desc">Capa ambiental procedural del entorno.</span>
                  </div>
                  <div class="setting-control">
                    <button id="cfg-ambient" class="switch on" type="button" role="switch" aria-checked="true" data-setting-toggle="ambient">
                      <span class="switch-knob"></span>
                    </button>
                    <span class="setting-inline-label" data-for-toggle="ambient">ON</span>
                  </div>
                </div>
              </div>

              <div class="config-pane hidden" data-pane="video">
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Escala HUD</span>
                    <span class="setting-desc">Ajusta el tamaño de la interfaz en pantalla.</span>
                  </div>
                  <div class="setting-control">
                    <select id="cfg-hud-scale" class="setting-select">
                      <option value="normal">Normal</option>
                      <option value="compact">Compacta</option>
                      <option value="large">Grande</option>
                    </select>
                  </div>
                </div>
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Zoom de cámara</span>
                    <span class="setting-desc">Nivel base de acercamiento del mundo.</span>
                  </div>
                  <div class="setting-control">
                    <select id="cfg-zoom" class="setting-select">
                      <option value="0.9">Cercano</option>
                      <option value="1" selected>Normal</option>
                      <option value="1.15">Amplio</option>
                    </select>
                  </div>
                </div>
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Modo observación</span>
                    <span class="setting-desc">Resalta pistas y zonas interactivas.</span>
                  </div>
                  <div class="setting-control">
                    <button id="menu-btn-observation" class="switch" type="button" role="switch" aria-checked="false">
                      <span class="switch-knob"></span>
                    </button>
                    <span id="menu-obs-label" class="setting-inline-label">OFF</span>
                  </div>
                </div>
              </div>

              <div class="config-pane hidden" data-pane="controles">
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Densidad de tráfico</span>
                    <span class="setting-desc">Cantidad de vehículos circulando por la ciudad.</span>
                  </div>
                  <div class="setting-control">
                    <select id="cfg-traffic" class="setting-select">
                      <option value="low">Baja</option>
                      <option value="normal" selected>Normal</option>
                      <option value="high">Alta</option>
                    </select>
                  </div>
                </div>
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Densidad de NPCs</span>
                    <span class="setting-desc">Actividad peatonal en las calles.</span>
                  </div>
                  <div class="setting-control">
                    <select id="cfg-npcs" class="setting-select">
                      <option value="low">Baja</option>
                      <option value="normal" selected>Normal</option>
                      <option value="high">Alta</option>
                    </select>
                  </div>
                </div>
                <div class="keybinds-block">
                  <div class="keybinds-title">Teclas asignadas</div>
                  <div class="keybinds-grid">
                    <div class="keybind"><span class="keycap">WASD</span><span>Mover</span></div>
                    <div class="keybind"><span class="keycap">E</span><span>Interactuar</span></div>
                    <div class="keybind"><span class="keycap">Q</span><span>Observación</span></div>
                    <div class="keybind"><span class="keycap">L</span><span>Linterna</span></div>
                    <div class="keybind"><span class="keycap">F / B</span><span>Vehículo / Comprar</span></div>
                    <div class="keybind"><span class="keycap">N</span><span>Viaje rápido</span></div>
                    <div class="keybind"><span class="keycap">M</span><span>Mapa</span></div>
                    <div class="keybind"><span class="keycap">TAB</span><span>Expediente</span></div>
                    <div class="keybind"><span class="keycap">C</span><span>Cuaderno</span></div>
                    <div class="keybind"><span class="keycap">J</span><span>Base DIB</span></div>
                    <div class="keybind"><span class="keycap">ESC</span><span>Pausa</span></div>
                    <div class="keybind"><span class="keycap">U</span><span>Audio ON/OFF</span></div>
                  </div>
                </div>
              </div>

              <div class="config-pane hidden" data-pane="partida">
                <div class="setting-row setting-row-rich">
                  <div class="setting-copy">
                    <span class="setting-label">Estado de guardado</span>
                    <span class="setting-desc" id="cfg-save-desc">Se guarda automáticamente en este navegador.</span>
                  </div>
                  <div class="setting-control">
                    <span class="save-pill" id="cfg-save-pill">Sin datos</span>
                  </div>
                </div>
                <div class="setting-row setting-row-rich danger-row">
                  <div class="setting-copy">
                    <span class="setting-label">Reiniciar partida</span>
                    <span class="setting-desc">Borra el progreso local y recarga el juego.</span>
                  </div>
                  <div class="setting-control">
                    <button id="menu-btn-reset" class="menu-btn small danger" type="button">Reiniciar partida</button>
                  </div>
                </div>
                <p class="config-note">Los controles y el progreso se mantienen intactos. La partida usa guardado local (redstar_save_v1).</p>
              </div>
            </div>

            <div class="menu-modal-body hidden" data-panel="stats">
              <div class="stats-grid">
                <div class="stat-card"><span class="stat-label">Casos resueltos</span><strong id="stat-casos">0</strong></div>
                <div class="stat-card"><span class="stat-label">Pistas halladas</span><strong id="stat-pistas">0</strong></div>
                <div class="stat-card"><span class="stat-label">Sospechosos interrogados</span><strong id="stat-sospechosos">0</strong></div>
                <div class="stat-card"><span class="stat-label">Tiempo jugado</span><strong id="stat-tiempo">00:00:00</strong></div>
              </div>
              <p class="config-note">Las estadísticas se actualizan durante la investigación.</p>
            </div>

            <div class="menu-modal-body hidden" data-panel="credits">
              <div class="credits-block">
                <div class="credits-logo">RED <span>STAR</span></div>
                <p class="credits-line">Un thriller de investigación en Bucaramanga.</p>
                <p class="credits-line muted">DIB · Departamento de Investigación Bucaramanga</p>
                <div class="credits-sep"></div>
                <p class="credits-line small">Diseño, programación y narrativa: Equipo Red Star</p>
                <p class="credits-line small muted">Motor propio en Canvas 2D · Audio procedural Web Audio API</p>
                <p class="credits-line small muted">Bucaramanga, Colombia</p>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(root);
      this.root = root;
      this.applyHudScale(this.getHudScale());
    },

    bindButtons() {
      const r = this.root;
      if (!r) return;

      r.querySelectorAll('.menu-nav-btn, .menu-btn, .config-tab, .switch, .menu-icon-btn, .splash-skip').forEach((btn) => {
        btn.addEventListener('mouseenter', () => this.playHover());
        if (btn.id !== 'menu-btn-newgame' && btn.id !== 'menu-btn-continue') {
          btn.addEventListener('click', () => {
            if (!btn.classList.contains('switch')) this.playClick();
          });
        }
      });

      const on = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.preventDefault(); fn(el, e); });
      };

      on('menu-btn-continue', () => this.startGame('continue'));
      on('menu-btn-newgame', () => this.startNewGame());
      on('menu-btn-config', () => { this.syncConfigPanel(); this.openModal('config'); });
      on('menu-btn-stats', () => { this.syncStatsPanel(); this.openModal('stats'); });
      on('menu-btn-credits', () => { this.openModal('credits'); });
      on('menu-modal-close', () => this.closeModal());
      on('menu-modal-backdrop', () => this.closeModal());

      on('menu-btn-mute', (btn) => {
        const audio = this.getAudio();
        if (audio && typeof audio.toggleMute === 'function') audio.toggleMute();
        this.playClick();
        this.syncConfigPanel();
      });

      on('menu-btn-observation', () => {
        GameState.modoObservacion = !GameState.modoObservacion;
        if (window.Engine && typeof window.Engine.updateHudMode === 'function') window.Engine.updateHudMode();
        this.playClick();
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
          this.syncConfigPanel();
        });
      }

      // Tabs config
      r.querySelectorAll('.config-tab').forEach((tab) => {
        tab.addEventListener('click', (e) => {
          e.preventDefault();
          this.setConfigTab(tab.dataset.tab || 'audio');
        });
      });

      // Selects
      const bindSelect = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', () => { fn(el.value); this.playClick(); this.syncConfigPanel(); });
      };
      bindSelect('cfg-hud-scale', (v) => { this.setHudScale(v); });
      bindSelect('cfg-zoom', (v) => {
        const z = parseFloat(v);
        if (!isNaN(z) && window.Engine && typeof window.Engine.setZoom === 'function') window.Engine.setZoom(z);
        else if (!isNaN(z)) GameState.cameraZoom = z;
      });
      bindSelect('cfg-traffic', (v) => { this.ensureSettings().trafficDensity = v; });
      bindSelect('cfg-npcs', (v) => { this.ensureSettings().npcDensity = v; });

      // Ambient toggle (visual/setting)
      on('cfg-ambient', (btn) => {
        const s = this.ensureSettings();
        s.ambient = s.ambient === false ? true : false;
        this.playClick();
        this.syncConfigPanel();
      });

      // Reiniciar partida
      on('menu-btn-reset', (btn) => {
        if (!this._resetArmed) {
          this._resetArmed = true;
          btn.textContent = '¿Confirmar reinicio?';
          btn.classList.add('armed');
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

      // Botones de cinemǭtica
      on('btn-cinematic-skip', () => this.skipCinematic());
      on('btn-cinematic-next', () => this.nextCinematic());

      // Teclado
      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (this.isModalOpen() && key === 'escape') {
          e.preventDefault();
          this.closeModal();
          return;
        }
        if (key === 'tab') {
          e.preventDefault();
          if (!GameState.inMenu && !this._cinematic && !this._dialogue && !this.isModalOpen()) {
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

    ensureSettings() {
      if (!GameState.settings) GameState.settings = { trafficDensity: 'normal', npcDensity: 'normal', hudScale: 'normal', ambient: true };
      if (typeof GameState.settings.ambient === 'undefined') GameState.settings.ambient = true;
      return GameState.settings;
    },

    getHudScale() { return (this.ensureSettings().hudScale) || 'normal'; },

    setHudScale(value) {
      const v = ['compact', 'normal', 'large'].includes(value) ? value : 'normal';
      this.ensureSettings().hudScale = v;
      this.applyHudScale(v);
    },

    applyHudScale(value) {
      const root = document.documentElement;
      const map = { compact: '0.92', normal: '1', large: '1.08' };
      root.style.setProperty('--hud-scale', map[value] || '1');
      document.body.dataset.hudScale = value || 'normal';
    },

    openModal(panel) {
      const modal = document.getElementById('menu-modal');
      if (!modal) return;
      this.currentPanel = panel;
      modal.classList.remove('hidden');
      modal.setAttribute('aria-hidden', 'false');
      this._renderModalPanel(panel);
      if (panel === 'config') this.setConfigTab(this.currentConfigTab || 'audio');
    },

    closeModal() {
      const modal = document.getElementById('menu-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
      this._resetArmed = false;
      const resetBtn = document.getElementById('menu-btn-reset');
      if (resetBtn) { resetBtn.textContent = 'Reiniciar partida'; resetBtn.classList.remove('armed'); }
      this.currentPanel = 'home';
      this.showPanel('home');
    },

    isModalOpen() {
      const modal = document.getElementById('menu-modal');
      return !!(modal && !modal.classList.contains('hidden'));
    },

    _renderModalPanel(panel) {
      const kicker = document.getElementById('menu-modal-kicker');
      const title = document.getElementById('menu-modal-title');
      const map = {
        config: ['DIB // SISTEMA', 'Configuración'],
        stats: ['DIB // EXPEDIENTE', 'Estadísticas'],
        credits: ['DIB // ARCHIVO', 'Créditos']
      };
      const meta = map[panel] || map.config;
      if (kicker) kicker.textContent = meta[0];
      if (title) title.textContent = meta[1];
      document.querySelectorAll('#menu-modal .menu-modal-body[data-panel]').forEach((el) => {
        el.classList.toggle('hidden', el.dataset.panel !== panel);
      });
    },

    setConfigTab(tab) {
      this.currentConfigTab = tab;
      document.querySelectorAll('.config-tab').forEach((btn) => {
        const active = btn.dataset.tab === tab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.querySelectorAll('.config-pane').forEach((pane) => {
        pane.classList.toggle('hidden', pane.dataset.pane !== tab);
      });
    },

    showPanel(name) {
      this.currentPanel = name;
      // compatibility: home is the base layout, others open modal
      if (name === 'config' || name === 'stats' || name === 'credits') {
        this.openModal(name);
        return;
      }
      this.closeModalSafe();
      this.refreshSaveUi();
    },

    closeModalSafe() {
      const modal = document.getElementById('menu-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
      }
    },

    refreshSaveUi() {
      const save = (window.RedStar && window.RedStar.save) || window.SaveManager;
      let hasSave = !!(save && typeof save.hasSave === 'function' && save.hasSave());
      if (!hasSave) {
        try { hasSave = !!window.localStorage.getItem('redstar_save_v1'); } catch (_e) { hasSave = false; }
      }
      const cont = document.getElementById('menu-btn-continue');
      const meta = document.getElementById('menu-continue-meta');
      const state = document.getElementById('menu-save-state');
      const newBtn = document.getElementById('menu-btn-newgame');
      if (cont) {
        cont.disabled = !hasSave;
        cont.classList.toggle('primary', hasSave);
      }
      if (newBtn) newBtn.classList.toggle('primary', !hasSave);
      if (meta) meta.textContent = hasSave ? 'Reanudar expediente' : 'Sin partida guardada';
      if (state) state.textContent = hasSave ? '● Guardado local detectado' : '○ Sin guardado';
      const pill = document.getElementById('cfg-save-pill');
      const desc = document.getElementById('cfg-save-desc');
      if (pill) { pill.textContent = hasSave ? 'Guardado activo' : 'Sin datos'; pill.classList.toggle('active', hasSave); }
      if (desc) desc.textContent = hasSave ? 'Hay una partida local (redstar_save_v1). Puedes continuar o reiniciar.' : 'No hay partida guardada. Se creará automáticamente al jugar.';
    },

    startNewGame() {
      const save = (window.RedStar && window.RedStar.save) || window.SaveManager;
      const hasSave = !!(save && typeof save.hasSave === 'function' && save.hasSave());
      if (hasSave) {
        // Confirmación simple en dos pasos usando el mismo botón
        const btn = document.getElementById('menu-btn-newgame');
        if (btn && !btn.dataset.armed) {
          btn.dataset.armed = '1';
          const meta = btn.querySelector('.menu-nav-meta');
          if (meta) meta.textContent = 'Pulsa de nuevo para borrar y empezar';
          btn.classList.add('armed');
          setTimeout(() => {
            if (btn && btn.dataset.armed) {
              btn.dataset.armed = '';
              btn.classList.remove('armed');
              const m = btn.querySelector('.menu-nav-meta');
              if (m) m.textContent = 'Iniciar caso desde cero';
            }
          }, 2600);
          return;
        }
        if (btn) { btn.dataset.armed = ''; btn.classList.remove('armed'); }
        if (save && typeof save.resetGame === 'function') {
          save.resetGame();
          GameState.dinero = 45000000;
          return;
        }
      }
      this.startGame('new');
    },

    startGame(mode) {
      const audio = this.getAudio();
      if (audio) {
        if (typeof audio.unlock === 'function') audio.unlock();
        if (typeof audio.playInteract === 'function') audio.playInteract();
      }
      // si es continuar, el save ya fue cargado por SaveManager.init; aplicar ubicación si existe
      if (mode === 'continue') {
        const save = (window.RedStar && window.RedStar.save) || window.SaveManager;
        try {
          if (save && typeof save.applyLocation === 'function') save.applyLocation();
        } catch (err) {
          console.error('[Red Star] No se pudo restaurar la ubicación guardada:', err);
        }
        if (window.Engine && typeof window.Engine.sanitizeState === 'function') {
          window.Engine.sanitizeState();
        }
      }
      // Migración del saldo inicial antiguo a economía COP, sin tocar el esquema redstar_save_v1.
      if (GameState.dinero === 1500) {
        GameState.dinero = 45000000;
        const save = (window.RedStar && window.RedStar.save) || window.SaveManager;
        if (save && typeof save.saveGame === 'function') save.saveGame('migracion_economia_cop');
      }
      GameState.inMenu = false;
      GameState.paused = false;
      GameState.keys = {};
      if (this.root) this.root.classList.add('hidden');
      this.closeModalSafe();
      this.syncConfigPanel();
      this.syncHud();
      const story = (window.RedStar && window.RedStar.story) || window.StoryManager;
      if (story && typeof story.onStartGame === 'function') story.onStartGame();
      if (window.Engine) window.Engine.unstuck();
      console.info('[Red Star] Partida iniciada desde el menu principal.');
    },

    /**
     * Sincroniza dinero, estado interior/ciudad y aviso contextual de teclas.
     */
    syncHud() {
      // Durante diǭlogos y cinemǭticas se oculta el HUD para no tapar la escena
      document.body.classList.toggle('rs-story', !!(this._cinematic || this._dialogue));

      const money = document.getElementById('hud-money');
      if (money) {
        const amount = GameState.dinero != null ? GameState.dinero : 0;
        money.textContent = '$' + Math.round(amount).toLocaleString('es-CO') + ' COP';
      }
      const clock = document.getElementById('hud-clock');
      if (clock && window.Engine && typeof window.Engine.getGameDateTime === 'function') {
        const date = window.Engine.getGameDateTime();
        clock.textContent = date.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() + ' · ' + date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false });
        clock.title = 'Reloj de la ciudad · un día de juego dura 60 minutos reales';
      }

      const caseEl = document.getElementById('hud-case');
      if (caseEl) {
        const story = (window.RedStar && window.RedStar.story) || window.StoryManager;
        const activeCase = story && typeof story.getActiveCase === 'function' ? story.getActiveCase() : null;
        if (!activeCase || (story && story.isCaseSolved && story.isCaseSolved(activeCase.id))) {
          caseEl.textContent = 'Casos cerrados: ' + ((GameState.stats && GameState.stats.casosResueltos) || 0);
        } else {
          const found = activeCase.requiredClues.filter((id) => story.tienePista(id)).length;
          caseEl.textContent = 'Caso 1 - ' + found + '/' + activeCase.requiredClues.length + ' pistas';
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
            text = '[E] ' + (door.interiorExit ? 'Salir' : 'Entrar') + ' - ' + door.name;
          } else if (GameState.enVehiculo) {
            text = '[F] Bajar del auto  -  WASD conducir';
          } else if (engine.nearVehicle && engine.nearVehicle()) {
            text = '[F] Subir al auto';
          } else if (engine.nearShop && engine.nearShop()) {
            text = '[B] Comprar auto basico ($1000)';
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
      const muteLabel = document.getElementById('menu-mute-label');
      const obsBtn = document.getElementById('menu-btn-observation');
      const obsLabel = document.getElementById('menu-obs-label');

      if (volInput && audio) {
        const maxVol = audio.maxVolume || 0.6;
        const pct = Math.round(((audio.masterVolume || 0) / maxVol) * 100);
        volInput.value = String(Math.max(0, Math.min(100, pct)));
        if (volLabel) volLabel.textContent = volInput.value + '%';
      }

      const muted = audio ? !!audio.muted : false;
      if (muteBtn) {
        muteBtn.classList.toggle('on', !muted);
        muteBtn.setAttribute('aria-checked', (!muted).toString());
      }
      if (muteLabel) muteLabel.textContent = muted ? 'OFF' : 'ON';

      const obs = !!GameState.modoObservacion;
      if (obsBtn) {
        obsBtn.classList.toggle('on', obs);
        obsBtn.setAttribute('aria-checked', obs.toString());
      }
      if (obsLabel) obsLabel.textContent = obs ? 'ON' : 'OFF';

      // settings selects
      const s = this.ensureSettings();
      const hud = document.getElementById('cfg-hud-scale');
      if (hud) hud.value = s.hudScale || 'normal';
      const zoom = document.getElementById('cfg-zoom');
      if (zoom) {
        const z = (GameState.cameraZoom || 1);
        zoom.value = z <= 0.95 ? '0.9' : (z >= 1.1 ? '1.15' : '1');
      }
      const traffic = document.getElementById('cfg-traffic');
      if (traffic) traffic.value = s.trafficDensity || 'normal';
      const npcs = document.getElementById('cfg-npcs');
      if (npcs) npcs.value = s.npcDensity || 'normal';

      const ambientBtn = document.getElementById('cfg-ambient');
      const ambientOn = s.ambient !== false;
      if (ambientBtn) {
        ambientBtn.classList.toggle('on', ambientOn);
        ambientBtn.setAttribute('aria-checked', ambientOn.toString());
      }
      const ambientLabel = document.querySelector('[data-for-toggle="ambient"]');
      if (ambientLabel) ambientLabel.textContent = ambientOn ? 'ON' : 'OFF';

      this.refreshSaveUi();
      this.applyHudScale(this.getHudScale());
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
    // Cinemǭticas, diǭlogos y expediente
    // --------------------------------------------------------
    isOverlayActive() {
      const cinematic = document.getElementById('cinematic');
      const dialogue = document.getElementById('dialogue');
      const expediente = document.getElementById('expediente');
      return !!(this._cinematic || this._dialogue
        || this.isModalOpen()
        || document.querySelector('.rs-modal:not(.hidden)')
        || (cinematic && !cinematic.classList.contains('hidden'))
        || (dialogue && !dialogue.classList.contains('hidden'))
        || (expediente && !expediente.classList.contains('hidden')));
    },

    /** Overlay discreto ante fallos de update()/render(): archivo, mensaje y Reintentar. */
    showRenderError(file, message) {
      let el = document.getElementById('render-error-overlay');
      if (!el) {
        el = document.createElement('div');
        el.id = 'render-error-overlay';
        el.className = 'render-error-overlay';
        el.setAttribute('role', 'alert');
        el.innerHTML = '<div class="re-head">◇ ERROR DE RENDER</div>'
          + '<div class="re-file"></div><div class="re-msg"></div>'
          + '<button type="button" class="menu-btn small re-retry">Reintentar</button>';
        document.body.appendChild(el);
        el.querySelector('.re-retry').addEventListener('click', () => {
          if (window.Engine && typeof window.Engine.recoverFromError === 'function') {
            window.Engine.recoverFromError();
          }
        });
      }
      const f = el.querySelector('.re-file');
      const m = el.querySelector('.re-msg');
      if (f) f.textContent = String(file || 'js/engine.js');
      if (m) m.textContent = String(message || 'Error inesperado al dibujar la escena.');
      el.classList.remove('hidden');
    },

    hideRenderError() {
      const el = document.getElementById('render-error-overlay');
      if (el) el.classList.add('hidden');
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
        kicker: (opts && opts.kicker) || 'DIB - CINEMATICA',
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
        if (pose && window.Sprites && typeof window.Sprites.paint === 'function') {
          window.Sprites.paint(art, pose[0], pose[0] === 'redstar_shadow' ? 2 : (pose[2] || 2), pose[1]);
        }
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
        if (data.sprite && window.Sprites && typeof window.Sprites.paint === 'function') {
          window.Sprites.paint(npcArt, data.sprite, 1, data.expression || 0);
        }
      }
      const heroArt = document.getElementById('dialogue-hero');
      if (heroArt && window.Sprites && typeof window.Sprites.paint === 'function') {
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
      if (kicker) kicker.textContent = activeCase ? 'DIB - ' + activeCase.code : 'DIB - EXPEDIENTE';
      if (title) title.textContent = activeCase ? activeCase.title : 'Sin caso activo';

      let html = '';
      if (activeCase) {
        const foundCount = activeCase.requiredClues.filter((id) => story.tienePista(id)).length;
        html += '<div class="expediente-summary">'
          + '<strong>' + this._escapeHtml(activeCase.subtitle) + '</strong><br>'
          + this._escapeHtml(activeCase.resumen)
          + '<br><br>Sospechoso principal: <strong>' + this._escapeHtml(activeCase.suspect.name) + '</strong>'
          + ' - Pistas: ' + foundCount + '/' + activeCase.requiredClues.length
          + (story.isCaseSolved && story.isCaseSolved(activeCase.id) ? ' - <strong>RESUELTO</strong>' : '')
          + '</div>';

        html += '<div class="expediente-section-title">Pistas fisicas</div>';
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
              : 'Aun no has encontrado la marca. Manten los ojos abiertos: la estrella roja suele aparecer donde el DIB no quiere mirar.')
          + '</div>';
      } else {
        html += '<div class="expediente-summary">No hay casos abiertos en este momento. Las notas de Red Star siguen en el tablero de Andres.</div>';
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
        ctx.fillText('<- SALIDA', dx, dy - 3);
        ctx.restore();
      }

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
      if (label) label.textContent = 'PLANO - ' + (zone.shortName || zone.name).toUpperCase();
      const roomEl = document.getElementById('interior-plan-room');
      if (roomEl) {
        const room = window.MapManager && typeof window.MapManager.roomAt === 'function'
          ? window.MapManager.roomAt(GameState.player.x, GameState.player.y) : null;
        roomEl.textContent = (room ? room.name : 'Interior') + '  -  <- Salida';
      }
      canvas.dataset.zone = zone.id;
    },

    // API publica para futuros modulos
    open() {
      if (!this.root) return;
      GameState.inMenu = true;
      GameState.keys = {};
      this.root.classList.remove('hidden');
      this.refreshSaveUi();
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
