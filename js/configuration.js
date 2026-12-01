/* Catálogo, validación y construcción de diapositivas.
   Fuente única de verdad para viewer, configuración y administrador. */
const DBDConfiguration = (() => {
  const TRANSITIONS = ['fade', 'slide', 'zoom'];
  const MODES = ['combined', 'separated'];
  const CATEGORIES = ['survivor', 'killer'];
  const FOLDER = { survivor: 'survivors', killer: 'killers' };
  const DEFAULTS = {
    durationSec: 4,
    transition: 'fade',
    transitionMs: 500,
    mode: 'combined',
    categories: ['survivor', 'killer'],
    autoplay: true
  };
  // [mínimo, máximo, valor por defecto]
  const RANGE = {
    durationSec: [2, 60, 4],
    transitionMs: [0, 3000, 500],
    scale: [0.5, 2, 1],
    positionX: [-60, 60, 0],
    positionY: [-60, 60, 0]
  };

  function clampNumber(value, [min, max, def]) {
    if (value === undefined || value === null || value === '') return def;
    const n = Number(value);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, n));
  }

  function sanitizeAdjust(src = {}) {
    return {
      scale: clampNumber(src.scale, RANGE.scale),
      positionX: clampNumber(src.positionX, RANGE.positionX),
      positionY: clampNumber(src.positionY, RANGE.positionY)
    };
  }

  function validateCarousel(input) {
    const errors = [];
    if (input !== undefined && (typeof input !== 'object' || input === null || Array.isArray(input))) {
      errors.push('"carousel" debe ser un objeto.');
    }
    const src = (input && typeof input === 'object' && !Array.isArray(input)) ? input : {};
    const transition = TRANSITIONS.includes(src.transition) ? src.transition : DEFAULTS.transition;
    if (src.transition !== undefined && !TRANSITIONS.includes(src.transition)) {
      errors.push(`Transición no válida: ${src.transition}`);
    }
    const mode = MODES.includes(src.mode) ? src.mode : DEFAULTS.mode;
    if (src.mode !== undefined && !MODES.includes(src.mode)) {
      errors.push(`Modo no válido: ${src.mode}`);
    }
    const categories = Array.isArray(src.categories)
      ? src.categories.filter(c => CATEGORIES.includes(c))
      : DEFAULTS.categories.slice();
    if (categories.length === 0) errors.push('Debe incluirse al menos una categoría.');

    return {
      ok: errors.length === 0,
      errors,
      data: {
        durationSec: clampNumber(src.durationSec, RANGE.durationSec),
        transition,
        transitionMs: clampNumber(src.transitionMs, RANGE.transitionMs),
        mode,
        categories,
        autoplay: src.autoplay !== false
      }
    };
  }

  function validate(raw, catalog) {
    const errors = [];
    const warnings = [];
    let input = raw;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      errors.push('El archivo debe contener un objeto JSON.');
      input = {};
    }
    const carousel = validateCarousel(input.carousel);
    errors.push(...carousel.errors);

    const chars = (input.characters && typeof input.characters === 'object' && !Array.isArray(input.characters))
      ? input.characters : {};
    const known = new Set(catalog.characters.map(c => c.id));
    Object.keys(chars).forEach(id => {
      if (!known.has(id)) warnings.push(`Personaje desconocido ignorado: ${id}`);
    });

    const characters = {};
    catalog.characters.forEach((c, i) => {
      const s = (chars[c.id] && typeof chars[c.id] === 'object') ? chars[c.id] : {};
      const order = Number(s.order);
      characters[c.id] = {
        selected: s.selected !== false,
        order: Number.isFinite(order) ? order : i + 1,
        ...sanitizeAdjust(s)
      };
    });

    return {
      ok: errors.length === 0,
      errors,
      warnings,
      data: { version: 1, carousel: carousel.data, characters }
    };
  }

  function defaultCollection(catalog) {
    return validate({}, catalog).data;
  }

  // Nombre mostrado: supervivientes con nombre completo en español; asesinos solo "EL …".
  // Si falta la traducción verificada, se usa el inglés como marcador (el administrador lo indica).
  function displayName(char) {
    if (char.category === 'killer') {
      if (char.nameEs) return char.nameEs.toUpperCase();
      return 'EL ' + char.name.replace(/^The\s+/i, '').toUpperCase() + ' *';
    }
    return char.nameEs || char.name;
  }

  function slideFor(char, entry) {
    return {
      id: char.id,
      name: char.name,
      displayName: displayName(char),
      nameEs: char.nameEs || null,
      category: char.category,
      portrait: `assets/characters/${FOLDER[char.category]}/${char.id}.png`,
      scale: entry.scale,
      positionX: entry.positionX,
      positionY: entry.positionY,
      order: entry.order,
      selected: entry.selected
    };
  }

  function buildSlides(catalog, collection) {
    const cats = collection.carousel.categories;
    const picked = catalog.characters
      .filter(c => cats.includes(c.category) && collection.characters[c.id] && collection.characters[c.id].selected)
      .map(c => slideFor(c, collection.characters[c.id]))
      .sort((a, b) => a.order - b.order);

    const survivors = picked.filter(s => s.category === 'survivor');
    const killers = picked.filter(s => s.category === 'killer');
    if (collection.carousel.mode === 'separated') return [...survivors, ...killers];

    const out = [];
    const n = Math.max(survivors.length, killers.length);
    for (let i = 0; i < n; i++) {
      if (survivors[i]) out.push(survivors[i]);
      if (killers[i]) out.push(killers[i]);
    }
    return out;
  }

  return {
    TRANSITIONS, MODES, CATEGORIES, DEFAULTS,
    validateCarousel, validate, sanitizeAdjust, displayName, slideFor, buildSlides, defaultCollection
  };
})();
