/* cr. — partie 3 (apparition des quatre déclinaisons) et partie 4 (cartes de visite en 3D). */

// Partie 3 : les logos apparaissent un à un (haut gauche, haut droite, bas gauche, bas droite)
const logos = document.querySelector('.cr-logos');
if (logos && 'IntersectionObserver' in window) {
  logos.classList.add('is-armed');
  if (matchMedia('(max-width: 820px)').matches) {
    // mobile : les déclinaisons sont empilées, chacune apparaît brièvement quand le défilement l'atteint
    const each = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); each.unobserve(e.target); }
    }, { threshold: 0.3 });
    logos.querySelectorAll('img').forEach(img => each.observe(img));
  } else if (document.documentElement.classList.contains('cr-pin')) {
    // ordinateur : les vues sont empilées ; on attend que celle des déclinaisons soit dévoilée
    logos.addEventListener('cr:vue', () => logos.classList.add('is-in'), { once: true });
  } else {
    const seen = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { logos.classList.add('is-in'); seen.disconnect(); }
    }, { threshold: 0.35 });
    seen.observe(logos);
  }
}

// Partie 4 : cartes de visite posées à plat, blanches ou noires (variantes du même modèle)
const section = document.querySelector('#supports .cr-fit');
const stage = section?.querySelector('.cr-view');

async function loadViewer() {
  if (!customElements.get('model-viewer')) {
    self.ModelViewerElement = { ...(self.ModelViewerElement || {}), dracoDecoderLocation: '/js/draco/' };
    await import('/js/model-viewer.min.js?v=4.4.0');
  }
}

function mountCards() {
  // une seule carte, au format paysage : on la fait tourner pour voir le recto puis le verso
  const viewer = document.createElement('model-viewer');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('camera-controls', '');
  viewer.setAttribute('disable-zoom', '');
  viewer.setAttribute('disable-pan', '');
  viewer.setAttribute('touch-action', 'pan-y');
  viewer.setAttribute('interaction-prompt', 'none');
  // recul important et focale serrée : la carte tourne sans déformation de perspective
  viewer.setAttribute('min-camera-orbit', 'auto 55deg 1.5m');
  viewer.setAttribute('max-camera-orbit', 'auto 125deg 1.5m');
  viewer.setAttribute('shadow-intensity', '0.6');
  viewer.setAttribute('shadow-softness', '1');
  viewer.setAttribute('exposure', '1.05');
  viewer.setAttribute('alt', 'Carte de visite cr. au format paysage, recto et verso');
  viewer.setAttribute('min-field-of-view', '5deg');
  viewer.setAttribute('max-field-of-view', '5deg');
  viewer.cameraOrbit = '-25deg 80deg 1.5m';
  viewer.fieldOfView = '5deg';
  viewer.addEventListener('load', () => {
    viewer.variantName = 'blanche';   // seule la carte blanche est présentée
    viewer.jumpCameraToGoal();
    viewer.style.opacity = '1';
  }, { once: true });
  stage.append(viewer);
  viewer.src = '/models/cartes-cr.glb?v=2';
}

if (stage) {
  const start = async () => {
    try { await loadViewer(); mountCards(); }
    catch (error) { console.warn('cr. — cartes 3D indisponibles', error); }
  };
  if (!('IntersectionObserver' in window)) start();
  else {
    const near = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { near.disconnect(); start(); }
    }, { rootMargin: '350px' });
    near.observe(stage);
  }
}

// Desktop : la description de la carte démarre à la même hauteur que les mots clés de la page Collabs (27vh).
(() => {
  const part = document.getElementById('supports'), cartel = part && part.querySelector('.cr-cartel');
  if (!cartel) return;
  const desk = matchMedia('(min-width: 821px)');
  function place() {
    cartel.style.marginTop = '';
    if (!desk.matches) return;
    const p = cartel.querySelector('p'), fs = parseFloat(getComputedStyle(p).fontSize) || 16;
    const lh = parseFloat(getComputedStyle(p).lineHeight) || fs * 1.3;
    const now = cartel.getBoundingClientRect().top - part.getBoundingClientRect().top;
    // texte aligné sur celui des mots clés (interligne 1.1 sur Collabs)
    const target = innerHeight * 0.27 - (lh - fs * 1.1) / 2;
    cartel.style.marginTop = Math.max(0, target - now) + 'px';
  }
  place();
  addEventListener('resize', place);
  addEventListener('load', place);
  desk.addEventListener('change', place);
})();
