/* Carrusel de un personaje por diapositiva. Transiciones: fade, slide, zoom.
   Respeta prefers-reduced-motion y pausa cuando la pestaña no es visible (lo gestiona el llamador). */
class DBDCarousel {
  constructor(el, slides, opts = {}) {
    this.el = el;
    this.opts = {
      durationSec: 4,
      transition: 'fade',
      transitionMs: 500,
      autoplay: true,
      base: '',
      onChange: null,
      ...opts
    };
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.paused = false;
    this.timer = null;
    this.index = -1;
    this.current = null;
    this.load(slides);
    this.show(0, 1);
  }

  load(slides) {
    clearTimeout(this.timer);
    this.slidesData = slides || [];
    this.nodes = [];
    this.index = -1;
    this.el.textContent = '';
    this.el.dataset.transition = this.reduced ? 'fade' : this.opts.transition;
    this.el.style.setProperty('--t', `${this.reduced ? 0 : this.opts.transitionMs}ms`);
    this.slidesData.forEach(s => {
      const node = DBDComposition.build(s, { base: this.opts.base });
      node.classList.add('slide');
      this.el.appendChild(node);
      this.nodes.push(node);
      const img = new Image();
      img.src = this.opts.base + s.portrait; // precarga
    });
  }

  // Reconfigura sin perder la diapositiva actual si sigue existiendo
  configure(slides, opts = {}) {
    const keepId = this.current ? this.current.id : null;
    this.opts = { ...this.opts, ...opts };
    this.load(slides);
    const i = keepId ? this.slidesData.findIndex(s => s.id === keepId) : -1;
    this.show(i >= 0 ? i : 0, 1);
  }

  applyState(node, state, dir) {
    const t = this.el.dataset.transition;
    let tf = '';
    if (t === 'slide') {
      if (state === 'active') tf = 'translateX(0)';
      else if (state === 'leave') tf = `translateX(${-dir * 40}px)`;
      else tf = `translateX(${dir * 40}px)`;
    } else if (t === 'zoom') {
      if (state === 'active') tf = 'scale(1)';
      else if (state === 'leave') tf = 'scale(1.08)';
      else tf = 'scale(0.94)';
    }
    node.style.transform = tf;
  }

  show(i, dir = 1) {
    const n = this.nodes.length;
    if (!n) { this.current = null; this.emit(null); return; }
    const idx = ((i % n) + n) % n;
    const prev = this.index >= 0 ? this.nodes[this.index] : null;
    const next = this.nodes[idx];

    if (prev && prev !== next) {
      prev.classList.remove('is-active');
      this.applyState(prev, 'leave', dir);
    }
    // Colocar la entrante sin transición y luego animarla
    next.style.transition = 'none';
    this.applyState(next, 'pre', dir);
    next.classList.remove('is-active');
    void next.offsetWidth; // fuerza reflow
    next.style.transition = '';
    next.classList.add('is-active');
    this.applyState(next, 'active', dir);

    this.index = idx;
    this.current = this.slidesData[idx];
    this.emit(this.current);
    this.schedule();
  }

  schedule() {
    clearTimeout(this.timer);
    if (!this.opts.autoplay || this.paused || this.nodes.length < 2) return;
    this.timer = setTimeout(() => this.next(), this.opts.durationSec * 1000);
  }

  next() { this.show(this.index + 1, 1); }
  prev() { this.show(this.index - 1, -1); }

  play() { this.paused = false; this.schedule(); }
  pause() { this.paused = true; clearTimeout(this.timer); }
  toggle() { if (this.paused) this.play(); else this.pause(); return this.paused; }

  emit(slide) {
    if (typeof this.opts.onChange === 'function') this.opts.onChange(slide);
  }

  destroy() { clearTimeout(this.timer); }
}
