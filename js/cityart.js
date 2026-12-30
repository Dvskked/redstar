/**
 * RED STAR - Arte procedural de la ciudad: texturas, árboles, edificios,
 * semáforos, tráfico y vista general para minimapa / mapa grande.
 */
(function () {
  'use strict';

  const patterns = {};
  let treeSprite = null;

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

    /** Vista general (coordenadas del mundo) para minimapa y mapa grande. */
    drawOverview(ctx) {
      const city = window.MapManager.city;
      ctx.fillStyle = '#17243a';
      ctx.fillRect(0, 0, city.width, city.height);
      const colors = { road: '#5a6c86', park: '#2a7a4e', campus: '#2f7a70', plaza: '#4a586e', stadium: '#2b9457' };
      city.decorations.forEach((d) => {
        if (!colors[d.type]) return;
        ctx.fillStyle = colors[d.type];
        ctx.fillRect(d.x, d.y, d.w, d.h);
      });
      city.obstacles.forEach((b) => {
        if (b.type !== 'building') return;
        ctx.fillStyle = b.kind === 'hospital' ? '#d9676b' : (b.color || (b.label ? '#8aa6cc' : '#31486a'));
        ctx.fillRect(b.x, b.y, b.w, b.h);
      });
    }
  };

  // ----------------------------------------------------------
  // Tráfico ambiental (no sólido): carriles, semáforos y distancia
  // ----------------------------------------------------------
  const Traffic = {
    cars: [],
    time: 0,

    build() {
      const city = window.MapManager.city;
      const { carreras, avenidas } = city.grid;
      const colors = ['#c94f4f', '#d8b14a', '#4f86c9', '#c9d3de', '#4fae84', '#8a6fc4', '#e07a3f'];
      let n = 0;
      const add = (axis, lane, dir, len, offset) => {
        this.cars.push({ axis, lane, dir, len, pos: offset, speed: 90 + rnd(n + 5) * 60, color: colors[n % colors.length] });
        n++;
      };
      avenidas.forEach((y, i) => {
        for (let k = 0; k < 4; k++) {
          add('h', y + 82, 1, city.width, (k * city.width) / 4 + i * 370);
          add('h', y + 28, -1, city.width, (k * city.width) / 4 + i * 610 + 500);
        }
      });
      carreras.forEach((x, i) => {
        for (let k = 0; k < 3; k++) {
          add('v', x + 25, 1, city.height, (k * city.height) / 3 + i * 290);
          add('v', x + 75, -1, city.height, (k * city.height) / 3 + i * 530 + 400);
        }
      });
      this.cars.forEach((c) => { c.pos %= c.len; });
    },

    update(dt) {
      if (!this.cars.length) this.build();
      this.time += dt;
      if (GameState.interiorActual) return;
      const { carreras, avenidas } = window.MapManager.city.grid;
      const horizontalGreen = (this.time % 12) < 6;
      const p = GameState.player;
      this.cars.forEach((c) => {
        const crossings = c.axis === 'h' ? carreras : avenidas;
        const size = c.axis === 'h' ? 100 : 110;
        const red = horizontalGreen !== (c.axis === 'h');
        let blocked = false;
        if (red) {
          for (let i = 0; i < crossings.length; i++) {
            const stop = c.dir > 0 ? crossings[i] - 46 : crossings[i] + size + 46;
            const gap = (stop - c.pos) * c.dir;
            if (gap >= 0 && gap < 14) { blocked = true; break; }
          }
        }
        const along = c.axis === 'h' ? p.x : p.y;
        const across = c.axis === 'h' ? p.y : p.x;
        const ahead = (along - c.pos) * c.dir;
        if (Math.abs(across - c.lane) < 34 && ahead > 0 && ahead < 95) blocked = true;
        for (let i = 0; !blocked && i < this.cars.length; i++) {
          const o = this.cars[i];
          if (o === c || o.axis !== c.axis || o.lane !== c.lane) continue;
          const d = (o.pos - c.pos) * c.dir;
          if (d > 0 && d < 74) blocked = true;
        }
        if (!blocked) c.pos = (c.pos + c.speed * c.dir * dt + c.len) % c.len;
      });
    },

    draw(ctx) {
      if (GameState.interiorActual) return;
      const v = CityArt.viewRect(80);
      this.cars.forEach((c) => {
        const x = c.axis === 'h' ? c.pos : c.lane;
        const y = c.axis === 'h' ? c.lane : c.pos;
        if (!CityArt.visible(v, x - 30, y - 30, 60, 60)) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(c.axis === 'h' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2));
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-23, -9, 52, 25);
        ctx.fillStyle = c.color;
        ctx.fillRect(-26, -13, 52, 26);
        ctx.fillStyle = 'rgba(12,22,36,0.82)';
        ctx.fillRect(4, -10, 10, 20);
        ctx.fillRect(-17, -10, 7, 20);
        ctx.fillStyle = '#ffeab0';
        ctx.fillRect(23, -11, 3, 6);
        ctx.fillRect(23, 5, 3, 6);
        ctx.fillStyle = '#ff5050';
        ctx.fillRect(-26, -11, 3, 5);
        ctx.fillRect(-26, 6, 3, 5);
        ctx.restore();
      });
    }
  };

  window.CityArt = CityArt;
  window.Traffic = Traffic;
})();
