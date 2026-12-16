/* cr. — partie 3 (apparition des quatre déclinaisons) et partie 4 (cartes de visite en 3D). */

// Partie 3 : les logos apparaissent un à un (haut gauche, haut droite, bas gauche, bas droite)
const logos = document.querySelector('.cr-logos');
if (logos && 'IntersectionObserver' in window) {
  logos.classList.add('is-armed');
  const seen = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { logos.classList.add('is-in'); seen.disconnect(); }
  }, { threshold: 0.35 });
  seen.observe(logos);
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
  const viewer = document.createElement('model-viewer');
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('shadow-intensity', '1');
  viewer.setAttribute('shadow-softness', '0.35');
  viewer.setAttribute('exposure', '1.05');
  viewer.cameraOrbit = '0deg 40deg auto';
  viewer.fieldOfView = '11deg';
  const selected = () => section.querySelector('input[name="cr-carte"]:checked');
  const setColor = () => { viewer.variantName = selected().value; };
  viewer.addEventListener('load', () => {
    setColor();
    viewer.jumpCameraToGoal();
    viewer.style.opacity = '1';
    section.addEventListener('change', e => { if (e.target.name === 'cr-carte') setColor(); });
  }, { once: true });
  stage.append(viewer);
  viewer.src = '/models/cartes-cr.glb?v=1';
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
