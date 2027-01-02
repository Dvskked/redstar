/**
 * RED STAR - Menú de pausa y enrutador central de teclas (Esc, M, C, J, U).
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const isShown = (id) => { const el = $(id); return !!el && !el.classList.contains('hidden'); };

  const Pause = {
    armed: null,

    init() {
      const modal = document.createElement('div');
      modal.id = 'pause-menu';
      modal.className = 'rs-modal hidden';
      modal.innerHTML = `
        <div class="rs-panel pause-panel">
          <span class="panel-kicker">DIB · PARTIDA EN PAUSA</span>
          <div data-view="home" class="menu-buttons">
            <h2>Pausa</h2>
            <button type="button" class="menu-btn primary" data-act="resume">Reanudar</button>
            <button type="button" class="menu-btn" data-act="config">Configuración</button>
            <button type="button" class="menu-btn" data-act="stats">Estadísticas</button>
            <button type="button" class="menu-btn" data-act="save">Guardar partida</button>
            <button type="button" class="menu-btn danger" data-act="reset">Reiniciar caso / partida</button>
            <button type="button" class="menu-btn" data-act="menu">Volver al menú principal</button>
            <p class="rs-help" id="pause-status"></p>
          </div>
          <div data-view="config" class="menu-buttons hidden">
            <h2>Configuración</h2>
            <label class="setting-row">Volumen <input id="pause-volume" type="range" min="0" max="100"></label>
            <label class="setting-row">Zoom de cámara <input id="pause-zoom" type="range" min="60" max="150" step="5"></label>
            <label class="setting-row">Marcadores de objetivo <input id="pause-markers" type="checkbox"></label>
            <label class="setting-row">Silencio (U) <input id="pause-mute" type="checkbox"></label>
            <button type="button" class="menu-btn" data-act="back">Volver</button>
          </div>
          <div data-view="stats" class="menu-buttons hidden">
            <h2>Estadísticas</h2>
            <div class="stats-grid" id="pause-stats"></div>
            <button type="button" class="menu-btn" data-act="back">Volver</button>
          </div>
          <div data-view="reset" class="menu-buttons hidden">
            <h2>Reiniciar</h2>
            <p class="rs-help">Reiniciar el caso conserva tus notas y el auto. Reiniciar la partida borra todo.</p>
            <button type="button" class="menu-btn danger" data-act="reset-case">Reiniciar Caso 1</button>
            <button type="button" class="menu-btn danger" data-act="reset-all">Borrar partida completa</button>
            <button type="button" class="menu-btn" data-act="back">Cancelar</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      this.el = modal;
      modal.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-act]');
        if (btn) this.act(btn.dataset.act, btn);
      });
      $('pause-volume').addEventListener('input', (e) => {
        const main = $('menu-volume');
        if (main) { main.value = e.target.value; main.dispatchEvent(new Event('input')); }
      });
      $('pause-zoom').addEventListener('input', (e) => window.Engine.setZoom(e.target.value / 100));
      $('pause-markers').addEventListener('change', (e) => window.Guide.setEnabled(e.target.checked));
      $('pause-mute').addEventListener('change', (e) => {
        const audio = window.AudioManager;
        audio.unlock();
        audio.setMuted(e.target.checked);
      });
      const btn = $('btn-pause');
      if (btn) btn.addEventListener('click', () => { btn.blur(); this.open(); });
      window.addEventListener('keydown', (e) => this.route(e), true);
    },

    open() {
      if (GameState.inMenu) return;
      GameState.paused = true;
      GameState.keys = {};
      GameState.player.moving = false;
      $('pause-status').textContent = '';
      this.view('home');
      this.el.classList.remove('hidden');
    },

    close() {
      GameState.paused = false;
      GameState.keys = {};
      this.el.classList.add('hidden');
      if (document.activeElement && this.el.contains(document.activeElement)) document.activeElement.blur();
    },

    view(name) {
      this.current = name;
      this.armed = null;
      this.el.querySelector('[data-act="reset-case"]').textContent = 'Reiniciar Caso 1';
      this.el.querySelector('[data-act="reset-all"]').textContent = 'Borrar partida completa';
      this.el.querySelectorAll('[data-view]').forEach((v) => v.classList.toggle('hidden', v.dataset.view !== name));
    },

    act(action, btn) {
      const audio = window.AudioManager;
      if (audio) audio.playInteract();
      if (action === 'resume') this.close();
      else if (action === 'back') this.view('home');
      else if (action === 'reset') this.view('reset');
      else if (action === 'config') {
        const main = $('menu-volume');
        window.UIManager.syncConfigPanel();
        $('pause-volume').value = main ? main.value : 60;
        $('pause-zoom').value = Math.round((GameState.cameraZoom || 1) * 100);
        $('pause-markers').checked = window.Guide.enabled;
        $('pause-mute').checked = !!(audio && audio.muted);
        this.view('config');
      } else if (action === 'stats') {
        const s = GameState.stats;
        $('pause-stats').innerHTML = [
          ['Casos resueltos', s.casosResueltos], ['Pistas halladas', s.pistasHalladas],
          ['Entrevistas', s.sospechososInterrogados], ['Tiempo jugado', window.UIManager.formatTime(s.tiempoJugado)],
          ['Notas', (GameState.notas || []).length], ['Dinero', '$' + Math.round(GameState.dinero || 0).toLocaleString('es-CO') + ' COP']
        ].map((r) => '<div class="stat-card"><span class="stat-label">' + r[0] + '</span><strong>' + r[1] + '</strong></div>').join('');
        this.view('stats');
      } else if (action === 'save') {
        $('pause-status').textContent = window.SaveManager.saveGame('manual')
          ? 'Partida guardada.' : 'Este navegador no permite guardar.';
      } else if (action === 'menu') {
        window.SaveManager.saveGame('menu');
        this.close();
        window.UIManager.open();
      } else if (action === 'reset-case' || action === 'reset-all') {
        if (this.armed !== action) {
          this.armed = action;
          btn.textContent = '¿Seguro? Pulsa otra vez para confirmar';
          return;
        }
        this.close();
        if (action === 'reset-all') window.SaveManager.resetGame();
        else window.StoryManager.restartCase();
      }
    },

    /** Escape: cierra lo que esté encima; si no hay nada, pausa o reanuda. */
    escape() {
      const ui = window.UIManager;
      if (GameState.paused) {
        if (this.current !== 'home') this.view('home'); else this.close();
      } else if (ui._cinematic) ui.skipCinematic();
      else if (ui._dialogue) ui.closeDialogue();
      else if (window.Notebook.isOpen()) window.Notebook.toggle(false);
      else if (window.DibDatabase.isOpen()) window.DibDatabase.toggle(false);
      else if (window.Guide.mapOpen) window.Guide.toggleMap(false);
      else if (isShown('expediente')) ui.toggleExpediente(false);
      else if (window.MapManager.fastTravelOpen) window.MapManager.closeFastTravel();
      else this.open();
    },

    route(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      const t = e.target;
      const typing = !!t && (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable
        || (t.tagName === 'INPUT' && !/^(range|checkbox|button)$/.test(t.type)));
      const swallow = () => e.stopPropagation();

      if (key === 'escape') {
        e.preventDefault();
        swallow();
        if (!GameState.inMenu && !e.repeat) this.escape();
        return;
      }
      if (typing) { swallow(); return; } // WASD y atajos quedan bloqueados al escribir
      if (key === 'u' && !e.repeat) {
        window.AudioManager.unlock();
        window.AudioManager.toggleMute();
        swallow();
        return;
      }
      if (GameState.inMenu || GameState.paused) { swallow(); return; }
      const ui = window.UIManager;
      if (ui._cinematic || ui._dialogue) return;

      const toggles = {
        m: () => window.Guide.toggleMap(),
        c: () => window.Notebook.toggle(),
        j: () => window.DibDatabase.toggle()
      };
      const openKey = window.Guide.mapOpen ? 'm' : (window.Notebook.isOpen() ? 'c' : (window.DibDatabase.isOpen() ? 'j' : null));
      if (toggles[key]) {
        e.preventDefault();
        swallow();
        if (!e.repeat && (!openKey || openKey === key) && !isShown('expediente')) {
          if (window.MapManager.fastTravelOpen) window.MapManager.closeFastTravel();
          toggles[key]();
        }
        return;
      }
      if (openKey) swallow();
    }
  };

  window.PauseMenu = Pause;
})();
