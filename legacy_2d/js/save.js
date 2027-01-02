/**
 * RED STAR - Guardado automático en localStorage
 * Clave: redstar_save_v1. Sin librerías ni assets externos.
 */

(function () {
  'use strict';

  const SAVE_KEY = 'redstar_save_v1';
  const SAVE_VERSION = 1;

  function safeStorage() {
    try {
      return window.localStorage || null;
    } catch (_err) {
      return null;
    }
  }

  function clone(value, fallback) {
    try {
      return value == null ? fallback : JSON.parse(JSON.stringify(value));
    } catch (_err) {
      return fallback;
    }
  }

  function defaultFlags() {
    return {
      introVista: false,
      estrellaRoja: false,
      caso1Arresto: false,
      casosResueltosIds: [],
      contradicciones: {},
      zonasVistas: []
    };
  }

  function defaultStats() {
    return {
      casosResueltos: 0,
      pistasHalladas: 0,
      sospechososInterrogados: 0,
      tiempoJugado: 0
    };
  }

  const SaveManager = {
    SAVE_KEY,
    initialized: false,
    lastSaveReason: null,
    lastSavedAt: 0,
    _pendingLocation: null,

    init() {
      if (this.initialized) return;
      this.initialized = true;
      this.loadGame();
    },

    hasSave() {
      const storage = safeStorage();
      if (!storage) return false;
      try {
        return !!storage.getItem(SAVE_KEY);
      } catch (_err) {
        return false;
      }
    },

    getSavedData() {
      const storage = safeStorage();
      if (!storage) return null;
      try {
        const raw = storage.getItem(SAVE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION) return null;
        return data;
      } catch (_err) {
        return null;
      }
    },

    /**
     * Persiste dinero, vehículo, pistas, estadísticas, caso y flags.
     */
    saveGame(reason) {
      if (typeof GameState === 'undefined') return false;
      const storage = safeStorage();
      if (!storage) return false;

      const data = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        reason: reason || 'auto',
        dinero: GameState.dinero,
        vehiculoComprado: !!GameState.vehiculoComprado,
        vehiculoPos: clone(GameState.vehiculoPos, { x: 900, y: 540, angle: 0 }),
        pistas: clone(GameState.pistas, []),
        stats: clone(GameState.stats, defaultStats()),
        casoActual: GameState.casoActual,
        flags: clone(GameState.flags, defaultFlags()),
        notas: clone(GameState.notas, []),
        entrevistas: clone(GameState.entrevistas, []),
        // Ubicación para reanudar la partida sin perder el progreso
        currentZoneId: GameState.currentZoneId,
        interiorActual: GameState.interiorActual,
        player: {
          x: GameState.player.x,
          y: GameState.player.y,
          dirX: GameState.player.dirX,
          dirY: GameState.player.dirY
        }
      };

      try {
        storage.setItem(SAVE_KEY, JSON.stringify(data));
        this.lastSaveReason = data.reason;
        this.lastSavedAt = data.savedAt;
        return true;
      } catch (_err) {
        console.warn('[Red Star Save] No se pudo guardar en localStorage.');
        return false;
      }
    },

    /**
     * Carga el estado jugable desde localStorage (sin tocar el mapa aún).
     */
    loadGame() {
      const data = this.getSavedData();
      if (!data) return false;

      if (typeof data.dinero === 'number' && isFinite(data.dinero)) {
        GameState.dinero = data.dinero;
      }
      GameState.vehiculoComprado = !!data.vehiculoComprado;
      GameState.enVehiculo = false;
      if (data.vehiculoPos && typeof data.vehiculoPos.x === 'number') {
        GameState.vehiculoPos = {
          x: data.vehiculoPos.x,
          y: typeof data.vehiculoPos.y === 'number' ? data.vehiculoPos.y : 360,
          angle: typeof data.vehiculoPos.angle === 'number' ? data.vehiculoPos.angle : 0
        };
      }

      GameState.pistas = Array.isArray(data.pistas) ? clone(data.pistas, []) : [];
      GameState.stats = Object.assign(defaultStats(), data.stats || {});
      GameState.flags = Object.assign(defaultFlags(), data.flags || {});
      if (!Array.isArray(GameState.flags.casosResueltosIds)) GameState.flags.casosResueltosIds = [];
      if (!GameState.flags.contradicciones || typeof GameState.flags.contradicciones !== 'object') {
        GameState.flags.contradicciones = {};
      }
      GameState.casoActual = data.casoActual != null ? data.casoActual : null;
      if (!Array.isArray(GameState.flags.zonasVistas)) GameState.flags.zonasVistas = [];
      GameState.notas = Array.isArray(data.notas) ? data.notas.filter((n) => n && n.id)
        .map((n) => ({ id: String(n.id), titulo: String(n.titulo || ''), texto: String(n.texto || ''), fecha: n.fecha || 0 })) : [];
      GameState.entrevistas = Array.isArray(data.entrevistas) ? data.entrevistas.filter((e) => e && e.id) : [];

      this._pendingLocation = {
        currentZoneId: data.currentZoneId || 'bucaramanga',
        interiorActual: data.interiorActual || null,
        player: data.player || null
      };
      this.lastSaveReason = data.reason || null;
      this.lastSavedAt = data.savedAt || 0;

      if (window.RedStar && window.RedStar.ui && typeof window.RedStar.ui.syncHud === 'function') {
        window.RedStar.ui.syncHud();
      }
      return true;
    },

    /**
     * Restaura la zona y posición guardadas una vez inicializado MapManager.
     */
    applyLocation() {
      const loc = this._pendingLocation;
      this._pendingLocation = null;
      if (!loc || !window.MapManager || typeof window.MapManager.loadZone !== 'function') return false;

      const zoneId = window.MapManager.getZone(loc.currentZoneId) ? loc.currentZoneId : 'bucaramanga';
      window.MapManager.loadZone(zoneId, loc.interiorActual ? 'fromCity' : 'default');

      if (loc.player && typeof loc.player.x === 'number' && typeof loc.player.y === 'number') {
        GameState.player.x = loc.player.x;
        GameState.player.y = loc.player.y;
        if (typeof loc.player.dirX === 'number') GameState.player.dirX = loc.player.dirX;
        if (typeof loc.player.dirY === 'number') GameState.player.dirY = loc.player.dirY;
        if (typeof window.MapManager._snapCameraToPlayer === 'function') {
          window.MapManager._snapCameraToPlayer();
        }
      }
      return true;
    },

    /**
     * Borra el guardado y reinicia el estado de la partida.
     */
    resetGame() {
      const storage = safeStorage();
      if (storage) {
        try { storage.removeItem(SAVE_KEY); } catch (_err) { /* ignorar */ }
      }
      this._pendingLocation = null;
      this.lastSaveReason = null;
      this.lastSavedAt = 0;

      GameState.dinero = 1500;
      GameState.vehiculoComprado = false;
      GameState.enVehiculo = false;
      GameState.vehiculoPos = { x: 900, y: 540, angle: 0 };
      GameState.pistas = [];
      GameState.stats = defaultStats();
      GameState.flags = defaultFlags();
      GameState.casoActual = null;
      GameState.notas = [];
      GameState.entrevistas = [];
      GameState.modoObservacion = false;
      GameState.keys = {};

      if (window.location && typeof window.location.reload === 'function') {
        window.location.reload();
      }
      return true;
    }
  };

  window.SaveManager = SaveManager;
  if (window.RedStar && typeof window.RedStar === 'object') {
    window.RedStar.save = SaveManager;
  }
})();
