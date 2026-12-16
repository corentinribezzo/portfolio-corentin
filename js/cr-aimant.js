/* cr. — léger verrouillage par partie.
   Quand le défilement s'arrête près du début d'une partie (moins d'un tiers d'écran),
   la page s'y pose en douceur. Au milieu d'une longue partie, on défile librement.
   En JavaScript plutôt qu'avec scroll-snap, pour un comportement identique sur Safari, Chrome et Firefox. */
(() => {
  const parts = () => [document.querySelector('.cr-head'), ...document.querySelectorAll('[data-panel="cr"] > .part')]
    .filter(el => el && !el.hidden && el.offsetHeight > 0);
  const top = el => el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 820px)');   // sur mobile : défilement libre, sans verrouillage
  let timer = 0, until = 0, touching = false;

  function settle() {
    if (mobile.matches || touching || performance.now() < until || document.body.classList.contains('menu-open')) return;
    const y = scrollY, zone = innerHeight * 0.3;
    let target = null, gap = Infinity;
    for (const el of parts()) {
      const d = top(el) - y;
      if (Math.abs(d) < Math.abs(gap)) { gap = d; target = y + d; }
    }
    if (target === null || Math.abs(gap) < 2 || Math.abs(gap) > zone) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    target = Math.max(0, Math.min(max, target));
    if (Math.abs(target - y) < 2) return;
    until = performance.now() + 900;
    scrollTo({ top: target, behavior: reduce.matches ? 'instant' : 'smooth' });
  }

  const later = () => { clearTimeout(timer); timer = setTimeout(settle, 170); };
  addEventListener('scroll', () => { if (performance.now() >= until) later(); }, { passive: true });
  addEventListener('touchstart', () => { touching = true; clearTimeout(timer); }, { passive: true });
  addEventListener('touchend', () => { touching = false; later(); }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; later(); }, { passive: true });
})();
