/* cr. — sur ordinateur, mécanique de « rideau » inspirée de vincentdelhaye.fr :
   toutes les vues (le carré de marque puis chaque partie) sont épinglées au même endroit de l'écran ;
   au fil du défilement, la vue suivante se dévoile du bas vers le haut (clip-path) par-dessus la précédente,
   sans que son contenu ne bouge. Quand le défilement s'arrête près d'une vue, la page s'y pose en douceur.
   Sur mobile : défilement libre, rien de tout cela. */
(() => {
  const root = document.documentElement;
  const desk = matchMedia('(min-width: 821px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const panel = document.querySelector('[data-panel="cr"]');
  const head = document.querySelector('.cr-head');
  if (!panel || !head) return;
  const home = { parent: head.parentNode, next: head.nextSibling };
  let layers = [], spacer = null, start = 0, vh = innerHeight, timer = 0, until = 0, touching = false, frame = 0;
  const shown = new WeakSet();

  function setup() {
    vh = innerHeight;
    if (desk.matches) {
      if (head.parentNode !== panel) panel.prepend(head);              // le carré de marque devient la première vue
      root.classList.add('cr-pin');
      layers = [head, ...panel.querySelectorAll(':scope > .part')].filter(el => !el.hidden);
      if (!spacer) { spacer = document.createElement('div'); spacer.className = 'cr-pin-spacer'; spacer.setAttribute('aria-hidden', 'true'); }
      panel.append(spacer);
      spacer.style.height = layers.length * vh + 'px';                  // une hauteur d'écran de défilement par vue
      start = panel.getBoundingClientRect().top + scrollY;
    } else {
      root.classList.remove('cr-pin');
      if (head.parentNode === panel) home.parent.insertBefore(head, home.next);
      spacer?.remove();
      layers.forEach(el => { el.style.clipPath = ''; el.style.visibility = ''; });
      layers = [];
    }
    paint();
  }

  // vue j (j ≥ 1) : se dévoile entre start + (j-1)·vh et start + j·vh
  function paint() {
    frame = 0;
    if (!layers.length) return;
    const y = scrollY - start;
    layers.forEach((el, j) => {
      if (!j) return;
      const p = Math.min(1, Math.max(0, (y - (j - 1) * vh) / vh));
      el.style.clipPath = `inset(${((1 - p) * 100).toFixed(3)}% 0 0 0)`;
      el.style.visibility = p > 0 ? '' : 'hidden';                     // une vue pas encore dévoilée ne capte rien
      if (p >= 0.6 && !shown.has(el)) { shown.add(el); el.dispatchEvent(new CustomEvent('cr:vue', { bubbles: true })); }
    });
  }

  function settle() {
    if (!layers.length || touching || performance.now() < until || document.body.classList.contains('menu-open')) return;
    const y = scrollY - start;
    if (y < -vh * 0.3 || y > (layers.length - 1) * vh + vh * 0.3) return;
    const k = Math.round(y / vh), target = start + Math.max(0, Math.min(layers.length - 1, k)) * vh;
    if (Math.abs(target - scrollY) < 2 || Math.abs(target - scrollY) > vh * 0.3) return;
    until = performance.now() + 900;
    scrollTo({ top: target, behavior: reduce.matches ? 'instant' : 'smooth' });
  }

  // Blocage franc : un geste de molette / pavé tactile = une vue. Le défilement s'arrête sur chaque vue ;
  // il faut un nouveau geste pour passer à la suivante (l'inertie du pavé tactile est ignorée).
  function go(dir) {
    const k = Math.round((scrollY - start) / vh), next = Math.max(0, Math.min(layers.length - 1, k + dir));
    until = performance.now() + 800;
    scrollTo({ top: start + next * vh, behavior: reduce.matches ? 'instant' : 'smooth' });
  }
  function inStage(dir) {
    if (!layers.length) return false;
    const y = scrollY - start, last = (layers.length - 1) * vh;
    if (y < -2 || y > last + 2) return false;                  // au-dessus ou dans le pied de page : défilement normal
    if (dir > 0 && y >= last - 2) return false;                // dernière vue : on laisse descendre vers le pied de page
    if (dir < 0 && y <= 2) return false;
    return true;
  }
  let lastWheel = 0, lastDelta = 0, lastGo = 0, used = false, acc = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = Math.sign(e.deltaY);
    if (!dir || !inStage(dir) || document.body.classList.contains('menu-open')) return;
    e.preventDefault();
    const now = performance.now(), d = Math.abs(e.deltaY);
    // nouveau geste : petite pause, accélération nette (le doigt relance) ou délai écoulé
    if (now - lastWheel > 140 || d > lastDelta * 1.4 + 4 || now - lastGo > 1400) { used = false; acc = 0; }
    lastWheel = now; lastDelta = d;
    if (used || now < until - 250) return;
    acc += e.deltaY;
    if (Math.abs(acc) < 16) return;
    used = true; lastGo = now; go(dir);
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const map = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 };
    const dir = map[e.key];
    if (!dir || !inStage(dir)) return;
    e.preventDefault();
    if (performance.now() >= until) go(dir);
  });

  const later = () => { clearTimeout(timer); timer = setTimeout(settle, 170); };
  addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(paint);
    if (performance.now() >= until) later();
  }, { passive: true });
  addEventListener('touchstart', () => { touching = true; clearTimeout(timer); }, { passive: true });
  addEventListener('touchend', () => { touching = false; later(); }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; later(); }, { passive: true });
  let rs = 0;
  addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(setup, 150); });
  desk.addEventListener('change', setup);
  addEventListener('load', setup);
  setup();
})();
