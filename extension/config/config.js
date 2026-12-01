/* Configuration View: el broadcaster ajusta el carrusel. Dentro de Twitch se envía con el Configuration Service;
   fuera de Twitch se guarda en localStorage solo para pruebas locales. */
(function () {
  const $ = id => document.getElementById(id);
  const ext = window.Twitch && window.Twitch.ext;
  const LOCAL_KEY = 'dbd-prestige-showcase:config-preview';

  function readForm() {
    return {
      durationSec: $('dur').value,
      transition: $('transition').value,
      transitionMs: $('transition-ms').value,
      mode: $('mode').value,
      categories: ['survivor', 'killer'].filter(k => $('cat-' + k).checked),
      autoplay: $('autoplay').checked
    };
  }

  function fill(c) {
    $('dur').value = c.durationSec;
    $('transition').value = c.transition;
    $('transition-ms').value = c.transitionMs;
    $('mode').value = c.mode;
    $('cat-survivor').checked = c.categories.includes('survivor');
    $('cat-killer').checked = c.categories.includes('killer');
    $('autoplay').checked = c.autoplay;
  }

  function show(text, kind) {
    const m = $('msg');
    m.textContent = text;
    m.dataset.kind = kind;
  }

  function loadCurrent() {
    let stored = null;
    try {
      if (ext && ext.configuration && ext.configuration.broadcaster && ext.configuration.broadcaster.content) {
        stored = JSON.parse(ext.configuration.broadcaster.content);
      } else {
        stored = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
      }
    } catch (err) {
      stored = null;
    }
    fill(Object.assign({}, DBDConfiguration.DEFAULTS, stored || {}));
  }

  $('cfg-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = DBDConfiguration.validateCarousel(readForm());
    if (!v.ok) { show(v.errors.join(' '), 'error'); return; }
    const payload = JSON.stringify(v.data);

    if (ext && ext.configuration && typeof ext.configuration.set === 'function') {
      // Ver docs/TWITCH-EXTENSION.md: la versión del segmento debe coincidir con la publicada.
      ext.configuration.set('broadcaster', '1', payload);
      show('Configuración enviada a Twitch.', 'ok');
    } else {
      try {
        localStorage.setItem(LOCAL_KEY, payload);
        show('Vista local guardada (fuera de Twitch no hay Configuration Service).', 'ok');
      } catch (err) {
        show('No se pudo guardar la configuración.', 'error');
      }
    }
  });

  loadCurrent();
})();
