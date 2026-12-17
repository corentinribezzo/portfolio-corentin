/* cr. — sur ordinateur, chaque partie est une « page » de la taille de la fenêtre :
   - empilement : la partie suivante glisse par-dessus la précédente, comme une feuille, avec une légère ombre sur son bord supérieur ;
   - léger verrouillage : quand le défilement s'arrête près du début d'une partie, la page s'y pose en douceur.
   Sur mobile : défilement libre, sans empilement ni verrouillage. */
(() => {
  const root = document.documentElement;
  const desk = matchMedia('(min-width: 821px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const parts = () => [document.querySelector('.cr-head'), ...document.querySelectorAll('[data-panel="cr"] > .part')]
    .filter(el => el && !el.hidden && el.offsetHeight > 0);
  let list = [], natural = new Map(), timer = 0, until = 0, touching = false;

  // position de chaque partie dans le flux normal (sans l'effet collant)
  function measure() {
    root.classList.remove('cr-pile');
    list = parts();
    for (const el of list) el.style.top = '';
    natural = new Map(list.map(el => [el, el.getBoundingClientRect().top + scrollY]));
    if (!desk.matches) return;
    root.classList.add('cr-pile');
    // une partie plus haute que la fenêtre reste collée par le bas, pour qu'on voie tout son contenu
    for (const el of list) el.style.top = Math.min(0, innerHeight - el.offsetHeight) + 'px';
  }

  function settle() {
    if (!desk.matches || touching || performance.now() < until || document.body.classList.contains('menu-open')) return;
    const y = scrollY, zone = innerHeight * 0.3;
    let target = null, gap = Infinity;
    for (const el of list) {
      const d = natural.get(el) - y;
      if (Math.abs(d) < Math.abs(gap)) { gap = d; target = y + d; }
    }
    if (target === null || Math.abs(gap) < 2 || Math.abs(gap) > zone) return;
    target = Math.max(0, Math.min(root.scrollHeight - innerHeight, target));
    if (Math.abs(target - y) < 2) return;
    until = performance.now() + 900;
    scrollTo({ top: target, behavior: reduce.matches ? 'instant' : 'smooth' });
  }

  const later = () => { clearTimeout(timer); timer = setTimeout(settle, 170); };
  addEventListener('scroll', () => { if (performance.now() >= until) later(); }, { passive: true });
  addEventListener('touchstart', () => { touching = true; clearTimeout(timer); }, { passive: true });
  addEventListener('touchend', () => { touching = false; later(); }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; later(); }, { passive: true });
  let rs = 0;
  addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(measure, 150); });
  desk.addEventListener('change', measure);
  addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
  // les modèles 3D et images peuvent changer la hauteur des parties après chargement
  if ('ResizeObserver' in window) {
    let ro = 0;
    const obs = new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(measure, 200); });
    parts().forEach(el => obs.observe(el));
  }
})();
