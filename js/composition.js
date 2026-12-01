/* Composición de un personaje en capas (de atrás hacia delante):
   1 fondo · 2 retrato · 3 luz · 4 marco de brazos · 5 brillo · 6 emblema · 7 nombre.
   Emblema: se usa p100-emblem.png si existe; si no, la insignia original p100-emblem.svg. */
const DBDComposition = (() => {
  const BACKGROUND_SRC = 'assets/backgrounds/background.webp';
  const FRAME_SRC = 'assets/prestige/entity-elements/frame-arms.png';
  // Emblema: primero el PNG que aporte el responsable del proyecto; si no existe, la insignia SVG original
  const EMBLEM_SRC = 'assets/prestige/prestige-100/p100-emblem.png';
  const EMBLEM_FALLBACK = 'assets/prestige/prestige-100/p100-emblem.svg';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function build(slide, opts = {}) {
    const base = opts.base || '';
    const el = document.createElement('article');
    el.className = 'p100-card';
    el.dataset.id = slide.id;
    el.setAttribute('aria-label', slide.name);

    const x = Number(slide.positionX) || 0;
    const y = Number(slide.positionY) || 0;
    const s = Number(slide.scale) || 1;
    const label = slide.displayName || slide.name;

    el.innerHTML =
      `<div class="layer background"><img alt="" src="${esc(base + BACKGROUND_SRC)}"></div>` +
      `<div class="layer portrait"><img alt="${esc(slide.name)}" src="${esc(base + slide.portrait)}" ` +
      `style="--px:${x};--py:${y};--ps:${s}"></div>` +
      '<div class="layer light"></div>' +
      `<div class="layer frame-art"><img alt="" src="${esc(base + FRAME_SRC)}"></div>` +
      '<div class="layer sheen"></div>' +
      `<div class="layer nameplate"><span>${esc(label)}</span></div>` +
      `<div class="layer emblem"><img alt="Prestigio 100" src="${esc(base + EMBLEM_SRC)}"></div>`;

    const bind = (sel, cls) => {
      const target = el.querySelector(sel.split(' ')[0]);
      el.querySelector(`${sel} img`).addEventListener('error', () => target.classList.add(cls));
    };
    bind('.background', 'is-missing');
    bind('.frame-art', 'is-missing');
    bind('.portrait', 'is-missing');
    const emblemImg = el.querySelector('.emblem img');
    emblemImg.addEventListener('error', () => {
      if (!emblemImg.dataset.fallback) {
        emblemImg.dataset.fallback = '1';
        emblemImg.src = base + EMBLEM_FALLBACK;
      } else {
        el.querySelector('.emblem').classList.add('is-missing');
      }
    });

    return el;
  }

  return { build };
})();
