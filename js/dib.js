/**
 * RED STAR - Base de datos de expedientes del DIB.
 * La información sensible aparece a medida que avanza el caso.
 */
(function () {
  'use strict';

  const has = (id) => window.StoryManager.tienePista(id);
  const solved = () => window.StoryManager.isCaseSolved('caso_1');

  const RECORDS = [
    {
      id: 'mateo', nombre: 'Mateo Valdivieso', alias: ['M.V.', 'El Archivero'], rol: 'Sospechoso', sprite: 'sospechoso',
      estado: () => (solved() ? 'Detenido' : 'Bajo investigación'),
      cargos: () => (solved() ? ['Homicidio de Elena Vargas', 'Sustracción de archivo reservado'] : (has('c1_casa') ? ['Indiciado por el homicidio de Elena Vargas'] : ['Sin cargos formales'])),
      antecedentes: () => ['Administrador de archivo del DIB.'].concat(has('c1_bar') ? ['Las iniciales "M.V." aparecen en una servilleta del Bar El Ámbar.'] : [], has('c1_casa') ? ['Carta firmada junto a una estrella roja hallada en su casa.'] : [])
    },
    {
      id: 'elena', nombre: 'Elena Vargas', alias: ['La archivista'], rol: 'Víctima', sprite: null, estado: () => 'Fallecida',
      cargos: () => ['Ninguno'],
      antecedentes: () => ['Archivista del DIB.', 'Hallada en el Bar El Ámbar junto a una estrella roja trazada con tiza.']
    },
    {
      id: 'informante', nombre: 'Informante del Bar', alias: ['El cafetero'], rol: 'Informante', sprite: 'civil_1', estado: () => 'Colaborador',
      cargos: () => ['Ninguno'],
      antecedentes: () => ['Frecuenta el Bar El Ámbar. Fuente no confirmada del DIB.']
    },
    {
      id: 'vecino', nombre: 'Vecino de Valdivieso', alias: ['El testigo'], rol: 'Testigo', sprite: 'civil_2', estado: () => 'Colaborador',
      cargos: () => ['Ninguno'],
      antecedentes: () => ['Vive junto a la casa de Mateo Valdivieso, en Cañaveral.']
    },
    {
      id: 'taquillero', nombre: 'Taquillero de la estación', alias: ['Ventanilla 1'], rol: 'Testigo', sprite: 'civil_1', estado: () => 'Activo',
      cargos: () => ['Ninguno'],
      antecedentes: () => ['Atiende el turno nocturno de la Estación de tren.']
    },
    {
      id: 'companero', nombre: 'Compañero DIB', alias: ['Enlace de turno'], rol: 'Agente', sprite: 'agente_dib', estado: () => 'Activo',
      cargos: () => ['Ninguno'],
      antecedentes: () => ['Agente de la sede del DIB, asignado como apoyo al caso EXP-01.']
    },
    {
      id: 'andres', nombre: 'Andrés', alias: ['Detective'], rol: 'Agente', sprite: 'andres', estado: () => 'Activo',
      cargos: () => ['Ninguno'],
      antecedentes: () => ['Investigador del DIB.', 'Mantiene un tablero privado sobre Red Star.']
    },
    {
      id: 'redstar', nombre: 'Red Star', alias: ['La estrella roja'], rol: 'Sospechoso', sprite: 'redstar_shadow', estado: () => 'No identificado',
      cargos: () => ['Sin individualizar'],
      antecedentes: () => (GameState.flags.estrellaRoja ? ['Envió a Valdivieso un sobre marcado con una estrella roja.'] : ['Símbolo presente en casos sin resolver de Andrés.'])
    }
  ];

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const Dib = {
    RECORDS,
    selected: 'mateo',

    init() {
      const options = (list) => list.map((v) => '<option>' + v + '</option>').join('');
      const modal = document.createElement('div');
      modal.id = 'dibdb';
      modal.className = 'rs-modal hidden';
      modal.innerHTML = `
        <div class="rs-panel split">
          <div class="rs-head">
            <div><span class="panel-kicker">DIB · BASE DE DATOS</span><h2>Expedientes</h2></div>
            <button type="button" class="menu-btn small" data-close>Cerrar (Esc)</button>
          </div>
          <div class="rs-filters">
            <input id="dib-search" type="search" placeholder="Buscar por nombre o alias" aria-label="Buscar">
            <select id="dib-role" aria-label="Rol"><option value="">Todos los roles</option>${options(['Sospechoso', 'Víctima', 'Testigo', 'Informante', 'Agente'])}</select>
            <select id="dib-state" aria-label="Estado"><option value="">Todos los estados</option>${options(['Bajo investigación', 'Detenido', 'No identificado', 'Fallecida', 'Colaborador', 'Activo'])}</select>
          </div>
          <div class="rs-columns">
            <aside><ul class="rs-list" id="dib-list"></ul></aside>
            <section id="dib-card"></section>
          </div>
        </div>`;
      document.body.appendChild(modal);
      this.el = modal;
      modal.querySelector('[data-close]').addEventListener('click', () => this.toggle(false));
      modal.querySelectorAll('.rs-filters > *').forEach((c) => c.addEventListener('input', () => this.render()));
      const btn = document.getElementById('btn-dib');
      if (btn) btn.addEventListener('click', () => { btn.blur(); this.toggle(); });
    },

    isOpen() {
      return !this.el.classList.contains('hidden');
    },

    toggle(force) {
      const open = typeof force === 'boolean' ? force : !this.isOpen();
      this.el.classList.toggle('hidden', !open);
      GameState.keys = {};
      if (open) this.render();
      else if (document.activeElement && this.el.contains(document.activeElement)) document.activeElement.blur();
    },

    /** Guarda una declaración en el historial de la ficha. */
    record(id, text) {
      if (!Array.isArray(GameState.entrevistas)) GameState.entrevistas = [];
      if (GameState.entrevistas.some((e) => e.id === id && e.texto === text)) return;
      GameState.entrevistas.push({ id, texto: text, fecha: Date.now() });
    },

    search(query, role, state) {
      const q = norm(query || '').trim();
      return RECORDS.filter((r) => (!q || norm([r.nombre].concat(r.alias).join(' ')).includes(q))
        && (!role || r.rol === role) && (!state || r.estado() === state));
    },

    render() {
      const results = this.search(this.el.querySelector('#dib-search').value,
        this.el.querySelector('#dib-role').value, this.el.querySelector('#dib-state').value);
      if (!results.some((r) => r.id === this.selected)) this.selected = results.length ? results[0].id : null;
      const list = this.el.querySelector('#dib-list');
      list.innerHTML = '';
      results.forEach((r) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = r.id === this.selected ? 'active' : '';
        btn.innerHTML = esc(r.nombre) + '<small>' + esc(r.rol + ' · ' + r.estado()) + '</small>';
        btn.addEventListener('click', () => { this.selected = r.id; this.render(); });
        li.appendChild(btn);
        list.appendChild(li);
      });
      const card = this.el.querySelector('#dib-card');
      const r = results.find((x) => x.id === this.selected);
      if (!r) {
        card.innerHTML = '<p class="rs-help">Sin resultados con esos filtros.</p>';
        return;
      }
      const items = (arr) => '<ul>' + arr.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>';
      const talks = (GameState.entrevistas || []).filter((e) => e.id === r.id).map((e) => e.texto);
      card.innerHTML = '<div class="dib-head">' + (r.sprite ? '<canvas width="128" height="128"></canvas>' : '<div class="dib-nophoto">SIN FOTO</div>')
        + '<div><h3>' + esc(r.nombre) + '</h3><p>Alias: ' + esc(r.alias.join(', ')) + '</p><p>' + esc(r.rol) + ' · <b>' + esc(r.estado()) + '</b></p></div></div>'
        + '<h4>Cargos</h4>' + items(r.cargos()) + '<h4>Antecedentes</h4>' + items(r.antecedentes())
        + '<h4>Historial de entrevistas</h4>' + (talks.length ? items(talks) : '<p class="rs-help">Sin declaraciones registradas.</p>');
      if (r.sprite) window.Sprites.paint(card.querySelector('canvas'), r.sprite, 1, 0);
    }
  };

  window.DibDatabase = Dib;
})();
