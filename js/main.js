/**
 * RED STAR - Punto de entrada
 * Inicializa la base del juego y expone hooks para futuros módulos.
 */

(function () {
  'use strict';

  // ----------------------------------------------------------
  // Hooks / módulos futuros (vacíos y seguros)
  // ----------------------------------------------------------
  const UI = {
    init() {
      // Preparar interfaz (inventario, diálogo, notas, etc.)
    },
    update(_dt) {
      // Actualizar estado de UI por frame si es necesario
    },
    render(_ctx) {
      // Dibujar UI en canvas si se requiere
    },
    onObservationToggle(_isActive) {
      // Reaccionar al cambio de modo observación
    }
  };

  // Wrapper seguro: usa el módulo procedural si está disponible.
  const Audio = window.AudioManager || {
    init() {},
    unlock() {},
    setMood() {},
    playStep() {},
    playInteract() {},
    playClue() {},
    toggleMute() { return false; },
    setMuted() {},
    muted: false
  };

  // Wrapper seguro: usa MapManager si está disponible.
  const Map = window.MapManager || {
    init() {},
    load(_mapId) { return false; },
    getCurrent() { return GameState.map || null; }
  };

  // Wrapper seguro: usa el sistema de historia si está disponible.
  const Story = window.StoryManager || {
    init() {},
    advance(_event) { return false; },
    setCase(_caseId) { return false; }
  };

  // Wrapper seguro: usa el guardado automático si está disponible.
  const Save = window.SaveManager || {
    init() {},
    hasSave() { return false; },
    saveGame() { return false; },
    loadGame() { return false; },
    resetGame() { return false; }
  };

  function bindAudioHud() {
    const btn = document.getElementById('btn-audio');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof Audio.unlock === 'function') Audio.unlock();
      if (typeof Audio.toggleMute === 'function') Audio.toggleMute();
      // Evitar que el botón robe el foco de las teclas de movimiento
      btn.blur();
    });

    if (typeof Audio.syncHudButton === 'function') {
      Audio.syncHudButton();
    }
  }

  /**
   * Envuelve SaveManager.applyLocation (usado por ui.js y story.js) para
   * sanear posiciones corruptas o fuera de los nuevos límites de Bucaramanga
   * sin modificar js/save.js.
   */
  function hardenSaveLocation() {
    const sm = window.SaveManager;
    if (!sm || sm._redStarLocationHardened || typeof sm.applyLocation !== 'function') return;
    const original = sm.applyLocation.bind(sm);
    sm.applyLocation = function safeApplyLocation() {
      try {
        const result = original();
        if (window.Engine && typeof window.Engine.sanitizeState === 'function') {
          window.Engine.sanitizeState();
        }
        if (window.MapManager && typeof window.MapManager._snapCameraToPlayer === 'function') {
          window.MapManager._snapCameraToPlayer();
        }
        return result;
      } catch (err) {
        console.error('[Red Star] Ubicación guardada inválida; usando spawn de Sede DIB:', err);
        if (window.Engine && typeof window.Engine.sanitizeState === 'function') {
          window.Engine.sanitizeState();
        }
        if (window.MapManager && typeof window.MapManager.loadZone === 'function') {
          window.MapManager.loadZone('bucaramanga', 'fromDIB');
        }
        return false;
      }
    };
    sm._redStarLocationHardened = true;
  }

  function reportBootError(phase, err) {
    console.error('[Red Star] Error al iniciar (' + phase + '):', err);
    if (typeof window.UIManager !== 'undefined' && typeof window.UIManager.showRenderError === 'function') {
      let file = 'js/main.js (' + phase + ')';
      const match = err && err.stack ? String(err.stack).match(/([A-Za-z0-9_./\\-]+\.js):(\d+):(\d+)/) : null;
      if (match) file = match[1].replace(/\\/g, '/').replace(/^.*\/js\//, 'js/') + ':' + match[2];
      window.UIManager.showRenderError(file, err && err.message ? err.message : String(err));
    }
  }

  // ----------------------------------------------------------
  // Arranque
  // ----------------------------------------------------------
  function boot() {
    // Verificar dependencias base
    if (typeof window.CONFIG === 'undefined' || typeof window.GameState === 'undefined') {
      console.error('[Red Star] Configuración no disponible. Revisa la carga de js/config.js.');
      return;
    }

    if (typeof window.Engine === 'undefined' || typeof window.Engine.init !== 'function') {
      console.error('[Red Star] Engine no disponible. Revisa la carga de js/engine.js.');
      return;
    }

    // Inicializar módulos (hooks seguros)
    try {
      UI.init();
      if (typeof Audio.init === 'function') Audio.init();
      if (typeof Save.init === 'function') Save.init();
      hardenSaveLocation();
      if (typeof Story.init === 'function') Story.init();
      Map.init();

      window.Guide.init();
      window.Notebook.init();
      window.DibDatabase.init();
      window.PauseMenu.init();
    } catch (err) {
      reportBootError('módulos', err);
      return;
    }

    // audio.js titula el botón con "(M)"; M ahora abre el mapa y el silencio es U
    if (typeof Audio.syncHudButton === 'function') {
      const sync = Audio.syncHudButton.bind(Audio);
      Audio.syncHudButton = () => {
        sync();
        const btn = document.getElementById('btn-audio');
        if (btn) btn.title = btn.title.replace('(M)', '(U)');
      };
    }
    bindAudioHud();

    // Mood inicial (se activará al desbloquear audio por interacción)
    if (typeof Audio.setMood === 'function') {
      Audio.setMood('calm');
    }

    // Inicializar y arrancar engine
    try {
      Engine.init();
      if (typeof Engine.sanitizeState === 'function') Engine.sanitizeState();
      Engine.start();

      // Asegurar primera zona ("bucaramanga") y registrar en el mapa global
      if (typeof Map.init === 'function') Map.init();
      if (!GameState.currentZoneId && typeof Map.loadZone === 'function') {
        Map.loadZone('bucaramanga', 'default');
      }
      if (typeof Engine.sanitizeState === 'function') Engine.sanitizeState();
    } catch (err) {
      reportBootError('engine', err);
      if (typeof Engine.sanitizeState === 'function') {
        try { Engine.sanitizeState(); } catch (_e) { /* ignorar */ }
      }
      if (typeof Engine.start === 'function') Engine.start();
      return;
    }

    // Hook opcional: sincronizar UI cuando cambia el modo observación
    // (el engine maneja el toggle; aquí dejamos un punto de extensión limpio)
    window.addEventListener('keydown', (e) => {
      if (!e.repeat && CONFIG.KEYS.OBSERVATION.includes(e.key.toLowerCase())) {
        UI.onObservationToggle(GameState.modoObservacion);
        // Ajuste de mood según modo (sutil)
        if (typeof Audio.setMood === 'function') {
          Audio.setMood(GameState.modoObservacion ? 'tension' : 'calm');
        }
      }
    });

    console.info('[Red Star] Base lista. WASD/Flechas: mover | Q: observación | E: interactuar | F/B: auto | Tab: expediente | M: mapa | C: cuaderno | J: base DIB | U: audio | Esc: pausa.');
  }

  // API global para futuros módulos / depuración
  window.RedStar = {
    CONFIG,
    COLORS,
    GameState,
    Engine,
    UI,
    Audio,
    audio: Audio, // alias explícito solicitado
    Map,
    map: Map, // alias explícito del módulo de mapa
    Story, // compatibilidad
    story: Story, // módulo de historia / caso 1
    Save,
    save: Save, // guardado automático en localStorage
    boot
  };

  // Iniciar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
