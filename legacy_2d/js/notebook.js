/**
 * RED STAR - Cuaderno de apuntes (C). Se guarda dentro de redstar_save_v1.
 */
(function () {
  'use strict';

  const Notebook = {
    selected: null,
    armed: false,

    init() {
      const modal = document.createElement('div');
      modal.id = 'notebook';
      modal.className = 'rs-modal hidden';
      modal.innerHTML = `
        <div class="rs-panel split">
          <div class="rs-head">
            <div><span class="panel-kicker">ANDRÉS · APUNTES</span><h2>Cuaderno</h2></div>
            <button type="button" class="menu-btn small" data-close>Cerrar (Esc)</button>
          </div>
          <div class="rs-columns">
            <aside>
              <button type="button" class="menu-btn small primary" data-new>+ Nueva nota</button>
              <ul class="rs-list" id="note-list"></ul>
            </aside>
            <section id="note-editor">
              <input id="note-title" type="text" maxlength="80" placeholder="Título" aria-label="Título">
              <textarea id="note-body" maxlength="4000" placeholder="Escribe tus hipótesis, horarios, nombres…" aria-label="Contenido"></textarea>
              <div class="rs-actions">
                <span id="note-status" class="rs-help"></span>
                <button type="button" class="menu-btn small danger" data-delete>Borrar nota</button>
              </div>
            </section>
          </div>
        </div>`;
      document.body.appendChild(modal);
      this.el = modal;
      modal.querySelector('[data-close]').addEventListener('click', () => this.toggle(false));
      modal.querySelector('[data-new]').addEventListener('click', () => this.create());
      modal.querySelector('[data-delete]').addEventListener('click', (e) => this.remove(e.target));
      modal.querySelector('#note-title').addEventListener('input', () => this.edit());
      modal.querySelector('#note-body').addEventListener('input', () => this.edit());
      const btn = document.getElementById('btn-notebook');
      if (btn) btn.addEventListener('click', () => { btn.blur(); this.toggle(); });
    },

    notes() {
      if (!Array.isArray(GameState.notas)) GameState.notas = [];
      return GameState.notas;
    },

    current() {
      return this.notes().find((n) => n.id === this.selected) || null;
    },

    isOpen() {
      return !this.el.classList.contains('hidden');
    },

    toggle(force) {
      const open = typeof force === 'boolean' ? force : !this.isOpen();
      if (!open) this.persist();
      this.el.classList.toggle('hidden', !open);
      GameState.keys = {};
      if (open) {
        if (!this.current() && this.notes().length) this.selected = this.notes()[0].id;
        this.render();
      } else if (document.activeElement && this.el.contains(document.activeElement)) {
        document.activeElement.blur();
      }
    },

    create() {
      const note = { id: 'n' + Date.now().toString(36) + Math.floor(Math.random() * 1000), titulo: '', texto: '', fecha: Date.now() };
      this.notes().unshift(note);
      this.selected = note.id;
      this.render();
      this.persist();
      this.el.querySelector('#note-title').focus();
    },

    edit() {
      const note = this.current();
      if (!note) return;
      note.titulo = this.el.querySelector('#note-title').value;
      note.texto = this.el.querySelector('#note-body').value;
      note.fecha = Date.now();
      this.renderList();
      this.status('Escribiendo…');
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this.persist(), 350);
    },

    remove(button) {
      if (!this.current()) return;
      if (!this.armed) {
        this.armed = true;
        button.textContent = '¿Confirmar borrado?';
        return;
      }
      GameState.notas = this.notes().filter((n) => n.id !== this.selected);
      this.selected = GameState.notas.length ? GameState.notas[0].id : null;
      this.render();
      this.persist();
    },

    persist() {
      clearTimeout(this._timer);
      const save = window.SaveManager;
      const ok = save && save.saveGame('cuaderno');
      this.status(ok ? 'Guardado' : 'No se pudo guardar en este navegador');
    },

    status(text) {
      this.el.querySelector('#note-status').textContent = text;
    },

    renderList() {
      const list = this.el.querySelector('#note-list');
      list.innerHTML = '';
      this.notes().forEach((n) => {
        const item = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = n.id === this.selected ? 'active' : '';
        btn.textContent = n.titulo.trim() || 'Nota sin título';
        btn.addEventListener('click', () => { this.selected = n.id; this.render(); });
        item.appendChild(btn);
        list.appendChild(item);
      });
    },

    render() {
      this.armed = false;
      this.el.querySelector('[data-delete]').textContent = 'Borrar nota';
      const note = this.current();
      this.renderList();
      const title = this.el.querySelector('#note-title');
      const body = this.el.querySelector('#note-body');
      title.value = note ? note.titulo : '';
      body.value = note ? note.texto : '';
      title.disabled = body.disabled = !note;
      this.el.querySelector('[data-delete]').disabled = !note;
      this.status(note ? '' : 'Crea tu primera nota.');
    }
  };

  window.Notebook = Notebook;
})();
