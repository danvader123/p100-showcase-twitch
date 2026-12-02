/* Configuration View: cada streamer ajusta el carrusel, elige qué personajes se muestran, su orden
   y el encuadre (zoom y posición) de cada retrato, con vista previa.
   Dentro de Twitch se guarda en el Configuration Service (segmento broadcaster, versión "1"), por canal.
   Fuera de Twitch se guarda en localStorage solo para pruebas locales.

   Formato guardado (compacto para no superar los 5 KB de Twitch):
   { durationSec, transition, transitionMs, mode, categories, autoplay,
     characters: [ "id", ["id", zoom, x, y], ... ] }   // en orden; array solo si difiere del paquete */
(function () {
  const BASE = '../../'; // el build lo convierte en '' (config.html en la raíz del paquete)
  const $ = id => document.getElementById(id);
  const ext = window.Twitch && window.Twitch.ext;
  const LOCAL_KEY = 'dbd-prestige-showcase:config-preview';
  const SEGMENT_VERSION = '1';
  const MAX_BYTES = 5000; // límite del segmento de configuración de Twitch (5 KB)

  let catalog = null;
  let defaults = null;      // data/collection.json del paquete
  let order = [];           // ids de todos los personajes, en el orden del carrusel
  let selected = new Set(); // ids seleccionados
  let adjust = {};          // id → { scale, positionX, positionY }
  let editingId = null;     // personaje abierto en el editor del retrato
  let filterCat = 'all';
  let applied = false;      // si ya se cargó la configuración guardada del canal

  function show(text, kind) {
    $('msg').textContent = text;
    $('msg').dataset.kind = kind || '';
  }
  const markUnsaved = () => show('Hay cambios sin guardar.', '');

  // ---------- Ajustes del carrusel ----------
  function readCarousel() {
    return {
      durationSec: $('dur').value,
      transition: $('transition').value,
      transitionMs: $('transition-ms').value,
      mode: $('mode').value,
      categories: ['survivor', 'killer'].filter(k => $('cat-' + k).checked),
      autoplay: $('autoplay').checked
    };
  }

  function fillCarousel(c) {
    $('dur').value = c.durationSec;
    $('transition').value = c.transition;
    $('transition-ms').value = c.transitionMs;
    $('mode').value = c.mode;
    $('cat-survivor').checked = c.categories.includes('survivor');
    $('cat-killer').checked = c.categories.includes('killer');
    $('autoplay').checked = c.autoplay;
  }

  // ---------- Valores del paquete ----------
  const packaged = id => DBDConfiguration.sanitizeAdjust((defaults.characters || {})[id] || {});
  const sameAdjust = (a, b) => a.scale === b.scale && a.positionX === b.positionX && a.positionY === b.positionY;
  const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

  function defaultSelection() {
    const entries = catalog.characters.map((c, i) => ({ id: c.id, i, e: (defaults.characters || {})[c.id] || {} }));
    entries.sort((a, b) => (Number(a.e.order) || a.i + 1) - (Number(b.e.order) || b.i + 1) || a.i - b.i);
    return {
      order: entries.map(x => x.id),
      selected: new Set(entries.filter(x => x.e.selected !== false).map(x => x.id))
    };
  }

  // ---------- Configuración guardada ----------
  function readStored() {
    try {
      const seg = ext && ext.configuration && ext.configuration.broadcaster;
      if (seg && seg.content) return JSON.parse(seg.content);
      if (!ext) return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
    } catch (err) {
      console.warn('[DBD] Configuración guardada no válida:', err.message);
    }
    return null;
  }

  // Entrada de la lista guardada: "id" o ["id", zoom, x, y]
  function parseEntry(e) {
    if (typeof e === 'string') return { id: e };
    if (Array.isArray(e) && typeof e[0] === 'string') {
      return { id: e[0], adj: DBDConfiguration.sanitizeAdjust({ scale: e[1], positionX: e[2], positionY: e[3] }) };
    }
    return null;
  }

  function applyStored() {
    if (!catalog || !defaults) return;
    const stored = readStored();
    const base = defaultSelection();
    fillCarousel(DBDConfiguration.validateCarousel({ ...(defaults.carousel || {}), ...(stored || {}) }).data);

    adjust = {};
    for (const c of catalog.characters) adjust[c.id] = packaged(c.id);

    if (stored && Array.isArray(stored.characters)) {
      const known = new Set(base.order);
      const entries = stored.characters.map(parseEntry).filter(e => e && known.has(e.id));
      const chosen = entries.map(e => e.id);
      entries.forEach(e => { if (e.adj) adjust[e.id] = e.adj; });
      order = [...chosen, ...base.order.filter(id => !chosen.includes(id))];
      selected = new Set(chosen);
    } else {
      order = base.order;
      selected = base.selected;
    }
    applied = applied || !!stored;
    if (!editingId || !order.includes(editingId)) editingId = order.find(id => selected.has(id)) || order[0];
    renderList();
    renderEditor();
  }

  // ---------- Lista de personajes ----------
  const byId = id => catalog.characters.find(c => c.id === id);

  function visibleIds() {
    const q = $('search').value.trim().toLowerCase();
    const status = $('filter-status').value;
    return order.filter(id => {
      const c = byId(id);
      if (filterCat !== 'all' && c.category !== filterCat) return false;
      const label = DBDConfiguration.displayName(c).toLowerCase();
      if (q && !label.includes(q) && !c.name.toLowerCase().includes(q)) return false;
      if (status === 'selected' && !selected.has(id)) return false;
      if (status === 'unselected' && selected.has(id)) return false;
      return true;
    });
  }

  function iconButton(label, title, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'icon-btn';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', onClick);
    return b;
  }

  function move(id, dir) {
    const i = order.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    markUnsaved();
    renderList();
  }

  function renderList() {
    const ul = $('character-list');
    ul.textContent = '';
    const ids = visibleIds();
    $('list-count').textContent = `${selected.size}/${catalog.characters.length} seleccionados · ${ids.length} visibles`;

    for (const id of ids) {
      const c = byId(id);
      const li = document.createElement('li');
      li.className = 'char-row' + (selected.has(id) ? '' : ' is-off') + (id === editingId ? ' is-editing' : '');
      li.title = 'Pulsa para ajustar el retrato';
      li.addEventListener('click', ev => {
        if (ev.target.closest('input, button')) return;
        openEditor(id);
      });

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selected.has(id);
      cb.setAttribute('aria-label', `Mostrar ${c.name}`);
      cb.addEventListener('change', () => {
        if (cb.checked) selected.add(id); else selected.delete(id);
        markUnsaved();
        renderList();
      });

      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'name-btn';
      name.textContent = DBDConfiguration.displayName(c);
      name.title = name.textContent;
      name.addEventListener('click', () => openEditor(id));

      const badge = document.createElement('span');
      badge.className = `badge ${c.category}`;
      badge.textContent = c.category === 'survivor' ? 'S' : 'A';
      badge.title = c.category === 'survivor' ? 'Superviviente' : 'Asesino';

      li.append(cb, name, badge,
        iconButton('▲', `Subir ${c.name}`, () => move(id, -1)),
        iconButton('▼', `Bajar ${c.name}`, () => move(id, 1)));
      ul.appendChild(li);
    }

    if (!ids.length) {
      const li = document.createElement('li');
      li.className = 'muted empty';
      li.textContent = 'Sin resultados.';
      ul.appendChild(li);
    }
  }

  function setVisible(value) {
    for (const id of visibleIds()) {
      if (value) selected.add(id); else selected.delete(id);
    }
    markUnsaved();
    renderList();
  }

  // ---------- Editor del retrato ----------
  function openEditor(id) {
    editingId = id;
    renderList();
    renderEditor();
  }

  function renderPreview() {
    const c = byId(editingId);
    const host = $('preview');
    host.textContent = '';
    host.appendChild(DBDComposition.build(DBDConfiguration.slideFor(c, { ...adjust[editingId], selected: true, order: 1 }), { base: BASE }));
  }

  function renderEditor() {
    if (!editingId) return;
    const c = byId(editingId);
    const a = adjust[editingId];
    const included = selected.has(editingId) ? '' : ' · no se muestra en el carrusel';
    $('edit-name').textContent = `${DBDConfiguration.displayName(c)} · ${c.category === 'survivor' ? 'Superviviente' : 'Asesino'}${included}`;
    $('scale').value = a.scale;
    $('posx').value = a.positionX;
    $('posy').value = a.positionY;
    $('out-scale').textContent = `${a.scale.toFixed(2)}×`;
    $('out-x').textContent = a.positionX;
    $('out-y').textContent = a.positionY;
    renderPreview();
  }

  function setAdjust(patch) {
    adjust[editingId] = DBDConfiguration.sanitizeAdjust({ ...adjust[editingId], ...patch });
    markUnsaved();
    renderEditor();
  }

  // ---------- Guardar ----------
  function buildPayload(carousel) {
    const characters = order.filter(id => selected.has(id)).map(id => {
      const a = adjust[id];
      if (sameAdjust(a, packaged(id))) return id;
      return [id, round(a.scale, 2), round(a.positionX, 1), round(a.positionY, 1)];
    });
    return JSON.stringify({ ...carousel, characters });
  }

  function save(e) {
    e.preventDefault();
    const v = DBDConfiguration.validateCarousel(readCarousel());
    if (!v.ok) { show(v.errors.join(' '), 'error'); return; }
    if (!selected.size) { show('Selecciona al menos un personaje.', 'error'); return; }

    const payload = buildPayload(v.data);
    if (new TextEncoder().encode(payload).length > MAX_BYTES) {
      show('La configuración supera el tamaño máximo que permite Twitch. Restablece los ajustes de algunos retratos.', 'error');
      return;
    }

    if (ext && ext.configuration && typeof ext.configuration.set === 'function') {
      ext.configuration.set('broadcaster', SEGMENT_VERSION, payload);
      show(`Guardado: ${selected.size} personajes. El panel se actualiza solo.`, 'ok');
    } else {
      try {
        localStorage.setItem(LOCAL_KEY, payload);
        show('Guardado en este navegador (fuera de Twitch, solo para pruebas).', 'ok');
      } catch (err) {
        show('No se pudo guardar la configuración.', 'error');
      }
    }
  }

  // ---------- Inicio ----------
  $('cfg-form').addEventListener('submit', save);
  $('cfg-form').addEventListener('change', ev => { if (ev.target.closest('.cfg-grid > section:first-child')) markUnsaved(); });
  $('reset').addEventListener('click', () => {
    const base = defaultSelection();
    order = base.order;
    selected = base.selected;
    for (const c of catalog.characters) adjust[c.id] = packaged(c.id);
    renderList();
    renderEditor();
    show('Selección y ajustes restablecidos. Pulsa Guardar para aplicarlos.', '');
  });
  $('search').addEventListener('input', () => catalog && renderList());
  $('filter-status').addEventListener('change', () => catalog && renderList());
  document.querySelectorAll('.segmented .seg').forEach(b => b.addEventListener('click', () => {
    filterCat = b.dataset.cat;
    document.querySelectorAll('.segmented .seg').forEach(x => x.classList.toggle('is-active', x === b));
    if (catalog) renderList();
  }));
  $('btn-select-all').addEventListener('click', () => setVisible(true));
  $('btn-select-none').addEventListener('click', () => setVisible(false));

  $('scale').addEventListener('input', () => setAdjust({ scale: Number($('scale').value) }));
  $('posx').addEventListener('input', () => setAdjust({ positionX: Number($('posx').value) }));
  $('posy').addEventListener('input', () => setAdjust({ positionY: Number($('posy').value) }));
  $('zoom-in').addEventListener('click', () => setAdjust({ scale: adjust[editingId].scale + 0.05 }));
  $('zoom-out').addEventListener('click', () => setAdjust({ scale: adjust[editingId].scale - 0.05 }));
  $('reset-scale').addEventListener('click', () => setAdjust({ scale: packaged(editingId).scale }));
  $('reset-pos').addEventListener('click', () => {
    const p = packaged(editingId);
    setAdjust({ positionX: p.positionX, positionY: p.positionY });
  });

  // Twitch avisa cuando la configuración del canal está disponible (y si cambia)
  try {
    if (ext && ext.configuration && ext.configuration.onChanged) {
      ext.configuration.onChanged(() => { if (!applied) applyStored(); });
    }
  } catch (err) { /* fuera de Twitch */ }

  (async function start() {
    try {
      [catalog, defaults] = await Promise.all([
        DBDStorage.fetchJSON(BASE + 'data/characters.json'),
        DBDStorage.fetchJSON(BASE + 'data/collection.json')
      ]);
    } catch (err) {
      show('No se pudo cargar el catálogo de personajes.', 'error');
      return;
    }
    applyStored();
  })();
})();
