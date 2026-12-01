/* Panel Viewer: lee el catálogo y la colección publicados, aplica la configuración del broadcaster
   si Twitch la envía, y ejecuta el carrusel. */
(function () {
  const BASE = '../../'; // el build (scripts/build-extension.mjs) lo convierte en '' (viewer.html en la raíz)
  const stage = document.getElementById('stage');
  const status = document.getElementById('status');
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
      const seg = window.Twitch && Twitch.ext && Twitch.ext.configuration && Twitch.ext.configuration.broadcaster;
      return seg && seg.content ? JSON.parse(seg.content) : {};
    } catch (err) {
      console.warn('[DBD] Configuración del broadcaster no válida:', err.message);
      return {};
    }
  }

  async function start() {
    let catalog, collection;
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

    const raw = {
      carousel: { ...collection.carousel, ...broadcasterConfig() },
      characters: collection.characters
    };
    const v = DBDConfiguration.validate(raw, catalog);
    if (v.errors.length) console.warn('[DBD] Avisos de configuración:', v.errors);

    const slides = DBDConfiguration.buildSlides(catalog, v.data);
    if (!slides.length) {
      showStatus('Sin personajes seleccionados.');
      return;
    }

    carousel = new DBDCarousel(stage, slides, {
      durationSec: v.data.carousel.durationSec,
      transition: v.data.carousel.transition,
      transitionMs: v.data.carousel.transitionMs,
      autoplay: v.data.carousel.autoplay,
      base: BASE
    });
    carousel.play();

    // Ahorro de recursos cuando el panel no está visible
    document.addEventListener('visibilitychange', () => {
      if (!carousel) return;
      if (document.hidden) carousel.pause(); else carousel.play();
    });

    // Si el broadcaster cambia la configuración, recargamos para aplicarla
    try {
      if (window.Twitch && Twitch.ext && Twitch.ext.configuration && Twitch.ext.configuration.onChanged) {
        Twitch.ext.configuration.onChanged(() => window.location.reload());
      }
    } catch (err) { /* fuera de Twitch */ }
  }

  start();
})();
