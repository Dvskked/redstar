/**
 * RED STAR - Orientación y feedback: objetivo del Caso 1, brújula,
 * minimapa, mapa grande (M) y avisos de pista / contradicción.
 */
(function () {
  'use strict';

  const CLUE_PLACES = {
    c1_bar: { interior: 'bar', zone: 'bar_informante', text: 'Registra la pista del Bar El Ámbar' },
    c1_estacion: { interior: 'estacion_tren', zone: 'estacion_anden', text: 'Revisa el andén de la Estación de tren' },
    c1_casa: { interior: 'casa_sospechoso', zone: 'sospechoso_archivo', text: 'Busca el archivo en la casa del sospechoso' }
  };

  const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const Guide = {
    enabled: true,
    mapOpen: false,
    minimapScale: 0,

    init() {
      try { this.enabled = localStorage.getItem('redstar_marcadores') !== '0'; } catch (_e) { /* sin storage */ }
      const modal = document.createElement('div');
      modal.id = 'bigmap';
      modal.className = 'rs-modal hidden';
      modal.innerHTML = '<div class="rs-panel bigmap-panel"><div class="rs-head"><div><span class="panel-kicker">DIB · CARTOGRAFÍA</span>'
        + '<h2>Bucaramanga y área metropolitana</h2></div><button type="button" class="menu-btn small" data-close>Cerrar (M)</button></div>'
        + '<canvas id="bigmap-canvas"></canvas><p class="rs-help">Clic en el mapa para marcar un destino · clic sobre la marca para quitarla</p></div>';
      document.body.appendChild(modal);
      modal.querySelector('[data-close]').addEventListener('click', () => this.toggleMap(false));
      modal.querySelector('canvas').addEventListener('click', (e) => this.onMapClick(e));
      const fx = document.createElement('div');
      fx.id = 'fx-banner';
      fx.className = 'fx-banner hidden';
      fx.innerHTML = '<canvas width="150" height="190"></canvas><div><strong></strong><span></span></div>';
      document.body.appendChild(fx);
      const btn = document.getElementById('btn-bigmap');
      if (btn) btn.addEventListener('click', () => { btn.blur(); this.toggleMap(); });
      window.addEventListener('resize', () => { if (this.mapOpen) this.drawBigMap(); });
    },

    setEnabled(on) {
      this.enabled = !!on;
      try { localStorage.setItem('redstar_marcadores', on ? '1' : '0'); } catch (_e) { /* sin storage */ }
    },

    /** Siguiente objetivo del Caso 1 (el más cercano entre las pistas pendientes). */
    target() {
      const story = window.StoryManager;
      if (!story || story.isCaseSolved('caso_1') || !GameState.flags.introVista) return null;
      const city = window.MapManager.city;
      const here = this.cityPosition();
      const pending = story.getCase('caso_1').requiredClues.filter((id) => !story.tienePista(id));
      let goal;
      if (pending.length) {
        const dist = (id) => {
          if (GameState.interiorActual === CLUE_PLACES[id].interior) return -1;
          const d = center(city.doorways.find((x) => x.interiorId === CLUE_PLACES[id].interior));
          return Math.hypot(d.x - here.x, d.y - here.y);
        };
        goal = CLUE_PLACES[pending.sort((a, b) => dist(a) - dist(b))[0]];
      } else {
        goal = { interior: 'casa_sospechoso', npc: 'npc_sospechoso_casa', text: 'Interroga y arresta a Mateo Valdivieso' };
        if (GameState.interiorActual === 'dib') goal = { interior: 'dib', npc: 'npc_dib_sospechoso', text: goal.text };
      }
      const door = city.doorways.find((x) => x.interiorId === goal.interior);
      let local;
      let cityPoint = center(door);
      if (!GameState.interiorActual) {
        local = cityPoint;
      } else if (GameState.interiorActual === goal.interior) {
        const thing = goal.zone
          ? (GameState.zonasInteractivas || []).find((z) => z.id === goal.zone)
          : (GameState.npcs || []).find((n) => n.id === goal.npc);
        local = thing ? (thing.w ? center(thing) : { x: thing.x, y: thing.y }) : null;
      } else {
        const exit = (GameState.doorways || []).find((d) => d.interiorExit);
        local = exit ? center(exit) : null;
      }
      return local ? { x: local.x, y: local.y, city: cityPoint, text: goal.text } : null;
    },

    /** Posición del jugador en coordenadas de ciudad (la puerta si está dentro). */
    cityPosition() {
      if (!GameState.interiorActual) return GameState.player;
      const door = window.MapManager.city.doorways.find((d) => d.interiorId === GameState.interiorActual);
      return door ? center(door) : GameState.player;
    },

    markers() {
      const list = [];
      const goal = this.enabled ? this.target() : null;
      if (goal) list.push({ point: goal, city: goal.city, color: '#ffd166', text: goal.text });
      if (GameState.waypoint) {
        const local = GameState.interiorActual ? null : GameState.waypoint;
        list.push({ point: local, city: GameState.waypoint, color: '#6fe7ff', text: 'Destino marcado' });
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
      if (!el) return;
      const goal = this.enabled && !GameState.inMenu ? this.target() : null;
      const text = goal ? '◆ ' + goal.text : '';
      if (el.textContent !== text) el.textContent = text;
      el.classList.toggle('hidden', !text);
    },

    _drawPlayer(ctx, x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(GameState.player.dirY, GameState.player.dirX));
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
      const size = canvas.clientWidth || 232;
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(size * dpr)) canvas.width = canvas.height = Math.round(size * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const span = 2400; // unidades de mundo visibles
      const s = size / span;
      const p = GameState.player;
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
      if (GameState.vehiculoComprado && !GameState.enVehiculo) this._dot(ctx, toX(GameState.vehiculoPos.x), toY(GameState.vehiculoPos.y), 4, '#ffd38a');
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
        const text = 'CERCA DE ' + near.short.toUpperCase();
        if (label.textContent !== text) label.textContent = text;
      }
    },

    toggleMap(force) {
      const modal = document.getElementById('bigmap');
      const open = typeof force === 'boolean' ? force : !this.mapOpen;
      this.mapOpen = open;
      modal.classList.toggle('hidden', !open);
      GameState.keys = {};
      if (open) this.drawBigMap();
    },

    drawBigMap() {
      const canvas = document.getElementById('bigmap-canvas');
      const city = window.MapManager.city;
      const scale = Math.min(Math.min(window.innerWidth * 0.9, 1400) / city.width, (window.innerHeight * 0.92 - 130) / city.height);
      const w = Math.round(city.width * scale), h = Math.round(city.height * scale);
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      this.minimapScale = scale;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      window.CityArt.drawOverview(ctx);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineJoin = 'round';
      const placed = [];
      const write = (text, x, y, color, font, optional) => {
        ctx.font = font;
        ctx.strokeStyle = 'rgba(4,8,16,0.92)';
        ctx.lineWidth = 3.5;
        const half = ctx.measureText(text).width / 2 + 3;
        const cx = Math.max(half, Math.min(w - half, x));
        // Las etiquetas secundarias se omiten si pisan otra ya dibujada
        const box = [cx - half, y - 1, cx + half, y + 14];
        if (optional && placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1])) return;
        placed.push(box);
        ctx.strokeText(text, cx, y);
        ctx.fillStyle = color;
        ctx.fillText(text, cx, y);
      };
      city.landmarks.forEach((l) => {
        this._dot(ctx, l.x * scale, l.y * scale, 5, l.color);
        write(l.short, l.x * scale, l.y * scale + 7, '#ffffff', 'bold 12px "Segoe UI", Arial, sans-serif');
      });
      this.markers().forEach((m) => {
        this._dot(ctx, m.city.x * scale, m.city.y * scale, 8, m.color);
        write(m.text, m.city.x * scale, m.city.y * scale + 13, m.color, 'bold 12px "Segoe UI", Arial, sans-serif');
      });
      city.districtLabels.forEach((d) => write(d.text, (d.x + 100) * scale, d.y * scale, 'rgba(200,220,240,0.62)', '10px "Consolas", monospace', true));
      const here = this.cityPosition();
      this._drawPlayer(ctx, here.x * scale, here.y * scale, 10);
      write('TÚ', here.x * scale, here.y * scale - 25, '#ffffff', 'bold 11px "Segoe UI", Arial, sans-serif');
    },

    onMapClick(e) {
      const rect = e.target.getBoundingClientRect();
      const x = (e.clientX - rect.left) / this.minimapScale;
      const y = (e.clientY - rect.top) / this.minimapScale;
      const wp = GameState.waypoint;
      GameState.waypoint = wp && Math.hypot(wp.x - x, wp.y - y) < 220 ? null : { x, y };
      this.drawBigMap();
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

  window.Guide = Guide;
})();
