/**
 * RED STAR - Sprite sheets 4 columnas x 3 filas
 * Fila 0: caminata (mapa) · Fila 1: retratos · Fila 2: poses.
 * Si falta una hoja se usa Engine.drawAvatar(). Funciona abriendo index.html (file://).
 */
(function () {
  'use strict';

  const COLS = 4;
  const ROWS = 3;
  const KEYS = ['andres', 'agente_dib', 'policia', 'civil_1', 'civil_2', 'vendedor', 'sospechoso', 'redstar_shadow'];

  // Límites visibles [x0,y0,x1,y1] por celda (celdas de 288 px) de las hojas incluidas.
  // Sirven de respaldo cuando el navegador no deja leer píxeles (file://).
  const KNOWN_BOXES = {
    agente_dib: [[[77,36,211,255],[73,38,216,260],[76,36,211,255],[72,38,215,260]],[[33,36,256,257],[32,36,256,257],[33,38,256,257],[33,36,256,257]],[[80,16,197,274],[84,16,204,274],[76,17,249,274],[88,16,200,274]]],
    andres: [[[76,35,213,257],[72,40,213,265],[76,36,212,257],[74,40,216,265]],[[46,28,233,265],[47,28,233,265],[51,26,235,265],[46,27,233,265]],[[81,16,246,277],[97,17,207,277],[83,17,217,277],[99,16,187,277]]],
    civil_1: [[[85,46,227,262],[78,45,218,269],[68,46,211,262],[61,44,202,269]],[[63,28,250,263],[54,28,242,263],[45,28,257,263],[37,28,226,263]],[[68,13,245,260],[78,13,205,262],[98,14,185,261],[69,14,195,260]]],
    civil_2: [[[122,53,238,269],[94,55,221,274],[74,53,189,269],[45,56,172,274]],[[95,31,265,258],[71,31,241,258],[46,31,217,258],[20,31,197,258]],[[138,11,224,250],[107,11,236,249],[86,11,177,249],[59,11,157,250]]],
    policia: [[[69,35,219,255],[67,37,223,266],[69,35,218,255],[67,37,223,266]],[[36,25,252,262],[36,26,252,263],[36,27,252,263],[36,25,252,263]],[[88,14,195,275],[86,13,199,275],[95,15,194,275],[86,14,202,274]]]
  };

  /** Quita el fondo negro sólido conectado con los bordes de cada celda. */
  function keyBlack(data, w, h, cw, ch) {
    const px = data.data;
    const seen = new Uint8Array(w * h);
    const stack = [];
    const isBg = (i) => px[i * 4] < 22 && px[i * 4 + 1] < 22 && px[i * 4 + 2] < 22;
    const push = (x, y) => {
      const i = y * w + x;
      if (!seen[i] && isBg(i)) { seen[i] = 1; stack.push(i); }
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x % cw === 0 || y % ch === 0 || x % cw === cw - 1 || y % ch === ch - 1) push(x, y);
      }
    }
    while (stack.length) {
      const i = stack.pop();
      px[i * 4 + 3] = 0;
      const x = i % w;
      const y = (i - x) / w;
      if (x > 0) push(x - 1, y);
      if (x < w - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < h - 1) push(x, y + 1);
    }
  }

  function scanBoxes(data, w, cw, ch) {
    const px = data.data;
    const out = [];
    for (let r = 0; r < ROWS; r++) {
      out.push([]);
      for (let c = 0; c < COLS; c++) {
        let x0 = cw, y0 = ch, x1 = 0, y1 = 0;
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            if (px[((r * ch + y) * w + c * cw + x) * 4 + 3] > 20) {
              if (x < x0) x0 = x;
              if (x >= x1) x1 = x + 1;
              if (y < y0) y0 = y;
              if (y >= y1) y1 = y + 1;
            }
          }
        }
        out[r].push(x1 > x0 ? [x0, y0, x1, y1] : [0, 0, cw, ch]);
      }
    }
    return out;
  }

  const Sprites = {
    sheets: {},
    _waiting: [],

    load() {
      KEYS.forEach((key) => this._try(key, ['png', 'jpg'], 0));
    },

    _try(key, exts, i) {
      if (i >= exts.length) {
        this.sheets[key] = null; // no existe: se usará drawAvatar()
        return;
      }
      const img = new Image();
      img.onload = () => this._prepare(key, img);
      img.onerror = () => this._try(key, exts, i + 1);
      img.src = 'sprites/' + key + '_sheet.' + exts[i];
    },

    _prepare(key, img) {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const cw = Math.floor(w / COLS);
      const ch = Math.floor(h / ROWS);
      const known = KNOWN_BOXES[key];
      const sheet = {
        source: img, cw, ch,
        boxes: known ? known.map((row) => row.map((b) => [b[0] * cw / 288, b[1] * ch / 288, b[2] * cw / 288, b[3] * ch / 288])) : null,
        cutout: /\.png$/i.test(img.src) // un PNG se asume con transparencia si no se puede inspeccionar
      };
      try {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, w, h);
        if (data.data[3] > 200) {
          keyBlack(data, w, h, cw, ch);
          ctx.putImageData(data, 0, 0);
          sheet.source = canvas;
        }
        sheet.boxes = scanBoxes(data, w, cw, ch);
        sheet.cutout = true;
      } catch (_err) {
        // file:// bloquea la lectura de píxeles: se usan los límites conocidos.
      }
      this.sheets[key] = sheet;
      this._waiting.splice(0).forEach((fn) => fn());
    },

    get(key) {
      return this.sheets[key] || null;
    },

    /** Hoja que corresponde a un NPC según su rol. */
    keyFor(npc) {
      if (!npc) return 'civil_1';
      const role = npc.role;
      if (role === 'dib') return 'agente_dib';
      if (role === 'policia' || role === 'vendedor' || role === 'sospechoso') return role;
      if (role === 'informante') return 'civil_1';
      let hash = 0;
      const id = String(npc.id || npc.name || '');
      for (let i = 0; i < id.length; i++) hash = (hash + id.charCodeAt(i)) | 0;
      return hash % 2 ? 'civil_2' : 'civil_1';
    },

    /** Dibuja un cuadro de caminata con los pies en (x, feetY). Devuelve false si no hay hoja. */
    drawWalk(ctx, key, x, feetY, opts) {
      const sheet = this.get(key);
      if (!sheet || !sheet.cutout) return false;
      const o = opts || {};
      const frame = o.moving ? Math.floor((o.phase || 0) / (Math.PI / 2)) % 4 : 0;
      const row = sheet.boxes ? sheet.boxes[0] : null;
      const box = row ? row[frame] : [0, 0, sheet.cw, sheet.ch];
      const refH = row ? row[0][3] - row[0][1] : sheet.ch;
      const top = row ? Math.min(row[0][1], row[1][1], row[2][1], row[3][1]) : 0;
      const s = (o.height || 72) / refH;
      const bw = box[2] - box[0];
      const bh = box[3] - box[1];
      ctx.save();
      ctx.translate(x, feetY);
      if (o.flip) ctx.scale(-1, 1);
      ctx.drawImage(sheet.source, frame * sheet.cw + box[0], box[1], bw, bh,
        -bw * s / 2, -refH * s + (box[1] - top) * s, bw * s, bh * s);
      ctx.restore();
      return true;
    },

    /** Retrato (row = 1) o pose (row = 2) sobre un canvas propio de la interfaz. */
    paint(canvas, key, row, col, fallbackOpts) {
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const token = key + ':' + row + ':' + col;
      canvas.dataset.token = token;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (this.sheets[key] === undefined) {
        this._waiting.push(() => {
          if (canvas.dataset.token === token) this.paint(canvas, key, row, col, fallbackOpts);
        });
      }
      const sheet = this.get(key);
      if (!sheet) {
        this._fallback(ctx, canvas, key, row, fallbackOpts);
        return;
      }
      const box = sheet.boxes ? sheet.boxes[row][col] : [0, 0, sheet.cw, sheet.ch];
      const rowTop = sheet.boxes ? Math.min.apply(null, sheet.boxes[row].map((b) => b[1])) : 0;
      const rowBottom = sheet.boxes ? Math.max.apply(null, sheet.boxes[row].map((b) => b[3])) : sheet.ch;
      const bw = box[2] - box[0];
      const s = Math.min(canvas.width / bw, canvas.height / (rowBottom - rowTop));
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sheet.source, col * sheet.cw + box[0], row * sheet.ch + rowTop, bw, rowBottom - rowTop,
        (canvas.width - bw * s) / 2, canvas.height - (rowBottom - rowTop) * s, bw * s, (rowBottom - rowTop) * s);
    },

    _fallback(ctx, canvas, key, row, opts) {
      if (!window.Engine) return;
      const styles = {
        sospechoso: { coat: '#3b2a2b', coatLight: '#5b3d3e', outline: '#d35a5a', accent: '#ff8b8b' },
        vendedor: { coat: '#4b3826', coatLight: '#6d5236', outline: '#ffb87a', accent: '#ffd38a', hat: 'cap', bag: true, vest: true },
        redstar_shadow: { coat: '#05070c', coatLight: '#0b0f18', skin: '#090c13', hair: '#05070c', outline: '#ff4b4b', accent: '#ff4b4b' }
      };
      const scale = canvas.height / (row === 2 ? 58 : 48);
      window.Engine.drawAvatar(ctx, canvas.width / 2, canvas.height / 2, Math.PI / 2,
        Object.assign({}, opts, styles[key], { outline: 'rgba(160,185,215,0.35)', scale, showGaze: false, showShadow: row === 2, label: '' }));
    }
  };

  window.Sprites = Sprites;
  Sprites.load();
})();
