/**
 * RED STAR - Orientación y feedback: objetivo del Caso 1, brújula,
 * minimapa, mapa grande (M) con filtros/zoom/GPS y avisos de pista.
 */
(function () {
  'use strict';

  const CLUE_PLACES = {
    c1_bar: { interior: 'bar', zone: 'bar_informante', text: 'Registra la pista del Bar El Ámbar' },
    c1_estacion: { interior: 'estacion_tren', zone: 'estacion_anden', text: 'Revisa el andén de la Estación de tren' },
    c1_casa: { interior: 'casa_sospechoso', zone: 'sospechoso_archivo', text: 'Busca el archivo en la casa del sospechoso' }
  };

  const center = (r) => r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : null;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const finite = (v, fb) => (typeof v === 'number' && Number.isFinite(v)) ? v : fb;

  const Guide = {
    enabled: true,
    mapOpen: false,
    minimapScale: 0,
    activeCategory: 'Todos',
    mapView: { x: 0, y: 0, scale: 0.1 },
    _drag: null,

    init() {
      try { this.enabled = localStorage.getItem('redstar_marcadores') !== '0'; } catch (_e) { /* sin storage */ }
      const modal = document.createElement('div');
      modal.id = 'bigmap';
      modal.className = 'rs-modal hidden';
      modal.innerHTML = '<div class="rs-panel bigmap-panel"><div class="rs-head"><div><span class="panel-kicker">DIB · CARTOGRAFÍA</span>'
        + '<h2>Bucaramanga y área metropolitana</h2></div><button type="button" class="menu-btn small" data-close>Cerrar (M)</button></div>'
        + '<div class="bigmap-toolbar"><div class="bigmap-filters"></div><div class="bigmap-tools">'
        + '<button type="button" class="menu-btn small" data-zoom-out>−</button>'
        + '<button type="button" class="menu-btn small" data-zoom-in>+</button>'
        + '<button type="button" class="menu-btn small" data-fit>Ajustar</button>'
        + '<button type="button" class="menu-btn small" data-gps-I>Centrar GPS</button>'
        + '</div></div>'
        + '<div class="bigmap-viewport"><canvas id="bigmap-canvas"></canvas></div>'
        + '<div class="bigmap-status"></div>'
        + '<p class="rs-help">Rueda: zoom · arrastrar: desplazar · clic en un lugar o punto: fijar destino GPS · clic sobre el destino: quitarlo</p></div>';
      document.body.appendChild(modal);
      modal.querySelector('[data-close]').addEventListener('click', () => this.toggleMap(false));
      modal.querySelector('[data-zoom-in]').addEventListener('click', () => this.zoomBy(1.3));
      modal.querySelector('[data-zoom-out]').addEventListener('click', () => this.zoomBy(1 / 1.3));
      modal.querySelector('[data-fit]').addEventListener('click', () => { this.fitMap(); this.drawBigMap(); });
      modal.querySelector('[data-gps-I]').addEventListener('click', () => this.centerOnPlayer());
      const canvas = modal.querySelector('canvas');
      canvas.addEventListener('click', (e) => this.onMapClick(e));
      canvas.addEventListener('mousedown', (e) => this.onPanStart(e));
      canvas.addEventListener('mousemove', (e) => this.onPanMove(e));
      window.addEventListener('mouseup', () => { this._drag = null; canvas.classList.remove('dragging'); });
      canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
      const btn = document.getElementById('btn-bigmap');
      if (btn) btn.addEventListener('click', () => { btn.blur(); this.toggleMap(); });
      window.addEventListener('resize', () => { if (this.mapOpen) this.drawBigMap(); });
      this.ensureGpsHud();
    },

    ensureGpsHud() {
      if (document.getElementById('gps-hud')) return;
      const minimap = document.getElementById('minimap');
      const parent = minimap && minimap.parentElement;
      if (!parent) return;
      const el = document.createElement('div');
      el.id = 'gps-hud';
      el.className = 'hud-pill gps-hud hidden';
      parent.appendChild(el);
    },

    setEnabled(on) {
      this.enabled = !!on;
      try { localStorage.setItem('redstar_marcadores', on ? '1' : '0'); } catch (_e) { /* sin storage */ }
    },

    /** Siguiente objetivo del Caso 1 (el más cercano entre las pistas pendientes). */
    target() {
      const story = window.StoryManager;
      if (!story || story.isCaseSolved('caso_1') || !GameState.flags.introVista) return null;
      const city = window.MapManager && window.MapManager.city;
      const getCase = typeof story.getCase === 'function' ? story.getCase('caso_1') : null;
      if (!city || !getCase || !Array.isArray(getCase.requiredClues)) return null;
      const here = this.cityPosition();
      const hasClue = (id) => (typeof story.tienePista === 'function' ? story.tienePista(id) : false);
      const pending = getCase.requiredClues.filter((id) => CLUE_PLACES[id] && !hasClue(id));
      let goal;
      if (pending.length) {
        const dist = (id) => {
          if (GameState.interiorActual === CLUE_PLACES[id].interior) return -1;
          const d = center(city.doorways.find((x) => x.interiorId === CLUE_PLACES[id].interior));
          return d ? Math.hypot(d.x - here.x, d.y - here.y) : Infinity;
        };
        goal = CLUE_PLACES[pending.sort((a, b) => dist(a) - dist(b))[0]];
      } else {
        goal = { interior: 'casa_sospechoso', npc: 'npc_sospechoso_casa', text: 'Interroga y arresta a Mateo Valdivieso' };
        if (GameState.interiorActual === 'dib') goal = { interior: 'dib', npc: 'npc_dib_sospechoso', text: goal.text };
      }
      const door = city.doorways.find((x) => x.interiorId === goal.interior);
      const cityPoint = center(door);
      if (!cityPoint) return null;
      let local;
      if (!GameState.interiorActual) {
        local = cityPoint;
      } else if (GameState.interiorActual === goal.interior) {
        const thing = goal.zone
          ? (GameState.zonasInteractivas || []).find((z) => z.id === goal.zone)
          : (GameState.npcs || []).find((n) => n.id === goal.npc);
        local = thing ? (thing.w ? center(thing) : { x: thing.x, y: thing.y }) : null;
      } else {
        const exit = (GameState.doorways || []).find((d) => d.interiorExit);
        local = center(exit);
      }
      return local ? { x: finite(local.x, cityPoint.x), y: finite(local.y, cityPoint.y), city: cityPoint, text: goal.text } : null;
    },

    /** Posición del jugador en coordenadas de ciudad (la puerta si está dentro). */
    cityPosition() {
      if (!GameState.interiorActual) return GameState.player;
      const door = window.MapManager.city.doorways.find((d) => d.interiorId === GameState.interiorActual);
      return center(door) || GameState.player;
    },

    markers() {
      const list = [];
      const goal = this.enabled ? this.target() : null;
      if (goal) list.push({ point: goal, city: goal.city, color: '#ffd166', text: goal.text });
      if (GameState.waypoint) {
        const local = GameState.interiorActual ? null : GameState.waypoint;
        list.push({ point: local, city: GameState.waypoint, color: '#6fe7ff', text: GameState.waypoint.name || 'Destino marcado' });
      }
      return list;
    },

    /** Marcador en el mundo y flecha de borde (espacio de pantalla). */
    drawCompass(ctx, view) {
      if (GameState.inMenu) return;
      const t = performance.now() / 300;
      this.markers().forEach((m) => {
        if (!m.point) return;
        const s = window.Engine.worldToScreen(m.point.x, m.point.y);
        const meters = Math.round(Math.hypot(m.point.x - GameState.player.x, m.point.y - GameState.player.y) / 10);
        const inside = s.x > 50 && s.x < view.width - 50 && s.y > 80 && s.y < view.height - 70;
        ctx.save();
        ctx.fillStyle = m.color;
        ctx.strokeStyle = '#08101c';
        ctx.lineWidth = 2;
        if (inside) {
          ctx.translate(s.x, s.y - 46 - Math.sin(t) * 4);
          ctx.beginPath();
          ctx.moveTo(0, 9); ctx.lineTo(-7, 0); ctx.lineTo(0, -9); ctx.lineTo(7, 0);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          const cx = view.width / 2, cy = view.height / 2;
          const a = Math.atan2(s.y - cy, s.x - cx);
          const rx = Math.min(view.width * 0.36, cx - 60), ry = Math.min(view.height * 0.34, cy - 90);
          ctx.translate(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
          ctx.font = 'bold 11px "Consolas", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(meters + ' m', 0, 24);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(14, 0); ctx.lineTo(-7, -9); ctx.lineTo(-3, 0); ctx.lineTo(-7, 9);
          ctx.closePath(); ctx.stroke(); ctx.fill();
        }
        ctx.restore();
      });
    },

    syncObjective() {
      const el = document.getElementById('hud-objective');
      if (el) {
        const goal = this.enabled && !GameState.inMenu ? this.target() : null;
        const text = goal ? '◆ ' + goal.text : '';
        if (el.textContent !== text) el.textContent = text;
        el.classList.toggle('hidden', !text);
      }
      this.syncGpsHud();
    },

    syncGpsHud() {
      const el = document.getElementById('gps-hud');
      if (!el) return;
      const wp = GameState.waypoint;
      if (!wp || GameState.interiorActual || GameState.inMenu) {
        if (!el.classList.contains('hidden')) el.classList.add('hidden');
        return;
      }
      const dist = Math.round(Math.hypot(wp.x - GameState.player.x, wp.y - GameState.player.y) / 10);
      const text = '◇ GPS · ' + (wp.name || 'Destino') + ' · ' + dist + ' m';
      if (el.textContent !== text) el.textContent = text;
      el.classList.remove('hidden');
    },

    _drawPlayer(ctx, x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(finite(GameState.player.dirY, 0), finite(GameState.player.dirX, 1)));
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#04101c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(size, 0); ctx.lineTo(-size * 0.7, -size * 0.7); ctx.lineTo(-size * 0.3, 0); ctx.lineTo(-size * 0.7, size * 0.7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    },

    _dot(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#06101c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },

    drawMinimap() {
      const canvas = document.getElementById('minimap');
      if (!canvas || GameState.interiorActual || GameState.inMenu) return;
      const size = finite(canvas.clientWidth, 232);
      const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      const px = Math.round(size * dpr);
      if (!(canvas.width > 0 && canvas.height > 0)) { canvas.width = px; canvas.height = px; }
      if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const span = 3000; // unidades de mundo visibles
      const s = size / span;
      const p = GameState.player;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
      const toX = (x) => size / 2 + (x - p.x) * s;
      const toY = (y) => size / 2 + (y - p.y) * s;
      ctx.fillStyle = '#070d18';
      ctx.fillRect(0, 0, size, size);
      ctx.save();
      ctx.translate(size / 2 - p.x * s, size / 2 - p.y * s);
      ctx.scale(s, s);
      window.CityArt.drawOverview(ctx);
      ctx.restore();
      const city = window.MapManager.city;
      ctx.font = 'bold 9px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      city.landmarks.forEach((l) => {
        const x = toX(l.x), y = toY(l.y);
        if (x < 0 || y < 0 || x > size || y > size) return;
        this._dot(ctx, x, y, 3.2, l.color);
        ctx.strokeStyle = 'rgba(4,8,16,0.9)';
        ctx.lineWidth = 3;
        ctx.strokeText(l.short, x, y + 4);
        ctx.fillStyle = '#eef8ff';
        ctx.fillText(l.short, x, y + 4);
      });
      if (GameState.vehiculoComprado && !GameState.enVehiculo && GameState.vehiculoPos) {
        this._dot(ctx, toX(GameState.vehiculoPos.x), toY(GameState.vehiculoPos.y), 4, '#ffd38a');
      }
      this.markers().forEach((m) => {
        const x = Math.max(9, Math.min(size - 9, toX(m.city.x)));
        const y = Math.max(9, Math.min(size - 9, toY(m.city.y)));
        this._dot(ctx, x, y, 5.5, m.color);
      });
      this._drawPlayer(ctx, size / 2, size / 2, 8);
      ctx.fillStyle = '#6fe7ff';
      ctx.fillText('N ▲', size / 2, 4);
      const label = document.getElementById('minimap-label');
      if (label) {
        const near = city.landmarks.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        const text = near ? 'CERCA DE ' + near.short.toUpperCase() : 'BUCARAMANGA';
        if (label.textContent !== text) label.textContent = text;
      }
      this.syncGpsHud();
    },

    toggleMap(force) {
      const modal = document.getElementById('bigmap');
      const open = typeof force === 'boolean' ? force : !this.mapOpen;
      this.mapOpen = open;
      modal.classList.toggle('hidden', !open);
      GameState.keys = {};
      if (open) {
        this.buildFilters();
        this.fitMap();
        this.drawBigMap();
      }
    },

    /** Filtros por categoría (8 categorías + Todos). */
    buildFilters() {
      const bar = document.querySelector('#bigmap .bigmap-filters');
      if (!bar) return;
      const city = window.MapManager.city;
      const colors = city.categoryColors || {};
      const cats = ['Todos'].concat(city.categories || Object.keys(colors));
      bar.innerHTML = '';
      cats.forEach((cat) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bigmap-chip' + (cat === this.activeCategory ? ' active' : '');
        btn.dataset.category = cat;
        if (cat !== 'Todos') {
          const dot = document.createElement('span');
          dot.className = 'chip-dot';
          dot.style.background = colors[cat] || '#6fe7ff';
          btn.appendChild(dot);
        }
        btn.appendChild(document.createTextNode(cat));
        btn.addEventListener('click', () => {
          this.activeCategory = cat;
          bar.querySelectorAll('.bigmap-chip').forEach((c) => c.classList.toggle('active', c.dataset.category === cat));
          this.drawBigMap();
        });
        bar.appendChild(btn);
      });
    },

    canvasSize() {
      const w = Math.max(320, Math.min(1260, Math.round(window.innerWidth * 0.93 - 56)));
      const h = Math.max(260, Math.min(780, Math.round(window.innerHeight * 0.74 - 130)));
      return { w, h };
    },

    fitMap() {
      const city = window.MapManager.city;
      const { w, h } = this.canvasSize();
      const scale = Math.min(w / city.width, h / city.height);
      this.mapView = {
        scale,
        x: (city.width - w / scale) / 2,
        y: (city.height - h / scale) / 2
      };
    },

    centerOnPlayer() {
      const city = window.MapManager.city;
      const { w, h } = this.canvasSize();
      const here = this.cityPosition();
      this.mapView.x = here.x - (w / this.mapView.scale) / 2;
      this.mapView.y = here.y - (h / this.mapView.scale) / 2;
      this.clampMapView();
      this.drawBigMap();
    },

    clampMapView() {
      const city = window.MapManager.city;
      const { w, h } = this.canvasSize();
      const margin = 240;
      const maxX = city.width + margin - w / this.mapView.scale;
      const maxY = city.height + margin - h / this.mapView.scale;
      this.mapView.x = Math.max(-margin, Math.min(Math.max(-margin, maxX), this.mapView.x));
      this.mapView.y = Math.max(-margin, Math.min(Math.max(-margin, maxY), this.mapView.y));
    },

    zoomBy(factor, anchorX, anchorY) {
      const { w, h } = this.canvasSize();
      const ax = finite(anchorX, w / 2);
      const ay = finite(anchorY, h / 2);
      const city = window.MapManager.city;
      const minScale = Math.min(w / city.width, h / city.height) * 0.9;
      const maxScale = 1.6;
      const prev = this.mapView.scale;
      const next = Math.max(minScale, Math.min(maxScale, prev * factor));
      if (next === prev) return;
      this.mapView.x += ax / prev - ax / next;
      this.mapView.y += ay / prev - ay / next;
      this.mapView.scale = next;
      this.clampMapView();
      this.drawBigMap();
    },

    onWheel(e) {
      if (!this.mapOpen) return;
      e.preventDefault();
      const rect = e.target.getBoundingClientRect();
      this.zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - rect.left, e.clientY - rect.top);
    },

    onPanStart(e) {
      this._drag = { x: e.clientX, y: e.clientY, moved: 0 };
      e.target.classList.add('dragging');
    },

    onPanMove(e) {
      if (!this._drag) return;
      const dx = e.clientX - this._drag.x;
      const dy = e.clientY - this._drag.y;
      this._drag.x = e.clientX;
      this._drag.y = e.clientY;
      this._drag.moved += Math.abs(dx) + Math.abs(dy);
      this.mapView.x -= dx / this.mapView.scale;
      this.mapView.y -= dy / this.mapView.scale;
      this.clampMapView();
      this.drawBigMap();
    },

    drawBigMap() {
      const canvas = document.getElementById('bigmap-canvas');
      if (!canvas) return;
      const city = window.MapManager.city;
      const { w, h } = this.canvasSize();
      const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      const view = this.mapView;
      const scale = finite(view.scale, 0.1) > 0 ? view.scale : 0.1;
      const toX = (x) => (x - view.x) * scale;
      const toY = (y) => (y - view.y) * scale;
      this.minimapScale = scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0b1422';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(-view.x * scale, -view.y * scale);
      ctx.scale(scale, scale);
      window.CityArt.drawOverview(ctx);
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineJoin = 'round';
      const placed = [];
      const write = (text, x, y, color, font, optional) => {
        if (x < -80 || x > w + 80 || y < -20 || y > h + 30) return;
        ctx.font = font;
        ctx.strokeStyle = 'rgba(4,8,16,0.92)';
        ctx.lineWidth = 3.5;
        const half = ctx.measureText(text).width / 2 + 3;
        const cx = Math.max(half, Math.min(w - half, x));
        const box = [cx - half, y - 1, cx + half, y + 14];
        if (optional && placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1])) return;
        placed.push(box);
        ctx.strokeText(text, cx, y);
        ctx.fillStyle = color;
        ctx.fillText(text, cx, y);
      };
      const active = this.activeCategory;
      city.landmarks.forEach((l) => {
        if (active !== 'Todos' && l.category !== active) return;
        const x = toX(l.x), y = toY(l.y);
        if (x < -30 || y < -30 || x > w + 30 || y > h + 30) return;
        this._dot(ctx, x, y, 5, l.color || '#6fe7ff');
        write(l.short, x, y + 7, '#ffffff', 'bold 12px "Segoe UI", Arial, sans-serif', true);
      });
      this.markers().forEach((m) => {
        const x = toX(m.city.x), y = toY(m.city.y);
        if (x < -30 || y < -30 || x > w + 30 || y > h + 30) return;
        this._dot(ctx, x, y, 8, m.color);
        write(m.text, x, y + 13, m.color, 'bold 12px "Segoe UI", Arial, sans-serif', true);
      });
      city.districtLabels.forEach((d) => write(d.text, toX(d.x), toY(d.y), 'rgba(200,220,240,0.62)', '10px "Consolas", monospace', true));
      const here = this.cityPosition();
      this._drawPlayer(ctx, toX(here.x), toY(here.y), 10);
      write('TÚ', toX(here.x), toY(here.y) - 25, '#ffffff', 'bold 11px "Segoe UI", Arial, sans-serif', true);

      const status = document.querySelector('#bigmap .bigmap-status');
      if (status) {
        const wp = GameState.waypoint;
        const dist = wp ? Math.round(Math.hypot(wp.x - here.x, wp.y - here.y) / 10) : 0;
        status.textContent = 'Filtro: ' + active + ' · Zoom ' + Math.round((scale * 1000)) + '%'
          + (wp ? ' · GPS: ' + (wp.name || 'Destino') + ' (' + dist + ' m)' : ' · Sin destino GPS');
      }
    },

    onMapClick(e) {
      if (this._drag && this._drag.moved > 6) return;
      const rect = e.target.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const view = this.mapView;
      const city = window.MapManager.city;
      const x = Math.max(40, Math.min(city.width - 40, view.x + sx / view.scale));
      const y = Math.max(40, Math.min(city.height - 40, view.y + sy / view.scale));
      // Priorizar lugares visibles del filtro activo
      let best = null, bestD = 20;
      city.landmarks.forEach((l) => {
        if (this.activeCategory !== 'Todos' && l.category !== this.activeCategory) return;
        const d = Math.hypot(toScreenX(l.x, view) - sx, toScreenY(l.y, view) - sy);
        if (d < bestD) { bestD = d; best = l; }
      });
      const wp = GameState.waypoint;
      const target = best ? { x: best.x, y: best.y, name: best.short } : { x, y, name: 'Punto marcado' };
      if (wp && Math.hypot(wp.x - target.x, wp.y - target.y) < 120) {
        GameState.waypoint = null;
      } else {
        GameState.waypoint = target;
      }
      this.drawBigMap();
      this.syncGpsHud();
    },

    // ---------------- Feedback ----------------
    banner(kind, title, detail, poseCol) {
      const el = document.getElementById('fx-banner');
      if (!el) return;
      el.className = 'fx-banner ' + kind;
      el.querySelector('strong').textContent = title;
      el.querySelector('span').innerHTML = esc(detail);
      window.Sprites.paint(el.querySelector('canvas'), 'andres', 2, poseCol);
      // Reinicia la animación CSS
      void el.offsetWidth;
      el.classList.add('show');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => el.classList.add('hidden'), 3200);
    },

    clue(clue) {
      this.banner('clue', clue.redStar ? '★ ESTRELLA ROJA' : 'PISTA REGISTRADA', clue.titulo, 1);
    },

    contradiction(detail) {
      this.banner('contra', '¡CONTRADICCIÓN!', detail, 0);
      const audio = window.AudioManager;
      if (audio && audio.playClue) setTimeout(() => audio.playClue(), 170);
    }
  };

  function toScreenX(x, view) { return (x - view.x) * view.scale; }
  function toScreenY(y, view) { return (y - view.y) * view.scale; }

  window.Guide = Guide;
})();
