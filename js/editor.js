/* Lógica del administrador: dashboard, lista, editor individual, carrusel, simulador, import/export. */
(async function () {
  const $ = id => document.getElementById(id);
  const BASE = '';
  let catalog = null;
  let collection = null;
  let selectedId = null;
  let sim = null;
  let simPending = false;

  function log(msg, kind = 'info') {
    const box = $('log');
    box.textContent = msg;
    box.dataset.kind = kind;
  }

  function setDirty(v) { $('dirty').hidden = !v; }

  function persist(message) {
    if (DBDStorage.write(collection)) {
      setDirty(false);
      log(message || 'Guardado en este navegador. Exporta el JSON para publicarlo.', 'ok');
    } else {
      log('No se pudo guardar en el navegador. Exporta el JSON como copia de seguridad.', 'error');
    }
  }

  const entry = id => collection.characters[id];
  const charByIndex = () => catalog.characters;
  const currentSlides = () => DBDConfiguration.buildSlides(catalog, collection);
  const carouselOpts = () => ({
    durationSec: collection.carousel.durationSec,
    transition: collection.carousel.transition,
    transitionMs: collection.carousel.transitionMs,
    autoplay: collection.carousel.autoplay,
    base: BASE,
    onChange: slide => { $('sim-name').textContent = slide ? slide.name : 'Sin personajes seleccionados'; }
  });

  function sortedCatalog() {
    return catalog.characters
      .map((c, i) => ({ c, i }))
      .sort((a, b) => entry(a.c.id).order - entry(b.c.id).order || a.i - b.i)
      .map(x => x.c);
  }

  function afterChange() {
    setDirty(true);
    renderDashboard();
    renderList();
    scheduleSim();
  }

  function renderDashboard() {
    const sel = cat => catalog.characters.filter(c => c.category === cat && entry(c.id).selected).length;
    $('stat-total').textContent = catalog.characters.length;
    $('stat-survivors').textContent = sel('survivor');
    $('stat-killers').textContent = sel('killer');
    $('stat-carousel').textContent = currentSlides().length;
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
    const list = sortedCatalog();
    const i = list.findIndex(c => c.id === id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((c, k) => { entry(c.id).order = k + 1; });
    afterChange();
  }

  let filterCat = 'all';

  // Personajes que pasan los filtros actuales, en orden del carrusel
  function visibleChars() {
    const q = $('search').value.trim().toLowerCase();
    const status = $('filter-status').value;
    return sortedCatalog().filter(c => {
      if (filterCat !== 'all' && c.category !== filterCat) return false;
      if (q && !DBDConfiguration.displayName(c).toLowerCase().includes(q) && !c.name.toLowerCase().includes(q)) return false;
      const sel = entry(c.id).selected;
      if (status === 'selected' && !sel) return false;
      if (status === 'unselected' && sel) return false;
      return true;
    });
  }

  function setSelection(value) {
    const list = visibleChars();
    if (!list.length) return;
    list.forEach(c => { entry(c.id).selected = value; });
    afterChange();
    log(`${value ? 'Seleccionados' : 'Quitados'} ${list.length} personajes.`, 'ok');
  }

  function renderList() {
    const ul = $('character-list');
    ul.textContent = '';
    const list = visibleChars();
    const selectedCount = catalog.characters.filter(c => entry(c.id).selected).length;
    $('list-count').textContent = `${selectedCount}/${catalog.characters.length} seleccionados · ${list.length} visibles`;

    list.forEach(c => {
      const e = entry(c.id);
      const li = document.createElement('li');
      li.className = 'char-row' + (c.id === selectedId ? ' is-selected' : '') + (e.selected ? '' : ' is-off');
      li.title = 'Pulsa para editar';
      li.addEventListener('click', ev => {
        if (ev.target.closest('input, button')) return;
        selectChar(c.id);
      });

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = e.selected;
      cb.setAttribute('aria-label', `Incluir ${c.name} en el carrusel`);
      cb.addEventListener('change', () => { e.selected = cb.checked; afterChange(); });

      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'name-btn';
      name.textContent = DBDConfiguration.displayName(c);
      name.title = DBDConfiguration.displayName(c);
      name.addEventListener('click', () => selectChar(c.id));

      const badge = document.createElement('span');
      badge.className = `badge ${c.category}`;
      badge.textContent = c.category === 'survivor' ? 'S' : 'A';
      badge.title = c.category === 'survivor' ? 'Superviviente' : 'Asesino';

      li.append(
        cb, name, badge,
        iconButton('▲', `Subir ${c.name}`, () => move(c.id, -1)),
        iconButton('▼', `Bajar ${c.name}`, () => move(c.id, 1))
      );
      ul.appendChild(li);
    });

    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'muted empty';
      li.textContent = 'Sin resultados.';
      ul.appendChild(li);
    }
  }

  function selectChar(id) {
    selectedId = id;
    renderList();
    renderEditor();
  }

  function renderEditor() {
    const c = catalog.characters.find(x => x.id === selectedId);
    $('editor-empty').hidden = !!c;
    $('editor').hidden = !c;
    if (!c) return;
    const e = entry(c.id);
    const pending = c.nameEs ? '' : ' · nombre en español pendiente de verificar (*)';
    $('editor-name').textContent = `${DBDConfiguration.displayName(c)} · ${c.category === 'survivor' ? 'Superviviente' : 'Asesino'} (${c.name})${pending}`;
    $('scale').value = e.scale;
    $('posx').value = e.positionX;
    $('posy').value = e.positionY;
    updateOutputs();
    renderEditorPreview();
  }

  function updateOutputs() {
    const e = entry(selectedId);
    $('out-scale').textContent = `${e.scale.toFixed(2)}×`;
    $('out-x').textContent = e.positionX;
    $('out-y').textContent = e.positionY;
  }

  function renderEditorPreview() {
    const host = $('editor-preview');
    host.textContent = '';
    const c = catalog.characters.find(x => x.id === selectedId);
    if (!c) return;
    const slide = DBDConfiguration.slideFor(c, entry(c.id));
    host.appendChild(DBDComposition.build(slide, { base: BASE }));
  }

  function onSlider() {
    if (!selectedId) return;
    const e = entry(selectedId);
    e.scale = Number($('scale').value);
    e.positionX = Number($('posx').value);
    e.positionY = Number($('posy').value);
    updateOutputs();
    setDirty(true);
    renderEditorPreview();
    scheduleSim();
  }

  function setScale(v) {
    entry(selectedId).scale = DBDConfiguration.sanitizeAdjust({ scale: v }).scale;
    renderEditor();
    setDirty(true);
    scheduleSim();
  }

  function resetScale() {
    const def = DBDConfiguration.defaultCollection(catalog).characters[selectedId];
    entry(selectedId).scale = def.scale;
    renderEditor(); setDirty(true); scheduleSim();
  }

  function resetPosition() {
    const def = DBDConfiguration.defaultCollection(catalog).characters[selectedId];
    entry(selectedId).positionX = def.positionX;
    entry(selectedId).positionY = def.positionY;
    renderEditor(); setDirty(true); scheduleSim();
  }

  // Simulador: se reconstruye en el siguiente frame para agrupar cambios seguidos
  function scheduleSim() {
    if (simPending) return;
    simPending = true;
    requestAnimationFrame(() => { simPending = false; renderSimulator(); });
  }

  function renderSimulator() {
    const slides = currentSlides();
    const el = $('sim');
    if (!sim) {
      sim = new DBDCarousel(el, slides, carouselOpts());
    } else {
      sim.configure(slides, carouselOpts());
    }
    el.dataset.transition = sim.el.dataset.transition;
    $('sim-toggle').textContent = sim.paused ? 'Reanudar' : 'Pausar';
    if (!slides.length) $('sim-name').textContent = 'Sin personajes seleccionados';
  }

  function renderCarouselForm() {
    const c = collection.carousel;
    $('dur').value = c.durationSec;
    $('transition').value = c.transition;
    $('transition-ms').value = c.transitionMs;
    $('mode').value = c.mode;
    $('cat-survivor').checked = c.categories.includes('survivor');
    $('cat-killer').checked = c.categories.includes('killer');
    $('autoplay').checked = c.autoplay;
  }

  function onCarouselForm() {
    const raw = {
      durationSec: $('dur').value,
      transition: $('transition').value,
      transitionMs: $('transition-ms').value,
      mode: $('mode').value,
      categories: ['survivor', 'killer'].filter(k => $('cat-' + k).checked),
      autoplay: $('autoplay').checked
    };
    const v = DBDConfiguration.validateCarousel(raw);
    collection.carousel = v.data;
    renderCarouselForm();
    setDirty(true);
    if (!v.ok) log(v.errors.join(' '), 'error');
    afterChange();
  }

  function renderAll() {
    renderDashboard();
    renderList();
    renderCarouselForm();
    renderEditor();
    scheduleSim();
  }

  function download(name, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try {
        parsed = JSON.parse(reader.result);
      } catch (err) {
        log(`JSON no válido: ${err.message}`, 'error');
        return;
      }
      const v = DBDConfiguration.validate(parsed, catalog);
      if (!v.ok) {
        log(`Importación rechazada: ${v.errors.join(' ')}`, 'error');
        return;
      }
      if (!window.confirm('Esto reemplazará la configuración actual de este navegador. ¿Continuar?')) return;
      collection = v.data;
      persist(v.warnings.length ? `Importado con avisos: ${v.warnings.join(' ')}` : 'Importación correcta.');
      renderAll();
    };
    reader.readAsText(file);
  }

  async function init() {
    try {
      catalog = await DBDStorage.fetchJSON('data/characters.json');
    } catch (err) {
      const isFile = location.protocol === 'file:';
      const msg = isFile
        ? 'El administrador se ha abierto como archivo (file://) y el navegador bloquea la carga de los datos. Ábrelo con un servidor: ejecuta "npm run serve" en la carpeta del proyecto y entra en http://localhost:8080/admin.html, o usa GitHub Pages.'
        : `No se pudo cargar el catálogo (data/characters.json): ${err.message}`;
      log(msg, 'error');
      const ul = $('character-list');
      ul.textContent = '';
      const li = document.createElement('li');
      li.className = 'load-error';
      li.textContent = msg;
      ul.appendChild(li);
      return;
    }

    let source = DBDStorage.read();
    if (!source) {
      try { source = await DBDStorage.fetchJSON('data/collection.json'); } catch (err) { source = {}; }
    }
    const v = DBDConfiguration.validate(source, catalog);
    collection = v.data;
    if (!v.ok) log(`Avisos al cargar: ${v.errors.join(' ')}`, 'error');
    else if (v.warnings.length) log(v.warnings.join(' '), 'info');

    // Eventos
    $('search').addEventListener('input', renderList);
    $('filter-status').addEventListener('change', renderList);
    document.querySelectorAll('.segmented .seg').forEach(b => b.addEventListener('click', () => {
      filterCat = b.dataset.cat;
      document.querySelectorAll('.segmented .seg').forEach(x => x.classList.toggle('is-active', x === b));
      renderList();
    }));
    $('btn-select-all').addEventListener('click', () => setSelection(true));
    $('btn-select-none').addEventListener('click', () => setSelection(false));
    $('scale').addEventListener('input', onSlider);
    $('posx').addEventListener('input', onSlider);
    $('posy').addEventListener('input', onSlider);
    $('btn-zoom-in').addEventListener('click', () => setScale(entry(selectedId).scale + 0.05));
    $('btn-zoom-out').addEventListener('click', () => setScale(entry(selectedId).scale - 0.05));
    $('btn-reset-scale').addEventListener('click', resetScale);
    $('btn-reset-pos').addEventListener('click', resetPosition);
    $('btn-save-char').addEventListener('click', () => persist(`Configuración de ${catalog.characters.find(c => c.id === selectedId).name} guardada.`));
    $('carousel-form').addEventListener('change', onCarouselForm);
    $('sim-prev').addEventListener('click', () => sim && sim.prev());
    $('sim-next').addEventListener('click', () => sim && sim.next());
    $('sim-toggle').addEventListener('click', () => {
      if (!sim) return;
      sim.toggle();
      $('sim-toggle').textContent = sim.paused ? 'Reanudar' : 'Pausar';
    });
    $('btn-save').addEventListener('click', () => persist());
    $('btn-export').addEventListener('click', () => {
      download('collection.json', JSON.stringify(collection, null, 2));
      log('Exportado. Sustituye data/collection.json en el repositorio y vuelve a publicar.', 'ok');
    });
    $('file-import').addEventListener('change', e => {
      const f = e.target.files[0];
      if (f) importFile(f);
      e.target.value = '';
    });
    $('btn-reset').addEventListener('click', async () => {
      if (!window.confirm('Se descartarán los cambios guardados en este navegador. ¿Restablecer?')) return;
      let defaults;
      try { defaults = await DBDStorage.fetchJSON('data/collection.json'); } catch (err) { defaults = {}; }
      collection = DBDConfiguration.validate(defaults, catalog).data;
      DBDStorage.clear();
      setDirty(false);
      renderAll();
      log('Restablecido a data/collection.json.', 'ok');
    });

    renderAll();
    // Sin resaltado de selección al inicio: el primer personaje queda seleccionado para editar
    const first = sortedCatalog()[0];
    if (first) selectChar(first.id);
  }

  init().catch(err => {
    console.error('[DBD] Error al iniciar el administrador:', err);
    log(`Error al iniciar: ${err.message}. Recarga la página con Ctrl+F5.`, 'error');
  });
})();
