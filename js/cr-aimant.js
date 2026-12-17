/* cr. — mécanique de « rideau » inspirée de vincentdelhaye.fr, sur ordinateur comme sur mobile :
   toutes les vues (le carré de marque puis chaque partie) sont épinglées au même endroit de l'écran ;
   au fil du défilement, la vue suivante se dévoile du bas vers le haut (clip-path) par-dessus la précédente,
   sans que son contenu ne bouge.
   Ordinateur : vues plein écran ; un geste de molette = une vue, et la page se pose en douceur sur la vue la plus proche.
   Mobile : vues épinglées sous la barre du haut ; un geste du doigt = une vue, via l'accroche native du défilement
   (des points d'accroche invisibles, un par vue, sont placés dans l'espaceur). */
(() => {
  const root = document.documentElement;
  const desk = matchMedia('(min-width: 821px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const panel = document.querySelector('[data-panel="cr"]');
  const head = document.querySelector('.cr-head');
  if (!panel || !head) return;
  let layers = [], pos = [], stops = 0, spacer = null, start = 0, step = innerHeight, timer = 0, until = 0, touching = false, frame = 0;
  const shown = new WeakSet(), etape = new WeakMap();

  function setup() {
    if (head.parentNode !== panel) panel.prepend(head);                // le carré de marque devient la première vue
    root.classList.add('cr-pin');
    layers = [head, ...panel.querySelectorAll(':scope > .part')].filter(el => !el.hidden);
    // une vue peut avoir des étapes en plus (data-holds) : elle reste affichée pendant ces défilements
    // (ex. t-shirt : zoom sur le logo puis une version par défilement) avant que la suivante ne se dévoile
    pos = []; stops = 0;
    layers.forEach(el => { pos.push(stops); stops += 1 + (parseInt(el.dataset.holds, 10) || 0); });
    if (!spacer) { spacer = document.createElement('div'); spacer.className = 'cr-pin-spacer'; spacer.setAttribute('aria-hidden', 'true'); }
    if (spacer.parentNode !== panel || panel.lastElementChild !== spacer) panel.append(spacer);
    // hauteur de défilement d'une vue = hauteur d'une vue (100vh sur ordinateur, écran sous la barre sur mobile)
    step = Math.round(layers[0].getBoundingClientRect().height) || innerHeight;
    const top = parseFloat(getComputedStyle(layers[0]).top) || 0;   // 0 sur ordinateur, hauteur de la barre sur mobile
    // un point d'accroche par vue (utilisé seulement sur mobile, où l'accroche du défilement est activée en CSS)
    if (spacer.children.length !== stops) {
      spacer.replaceChildren(...Array.from({ length: stops }, () => { const s = document.createElement('div'); s.className = 'cr-snap'; return s; }));
    }
    [...spacer.children].forEach(s => { s.style.height = step + 'px'; });
    spacer.style.height = stops * step + 'px';
    start = panel.getBoundingClientRect().top + scrollY - top;
    paint();
  }

  // vue j (j ≥ 1) : se dévoile entre start + (j-1)·step et start + j·step
  function paint() {
    frame = 0;
    if (!layers.length) return;
    const y = scrollY - start;
    // vue affichée (pour adapter le menu à son fond) : la dernière dévoilée à plus de moitié
    let vue = layers[0];
    layers.forEach((el, j) => { if (j && y - (pos[j] - 1) * step >= step / 2) vue = el; });
    const past = y > (stops - 1) * step + step / 2;              // on est passé au pied de page
    root.dataset.crVue = past ? '' : (vue.id || 'marque');
    layers.forEach((el, j) => {
      // étapes internes : 0 = vue telle que présentée, puis 1, 2… à chaque défilement (événement cr:etape)
      const holds = parseInt(el.dataset.holds, 10) || 0;
      if (holds) {
        const k = Math.max(0, Math.min(holds, Math.round((y - pos[j] * step) / step)));
        if (etape.get(el) !== k) { etape.set(el, k); el.dispatchEvent(new CustomEvent('cr:etape', { detail: k })); }
      }
      if (!j) return;
      const p = Math.min(1, Math.max(0, (y - (pos[j] - 1) * step) / step));
      el.style.clipPath = `inset(${((1 - p) * 100).toFixed(3)}% 0 0 0)`;
      el.style.visibility = p > 0 ? '' : 'hidden';                     // une vue pas encore dévoilée ne capte rien
      if (p >= 0.6 && !shown.has(el)) { shown.add(el); el.dispatchEvent(new CustomEvent('cr:vue', { bubbles: true })); }
    });
  }

  // Ordinateur seulement : sur mobile, c'est l'accroche native du défilement qui pose la page sur chaque vue
  function settle() {
    if (!desk.matches || !layers.length || touching || performance.now() < until || document.body.classList.contains('menu-open')) return;
    const y = scrollY - start;
    if (y < -step * 0.3 || y > (stops - 1) * step + step * 0.3) return;
    const k = Math.round(y / step), target = start + Math.max(0, Math.min(stops - 1, k)) * step;
    if (Math.abs(target - scrollY) < 2 || Math.abs(target - scrollY) > step * 0.3) return;
    until = performance.now() + 900;
    scrollTo({ top: target, behavior: reduce.matches ? 'instant' : 'smooth' });
  }

  // Blocage franc : un geste de molette / pavé tactile = une vue. Le défilement s'arrête sur chaque vue ;
  // il faut un nouveau geste pour passer à la suivante (l'inertie du pavé tactile est ignorée).
  function go(dir) {
    const k = Math.round((scrollY - start) / step), next = Math.max(0, Math.min(stops - 1, k + dir));
    until = performance.now() + 800;
    scrollTo({ top: start + next * step, behavior: reduce.matches ? 'instant' : 'smooth' });
  }
  function inStage(dir) {
    if (!layers.length) return false;
    const y = scrollY - start, last = (stops - 1) * step;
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
  // iPhone : la barre de Safari qui se replie déclenche « resize » (hauteur seulement) ; les vues mobiles
  // ont une hauteur fixe (svh / lvh), donc on ne recalcule que si la largeur change
  let rs = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (!desk.matches && innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(rs); rs = setTimeout(setup, 150);
  });
  desk.addEventListener('change', setup);
  addEventListener('load', setup);
  setup();
})();
