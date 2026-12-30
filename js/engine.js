/**
 * RED STAR - Engine base
 * Bucle principal, entrada, actualización, colisiones, cámara y render.
 * Depende de: CONFIG, COLORS, GameState (config.js)
 */

(function () {
  'use strict';

  const Engine = {
    rafId: null,
    transitionAlpha: 0,
    transitionPhase: null, // 'out' | 'in'
    pendingTransition: null,
    contextHint: '',
    _lightCanvas: null,
    _lightCtx: null,

    // --------------------------------------------------------
    // Inicialización
    // --------------------------------------------------------
    init() {
      const canvas = document.getElementById('game-canvas');
      if (!canvas) {
        console.error('[Red Star] No se encontró el canvas #game-canvas.');
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        console.error('[Red Star] No se pudo obtener el contexto 2D.');
        return;
      }

      GameState.canvas = canvas;
      GameState.ctx = ctx;

      this.resizeCanvas();
      window.addEventListener('resize', () => this.resizeCanvas());
      const container = canvas.parentElement;
      if (container && typeof window.ResizeObserver === 'function') {
        this._resizeObserver = new window.ResizeObserver(() => this.resizeCanvas());
        this._resizeObserver.observe(container);
      }

      this.bindInput();
      this.loadInitialMap();
      this.centerCameraOnPlayer();
      this.updateFlashlight();

      // Exponer referencia por conveniencia
      GameState.initialized = true;
      console.info('[Red Star] Engine inicializado.');
    },

    // --------------------------------------------------------
    // Canvas / viewport
    // --------------------------------------------------------
    resizeCanvas() {
      const { canvas, ctx } = GameState;
      if (!canvas || !ctx) return;

      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const container = canvas.parentElement;
      let width = 0;
      let height = 0;
      if (container && typeof container.getBoundingClientRect === 'function') {
        const rect = container.getBoundingClientRect();
        width = Math.floor(rect.width);
        height = Math.floor(rect.height);
      }
      width = width || container && container.clientWidth || window.innerWidth;
      height = height || container && container.clientHeight || window.innerHeight;
      width = Math.max(1, width);
      height = Math.max(1, height);

      const pixelW = Math.round(width * dpr);
      const pixelH = Math.round(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      // El canvas ocupa el 100% del contenedor (CSS), sin depender del zoom del navegador
      canvas.style.width = '100%';
      canvas.style.height = '100%';

      // Dibujamos en coordenadas CSS (píxeles lógicos) con nitidez Retina/DPR
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      GameState.viewport = {
        width,
        height,
        dpr,
        zoom: GameState.cameraZoom || 1
      };
    },

    getViewport() {
      if (GameState.viewport) return GameState.viewport;
      return {
        width: window.innerWidth,
        height: window.innerHeight,
        dpr: Math.max(1, window.devicePixelRatio || 1),
        zoom: GameState.cameraZoom || 1
      };
    },

    // --------------------------------------------------------
    // Zoom de cámara
    // --------------------------------------------------------
    /** Escala automática según la ventana (evita depender del zoom del navegador). */
    getViewScale() {
      const view = this.getViewport();
      return Math.max(0.8, Math.min(1.25, Math.min(view.width / 1360, view.height / 760)));
    },

    getZoom() {
      return (GameState.cameraZoom || CONFIG.CAMERA_ZOOM_DEFAULT) * this.getViewScale();
    },

    setZoom(value) {
      const min = CONFIG.CAMERA_ZOOM_MIN;
      const max = CONFIG.CAMERA_ZOOM_MAX;
      const next = Math.max(min, Math.min(max, Math.round(value * 100) / 100 || 1));
      GameState.cameraZoom = next;
      if (GameState.viewport) GameState.viewport.zoom = next;
      // Reencuadrar de inmediato para no perder a Andrés al hacer zoom
      this.centerCameraOnPlayer();
      return next;
    },

    adjustZoom(delta) {
      return this.setZoom((GameState.cameraZoom || 1) + delta);
    },

    getVisibleWorldSize() {
      const view = this.getViewport();
      const zoom = this.getZoom();
      return { width: view.width / zoom, height: view.height / zoom };
    },

    worldToScreen(wx, wy) {
      const zoom = this.getZoom();
      return {
        x: (wx - GameState.camera.x) * zoom,
        y: (wy - GameState.camera.y) * zoom
      };
    },

    screenToWorld(sx, sy) {
      const zoom = this.getZoom();
      return {
        x: GameState.camera.x + sx / zoom,
        y: GameState.camera.y + sy / zoom
      };
    },

    // --------------------------------------------------------
    // Entrada
    // --------------------------------------------------------
    bindInput() {
      window.addEventListener('keydown', (e) => this.onKeyDown(e));
      window.addEventListener('keyup', (e) => this.onKeyUp(e));
      window.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });

      const canvas = GameState.canvas;
      if (canvas) {
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        canvas.addEventListener('mousedown', (e) => this.onMouseMove(e));
      }

      // Evitar que la página se mueva con flechas/espacio si se agregan después
      window.addEventListener('blur', () => {
        GameState.keys = {};
      });
    },

    onMouseMove(e) {
      if (GameState.paused) return;
      const canvas = GameState.canvas;
      if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return;
      const rect = canvas.getBoundingClientRect();
      GameState.mouse = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
        lastMove: performance.now()
      };
    },

    onWheel(e) {
      if (GameState.inMenu || GameState.paused || (window.RedStar && window.RedStar.ui
          && typeof window.RedStar.ui.isOverlayActive === 'function'
          && window.RedStar.ui.isOverlayActive())) {
        return;
      }
      if (!e.deltaY) return;
      e.preventDefault();
      const step = CONFIG.CAMERA_ZOOM_STEP;
      this.adjustZoom(e.deltaY < 0 ? step : -step);
    },

    onKeyDown(e) {
      if (GameState.inMenu || GameState.paused || e.ctrlKey || e.metaKey || e.altKey) return;
      // Los overlays de historia (cinemática, diálogo, expediente) gestionan sus propias teclas
      if (window.RedStar && window.RedStar.ui && typeof window.RedStar.ui.isOverlayActive === 'function'
          && window.RedStar.ui.isOverlayActive()) {
        return;
      }
      const key = e.key.toLowerCase();
      GameState.keys[key] = true;

      // Alternar modo observación con Q (una sola vez por pulsación)
      if (CONFIG.KEYS.OBSERVATION.includes(key) && !e.repeat) {
        GameState.modoObservacion = !GameState.modoObservacion;
        this.updateHudMode();
        if (window.AudioManager && typeof window.AudioManager.playInteract === 'function') {
          window.AudioManager.playInteract();
        }
      }

      // Mapa rápido / viaje entre zonas (N). Escape y M los gestiona js/pause.js
      if (CONFIG.KEYS.MAP && CONFIG.KEYS.MAP.includes(key) && !e.repeat) {
        if (window.MapManager && typeof window.MapManager.toggleFastTravel === 'function') {
          window.MapManager.toggleFastTravel();
        }
      }

      // Interacción cercana (E): entrar/salir de interiores, NPCs y objetos
      if (CONFIG.KEYS.INTERACT.includes(key) && !e.repeat) {
        this.handleInteract();
      }

      // Subir/bajar del vehículo (F)
      if (CONFIG.KEYS.VEHICLE && CONFIG.KEYS.VEHICLE.includes(key) && !e.repeat) {
        this.handleVehicleToggle();
      }

      // Comprar auto básico (B)
      if (CONFIG.KEYS.BUY && CONFIG.KEYS.BUY.includes(key) && !e.repeat) {
        this.handleBuyVehicle();
      }

      // Linterna (L): alterna sobre el estado automático (noche / interiores)
      if (CONFIG.KEYS.FLASHLIGHT && CONFIG.KEYS.FLASHLIGHT.includes(key) && !e.repeat) {
        GameState.linternaAuto = this.isNight() || !!GameState.interiorActual;
        GameState.linternaOverride = !this.isFlashlightActive();
        this.updateFlashlight();
        if (window.AudioManager && typeof window.AudioManager.playInteract === 'function') {
          window.AudioManager.playInteract();
        }
      }

      // Zoom de cámara con +/- (o rueda del mouse)
      if (CONFIG.KEYS.ZOOM_IN.includes(key) && !e.repeat) {
        this.adjustZoom(CONFIG.CAMERA_ZOOM_STEP);
      } else if (CONFIG.KEYS.ZOOM_OUT.includes(key) && !e.repeat) {
        this.adjustZoom(-CONFIG.CAMERA_ZOOM_STEP);
      }

      // Prevenir scroll con flechas
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
    },

    onKeyUp(e) {
      const key = e.key.toLowerCase();
      GameState.keys[key] = false;
    },

    isAnyKeyDown(keyList) {
      return keyList.some((k) => GameState.keys[k]);
    },

    updateHudMode() {
      const el = document.getElementById('hud-mode');
      if (!el) return;

      if (GameState.modoObservacion) {
        el.textContent = 'Modo: Observación';
        el.classList.add('observation-active');
      } else {
        el.textContent = 'Modo: Exploración';
        el.classList.remove('observation-active');
      }
    },

    // --------------------------------------------------------
    // Mapa (delegado a MapManager si existe)
    // --------------------------------------------------------
    loadInitialMap() {
      if (window.MapManager && typeof window.MapManager.init === 'function') {
        window.MapManager.init();
        // Si por alguna razón no cargó zona, usar fallback
        if (!GameState.currentZoneId) {
          window.MapManager.loadZone('bucaramanga', 'default');
        }
        return;
      }
      this.createTestMap();
    },

    // --------------------------------------------------------
    // Mapa de prueba (fallback)
    // --------------------------------------------------------
    createTestMap() {
      const { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT } = CONFIG;

      GameState.world.width = WORLD_WIDTH;
      GameState.world.height = WORLD_HEIGHT;

      // Bloques sólidos de prueba (AABB)
      GameState.blocks = [
        // Bordes del mundo
        { x: 0, y: 0, w: WORLD_WIDTH, h: 32, type: 'wall' },
        { x: 0, y: WORLD_HEIGHT - 32, w: WORLD_WIDTH, h: 32, type: 'wall' },
        { x: 0, y: 0, w: 32, h: WORLD_HEIGHT, type: 'wall' },
        { x: WORLD_WIDTH - 32, y: 0, w: 32, h: WORLD_HEIGHT, type: 'wall' },

        // Estructuras internas (habitaciones / obstáculos)
        { x: 320, y: 220, w: 32, h: 360, type: 'wall' },
        { x: 320, y: 220, w: 420, h: 32, type: 'wall' },
        { x: 708, y: 220, w: 32, h: 140, type: 'wall' },
        { x: 708, y: 420, w: 32, h: 160, type: 'wall' },

        { x: 980, y: 160, w: 32, h: 520, type: 'wall' },
        { x: 980, y: 160, w: 520, h: 32, type: 'wall' },
        { x: 1468, y: 160, w: 32, h: 520, type: 'wall' },
        { x: 980, y: 648, w: 260, h: 32, type: 'wall' },
        { x: 1320, y: 648, w: 180, h: 32, type: 'wall' },

        // Obstáculos sueltos
        { x: 520, y: 860, w: 220, h: 40, type: 'wall' },
        { x: 520, y: 900, w: 40, h: 180, type: 'wall' },
        { x: 700, y: 1040, w: 260, h: 40, type: 'wall' },

        { x: 1500, y: 900, w: 260, h: 44, type: 'wall' },
        { x: 1700, y: 944, w: 60, h: 220, type: 'wall' },

        // Mesa / mueble central
        { x: 1120, y: 360, w: 220, h: 120, type: 'furniture' }
      ];

      // Zonas interactivas (3) - para observación / futura interacción
      GameState.zonasInteractivas = [
        {
          id: 'zona_huella',
          name: 'Huellas en el suelo',
          x: 420,
          y: 320,
          w: 180,
          h: 140,
          color: COLORS.zoneStroke,
          discovered: false
        },
        {
          id: 'zona_escritorio',
          name: 'Escritorio revuelto',
          x: 1180,
          y: 430,
          w: 260,
          h: 170,
          color: COLORS.redStar,
          discovered: false
        },
        {
          id: 'zona_ventana',
          name: 'Ventana forzada',
          x: 1600,
          y: 260,
          w: 220,
          h: 150,
          color: COLORS.zoneStroke,
          discovered: false
        }
      ];

      // Posición inicial del jugador (Andrés)
      GameState.player.x = 180;
      GameState.player.y = 360;
      GameState.player.dirX = 1;
      GameState.player.dirY = 0;

      // Guardar tile size por si se usa en debug/render
      GameState.map = {
        tileSize: TILE_SIZE,
        name: 'Mapa de prueba'
      };
    },

    centerCameraOnPlayer() {
      const { player, camera, world } = GameState;
      const view = this.getViewport();
      camera.x = player.x - view.width / 2;
      camera.y = player.y - view.height / 2;
      this.clampCamera();
    },

    // --------------------------------------------------------
    // Bucle principal
    // --------------------------------------------------------
    start() {
      if (GameState.running) return;
      GameState.running = true;
      GameState.time.lastTimestamp = 0;
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    },

    stop() {
      GameState.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    loop(timestamp) {
      if (!GameState.running) return;

      if (!GameState.time.lastTimestamp) {
        GameState.time.lastTimestamp = timestamp;
      }

      const deltaMs = timestamp - GameState.time.lastTimestamp;
      // Limitar delta para evitar saltos grandes al cambiar de pestaña
      const delta = Math.min(deltaMs / 1000, 0.05);
      GameState.time.lastTimestamp = timestamp;
      GameState.time.delta = delta;
      GameState.time.fps = delta > 0 ? Math.round(1 / delta) : 0;

      if (GameState.paused) {
        // En pausa nada avanza: se desplazan también los avisos temporizados
        if (this.contextHintUntil) this.contextHintUntil += deltaMs;
      } else {
        // El reloj (y el ciclo día/noche) solo corre jugando
        const overlay = window.UIManager && window.UIManager.isOverlayActive();
        if (GameState.stats && !GameState.inMenu && !overlay) GameState.stats.tiempoJugado += delta;
        this.update(delta);
      }
      this.render();

      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    },

    // --------------------------------------------------------
    // Actualización
    // --------------------------------------------------------
    update(dt) {
      this.updateTransition(dt);
      const fastTravelOpen = !!(window.MapManager && window.MapManager.fastTravelOpen);
      const overlay = !!(window.UIManager && window.UIManager.isOverlayActive());
      const blocked = GameState.inMenu || fastTravelOpen || overlay || !!this.transitionPhase;
      if (!blocked) {
        this.updatePlayer(dt);
        this.updateNPCs(dt);
        window.Traffic.update(dt);
      } else {
        GameState.player.moving = false;
        if (GameState.inMenu) GameState.keys = {};
      }
      this.updateDoorways();
      this.updateZoneProximity();
      this.updatePortals();
      this.updateCamera(dt);
      this.updateFlashlight();
      this.updateContextHint();
      this.syncHud();
    },

    updatePlayer(dt) {
      const { player } = GameState;
      let moveX = 0;
      let moveY = 0;

      if (this.isAnyKeyDown(CONFIG.KEYS.UP)) moveY -= 1;
      if (this.isAnyKeyDown(CONFIG.KEYS.DOWN)) moveY += 1;
      if (this.isAnyKeyDown(CONFIG.KEYS.LEFT)) moveX -= 1;
      if (this.isAnyKeyDown(CONFIG.KEYS.RIGHT)) moveX += 1;

      player.moving = moveX !== 0 || moveY !== 0;

      // Fase de caminata para oscilación de brazos en drawAvatar
      if (player.moving && !GameState.enVehiculo) {
        player.walkPhase = (player.walkPhase || 0) + dt * 10;
      } else {
        player.walkPhase = (player.walkPhase || 0) * 0.85;
      }

      if (player.moving) {
        const len = Math.hypot(moveX, moveY) || 1;
        const nx = moveX / len;
        const ny = moveY / len;
        player.dirX = nx;
        player.dirY = ny;

        if (GameState.enVehiculo) {
          // Conducción: más rápida, con colisiones y orientación del auto
          const carSpeed = 380 * dt;
          const vp = GameState.vehiculoPos;
          const oldX = vp.x;
          const oldY = vp.y;
          this.movePointWithCollisions(vp, nx * carSpeed, ny * carSpeed, 22);
          if (Math.hypot(vp.x - oldX, vp.y - oldY) > 0.01) {
            vp.angle = Math.atan2(vp.y - oldY, vp.x - oldX);
          }
          player.x = vp.x;
          player.y = vp.y;
          GameState.carWheelPhase = (GameState.carWheelPhase || 0) + dt * 16;
          if (window.AudioManager && typeof window.AudioManager.playStep === 'function') {
            window.AudioManager.playStep();
          }
        } else {
          const speed = player.speed * dt;
          this.movePlayerWithCollisions(nx * speed, ny * speed);
          if (window.AudioManager && typeof window.AudioManager.playStep === 'function') {
            window.AudioManager.playStep();
          }
        }
      }
    },

    // Movimiento genérico de un punto con colisiones AABB (jugador/vehículo)
    movePointWithCollisions(point, dx, dy, radius) {
      const { world, blocks } = GameState;
      const box = () => ({ x: point.x - radius, y: point.y - radius, w: radius * 2, h: radius * 2 });

      point.x += dx;
      let b = box();
      for (let i = 0; i < blocks.length; i++) {
        const blk = blocks[i];
        if (!this.aabbIntersects(b, blk)) continue;
        point.x = dx > 0 ? blk.x - radius : blk.x + blk.w + radius;
        b = box();
      }
      point.y += dy;
      b = box();
      for (let i = 0; i < blocks.length; i++) {
        const blk = blocks[i];
        if (!this.aabbIntersects(b, blk)) continue;
        point.y = dy > 0 ? blk.y - radius : blk.y + blk.h + radius;
        b = box();
      }
      point.x = Math.max(radius, Math.min(world.width - radius, point.x));
      point.y = Math.max(radius, Math.min(world.height - radius, point.y));
    },

    // --------------------------------------------------------
    // Movimiento + colisiones AABB
    // --------------------------------------------------------
    movePlayerWithCollisions(dx, dy) {
      const { player, world } = GameState;

      // Mover en X y resolver colisiones
      player.x += dx;
      this.resolvePlayerCollisions('x', dx);

      // Mover en Y y resolver colisiones
      player.y += dy;
      this.resolvePlayerCollisions('y', dy);

      // Limitar al mundo
      const r = player.radius;
      player.x = Math.max(r, Math.min(world.width - r, player.x));
      player.y = Math.max(r, Math.min(world.height - r, player.y));
    },

    getPlayerAABB() {
      const { player } = GameState;
      const r = player.radius;
      return {
        x: player.x - r,
        y: player.y - r,
        w: r * 2,
        h: r * 2
      };
    },

    resolvePlayerCollisions(axis, delta) {
      if (delta === 0) return;
      const { blocks } = GameState;
      const p = this.getPlayerAABB();

      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!this.aabbIntersects(p, b)) continue;

        if (axis === 'x') {
          if (delta > 0) {
            // Movía a la derecha: pegar al borde izquierdo del bloque
            GameState.player.x = b.x - p.w / 2;
          } else {
            // Movía a la izquierda: pegar al borde derecho del bloque
            GameState.player.x = b.x + b.w + p.w / 2;
          }
        } else {
          if (delta > 0) {
            // Movía hacia abajo: pegar al borde superior del bloque
            GameState.player.y = b.y - p.h / 2;
          } else {
            // Movía hacia arriba: pegar al borde inferior del bloque
            GameState.player.y = b.y + b.h + p.h / 2;
          }
        }

        // Actualizar AABB del jugador para siguientes bloques en el mismo frame
        const updated = this.getPlayerAABB();
        p.x = updated.x;
        p.y = updated.y;
        p.w = updated.w;
        p.h = updated.h;
      }
    },

    aabbIntersects(a, b) {
      return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
      );
    },

    // --------------------------------------------------------
    // Cámara (lerp suave)
    // --------------------------------------------------------
    updateCamera(dt) {
      const { player, camera } = GameState;
      const visible = this.getVisibleWorldSize();

      // Sigue siempre a Andrés (o al auto, cuyas coordenadas copia player)
      const targetX = player.x - visible.width / 2;
      const targetY = player.y - visible.height / 2;

      // Lerp suave e independiente de FPS
      const step = Math.min(0.25, Math.max(0.016, dt || 0.016) * 60);
      const lerp = 1 - Math.pow(1 - CONFIG.CAMERA_LERP, step);
      camera.x += (targetX - camera.x) * lerp;
      camera.y += (targetY - camera.y) * lerp;

      this.clampCamera();
    },

    clampCamera() {
      const { camera, world } = GameState;
      const visible = this.getVisibleWorldSize();

      if (visible.width >= world.width) {
        camera.x = (world.width - visible.width) / 2;
      } else {
        camera.x = Math.max(0, Math.min(world.width - visible.width, camera.x));
      }
      if (visible.height >= world.height) {
        camera.y = (world.height - visible.height) / 2;
      } else {
        camera.y = Math.max(0, Math.min(world.height - visible.height, camera.y));
      }
    },

    // --------------------------------------------------------
    // Iluminación: ciclo día/noche y linterna
    // --------------------------------------------------------
    isNight() {
      // La partida arranca de noche (22:14, caso 1)
      const t = (GameState.stats && GameState.stats.tiempoJugado) || 0;
      const cycle = CONFIG.NIGHT_CYCLE_SECONDS || 240;
      const factor = 0.5 + 0.5 * Math.cos((t / cycle) * Math.PI * 2);
      GameState.nightFactor = factor;
      return factor > 0.35;
    },

    isFlashlightActive() {
      const auto = this.isNight() || !!GameState.interiorActual;
      return GameState.linternaOverride === null ? auto : !!GameState.linternaOverride;
    },

    updateFlashlight() {
      const auto = this.isNight() || !!GameState.interiorActual;
      // Si cambia el contexto (noche o zona), retomar el comportamiento automático
      if (GameState.linternaAuto !== auto) {
        GameState.linternaAuto = auto;
        GameState.linternaOverride = null;
      }
      GameState.linternaActiva = GameState.linternaOverride === null ? auto : !!GameState.linternaOverride;

      const { player, mouse } = GameState;
      const screen = this.worldToScreen(player.x, player.y);
      const dirX = typeof player.dirX === 'number' ? player.dirX : 1;
      const dirY = typeof player.dirY === 'number' ? player.dirY : 0;
      let angle = Math.atan2(dirY, dirX);

      // Prioriza el cursor si se ha movido recientemente; si no, la dirección de movimiento
      if (mouse && mouse.active && (performance.now() - mouse.lastMove) < 6000) {
        const dx = mouse.x - screen.x;
        const dy = mouse.y - screen.y;
        if (Math.hypot(dx, dy) > 6) angle = Math.atan2(dy, dx);
      }
      GameState.aimAngle = angle;
    },

    getAimAngle() {
      return typeof GameState.aimAngle === 'number' ? GameState.aimAngle : 0;
    },

    // --------------------------------------------------------
    // Zonas interactivas (estado simple para feedback visual)
    // --------------------------------------------------------
    updateZoneProximity() {
      const { player, zonasInteractivas } = GameState;
      const pBox = this.getPlayerAABB();

      for (let i = 0; i < zonasInteractivas.length; i++) {
        const z = zonasInteractivas[i];
        // Consideramos "cerca/activa" si el jugador intersecta la zona
        z.active = this.aabbIntersects(pBox, z);
      }
    },

    updatePortals() {
      if (window.MapManager && typeof window.MapManager.checkPortals === 'function') {
        window.MapManager.checkPortals();
      }
    },

    // --------------------------------------------------------
    // Transición suave entre ciudad e interiores
    // --------------------------------------------------------
    startTransition(action, onComplete) {
      this.transitionPhase = 'out';
      this.transitionAlpha = 0;
      this.pendingTransition = action;
      this.pendingTransitionComplete = typeof onComplete === 'function' ? onComplete : null;
    },

    updateTransition(dt) {
      if (!this.transitionPhase) return;
      if (this.transitionPhase === 'out') {
        this.transitionAlpha = Math.min(1, this.transitionAlpha + dt * 7);
        if (this.transitionAlpha >= 1) {
          if (typeof this.pendingTransition === 'function') this.pendingTransition();
          this.pendingTransition = null;
          this.transitionPhase = 'in';
        }
      } else if (this.transitionPhase === 'in') {
        this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 4.5);
        if (this.transitionAlpha <= 0) {
          this.transitionPhase = null;
          const done = this.pendingTransitionComplete;
          this.pendingTransitionComplete = null;
          if (done) done();
        }
      }
    },

    // --------------------------------------------------------
    // NPCs / puertas / vehículo / interacción
    // --------------------------------------------------------
    updateNPCs(dt) {
      const npcs = GameState.npcs || [];
      const visible = this.getVisibleWorldSize();
      const margin = 160;
      const minX = GameState.camera.x - margin;
      const minY = GameState.camera.y - margin;
      const maxX = GameState.camera.x + visible.width + margin;
      const maxY = GameState.camera.y + visible.height + margin;

      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        // Culling fuera de la cámara (con margen para no saltar al entrar en pantalla)
        const culled = npc.x < minX || npc.x > maxX || npc.y < minY || npc.y > maxY;
        npc.culled = culled;
        if (culled) {
          npc.moving = false;
          npc.active = false;
          continue;
        }

        // Patrullaje simple sobre el eje asignado, con colisiones suaves
        if (npc.patrol > 0) {
          npc.patrolPhase = (npc.patrolPhase || 0) + dt * 0.8;
          const wave = Math.sin(npc.patrolPhase) * npc.patrol;
          const targetX = npc.patrolAxis === 'y' ? npc.originX : npc.originX + wave;
          const targetY = npc.patrolAxis === 'y' ? npc.originY + wave : npc.originY;
          const dx = targetX - npc.x;
          const dy = targetY - npc.y;
          const stepX = Math.max(-42 * dt, Math.min(42 * dt, dx));
          const stepY = Math.max(-42 * dt, Math.min(42 * dt, dy));
          this._movePedestrian(npc, stepX, stepY, 12, npcs, i);
          if (Math.abs(dx) > Math.abs(dy)) npc.angle = dx >= 0 ? 0 : Math.PI;
          else if (Math.abs(dy) > 0.2) npc.angle = dy >= 0 ? Math.PI / 2 : -Math.PI / 2;
          npc.moving = Math.hypot(dx, dy) > 0.3;
          npc.walkPhase = (npc.walkPhase || 0) + dt * 8;
        } else {
          npc.moving = false;
        }
        npc.active = Math.hypot(npc.x - GameState.player.x, npc.y - GameState.player.y) < 90;
      }
    },

    /** Comprobación ligera de obstáculos y separación suave entre peatones. */
    _pedestrianBlocked(x, y, radius, ignoreIndex, npcs) {
      const box = { x: x - radius, y: y - radius, w: radius * 2, h: radius * 2 };
      const blocks = GameState.blocks || [];
      for (let i = 0; i < blocks.length; i++) {
        if (this.aabbIntersects(box, blocks[i])) return true;
      }
      for (let i = 0; i < npcs.length; i++) {
        if (i === ignoreIndex || npcs[i].culled) continue;
        const other = npcs[i];
        if (Math.abs(other.x - x) > 24 || Math.abs(other.y - y) > 24) continue;
        if (Math.hypot(other.x - x, other.y - y) < 22) return true;
      }
      return false;
    },

    _movePedestrian(npc, stepX, stepY, radius, npcs, index) {
      // Los ejes se resuelven por separado para deslizarse suavemente junto a muros
      if (stepX !== 0) {
        const nx = npc.x + stepX;
        if (!this._pedestrianBlocked(nx, npc.y, radius, index, npcs)) npc.x = nx;
      }
      if (stepY !== 0) {
        const ny = npc.y + stepY;
        if (!this._pedestrianBlocked(npc.x, ny, radius, index, npcs)) npc.y = ny;
      }
    },

    updateDoorways() {
      const doorways = GameState.doorways || [];
      const pBox = this.getPlayerAABB();
      for (let i = 0; i < doorways.length; i++) {
        const d = doorways[i];
        // Margen de cercanía para poder pulsar E frente a la puerta
        const zone = { x: d.x - 35, y: d.y - 35, w: d.w + 70, h: d.h + 70 };
        d.active = this.aabbIntersects(pBox, zone);
      }
    },

    getNearestNPC() {
      const npcs = GameState.npcs || [];
      let best = null;
      let bestDist = 80;
      for (let i = 0; i < npcs.length; i++) {
        // La interacción no depende del culling de cámara (evita desfases al teletransportarse)
        const dist = Math.hypot(npcs[i].x - GameState.player.x, npcs[i].y - GameState.player.y);
        if (dist < bestDist) { best = npcs[i]; bestDist = dist; }
      }
      return best;
    },

    getActiveDoorway() {
      return (GameState.doorways || []).find((d) => d.active) || null;
    },

    nearVehicle() {
      if (GameState.interiorActual || !GameState.vehiculoComprado) return false;
      const v = GameState.vehiculoPos;
      return Math.hypot(v.x - GameState.player.x, v.y - GameState.player.y) < 75;
    },

    nearShop() {
      if (GameState.interiorActual || !GameState.shopSpot) return false;
      const s = GameState.shopSpot;
      return Math.hypot(s.x - GameState.player.x, s.y - GameState.player.y) < 110;
    },

    handleInteract() {
      if (GameState.inMenu || (window.MapManager && window.MapManager.fastTravelOpen)) return;
      // El módulo de historia tiene prioridad (pistas, diálogos, interrogatorios, guardado)
      if (window.RedStar && window.RedStar.story && typeof window.RedStar.story.handleInteract === 'function') {
        if (window.RedStar.story.handleInteract()) return;
      }
      if (window.AudioManager && typeof window.AudioManager.playInteract === 'function') {
        window.AudioManager.playInteract();
      }

      // 1) Puertas / portales de interior
      const door = this.getActiveDoorway();
      if (door && window.MapManager) {
        if (door.interiorExit) {
          this.startTransition(() => window.MapManager.exitInterior(door));
        } else if (door.interiorId) {
          this.startTransition(() => window.MapManager.enterInterior(door, GameState.player));
        }
        return;
      }

      // 2) NPC cercano (peatones de ambiente con diálogo contextual)
      const npc = this.getNearestNPC();
      if (npc) {
        if (GameState.stats && (!npc.ambient || npc.role === 'sospechoso')) {
          GameState.stats.sospechososInterrogados += 1;
        }
        if (npc.ambient) {
          this.showPedestrianDialogue(npc);
        } else {
          this.flashContext('[E] Hablas con ' + npc.name);
        }
        return;
      }

      // 3) Zona interactiva: solo las de tipo "clue" cuentan como pista
      const zone = (GameState.zonasInteractivas || []).find((z) => z.active);
      if (zone) {
        if (zone.kind !== 'clue') {
          this.flashContext(zone.name);
          return;
        }
        const seen = GameState.flags.zonasVistas || (GameState.flags.zonasVistas = []);
        if (!seen.includes(zone.id)) {
          seen.push(zone.id);
          if (GameState.stats) GameState.stats.pistasHalladas += 1;
          if (window.AudioManager && typeof window.AudioManager.playClue === 'function') {
            window.AudioManager.playClue();
          }
          this.flashContext('Observación anotada: ' + zone.name);
          window.SaveManager.saveGame('observacion');
        } else {
          this.flashContext('Ya registrada: ' + zone.name);
        }
      }
    },

    /** Si un guardado deja a Andrés dentro de un bloque, lo saca al punto libre más cercano. */
    unstuck() {
      const p = GameState.player;
      const free = (x, y) => !GameState.blocks.some((b) => this.aabbIntersects(
        { x: x - p.radius, y: y - p.radius, w: p.radius * 2, h: p.radius * 2 }, b));
      if (free(p.x, p.y)) return;
      for (let r = 20; r <= 600; r += 20) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
          const x = p.x + Math.cos(a) * r;
          const y = p.y + Math.sin(a) * r;
          if (x > 40 && y > 40 && x < GameState.world.width - 40 && y < GameState.world.height - 40 && free(x, y)) {
            p.x = x;
            p.y = y;
            return;
          }
        }
      }
    },

    handleVehicleToggle() {
      if (GameState.inMenu || GameState.interiorActual || !GameState.vehiculoComprado) return;
      if (this.nearVehicle()) {
        GameState.enVehiculo = !GameState.enVehiculo;
        if (GameState.enVehiculo) {
          GameState.player.x = GameState.vehiculoPos.x;
          GameState.player.y = GameState.vehiculoPos.y;
        } else {
          // Bajar junto al auto
          GameState.player.x = GameState.vehiculoPos.x + 36;
          GameState.player.y = GameState.vehiculoPos.y + 24;
        }
        if (window.AudioManager && typeof window.AudioManager.playInteract === 'function') {
          window.AudioManager.playInteract();
        }
        this.flashContext(GameState.enVehiculo ? 'Subiste al auto (F para bajar)' : 'Bajaste del auto');
      }
    },

    handleBuyVehicle() {
      if (GameState.inMenu || GameState.interiorActual || GameState.vehiculoComprado) return;
      if (!this.nearShop()) return;
      const price = (GameState.shopSpot && GameState.shopSpot.price) || 1000;
      if (GameState.dinero >= price) {
        GameState.dinero -= price;
        GameState.vehiculoComprado = true;
        GameState.vehiculoPos = { x: 900, y: 540, angle: 0 };
        if (window.AudioManager && typeof window.AudioManager.playClue === 'function') {
          window.AudioManager.playClue();
        }
        this.flashContext('Auto comprado por $' + price + '. Pulsa F cerca del auto.');
        if (window.RedStar && window.RedStar.save && typeof window.RedStar.save.saveGame === 'function') {
          window.RedStar.save.saveGame('compra_auto');
        }
      } else {
        this.flashContext('Fondos insuficientes (necesitas $' + price + ')');
      }
      this.syncHud();
    },

    flashContext(text) {
      this.contextHint = text;
      this.contextHintUntil = performance.now() + 2400;
      this.syncHud();
    },

    updateContextHint() {
      if (this.contextHintUntil && performance.now() > this.contextHintUntil) {
        this.contextHint = '';
        this.contextHintUntil = 0;
        this.syncHud();
      }
    },

    syncHud() {
      if (window.RedStar && window.RedStar.ui && typeof window.RedStar.ui.syncHud === 'function') {
        window.RedStar.ui.syncHud();
      }
    },

    // --------------------------------------------------------
    // Render
    // --------------------------------------------------------
    render() {
      const { ctx } = GameState;
      const view = this.getViewport();
      if (!ctx) return;

      // Limpiar pantalla completa
      ctx.save();
      ctx.setTransform((view.dpr || 1), 0, 0, (view.dpr || 1), 0, 0);
      ctx.clearRect(0, 0, view.width, view.height);

      // Fondo base
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, view.width, view.height);

      // Mundo (aplicando cámara y zoom)
      ctx.save();
      ctx.scale(this.getZoom(), this.getZoom());
      ctx.translate(-Math.round(GameState.camera.x), -Math.round(GameState.camera.y));

      this.drawFloor();
      this.drawMapDecor();

      // En modo observación oscurecemos el entorno pero mantenemos visibles zonas y jugador
      if (GameState.modoObservacion) {
        this.drawObservationWorldOverlay();
      }

      this.drawBlocks();
      this.drawZones();
      this.drawShop();
      this.drawVehicle();
      if (!GameState.interiorActual) window.Traffic.draw(ctx);
      this.drawNPCs();
      this.drawMapPortals();
      this.drawPlayer();
      this.drawZoneLabels();

      ctx.restore();

      // Iluminación ambiental + cono suave de linterna (en espacio de pantalla)
      this.drawLighting(view);

      // Marco/UI de modo observación (en espacio de pantalla)
      if (GameState.modoObservacion) {
        this.drawObservationFrame(view);
      }

      // Texto de ayuda contextual mínimo en canvas
      this.drawContextHint(view);

      // Marcadores de objetivo, minimapa y línea de objetivo del HUD
      if (window.Guide) {
        window.Guide.drawCompass(ctx, view);
        window.Guide.drawMinimap();
        window.Guide.syncObjective();
      }
      // Plano de interiores tipo GTA SA en el HUD (solo dentro de un interior)
      if (window.RedStar && window.RedStar.ui && typeof window.RedStar.ui.drawInteriorPlan === 'function') {
        window.RedStar.ui.drawInteriorPlan();
      }

      // Transición suave (fundido a negro)
      if (this.transitionAlpha > 0) {
        ctx.fillStyle = 'rgba(4, 8, 16, ' + this.transitionAlpha.toFixed(3) + ')';
        ctx.fillRect(0, 0, view.width, view.height);
      }

      ctx.restore();
    },

    drawMapDecor() {
      if (window.MapManager && typeof window.MapManager.render === 'function') {
        const zone = window.MapManager.getCurrentZone();
        window.MapManager.render(GameState.ctx, zone);
      }
    },

    drawMapPortals() {
      if (window.MapManager && typeof window.MapManager.renderPortals === 'function') {
        const zone = window.MapManager.getCurrentZone();
        window.MapManager.renderPortals(GameState.ctx, zone);
      }
    },

    drawFloor() {
      const { ctx, world } = GameState;
      const tile = CONFIG.TILE_SIZE;
      const zone = window.MapManager ? window.MapManager.getCurrentZone() : null;
      const theme = zone ? zone.theme : null;
      const floorA = theme ? theme.floorA : COLORS.floorA;
      const floorB = theme ? theme.floorB : COLORS.floorB;
      const gridColor = theme ? 'rgba(111, 231, 255, 0.04)' : COLORS.grid;

      // En la ciudad el suelo se cubre con texturas (ver MapManager)
      if (zone && zone.id === 'bucaramanga') {
        const rect = window.CityArt.viewRect(8);
        ctx.fillStyle = window.CityArt.pattern(ctx, 'ground');
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        return;
      }

      // Base del suelo
      ctx.fillStyle = theme ? theme.background : COLORS.background;
      ctx.fillRect(0, 0, world.width, world.height);

      // Sólo dibujar baldosas y grilla dentro de la vista visible (mapa 6400x4800)
      const view = this.getVisibleWorldSize();
      const minX = Math.max(0, Math.floor((GameState.camera.x - tile) / tile) * tile);
      const minY = Math.max(0, Math.floor((GameState.camera.y - tile) / tile) * tile);
      const maxX = Math.min(world.width, Math.ceil((GameState.camera.x + view.width + tile) / tile) * tile);
      const maxY = Math.min(world.height, Math.ceil((GameState.camera.y + view.height + tile) / tile) * tile);

      // Patrón de baldosas sutil
      for (let y = minY; y < maxY; y += tile) {
        for (let x = minX; x < maxX; x += tile) {
          const alt = ((x / tile) + (y / tile)) % 2 === 0;
          ctx.fillStyle = alt ? floorA : floorB;
          ctx.fillRect(x, y, tile, tile);
        }
      }

      // Grilla tenue
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = minX; x <= maxX; x += tile) {
        ctx.moveTo(x + 0.5, minY);
        ctx.lineTo(x + 0.5, maxY);
      }
      for (let y = minY; y <= maxY; y += tile) {
        ctx.moveTo(minX, y + 0.5);
        ctx.lineTo(maxX, y + 0.5);
      }
      ctx.stroke();

      // Marco del mundo
      ctx.strokeStyle = 'rgba(111, 231, 255, 0.10)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, world.width - 2, world.height - 2);
    },

    drawBlocks() {
      const { ctx, blocks } = GameState;
      const zone = window.MapManager ? window.MapManager.getCurrentZone() : null;
      const theme = zone ? zone.theme : null;

      const isCity = !!zone && zone.id === 'bucaramanga';
      const view = window.CityArt.viewRect(40);

      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!window.CityArt.visible(view, b.x, b.y, b.w, b.h)) continue;
        if (isCity && b.type === 'building') {
          window.CityArt.drawBuilding(ctx, b, i);
          continue;
        }
        const isBuilding = b.type === 'building' || b.type === 'furniture';

        // Sombra
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(b.x + 4, b.y + 5, b.w, b.h);

        // Cuerpo
        ctx.fillStyle = isBuilding
          ? (theme ? theme.building : '#26384f')
          : COLORS.wall;
        ctx.fillRect(b.x, b.y, b.w, b.h);

        // Borde
        ctx.strokeStyle = isBuilding
          ? (theme ? theme.buildingStroke : '#4a6788')
          : COLORS.wallStroke;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);

        // Detalle superior (volumen simple / techo)
        ctx.fillStyle = isBuilding
          ? 'rgba(255, 255, 255, 0.05)'
          : COLORS.wallTop;
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, Math.max(4, Math.min(10, b.h * 0.2)));

        // Detalle de ventanas para edificios
        if (isBuilding && theme) {
          ctx.fillStyle = theme.accent;
          ctx.globalAlpha = 0.09;
          const inset = 12;
          for (let wx = b.x + inset; wx < b.x + b.w - inset - 8; wx += 26) {
            ctx.fillRect(wx, b.y + 22, 10, 8);
          }
          ctx.globalAlpha = 1;
        }

        // Cruz del Hospital Universitario / clínicas
        if (b.kind === 'hospital') {
          const cx = b.x + b.w / 2;
          const cy = b.y + b.h / 2;
          const size = Math.min(b.w, b.h) * 0.22;
          ctx.save();
          ctx.fillStyle = 'rgba(255, 110, 110, 0.9)';
          ctx.fillRect(cx - size * 0.24, cy - size, size * 0.48, size * 2);
          ctx.fillRect(cx - size, cy - size * 0.24, size * 2, size * 0.48);
          ctx.restore();
        }

        // Etiqueta de edificio emblemático
        if (b.label) {
          ctx.save();
          ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(220, 238, 252, 0.78)';
          ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 22);
          ctx.restore();
        }
      }
    },

    drawZones() {
      const { ctx, zonasInteractivas, modoObservacion } = GameState;

      for (let i = 0; i < zonasInteractivas.length; i++) {
        const z = zonasInteractivas[i];
        const isActive = !!z.active;
        const baseColor = z.color || COLORS.zoneStroke;

        ctx.save();

        // Halo/resaltado (más fuerte en modo observación o cuando el jugador está encima)
        if (modoObservacion || isActive) {
          ctx.shadowColor = baseColor;
          ctx.shadowBlur = modoObservacion ? 28 : 14;
        } else {
          ctx.shadowBlur = 0;
        }

        // Relleno
        ctx.fillStyle = modoObservacion
          ? 'rgba(111, 231, 255, 0.10)'
          : COLORS.zoneFill;
        ctx.fillRect(z.x, z.y, z.w, z.h);

        // Borde
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = modoObservacion ? 2 : 1.5;
        ctx.strokeRect(z.x + 0.5, z.y + 0.5, z.w - 1, z.h - 1);

        // Esquinas de marcador (detalle "investigación")
        this.drawCornerMarks(z.x, z.y, z.w, z.h, baseColor);

        ctx.restore();

        // Punto central sutil
        ctx.fillStyle = baseColor;
        ctx.globalAlpha = modoObservacion ? 0.9 : 0.5;
        ctx.beginPath();
        ctx.arc(z.x + z.w / 2, z.y + z.h / 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    },

    drawCornerMarks(x, y, w, h, color) {
      const { ctx } = GameState;
      const len = 10;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      // top-left
      ctx.moveTo(x + 1, y + 1 + len); ctx.lineTo(x + 1, y + 1); ctx.lineTo(x + 1 + len, y + 1);
      // top-right
      ctx.moveTo(x + w - 1 - len, y + 1); ctx.lineTo(x + w - 1, y + 1); ctx.lineTo(x + w - 1, y + 1 + len);
      // bottom-right
      ctx.moveTo(x + w - 1, y + h - 1 - len); ctx.lineTo(x + w - 1, y + h - 1); ctx.lineTo(x + w - 1 - len, y + h - 1);
      // bottom-left
      ctx.moveTo(x + 1 + len, y + h - 1); ctx.lineTo(x + 1, y + h - 1); ctx.lineTo(x + 1, y + h - 1 - len);
      ctx.stroke();
      ctx.restore();
    },

    drawZoneLabels() {
      const { ctx, zonasInteractivas, modoObservacion } = GameState;

      for (let i = 0; i < zonasInteractivas.length; i++) {
        const z = zonasInteractivas[i];
        const showLabel = modoObservacion || z.active;
        if (!showLabel) continue;

        const label = z.name;
        ctx.save();
        ctx.font = '12px "Consolas", "Segoe UI", monospace';
        ctx.textBaseline = 'bottom';
        ctx.textAlign = 'left';

        const paddingX = 6;
        const paddingY = 4;
        const textWidth = ctx.measureText(label).width;
        const boxW = textWidth + paddingX * 2;
        const boxH = 18;
        const bx = z.x;
        const by = z.y - 8;

        // Fondo etiqueta
        ctx.fillStyle = 'rgba(5, 10, 18, 0.82)';
        ctx.fillRect(bx, by - boxH, boxW, boxH);
        ctx.strokeStyle = z.color || COLORS.zoneStroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by - boxH + 0.5, boxW - 1, boxH - 1);

        // Texto
        ctx.fillStyle = COLORS.zoneLabel;
        ctx.fillText(label, bx + paddingX, by - paddingY + 1);
        ctx.restore();
      }
    },

    drawShop() {
      if (!GameState.shopSpot || GameState.interiorActual) return;
      const { ctx } = GameState;
      const s = GameState.shopSpot;
      const obs = GameState.modoObservacion;
      ctx.save();
      if (obs) {
        ctx.shadowColor = '#ffd38a';
        ctx.shadowBlur = 24;
      }
      ctx.fillStyle = obs ? 'rgba(255,211,138,0.20)' : 'rgba(255,211,138,0.08)';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = '#ffd38a';
      ctx.lineWidth = obs ? 2.5 : 1.5;
      ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
      if (obs || this.nearShop()) {
        ctx.font = '11px "Consolas", monospace';
        ctx.fillStyle = '#ffe4ad';
        ctx.textBaseline = 'bottom';
        ctx.fillText('[B] Comprar auto $1000', s.x - 10, s.y - 6);
      }
      ctx.restore();
    },

    drawVehicle() {
      if (GameState.interiorActual || !GameState.vehiculoComprado) return;
      const { ctx } = GameState;
      const v = GameState.vehiculoPos;
      const obs = GameState.modoObservacion;
      const active = this.nearVehicle() || GameState.enVehiculo;

      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle || 0);

      // Sombra
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      this._roundRect(ctx, -22, -13, 48, 28, 6);
      ctx.fill();

      // Halo en modo observación / cercanía
      if (obs || active) {
        ctx.shadowColor = '#6fe7ff';
        ctx.shadowBlur = obs ? 28 : 14;
      }

      // Carrocería
      ctx.fillStyle = '#1f3b5c';
      ctx.strokeStyle = '#6fe7ff';
      ctx.lineWidth = 1.8;
      this._roundRect(ctx, -24, -13, 48, 26, 6);
      ctx.fill(); ctx.stroke();

      // Parabrisas / techo
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#345a80';
      this._roundRect(ctx, -6, -10, 18, 20, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(111,231,255,0.35)';
      ctx.fillRect(14, -9, 5, 18);

      // Faros
      ctx.fillStyle = '#ffe8b0';
      ctx.fillRect(22, -10, 3, 5);
      ctx.fillRect(22, 5, 3, 5);

      // Ruedas (animación simple mientras conduce)
      const offset = GameState.enVehiculo && GameState.player.moving
        ? Math.sin(GameState.carWheelPhase || 0) * 2 : 0;
      ctx.fillStyle = '#090e16';
      ctx.fillRect(-15 + offset, -15, 10, 3);
      ctx.fillRect(8 + offset, -15, 10, 3);
      ctx.fillRect(-15 + offset, 12, 10, 3);
      ctx.fillRect(8 + offset, 12, 10, 3);
      ctx.restore();

      if (obs || active) {
        ctx.save();
        ctx.font = '11px "Consolas", monospace';
        ctx.fillStyle = '#c9f2ff';
        ctx.textAlign = 'center';
        ctx.fillText(GameState.enVehiculo ? '[F] Bajar' : '[F] Auto', v.x, v.y - 26);
        ctx.restore();
      }
    },

    drawNPCs() {
      const { ctx } = GameState;
      const npcs = GameState.npcs || [];
      const roleColors = {
        policia: '#7fbaff', vendedor: '#ffb87a',
        sospechoso: '#d35a5a', testigo: '#9ad0a8', civil: '#9fb8cf'
      };
      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        if (npc.culled) continue; // culling fuera de cámara
        const opts = Object.assign({}, npc.opts, {
          moving: npc.moving,
          walkPhase: npc.walkPhase || 0,
          showGaze: true,
          showShadow: true,
          label: (GameState.modoObservacion || npc.active) && !npc.storyNpc
            ? ((npc.role === 'civil' ? '' : (npc.role || '') + ' · ') + npc.name)
            : (GameState.modoObservacion ? npc.name : '')
        });
        if (GameState.modoObservacion || npc.active) {
          const ring = (npc.opts && npc.opts.outline) || roleColors[npc.role] || '#6fe7ff';
          ctx.save();
          ctx.fillStyle = 'rgba(111, 231, 255, 0.06)';
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = ring;
          ctx.globalAlpha = GameState.modoObservacion ? 0.75 : 0.45;
          ctx.lineWidth = npc.role === 'policia' || npc.role === 'sospechoso' ? 1.6 : 1;
          ctx.beginPath();
          ctx.arc(npc.x, npc.y, 28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        this.drawCharacter(ctx, npc.x, npc.y, npc.angle || 0, window.Sprites.keyFor(npc), opts);
      }
    },

    /** Sprite de la hoja (fila 0) o, si no existe, el avatar procedural. */
    drawCharacter(ctx, x, y, angle, key, opts) {
      const height = 70 * (opts.scale || 1);
      ctx.save();
      ctx.fillStyle = COLORS.playerShadow;
      ctx.beginPath();
      ctx.ellipse(x, y + 17, 18, 8, 0, 0, Math.PI * 2);
      if (window.Sprites.get(key)) ctx.fill();
      ctx.restore();
      const dx = Math.cos(angle);
      if (window.Sprites.drawWalk(ctx, key, x, y + 20, { moving: opts.moving, phase: opts.walkPhase, flip: dx < -0.3, height })) {
        if (opts.label) window.CityArt.tag(ctx, opts.label, x, y + 34, '#dbe8f7', 10);
        return;
      }
      this.drawAvatar(ctx, x, y, angle, opts);
    },

    /**
     * Diálogo contextual con peatones de ambiente (sin alterar pistas de la historia).
     * Ofrece línea según rol, rumor del sector y opciones de pista / ubicación.
     */
    showPedestrianDialogue(npc) {
      const ui = (window.RedStar && window.RedStar.ui) || window.UIManager;
      const role = npc.role || 'civil';
      const lines = {
        policia: [
          'Patrulla en la avenida. Si ves algo raro, avisa al DIB.',
          'Estamos cubriendo los accesos; no se permite alterar la escena.'
        ],
        vendedor: [
          '¡Buenas! Café, prensa o un dato del barrio, lo que necesite.',
          'La esquina se mueve mucho... siempre alguien pasa con prisa.'
        ],
        sospechoso: [
          'No tengo nada que ver. ¿Por qué me sigues mirando?',
          'Solo estaba de paso, ¿de acuerdo? No me busques a mí.'
        ],
        testigo: [
          'Vi a alguien cruzar la avenida esa noche, pero no quiero meterme en líos.',
          'Sí, hubo movimiento raro por aquí... pregunta en el DIB.'
        ],
        civil: [
          'Buenas noches. Esta ciudad nunca duerme del todo.',
          'Mejor no andar solo tan tarde; hay rumores por todas partes.'
        ]
      };
      const pool = lines[role] || lines.civil;
      const idx = npc.id ? (npc.id.length + npc.name.length) % pool.length : 0;
      const rumor = npc.rumor || 'La gente comenta que algo grande está pasando en Bucaramanga.';
      const hint = npc.hint || 'Pregunta en la Sede del DIB si necesitas orientarte.';
      const text = pool[idx] + ' ' + rumor;

      const landmarks = (window.MapManager && window.MapManager.city && window.MapManager.city.doorways) || [];
      const directionText = (target) => {
        const dx = target.x - GameState.player.x;
        const dy = target.y - GameState.player.y;
        const dist = Math.round(Math.hypot(dx, dy) / 10);
        const ns = dy < -60 ? 'al norte' : (dy > 60 ? 'al sur' : '');
        const ew = dx > 60 ? 'al oriente' : (dx < -60 ? 'al occidente' : '');
        const dir = [ns, ew].filter(Boolean).join(' y ') || 'muy cerca';
        return 'Queda ' + dir + ', a unos ' + dist + ' m. ' + hint;
      };

      const options = [
        {
          id: 'peaton_pista',
          label: '¿Tienes alguna pista del caso?',
          onSelect: () => {
            const story = (window.RedStar && window.RedStar.story) || window.StoryManager;
            const active = story && typeof story.getActiveCase === 'function' ? story.getActiveCase() : null;
            const missing = active && active.clues
              ? active.clues.find((c) => typeof story.tienePista === 'function' && !story.tienePista(c.id))
              : null;
            let reply = rumor;
            if (role === 'policia') {
              reply = 'Mantén los ojos abiertos. ' + (missing
                ? 'Aún falta revisar ' + missing.zona + '; ahí podría estar la prueba que buscas.'
                : 'Los agentes ya cubrieron los puntos clave del expediente.');
            } else if (role === 'vendedor') {
              reply = 'Escucho cosas en la esquina. ' + (missing
                ? 'Dicen que en ' + missing.zona + ' quedó un detalle que nadie recogió.'
                : 'Mejor lleva lo que encontraste al DIB.');
            } else if (role === 'sospechoso') {
              reply = 'Yo no sé nada... ' + (missing
                ? 'Si quieres responderes, busca en ' + missing.zona + ', no aquí.'
                : 'Ya hablé con los del DIB.');
            } else if (role === 'testigo') {
              reply = 'No me pretendo meter... ' + (missing
                ? 'Pero si sigues la pista de ' + missing.zona + ', tal vez entiendas la noche esa.'
                : 'Que el DIB haga su trabajo.');
            } else {
              reply = 'Pista yo no tengo, pero ' + (missing
                ? 'he oído que aún queda algo por revisar en ' + missing.zona + '.'
                : 'ya debe estar todo resuelto, ¿no?');
            }
            if (ui && typeof ui.showDialogue === 'function') {
              ui.showDialogue({
                speaker: npc.name,
                role: npc.roleLabel || role,
                sprite: window.Sprites.keyFor(npc),
                expression: 2,
                text: reply,
                options: [
                  { id: 'peaton_ubicacion', label: '¿Y dónde queda eso?', onSelect: () => this._showPedestrianLocation(npc, landmarks, directionText) },
                  { id: 'peaton_fin', label: 'Gracias, hasta luego.', onSelect: () => {} }
                ]
              });
            }
          }
        },
        {
          id: 'peaton_ubicacion',
          label: '¿Me das una ubicación?',
          onSelect: () => this._showPedestrianLocation(npc, landmarks, directionText)
        },
        { id: 'peaton_fin', label: 'Seguir recorriendo', onSelect: () => {} }
      ];

      if (!ui || typeof ui.showDialogue !== 'function') {
        this.flashContext(npc.name + ': ' + text);
        return true;
      }
      ui.showDialogue({
        speaker: npc.name,
        role: npc.roleLabel || role,
        sprite: window.Sprites.keyFor(npc),
        text,
        options
      });
      return true;
    },

    _showPedestrianLocation(npc, landmarks, directionText) {
      const ui = (window.RedStar && window.RedStar.ui) || window.UIManager;
      const preferred = {
        hospital: 'Hospital Universitario',
        estadio: 'Acceso Estadio Américo Montanini',
        bar: 'Bar El Ámbar',
        estacion: 'Estación de tren',
        aeropuerto: 'Aeropuerto'
      };
      let target = null;
      const district = (npc.district || '').toLowerCase();
      for (const key in preferred) {
        if (district.indexOf(key) >= 0) {
          target = landmarks.find((d) => (d.name || '').indexOf(preferred[key]) >= 0);
          break;
        }
      }
      if (!target && landmarks.length) {
        target = landmarks[Math.floor(Math.abs(npc.originX + npc.originY) / 100) % landmarks.length];
      }
      const text = target
        ? directionText(target) + ' (' + target.name + ')'
        : (npc.hint || 'Consulta el minimapa para orientarte.');
      if (ui && typeof ui.showDialogue === 'function') {
        ui.showDialogue({
          speaker: npc.name,
          sprite: window.Sprites.keyFor(npc),
          role: npc.roleLabel || npc.role || 'civil',
          text,
          options: [
            { id: 'peaton_pista', label: 'Volver a preguntar por pistas', onSelect: () => this.showPedestrianDialogue(npc) },
            { id: 'peaton_fin', label: 'Gracias, hasta luego.', onSelect: () => {} }
          ]
        });
      }
    },

    /**
     * Avatar cenital reutilizable (Andrés, NPCs, agentes DIB, sospechosos).
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} angle Ángulo de mirada en radianes (0 = derecha)
     * @param {object} opts Opciones visuales y de animación
     */
    drawAvatar(ctx, x, y, angle, opts) {
      const o = opts || {};
      const scale = o.scale || 1;
      const walkPhase = o.walkPhase || 0;
      const moving = !!o.moving;
      const coat = o.coat || '#172b45';
      const coatLight = o.coatLight || '#24416a';
      const outline = o.outline || COLORS.playerOutline;
      const skin = o.skin || '#d9b89b';
      const hair = o.hair || '#1a1d24';
      const accent = o.accent || '#6fe7ff';
      const showGaze = o.showGaze !== false;
      const showShadow = o.showShadow !== false;
      const label = o.label || '';

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      // Sombra en el suelo
      if (showShadow) {
        ctx.fillStyle = COLORS.playerShadow;
        ctx.beginPath();
        ctx.ellipse(2, 6, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Oscilación de brazos al caminar (eje +X = adelante)
      const swing = moving ? Math.sin(walkPhase) * 4.2 : 0;

      // Brazos (mangas de gabardina)
      ctx.fillStyle = coatLight;
      ctx.strokeStyle = 'rgba(8, 14, 24, 0.7)';
      ctx.lineWidth = 1;
      // Brazo izquierdo (y negativo)
      ctx.save();
      ctx.translate(-1 + swing, -11);
      ctx.rotate(swing * 0.04);
      this._roundRect(ctx, -5, -3.5, 13, 7, 3);
      ctx.fill(); ctx.stroke();
      // Mano
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(8, 0, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Brazo derecho (y positivo, oscilación opuesta)
      ctx.save();
      ctx.fillStyle = coatLight;
      ctx.translate(-1 - swing, 11);
      ctx.rotate(-swing * 0.04);
      this._roundRect(ctx, -5, -3.5, 13, 7, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(8, 0, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Cuerpo / hombros + gabardina (vista cenital)
      ctx.fillStyle = coat;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13.5, 11, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Solapa / línea central de la gabardina
      ctx.strokeStyle = 'rgba(180, 215, 240, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
      ctx.stroke();

      // Cinturón sutil
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-2, -9); ctx.lineTo(-2, 9);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Accesorios de ropa: chaleco / bandolera / placa
      if (o.vest) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 196, 110, 0.22)';
        ctx.strokeStyle = 'rgba(255, 196, 110, 0.65)';
        ctx.lineWidth = 1;
        this._roundRect(ctx, -7, -9, 12, 18, 3);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 232, 180, 0.7)';
        ctx.beginPath();
        ctx.moveTo(-3, -9); ctx.lineTo(-3, 9);
        ctx.stroke();
        ctx.restore();
      }
      if (o.bag) {
        ctx.save();
        ctx.fillStyle = '#6b4a32';
        ctx.strokeStyle = 'rgba(16, 12, 10, 0.75)';
        ctx.lineWidth = 1;
        this._roundRect(ctx, -12, -13, 12, 8, 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (o.badge) {
        ctx.save();
        ctx.fillStyle = '#e8c76a';
        ctx.strokeStyle = '#6b5320';
        ctx.lineWidth = 0.8;
        ctx.fillRect(3, -8, 4, 4);
        ctx.strokeRect(3, -8, 4, 4);
        ctx.restore();
      }

      // Cabeza (ligeramente adelantada)
      ctx.fillStyle = skin;
      ctx.strokeStyle = 'rgba(8, 14, 24, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(4.5, 0, 6.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Cabello / parte trasera de la cabeza
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(2.4, 0, 5.6, Math.PI * 0.55, Math.PI * 1.45);
      ctx.closePath();
      ctx.fill();

      // Gafas (sobre el frente del rostro)
      if (o.glasses) {
        ctx.save();
        ctx.strokeStyle = 'rgba(210, 236, 255, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(7.5, -4.2); ctx.lineTo(10.5, -4.2);
        ctx.moveTo(7.5, 4.2); ctx.lineTo(10.5, 4.2);
        ctx.stroke();
        ctx.restore();
      }

      // Gorra / gorra policial (vista cenital)
      if (o.hat === 'police') {
        ctx.save();
        ctx.fillStyle = '#101d33';
        ctx.strokeStyle = '#7fbaff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(4.5, 0, 6.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c8e4ff';
        ctx.fillRect(8.5, -4.5, 3.5, 9);
        ctx.fillStyle = '#e8c76a';
        ctx.beginPath(); ctx.arc(4.5, 0, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (o.hat === 'cap') {
        ctx.save();
        ctx.fillStyle = coatLight;
        ctx.strokeStyle = 'rgba(10, 14, 22, 0.75)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(3.6, 0, 6.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(9, -4.5); ctx.lineTo(14, -3.5); ctx.lineTo(14, 3.5); ctx.lineTo(9, 4.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Indicador de mirada (visor frontal + haz muy sutil)
      if (showGaze) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(11, 0); ctx.lineTo(20, 0);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(21, 0, 2.2, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();

      // Etiqueta (en espacio del mundo, sin rotar)
      if (label) {
        ctx.save();
        ctx.font = '10px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(215, 227, 242, 0.85)';
        ctx.fillText(label, x, y + 22);
        ctx.restore();
      }
    },

    _roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    },

    drawPlayer() {
      if (GameState.enVehiculo) return;
      const { ctx, player } = GameState;
      const angle = Math.atan2(player.dirY, player.dirX);
      // Anillo y punta de dirección para localizar a Andrés de un vistazo
      ctx.save();
      ctx.strokeStyle = '#6fe7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 17, 23, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.translate(player.x, player.y + 17);
      ctx.rotate(angle);
      ctx.fillStyle = '#6fe7ff';
      ctx.beginPath();
      ctx.moveTo(33, 0); ctx.lineTo(24, -6); ctx.lineTo(24, 6);
      ctx.fill();
      ctx.restore();
      this.drawCharacter(ctx, player.x, player.y, angle, 'andres', {
        scale: 1.06,
        coat: '#162b45',
        coatLight: '#24436b',
        outline: '#6fe7ff',
        accent: '#6fe7ff',
        moving: player.moving,
        walkPhase: player.walkPhase || 0,
        label: 'Andrés'
      });
    },

    drawObservationWorldOverlay() {
      const { ctx, camera } = GameState;
      const visible = this.getVisibleWorldSize();
      const x = Math.max(0, camera.x - 40);
      const y = Math.max(0, camera.y - 40);
      const w = Math.min(GameState.world.width, visible.width + 80);
      const h = Math.min(GameState.world.height, visible.height + 80);

      // Oscurece el entorno visible (se dibuja antes de zonas/jugador)
      ctx.save();
      ctx.fillStyle = COLORS.observationOverlay;
      ctx.fillRect(x, y, w, h);

      // Tinte rojizo sutil (identidad Red Star)
      ctx.fillStyle = COLORS.observationVignette;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    },

    /**
     * Oscuridad ambiental (noche / interiores) con cono de linterna suave.
     * Se compone en un lienzo auxiliar usando destination-out para "recortar"
     * la luz sin borrar el mundo dibujado debajo.
     */
    drawLighting(view) {
      const { ctx, player } = GameState;
      const night = GameState.nightFactor != null ? GameState.nightFactor : 1;
      const interior = !!GameState.interiorActual;
      const active = this.isFlashlightActive();
      const ambientAlpha = interior
        ? 0.46
        : 0.06 + night * (active ? 0.34 : 0.26);
      if (ambientAlpha <= 0.01 && !active) return;

      if (!this._lightCanvas) {
        this._lightCanvas = document.createElement('canvas');
        this._lightCtx = this._lightCanvas.getContext('2d');
      }
      const lctx = this._lightCtx;
      if (!lctx) return;

      const w = Math.ceil(view.width);
      const h = Math.ceil(view.height);
      if (this._lightCanvas.width !== w || this._lightCanvas.height !== h) {
        this._lightCanvas.width = w;
        this._lightCanvas.height = h;
      }

      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.clearRect(0, 0, w, h);
      lctx.fillStyle = 'rgba(3, 7, 16, ' + ambientAlpha.toFixed(3) + ')';
      lctx.fillRect(0, 0, w, h);

      if (active) {
        const origin = this.worldToScreen(player.x, player.y);
        const angle = this.getAimAngle();
        const zoom = this.getZoom();
        const range = CONFIG.FLASHLIGHT_RANGE * zoom;
        const halfAngle = CONFIG.FLASHLIGHT_ANGLE;

        lctx.globalCompositeOperation = 'destination-out';

        // Halo suave alrededor de Andrés
        const halo = lctx.createRadialGradient(origin.x, origin.y, 6, origin.x, origin.y, range * 0.28);
        halo.addColorStop(0, 'rgba(0,0,0,0.92)');
        halo.addColorStop(0.55, 'rgba(0,0,0,0.5)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = halo;
        lctx.beginPath();
        lctx.arc(origin.x, origin.y, range * 0.28, 0, Math.PI * 2);
        lctx.fill();

        // Cono suave: capas concéntricas con atenuación angular y radial
        const layers = 6;
        for (let i = 0; i < layers; i++) {
          const t = i / (layers - 1);
          const spread = halfAngle * (0.36 + t * 0.64);
          const layerRange = range * (0.78 + t * 0.22);
          const grad = lctx.createRadialGradient(origin.x, origin.y, 8, origin.x, origin.y, layerRange);
          const peak = 0.92 - t * 0.06;
          grad.addColorStop(0, 'rgba(0,0,0,' + peak.toFixed(3) + ')');
          grad.addColorStop(0.55, 'rgba(0,0,0,' + (peak * 0.62).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = grad;
          lctx.beginPath();
          lctx.moveTo(origin.x, origin.y);
          lctx.arc(origin.x, origin.y, layerRange, angle - spread, angle + spread);
          lctx.closePath();
          lctx.fill();
        }
        lctx.globalCompositeOperation = 'source-over';

        // Resplandor cálido muy sutil sobre la escena (en espacio de pantalla)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(origin.x, origin.y, 4, origin.x, origin.y, range * 0.6);
        glow.addColorStop(0, 'rgba(255, 232, 180, 0.08)');
        glow.addColorStop(0.45, 'rgba(255, 224, 165, 0.03)');
        glow.addColorStop(1, 'rgba(255, 224, 165, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.arc(origin.x, origin.y, range * 0.6, angle - halfAngle, angle + halfAngle);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.drawImage(this._lightCanvas, 0, 0, w, h);
    },

    drawObservationFrame(view) {
      const { ctx } = GameState;

      // Marco y etiqueta en espacio de pantalla
      ctx.save();
      ctx.strokeStyle = 'rgba(211, 90, 90, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, view.width - 20, view.height - 20);

      ctx.font = 'bold 13px "Consolas", monospace';
      ctx.fillStyle = 'rgba(255, 140, 140, 0.9)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('● MODO OBSERVACIÓN ACTIVO', 20, view.height - 20);

      ctx.font = '11px "Consolas", monospace';
      ctx.fillStyle = 'rgba(215, 227, 242, 0.7)';
      ctx.fillText('Las zonas interactivas están resaltadas. (Q para salir)', 20, view.height - 38);
      ctx.restore();
    },

    drawContextHint(view) {
      const { ctx, zonasInteractivas, modoObservacion } = GameState;
      const activeZone = zonasInteractivas.find((z) => z.active);

      if (!activeZone) return;

      const text = modoObservacion
        ? `Zona detectada: ${activeZone.name}`
        : `Cerca de: ${activeZone.name}  (pulsa Q para observar)`;

      ctx.save();
      ctx.font = '12px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';

      const x = view.width / 2;
      const y = view.height - 24;
      const textWidth = ctx.measureText(text).width;
      const padX = 14;
      const padY = 8;
      const boxW = textWidth + padX * 2;
      const boxH = 28;

      ctx.fillStyle = 'rgba(8, 14, 24, 0.78)';
      ctx.fillRect(x - boxW / 2, y - boxH, boxW, boxH);
      ctx.strokeStyle = 'rgba(111, 231, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - boxW / 2 + 0.5, y - boxH + 0.5, boxW - 1, boxH - 1);

      ctx.fillStyle = '#d7e3f2';
      ctx.fillText(text, x, y - padY + 2);
      ctx.restore();
    }
  };

  // Exponer globalmente
  window.Engine = Engine;
})();
