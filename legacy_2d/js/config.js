/**
 * RED STAR - Configuración global
 * Constantes, paleta y estado compartido del juego.
 * Este archivo no depende de ningún otro módulo.
 */

(function () {
  'use strict';

  // ----------------------------------------------------------
  // Constantes de juego
  // ----------------------------------------------------------
  const CONFIG = {
    TILE_SIZE: 48,
    PLAYER_SPEED: 220, // píxeles por segundo
    PLAYER_RADIUS: 16,
    // Escala visual coherente: personajes ~43% mas pequeños, siempre menores que un auto.
    CHARACTER_BASE_HEIGHT: 38,
    PLAYER_SPRITE_SCALE: 1.02,
    PEDESTRIAN_COLLISION_RADIUS: 9,
    VEHICLE_SCALE: 1.3,
    CAMERA_LERP: 0.1, // suavizado de cámara (0-1)
    CAMERA_ZOOM_DEFAULT: 1,
    CAMERA_ZOOM_MIN: 0.6,
    CAMERA_ZOOM_MAX: 1.5,
    CAMERA_ZOOM_STEP: 0.1,
    WORLD_WIDTH: 14000,
    WORLD_HEIGHT: 10800,

    // Linterna / iluminación
    FLASHLIGHT_RANGE: 440,
    FLASHLIGHT_ANGLE: Math.PI / 5.2, // media apertura del cono (~35°)
    NIGHT_CYCLE_SECONDS: 3600, // día completo de juego: 60 minutos reales

    // Teclas de control (usamos event.key en minúsculas)
    KEYS: {
      UP: ['w', 'arrowup'],
      DOWN: ['s', 'arrowdown'],
      LEFT: ['a', 'arrowleft'],
      RIGHT: ['d', 'arrowright'],
      OBSERVATION: ['q'],
      MAP: ['n'],
      INTERACT: ['e', 'enter'],
      VEHICLE: ['f'],
      BUY: ['b'],
      FLASHLIGHT: ['l'],
      ZOOM_IN: ['+', '=', 'add'],
      ZOOM_OUT: ['-', '_', 'subtract']
    }
  };

  // ----------------------------------------------------------
  // Paleta de colores (coherente con el HUD/CSS)
  // ----------------------------------------------------------
  const COLORS = {
    // Mundo
    background: '#0a1220',
    floorA: '#0d1626',
    floorB: '#101b2d',
    grid: 'rgba(111, 231, 255, 0.04)',
    wall: '#1c2a3d',
    wallStroke: '#2f4663',
    wallTop: '#24344d',

    // Zonas interactivas
    zoneFill: 'rgba(111, 231, 255, 0.08)',
    zoneStroke: 'rgba(111, 231, 255, 0.55)',
    zoneGlow: 'rgba(111, 231, 255, 0.35)',
    zoneLabel: '#a9f2ff',

    // Jugador (Andrés)
    playerBody: '#dbe8f7',
    playerOutline: '#6fe7ff',
    playerDirection: '#6fe7ff',
    playerShadow: 'rgba(0, 0, 0, 0.35)',

    // Modo observación
    observationOverlay: 'rgba(4, 8, 16, 0.62)',
    observationVignette: 'rgba(211, 90, 90, 0.08)',

    // Acento Red Star
    redStar: '#d35a5a',
    redStarGlow: '#ff6b6b',

    // Texto en canvas
    text: '#d7e3f2',
    textMuted: '#7f93ad'
  };

  // ----------------------------------------------------------
  // Estado global del juego
  // ----------------------------------------------------------
  const GameState = {
    // Jugador: posición en el mundo (centro), tamaño y orientación
    player: {
      x: 1440,
      y: 770,
      radius: CONFIG.PLAYER_RADIUS,
      speed: CONFIG.PLAYER_SPEED,
      // Dirección de mirada normalizada (por defecto mirando a la derecha)
      dirX: 1,
      dirY: 0,
      moving: false
    },

    // Cámara (esquina superior izquierda de la vista en coordenadas del mundo)
    camera: {
      x: 0,
      y: 0
    },
    cameraZoom: CONFIG.CAMERA_ZOOM_DEFAULT,

    // Linterna / iluminación
    linternaActiva: false,
    linternaAuto: null, // último estado automático (noche/interior)
    linternaOverride: null, // null = automática, true/false = manual con L
    aimAngle: 0, // ángulo de mirada en radianes (cursor o dirección de movimiento)
    nightFactor: 1, // 0 = día, 1 = noche plena
    mouse: { x: 0, y: 0, active: false, lastMove: 0 },

    // Modo observación (resalta pistas/zonas)
    modoObservacion: false,

    // Zonas interactivas del mapa (se rellenan desde el engine/mapa)
    zonasInteractivas: [],

    // Pistas recolectadas / registradas (para futuros módulos)
    pistas: [],

    // Caso actual (lo define js/story.js)
    casoActual: null,

    // Flags de progreso persistentes (guardados en localStorage)
    flags: {
      introVista: false,
      estrellaRoja: false,
      caso1Arresto: false,
      casosResueltosIds: [],
      contradicciones: {}
    },

    // Estad?sticas de partida
    stats: {
      casosResueltos: 0,
      pistasHalladas: 0,
      sospechososInterrogados: 0,
      tiempoJugado: 0 // segundos acumulados fuera del menú
    },

    // Cuaderno, historial de entrevistas, pausa y destino marcado
    notas: [],
    entrevistas: [],
    paused: false,
    waypoint: null,

    // Control de menú principal
    inMenu: true,

    // Mapa / zona activa
    currentZoneId: null,
    mapData: null,
    interiorActual: null, // id del interior cuando no es null

    // Dinero y vehículo (Bucaramanga)
    dinero: 45000000,
    vehiculoComprado: false,
    enVehiculo: false,
    vehiculoPos: { x: 1920, y: 2920, angle: 0 },

    // Entrada de teclado
    keys: {},

    // Dimensiones del mundo (pueden ser actualizadas por el mapa)
    world: {
      width: CONFIG.WORLD_WIDTH,
      height: CONFIG.WORLD_HEIGHT
    },

    // Bloques sólidos para colisión AABB
    blocks: [],

    // Metadatos de tiempo/ejecución
    time: {
      lastTimestamp: 0,
      delta: 0,
      fps: 0,
      startDate: '2026-12-31T22:14:00',
      gameDate: '2026-12-31T22:14:00'
    },

    // Referencia al canvas/contexto (la asigna el engine)
    canvas: null,
    ctx: null,

    // Flag de ejecución
    running: false
  };

  // Exponer en window para acceso global entre módulos
  window.CONFIG = CONFIG;
  window.COLORS = COLORS;
  window.GameState = GameState;
})();
