/**
 * RED STAR - Arte procedural de la ciudad: texturas, árboles, edificios,
 * semáforos, tráfico y vista general para minimapa / mapa grande.
 */
(function () {
  'use strict';

  const patterns = {};
  let treeSprite = null;
  let overviewCache = null;
  let overviewKey = '';

  function rnd(seed) {
    const v = Math.sin(seed * 91.7 + 13.1) * 43758.5453;
    return v - Math.floor(v);
  }

  function makeTexture(name) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const base = { asphalt: '#2b3240', sidewalk: '#3c495a', grass: '#1f4a34', ground: '#1a2536', campus: '#2a4a40' }[name];
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 128);
    const grain = name === 'sidewalk' ? 90 : 420;
    for (let i = 0; i < grain; i++) {
      const light = rnd(i + 3) > 0.5;
      g.fillStyle = name === 'grass' || name === 'campus'
        ? (light ? 'rgba(150,220,140,0.16)' : 'rgba(0,25,10,0.28)')
        : (light ? 'rgba(210,225,245,0.10)' : 'rgba(0,0,0,0.20)');
      const size = 1 + Math.floor(rnd(i + 7) * 2);
      g.fillRect(rnd(i) * 126, rnd(i + 1) * 126, size, name === 'grass' ? size + 2 : size);
    }
    if (name === 'sidewalk') {
      g.strokeStyle = 'rgba(10,18,30,0.35)';
      for (let p = 0; p <= 128; p += 32) {
        g.beginPath(); g.moveTo(p + 0.5, 0); g.lineTo(p + 0.5, 128); g.stroke();
        g.beginPath(); g.moveTo(0, p + 0.5); g.lineTo(128, p + 0.5); g.stroke();
      }
    }
    return c;
  }

  function makeTree() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const blob = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    blob(37, 39, 22, 'rgba(0,0,0,0.32)');
    blob(31, 30, 22, '#245a3a');
    blob(22, 27, 12, '#2f7048');
    blob(39, 24, 13, '#34794c');
    blob(31, 39, 12, '#2b6641');
    blob(27, 21, 6, '#53996a');
    return c;
  }

  const ROOFS = ['#34475f', '#4a3f52', '#5a4038', '#2f5055', '#4d4a3a', '#3b4568', '#55384a'];

  const CityArt = {
    pattern(ctx, name) {
      if (!patterns[name]) patterns[name] = makeTexture(name);
      return ctx.createPattern(patterns[name], 'repeat');
    },

    tree(ctx, x, y, r) {
      if (!treeSprite) treeSprite = makeTree();
      ctx.drawImage(treeSprite, x - r, y - r, r * 2, r * 2);
    },

    viewRect(margin) {
      const vis = window.Engine.getVisibleWorldSize();
      const m = margin || 0;
      return { x: GameState.camera.x - m, y: GameState.camera.y - m, w: vis.width + m * 2, h: vis.height + m * 2 };
    },

    visible(v, x, y, w, h) {
      return x + w >= v.x && x <= v.x + v.w && y + h >= v.y && y <= v.y + v.h;
    },

    /** Texto con tamaño constante en pantalla, sobre una placa legible. */
    tag(ctx, text, x, y, color, size) {
      const zoom = window.Engine.getZoom();
      const px = (size || 12) / zoom;
      ctx.save();
      ctx.font = 'bold ' + px.toFixed(1) + 'px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width + px;
      ctx.fillStyle = 'rgba(5,10,18,0.80)';
      ctx.fillRect(x - w / 2, y - px * 0.8, w, px * 1.6);
      ctx.fillStyle = color || '#eaf6ff';
      ctx.fillText(text, x, y + px * 0.05);
      ctx.restore();
    },

    drawBuilding(ctx, b, index) {
      const roof = b.color || (b.kind === 'hospital' ? '#6a4652' : ROOFS[Math.floor(rnd(b.x + b.y + index) * ROOFS.length)]);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(b.x + 9, b.y + 11, b.w, b.h);
      ctx.fillStyle = roof;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(b.x, b.y, b.w, 7);
      ctx.strokeStyle = 'rgba(190,220,250,0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.30)';
      ctx.strokeRect(b.x + 9, b.y + 11, Math.max(0, b.w - 18), Math.max(0, b.h - 34));
      // Equipos de azotea
      ctx.fillStyle = 'rgba(180,200,220,0.22)';
      if (b.w > 90 && b.h > 90) {
        ctx.fillRect(b.x + 20, b.y + 22, 24, 16);
        ctx.fillRect(b.x + b.w - 46, b.y + 30, 20, 20);
      }
      // Fachada con ventanas encendidas
      ctx.fillStyle = 'rgba(8,14,24,0.55)';
      ctx.fillRect(b.x + 3, b.y + b.h - 19, b.w - 6, 16);
      for (let wx = b.x + 10, i = 0; wx < b.x + b.w - 16; wx += 20, i++) {
        ctx.fillStyle = rnd(b.x + i * 3) > 0.55 ? 'rgba(255,214,140,0.75)' : 'rgba(120,170,220,0.25)';
        ctx.fillRect(wx, b.y + b.h - 15, 9, 8);
      }
      if (b.kind === 'hospital') {
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - 24, s = 42;
        ctx.fillStyle = '#ff6e6e';
        ctx.fillRect(cx - s * 0.25, cy - s, s * 0.5, s * 2);
        ctx.fillRect(cx - s, cy - s * 0.25, s * 2, s * 0.5);
      }
      if (b.label) this.tag(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 18, '#eaf6ff', 12);
    },

    drawLight(ctx, d, time) {
      const horizontalGreen = (time % 12) < 6;
      ctx.fillStyle = '#0b0f16';
      ctx.fillRect(d.x - 6, d.y - 11, 12, 22);
      ctx.fillStyle = horizontalGreen === (d.axis === 'h') ? '#5dff9b' : '#ff5f5f';
      ctx.beginPath();
      ctx.arc(d.x, horizontalGreen === (d.axis === 'h') ? d.y + 4 : d.y - 4, 3.6, 0, Math.PI * 2);
      ctx.fill();
    },

    /** Variante izquierda de tag(), para rótulos de distrito anclados al borde izquierdo. */
    tagLeft(ctx, text, x, y, color, size) {
      const zoom = window.Engine.getZoom();
      const px = (size || 12) / zoom;
      ctx.save();
      ctx.font = 'bold ' + px.toFixed(1) + 'px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width + px;
      ctx.fillStyle = 'rgba(5,10,18,0.78)';
      ctx.fillRect(x - px * 0.4, y - px * 0.8, w, px * 1.6);
      ctx.fillStyle = color || '#eaf6ff';
      ctx.fillText(text, x + px * 0.1, y + px * 0.05);
      ctx.restore();
    },

    /** Vista general (coordenadas del mundo) para minimapa y mapa grande, cacheada. */
    drawOverview(ctx) {
      const city = window.MapManager.city;
      const scale = 0.1;
      const key = city.id + ':' + city.width + 'x' + city.height + ':' + city.decorations.length;
      if (!overviewCache || overviewKey !== key) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(city.width * scale));
        c.height = Math.max(1, Math.round(city.height * scale));
        const g = c.getContext('2d');
        g.scale(scale, scale);
        g.fillStyle = '#17243a';
        g.fillRect(0, 0, city.width, city.height);
        const colors = { road: '#5a6c86', park: '#2a7a4e', campus: '#2f7a70', plaza: '#4a586e', stadium: '#2b9457', sidewalk: '#34435b' };
        city.decorations.forEach((d) => {
          if (d.type === 'elevated') {
            g.save();
            g.strokeStyle = '#7c8ea8';
            g.lineWidth = d.width;
            g.beginPath(); g.moveTo(d.x1, d.y1); g.lineTo(d.x2, d.y2); g.stroke();
            g.restore();
            return;
          }
          if (!colors[d.type]) return;
          g.fillStyle = colors[d.type];
          g.fillRect(d.x, d.y, d.w, d.h);
        });
        city.obstacles.forEach((b) => {
          if (b.type !== 'building') return;
          g.fillStyle = b.kind === 'hospital' ? '#d9676b' : (b.color || (b.label ? '#8aa6cc' : '#31486a'));
          g.fillRect(b.x, b.y, b.w, b.h);
        });
        overviewCache = c;
        overviewKey = key;
      }
      ctx.drawImage(overviewCache, 0, 0, city.width, city.height);
    }
  };

  // ----------------------------------------------------------
  // Tráfico ambiental (no sólido): carriles, semáforos y distancia
  // ----------------------------------------------------------
  const Traffic = {
    cars: [],
    time: 0,
    _density: '',

    build() {
      const city = window.MapManager.city;
      const grid = city.grid || {};
      const carreras = grid.vertical || (Array.isArray(grid.carreras) && typeof grid.carreras[0] === 'number'
        ? grid.carreras.map((x) => ({ x, width: 100, center: x + 50 })) : grid.carreras || []);
      const avenidas = grid.horizontal || (Array.isArray(grid.avenidas) && typeof grid.avenidas[0] === 'number'
        ? grid.avenidas.map((y) => ({ y, width: 110, center: y + 55 })) : grid.avenidas || []);
      const elevated = grid.elevated || [];
      const rand = (n) => {
        const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      const colors = ['#c94f4f', '#d8b14a', '#4f86c9', '#c9d3de', '#4fae84', '#8a6fc4', '#e07a3f'];
      let n = 0;
      const pickType = (seed) => {
        const r = rand(seed * 13 + 7);
        if (r < 0.16) return 'taxi';
        if (r < 0.27) return 'moto';
        if (r < 0.36) return 'metrolinea';
        if (r < 0.46) return 'buseta';
        return 'car';
      };
      const add = (axis, lane, dir, len, offset, extra) => {
        const type = pickType(n + 3);
        const size = {
          car: { len: 64, wid: 32, speed: 95 + rand(n + 5) * 60 },
          taxi: { len: 64, wid: 32, speed: 100 + rand(n + 5) * 65 },
          moto: { len: 34, wid: 18, speed: 120 + rand(n + 5) * 75 },
          buseta: { len: 96, wid: 34, speed: 70 + rand(n + 5) * 35 },
          metrolinea: { len: 122, wid: 36, speed: 62 + rand(n + 5) * 30 }
        }[type];
        this.cars.push(Object.assign({
          axis, lane, dir, len, pos: offset,
          speed: size.speed,
          type,
          length: size.len,
          width: size.wid,
          color: type === 'taxi' ? '#f2c230' : (type === 'metrolinea' ? '#2ba57a' : (type === 'buseta' ? '#e3ebf2' : colors[n % colors.length])),
          densitySlot: n,
          crossingCooldown: 0
        }, extra || {}));
        n++;
      };
      // Mano derecha: carriles calculados desde el ancho real de cada eje
      avenidas.forEach((r, i) => {
        const w = r.width || 110;
        const y0 = r.y != null ? r.y : r.center - w / 2;
        for (let k = 0; k < 6; k++) {
          add('h', y0 + w * 0.74, 1, city.width, (k * city.width) / 5 + i * 370);
          add('h', y0 + w * 0.26, -1, city.width, (k * city.width) / 5 + i * 610 + 500);
        }
      });
      carreras.forEach((r, i) => {
        const w = r.width || 100;
        const x0 = r.x != null ? r.x : r.center - w / 2;
        for (let k = 0; k < 5; k++) {
          add('v', x0 + w * 0.26, 1, city.height, (k * city.height) / 4 + i * 290);
          add('v', x0 + w * 0.74, -1, city.height, (k * city.height) / 4 + i * 530 + 400);
        }
      });
      // Corredores elevados (diagonales)
      elevated.forEach((seg, si) => {
        const L = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
        const nx = -(seg.y2 - seg.y1) / L;
        const ny = (seg.x2 - seg.x1) / L;
        for (let k = 0; k < 5; k++) {
          add('d', -seg.width * 0.24, 1, L, (k * L) / 5 + si * 220, { seg: si, nx, ny });
          add('d', seg.width * 0.24, -1, L, (k * L) / 5 + si * 220 + 380, { seg: si, nx, ny });
        }
      });
      this.cars.forEach((c) => { c.pos = (c.pos % c.len + c.len) % c.len; });
    },

    /** Posición y orientación en pantalla/mundo de un vehículo (ejes h, v y d). */
    carPose(c) {
      if (c.axis === 'd') {
        const seg = (window.MapManager.city.grid.elevated || [])[c.seg];
        const L = c.len;
        const t = L ? c.pos / L : 0;
        const baseAngle = Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1);
        return {
          x: seg.x1 + (seg.x2 - seg.x1) * t + c.nx * c.lane,
          y: seg.y1 + (seg.y2 - seg.y1) * t + c.ny * c.lane,
          angle: baseAngle + (c.dir > 0 ? 0 : Math.PI)
        };
      }
      return {
        x: c.axis === 'h' ? c.pos : c.lane,
        y: c.axis === 'h' ? c.lane : c.pos,
        angle: c.axis === 'h' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
      };
    },

    activeDensity() {
      const settings = GameState.settings || {};
      const d = settings.trafficDensity || 'normal';
      return d === 'low' ? 0.42 : (d === 'high' ? 1 : 0.75);
    },

    inDirection(c, along) {
      return ((along - c.pos) * c.dir % c.len + c.len) % c.len;
    },

    update(dt) {
      if (!this.cars.length) this.build();
      this.time += dt;
      if (GameState.interiorActual) return;
      const map = window.MapManager;
      const grid = map.city.grid || {};
      const carreras = grid.vertical || grid.carreras || [];
      const avenidas = grid.horizontal || grid.avenidas || [];
      const horizontalGreen = (this.time % 14) < 7;
      const p = GameState.player;
      const keep = this.activeDensity();
      // Posiciones de autos del jugador y NPCs para evitar atropellarlos / atascarlos
      const playerInCar = !!GameState.enVehiculo;
      const npcs = GameState.npcs || [];
      const crossCentersH = carreras.map((v) => (v.center != null ? v.center : v + 50));
      const crossCentersV = avenidas.map((v) => (v.center != null ? v.center : v + 55));
      const crossWidthH = carreras.map((v) => v.width || 100);
      const crossWidthV = avenidas.map((v) => v.width || 110);

      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        const bucket = ((c.densitySlot * 37) % 100) / 100;
        if (bucket > keep) continue;

        const isH = c.axis === 'h';
        const isV = c.axis === 'v';
        const crossings = isH ? carreras : avenidas;
        const crossCenters = isH ? crossCentersH : crossCentersV;
        const crossWidths = isH ? crossWidthH : crossWidthV;
        const red = horizontalGreen !== isH;
        let blocked = false;

        // Semáforos / detenciones en esquinas (solo vías a nivel)
        if (red && (isH || isV)) {
          const stopLine = isH ? 46 : 42;
          const edge = isH ? 'x' : 'y';
          for (let j = 0; j < crossings.length; j++) {
            const r = crossings[j];
            const start = r[edge] != null ? r[edge] : (r.center - (r.width || (isH ? 100 : 110)) / 2);
            const stop = c.dir > 0 ? start - stopLine : start + (r.width || (isH ? 100 : 110)) + stopLine;
            const gap = (stop - c.pos) * c.dir;
            if (gap >= -4 && gap < c.speed * dt + 14) { blocked = true; break; }
          }
        }
        // Evitar invadir el cruce si otro vehiculo viene en sentido perpendicular
        if (!blocked && (isH || isV)) {
          const nearCross = crossCenters.some((v, j) => Math.abs(c.pos - v) < crossWidths[j] / 2 + c.length / 2 + 14);
          if (nearCross) {
            for (let k = 0; k < this.cars.length; k++) {
              const o = this.cars[k];
              if (o === c || o.axis === c.axis || o.axis === 'd') continue;
              const bucketO = ((o.densitySlot * 37) % 100) / 100;
              if (bucketO > keep) continue;
              const oCenters = o.axis === 'h' ? crossCentersH : crossCentersV;
              const oWidths = o.axis === 'h' ? crossWidthH : crossWidthV;
              const approaching = oCenters.some((v, j) => Math.abs(o.pos - v) < oWidths[j] / 2 + o.length / 2 + 14);
              if (approaching && horizontalGreen === (o.axis === 'h')) { blocked = true; break; }
            }
          }
        }

        // Distancia de seguridad con el vehículo que va delante en el mismo carril
        if (!blocked) {
          for (let k = 0; k < this.cars.length; k++) {
            const o = this.cars[k];
            if (o === c || o.axis !== c.axis || o.lane !== c.lane || o.seg !== c.seg) continue;
            const bucketO = ((o.densitySlot * 37) % 100) / 100;
            if (bucketO > keep) continue;
            const d = (o.pos - c.pos) * c.dir;
            if (d > 0 && d < (c.length + o.length) / 2 + 18) { blocked = true; break; }
          }
        }

        // Peatones en cebra: ceder antes de avanzar (solo vías a nivel)
        if (!blocked && (isH || isV) && typeof map.isCrosswalk === 'function') {
          for (let k = 0; k < npcs.length; k++) {
            const npc = npcs[k];
            if (npc.culled) continue;
            const along = isH ? npc.x : npc.y;
            const across = isH ? npc.y : npc.x;
            if (Math.abs(across - c.lane) > c.width / 2 + 10) continue;
            if (!map.isCrosswalk(npc.x, npc.y)) continue;
            const ahead = (along - c.pos) * c.dir;
            if (ahead > 0 && ahead < c.length / 2 + 46) { blocked = true; break; }
          }
        }

        // Auto del jugador: si va a pie, frenar antes de toparlo; si conduce, ceder suavemente
        if (!blocked && p) {
          const pose = this.carPose(c);
          const dx = p.x - pose.x;
          const dy = p.y - pose.y;
          const ahead = dx * Math.cos(pose.angle) + dy * Math.sin(pose.angle);
          const side = -dx * Math.sin(pose.angle) + dy * Math.cos(pose.angle);
          if (Math.abs(side) < c.width / 2 + (playerInCar ? 16 : 14)
            && ahead > 0 && ahead < (c.length + (playerInCar ? 60 : 0)) / 2 + 44) blocked = true;
        }

        if (!blocked) c.pos = (c.pos + c.speed * c.dir * dt + c.len) % c.len;
      }
    },

    draw(ctx) {
      if (GameState.interiorActual) return;
      const v = CityArt.viewRect(160);
      const keep = this.activeDensity();
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        const bucket = ((c.densitySlot * 37) % 100) / 100;
        if (bucket > keep) continue;
        const pose = this.carPose(c);
        if (!CityArt.visible(v, pose.x - c.length, pose.y - c.length, c.length * 2, c.length * 2)) continue;
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(pose.angle);
        const L = c.length, W = c.width;
        // Sombra
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        this._roundRect(ctx, -L/2 + 3, -W/2 + 4, L, W, 4);
        ctx.fill();

        if (c.type === 'moto') {
          ctx.fillStyle = '#121a26';
          this._roundRect(ctx, -L/2, -W/2, L, W, 4);
          ctx.fill();
          ctx.fillStyle = c.color;
          this._roundRect(ctx, -L/2 + 4, -W/2 + 2, L - 9, W - 4, 3);
          ctx.fill();
          ctx.fillStyle = '#dbe8f7';
          ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffeab0';
          ctx.fillRect(L/2 - 4, -4, 3, 3);
          ctx.fillStyle = '#ff5050';
          ctx.fillRect(-L/2, -3, 2, 6);
        } else if (c.type === 'metrolinea' || c.type === 'buseta') {
          ctx.fillStyle = c.color;
          this._roundRect(ctx, -L/2, -W/2, L, W, 5);
          ctx.fill();
          ctx.strokeStyle = c.type === 'metrolinea' ? '#78e0c0' : '#3e7ab5';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          if (c.type === 'metrolinea') {
            ctx.fillStyle = '#1b6f9c';
            ctx.fillRect(-L/2 + 2, -W/2, L - 4, W * 0.32);
            ctx.fillStyle = '#0f2333';
            for (let wx = -L/2 + 10; wx < L/2 - 14; wx += 16) ctx.fillRect(wx, -W/2 + 4, 11, 6);
          }
          ctx.fillStyle = 'rgba(12,22,36,0.8)';
          for (let wx = -L/2 + 10; wx < L/2 - 14; wx += 16) ctx.fillRect(wx, 1, 11, W * 0.32);
          ctx.fillStyle = '#ffe8b0';
          ctx.fillRect(L/2 - 4, -W/2 + 3, 3, 6);
          ctx.fillRect(L/2 - 4, W/2 - 9, 3, 6);
          ctx.fillStyle = '#ff5050';
          ctx.fillRect(-L/2, -W/2 + 3, 3, 6);
          ctx.fillRect(-L/2, W/2 - 9, 3, 6);
          if (c.type === 'metrolinea') {
            ctx.fillStyle = '#d7fff0';
            ctx.font = 'bold 7px "Consolas", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('METROLÍNEA', 0, W/2 - 3);
          }
        } else {
          // auto / taxi
          ctx.fillStyle = c.color;
          this._roundRect(ctx, -L/2, -W/2, L, W, 5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(10,18,28,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = 'rgba(12,22,36,0.82)';
          this._roundRect(ctx, -8, -W/2 + 3, 22, W - 6, 3);
          ctx.fill();
          this._roundRect(ctx, -L/2 + 8, -W/2 + 3, 10, W - 6, 2);
          ctx.fill();
          if (c.type === 'taxi') {
            ctx.fillStyle = '#191b1f';
            ctx.fillRect(-4, -6, 12, 12);
            ctx.fillStyle = '#fff2b0';
            ctx.fillRect(-2, -4, 8, 8);
          }
          ctx.fillStyle = '#ffeab0';
          ctx.fillRect(L/2 - 4, -W/2 + 3, 4, 6);
          ctx.fillRect(L/2 - 4, W/2 - 9, 4, 6);
          ctx.fillStyle = '#ff5050';
          ctx.fillRect(-L/2, -W/2 + 3, 3, 6);
          ctx.fillRect(-L/2, W/2 - 9, 3, 6);
        }
        ctx.restore();
      }
    },

    collisionBoxes() {
      if (GameState.interiorActual) return [];
      const keep = this.activeDensity();
      const boxes = [];
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        if (((c.densitySlot * 37) % 100) / 100 > keep) continue;
        const pose = this.carPose(c);
        const w = Math.abs(Math.cos(pose.angle)) * c.length + Math.abs(Math.sin(pose.angle)) * c.width;
        const h = Math.abs(Math.sin(pose.angle)) * c.length + Math.abs(Math.cos(pose.angle)) * c.width;
        boxes.push({ x: pose.x - w / 2, y: pose.y - h / 2, w, h });
      }
      return boxes;
    },

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  };

  window.CityArt = CityArt;
  window.Traffic = Traffic;
})();
