/* Panel Viewer: lee el catálogo y la colección del paquete, aplica la configuración del broadcaster
   (ajustes del carrusel y, si existe, su lista de personajes) y ejecuta el carrusel.
   Cada canal tiene su propia configuración en el Configuration Service de Twitch. */
(function () {
  const BASE = '../../'; // el build (scripts/build-extension.mjs) lo convierte en '' (viewer.html en la raíz)
  const stage = document.getElementById('stage');
  const status = document.getElementById('status');
  const ext = window.Twitch && window.Twitch.ext;
  let catalog = null;
  let collection = null;
  let carousel = null;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.body.classList.add('low-power');
  }

  function showStatus(text) {
    status.textContent = text;
    status.hidden = false;
  }

  function broadcasterConfig() {
    try {
      const seg = ext && ext.configuration && ext.configuration.broadcaster;
      return seg && seg.content ? JSON.parse(seg.content) : {};
    } catch (err) {
      console.warn('[DBD] Configuración del broadcaster no válida:', err.message);
      return {};
    }
  }

  // Combina la colección del paquete con la configuración del canal y (re)construye el carrusel
  function render() {
    if (!catalog || !collection) return;
    const { characters: list, ...carouselOverride } = broadcasterConfig();

    const characters = {};
    for (const [id, entry] of Object.entries(collection.characters || {})) characters[id] = { ...entry };
    if (Array.isArray(list)) {
      // La lista del canal decide qué personajes se muestran, en qué orden y, si los trae,
      // con qué ajustes de retrato. Cada entrada es "id" o ["id", zoom, x, y].
      const entries = new Map();
      list.forEach((e, i) => {
        if (typeof e === 'string') entries.set(e, { order: i + 1 });
        else if (Array.isArray(e) && typeof e[0] === 'string') {
          entries.set(e[0], { order: i + 1, scale: e[1], positionX: e[2], positionY: e[3] });
        }
      });
      for (const c of catalog.characters) {
        const found = entries.get(c.id);
        characters[c.id] = found
          ? { ...(characters[c.id] || {}), ...found, selected: true }
          : { ...(characters[c.id] || {}), selected: false, order: 10000 };
      }
    }

    const v = DBDConfiguration.validate(
      { carousel: { ...collection.carousel, ...carouselOverride }, characters },
      catalog
    );
    if (v.errors.length) console.warn('[DBD] Avisos de configuración:', v.errors);

    const slides = DBDConfiguration.buildSlides(catalog, v.data);
    const opts = {
      durationSec: v.data.carousel.durationSec,
      transition: v.data.carousel.transition,
      transitionMs: v.data.carousel.transitionMs,
      autoplay: v.data.carousel.autoplay,
      base: BASE
    };

    if (!slides.length) {
      if (carousel) carousel.configure([], opts);
      showStatus('Sin personajes seleccionados.');
      return;
    }
    status.hidden = true;

    if (!carousel) {
      carousel = new DBDCarousel(stage, slides, opts);
      if (!document.hidden) carousel.play();
    } else {
      carousel.configure(slides, opts);
    }
  }

  // Twitch avisa cuando la configuración está disponible (también al cargar) y cuando cambia.
  // Se vuelve a dibujar el carrusel; no se recarga la página para evitar bucles.
  try {
    if (ext && ext.configuration && ext.configuration.onChanged) ext.configuration.onChanged(render);
  } catch (err) { /* fuera de Twitch */ }

  // Ahorro de recursos cuando el panel no está visible
  document.addEventListener('visibilitychange', () => {
    if (!carousel) return;
    if (document.hidden) carousel.pause(); else carousel.play();
  });

  (async function start() {
    try {
      [catalog, collection] = await Promise.all([
        DBDStorage.fetchJSON(BASE + 'data/characters.json'),
        DBDStorage.fetchJSON(BASE + 'data/collection.json')
      ]);
    } catch (err) {
      console.error('[DBD] No se pudo cargar la colección:', err);
      showStatus('No se pudo cargar la colección.');
      return;
    }
    render();
  })();
})();
