/* cr. — carte de visite en 3D, pilotée au défilement juste après l'ouverture. */

// Partie 4 : cartes de visite posées à plat, blanches ou noires (variantes du même modèle)
const section = document.querySelector('#supports .cr-fit');
const stage = section?.querySelector('.cr-view');

async function loadViewer() {
  if (!customElements.get('model-viewer')) {
    self.ModelViewerElement = { ...(self.ModelViewerElement || {}), dracoDecoderLocation: '/js/draco/' };
    await import('/js/model-viewer.min.js?v=4.4.0');
  }
}

// La carte suit le défilement (événement cr:defile de cr-aimant.js, de 0 à 2) :
//  0 → 1 : arrivée en grand côté verso, puis dézoom jusqu'à sa place (zone .cr-view) ;
//  1 → 2 : retournement rapide vers le recto, et le texte apparaît à droite.
// La vue 3D couvre toute la partie : elle est rendue en grand et réduite par transformation (reste nette).
const part = document.getElementById('supports');
const cartel = part?.querySelector('.cr-cartel');
let scrub = 0, apply = () => {};
const CARD_W = 0.085, CARD_H = 0.057, IDEAL = CARD_W / CARD_H, R = 1.5, rad = Math.PI / 180;
// format en dessous duquel model-viewer élargit lui-même le champ pour ce modèle (mesuré : 0,94)
const MV_IDEAL = 0.94;

function mountCards() {
  const viewer = document.createElement('model-viewer');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('min-camera-orbit', 'auto 0deg 1.5m');      // distance fixe : sinon model-viewer la plafonne (~0,2 m)
  viewer.setAttribute('max-camera-orbit', 'auto 180deg 1.5m');
  viewer.setAttribute('min-field-of-view', '0.5deg');
  viewer.setAttribute('max-field-of-view', '60deg');
  viewer.setAttribute('shadow-intensity', '0');
  viewer.setAttribute('exposure', '1.05');
  viewer.interpolationDecay = 40;
  viewer.cameraTarget = '0m 0m 0m';
  viewer.cameraOrbit = `180deg 90deg ${R}m`;
  apply = () => {
    const W = part.clientWidth, H = Math.max(1, part.clientHeight), aspect = W / H;
    // en grand : la carte occupe 82 % de la largeur (ou 70 % de la hauteur)
    const bigW = Math.min(W * 0.82, H * 0.7 * IDEAL), ppm = bigW / CARD_W;
    const fov = 2 * Math.atan((H / 2) / ppm / R * Math.min(1, aspect / MV_IDEAL)) / rad;
    viewer.fieldOfView = fov.toFixed(3) + 'deg';
    // place finale : centrée dans la zone .cr-view, 90 % de sa largeur
    const pr = part.getBoundingClientRect(), vr = stage.getBoundingClientRect();
    const finW = Math.min(vr.width * 0.9, vr.height * 0.9 * IDEAL);
    const dx = (vr.left - pr.left + vr.width / 2) - W / 2, dy = (vr.top - pr.top + vr.height / 2) - H / 2;
    const z = Math.max(0, Math.min(1, scrub)), ez = z * z * (3 - 2 * z);
    const sc = 1 + (finW / bigW - 1) * ez;
    viewer.style.transform = `translate3d(calc(${(dx * ez).toFixed(1)}px + var(--entree, 0px)),${(dy * ez).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    // retournement rapide (sur la moitié centrale de l'étape) : verso (180°) → recto (360°)
    const f = Math.max(0, Math.min(1, (scrub - 1 - 0.25) / 0.5)), ef = f * f * (3 - 2 * f);
    viewer.cameraOrbit = `${(180 + 180 * ef).toFixed(2)}deg 90deg ${R}m`;
    if (cartel) {
      const o = Math.max(0, Math.min(1, (scrub - 1 - 0.45) / 0.4));
      cartel.style.opacity = o.toFixed(3);
      cartel.style.visibility = o > 0 ? '' : 'hidden';
    }
  };
  viewer.addEventListener('load', () => {
    viewer.variantName = 'blanche';
    apply();
    viewer.jumpCameraToGoal();
    viewer.style.opacity = '1';
  }, { once: true });
  part.prepend(viewer);
  viewer.src = '/models/cartes-cr.glb?v=2';
  addEventListener('resize', () => apply());
}
if (part) {
  part.addEventListener('cr:defile', e => { scrub = e.detail; apply(); });
  if (cartel) { cartel.style.opacity = '0'; cartel.style.visibility = 'hidden'; }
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
