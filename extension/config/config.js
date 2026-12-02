/* Configuration View: cada streamer ajusta el carrusel y elige qué personajes se muestran y en qué orden.
   Dentro de Twitch se guarda en el Configuration Service (segmento broadcaster, versión "1"), por canal.
   Fuera de Twitch se guarda en localStorage solo para pruebas locales. */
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
  let filterCat = 'all';
  let applied = false;      // si ya se cargó la configuración guardada del canal

  function show(text, kind) {
    $('msg').textContent = text;
    $('msg').dataset.kind = kind || '';
  }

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

  // Selección y orden por defecto: los de data/collection.json del paquete
  function defaultSelection() {
    const entries = catalog.characters.map((c, i) => ({ id: c.id, i, e: (defaults.characters || {})[c.id] || {} }));
    entries.sort((a, b) => (Number(a.e.order) || a.i + 1) - (Number(b.e.order) || b.i + 1) || a.i - b.i);
    return {
      order: entries.map(x => x.id),
      selected: new Set(entries.filter(x => x.e.selected !== false).map(x => x.id))
    };
  }

  function applyStored() {
    if (!catalog || !defaults) return;
    const stored = readStored();
    const base = defaultSelection();
    const carousel = DBDConfiguration.validateCarousel({ ...(defaults.carousel || {}), ...(stored || {}) }).data;
    fillCarousel(carousel);

    if (stored && Array.isArray(stored.characters)) {
      const known = new Set(base.order);
      const chosen = stored.characters.filter(id => known.has(id));
      order = [...chosen, ...base.order.filter(id => !chosen.includes(id))];
      selected = new Set(chosen);
    } else {
      order = base.order;
      selected = base.selected;
    }
    applied = applied || !!stored;
    renderList();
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
      li.className = 'char-row' + (selected.has(id) ? '' : ' is-off');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selected.has(id);
      cb.setAttribute('aria-label', `Mostrar ${c.name}`);
      cb.addEventListener('change', () => {
        if (cb.checked) selected.add(id); else selected.delete(id);
        renderList();
      });

      const name = document.createElement('span');
      name.className = 'name-btn';
      name.textContent = DBDConfiguration.displayName(c);
      name.title = name.textContent;
      name.addEventListener('click', () => cb.click());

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
    renderList();
  }

  // ---------- Guardar ----------
  function save(e) {
    e.preventDefault();
    const v = DBDConfiguration.validateCarousel(readCarousel());
    if (!v.ok) { show(v.errors.join(' '), 'error'); return; }
    if (!selected.size) { show('Selecciona al menos un personaje.', 'error'); return; }

    const payload = JSON.stringify({ ...v.data, characters: order.filter(id => selected.has(id)) });
    if (new TextEncoder().encode(payload).length > MAX_BYTES) {
      show('La configuración supera el tamaño máximo que permite Twitch.', 'error');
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
  $('reset').addEventListener('click', () => {
    const base = defaultSelection();
    order = base.order;
    selected = base.selected;
    renderList();
    show('Selección restablecida. Pulsa Guardar para aplicarla.', '');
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
