const modelUrl = '/models/cr-jersey.glb';
const section = document.querySelector('#tshirt .cr-fit');
const stage = section?.querySelector('.cr-view');
const fallback = stage?.querySelector('.cr-art');
const zoom = stage?.querySelector('input[type="checkbox"]');
let zoomAmount = 0, refreshFrame = () => {};
const selected = () => section.querySelector('input[name="cr-coloris"]:checked');


function fixedViewer() {
  const viewer = document.createElement('model-viewer');
  viewer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;--progress-bar-height:0px';
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('min-field-of-view', '4deg');
  viewer.setAttribute('max-field-of-view', '60deg');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.interpolationDecay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 50;
  return viewer;
}

function mountShirt() {
  const viewer = fixedViewer();
  const label = zoom.closest('label');
  const events = new AbortController();
  const options = { signal: events.signal };
  viewer.cameraOrbit = '0deg 90deg 1.6m';

  // Changement de version en douceur : le t-shirt s'efface dans le fond vert, la nouvelle version
  // est appliquée pendant qu'il est invisible, puis il réapparaît.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let swapTimer = 0, swapId = 0;
  function setColor() {
    const name = selected().value;
    if (viewer.variantName === name && !swapTimer) return;
    if (!viewer.loaded || reduce.matches) { viewer.variantName = name; return; }
    const id = ++swapId;
    clearTimeout(swapTimer);
    viewer.style.transition = 'opacity .28s ease';
    viewer.style.opacity = '0';
    swapTimer = setTimeout(() => {
      swapTimer = 0;
      if (id !== swapId) return;
      const show = () => { if (id === swapId) { viewer.style.transition = 'opacity .45s ease'; viewer.style.opacity = '1'; } };
      viewer.addEventListener('variant-applied', () => requestAnimationFrame(show), { once: true });
      setTimeout(show, 500);                                 // filet de sécurité si l'événement ne vient pas
      viewer.variantName = selected().value;
    }, 280);
  }

  // Le t-shirt occupe toute la vue : on garde le même cadrage qu'avant (ordinateur : même hauteur ;
  // mobile : même largeur qu'une vue 4:5) et on le décale pour laisser la place au texte
  // (à droite sur ordinateur, en bas sur mobile).
  const desk = matchMedia('(min-width: 821px)');
  // format (largeur / hauteur) en dessous duquel model-viewer élargit lui-même le champ pour ce modèle (mesuré : 0,79)
  const idealAspect = 0.79;
  // cadrage pour z = 0 (t-shirt présenté) ou z = 1 (gros plan sur le logo)
  function shot(z) {
    const rad = Math.PI / 180;
    const r = stage.getBoundingClientRect(), W = r.width, H = Math.max(1, r.height), aspect = W / H;
    let fov, tx, ty;
    if (desk.matches) {
      // ordinateur : t-shirt décalé vers la gauche, le texte occupe la droite ; en gros plan, logo centré
      fov = z ? 9 : 24;
      const half = 1.6 * Math.tan(fov * rad / 2);
      tx = z ? 0.102 : half * aspect * 0.2;
      ty = z ? 1.485 : 1.46;
    } else {
      // mobile : t-shirt sur toute la largeur de l'écran, descendu dans la vue ; la zone 3D s'arrête net
      // au-dessus du texte (le bas du t-shirt est coupé par ce bord), avec un espace avant le texte
      const side = section.querySelector('.cr-side');
      const GAP = 24;
      const Hv = Math.max(120, (side ? side.getBoundingClientRect().top - r.top : H) - GAP);
      viewer.style.height = Hv + 'px'; viewer.style.bottom = 'auto';
      const SW = 0.6, SH = 0.69, YC = 1.303, VIS = 0.72;          // t-shirt : largeur, hauteur, centre (m) ; part visible
      const ppm = z ? W / 0.28 : W / SW;
      const top = Hv - VIS * SH * ppm;
      const off = z ? 8 : top + SH * ppm / 2 - Hv / 2;
      // en portrait, model-viewer élargit lui-même le champ (pour un format plus étroit que idealAspect) : on compense
      fov = 2 * Math.atan((Hv / 2) / ppm / 1.6 * Math.min(1, (W / Hv) / idealAspect)) / rad;
      tx = z ? 0.102 : 0;
      ty = (z ? 1.485 : YC) + off / ppm;
    }
    return { fov, tx, ty, tz: z ? 0.074 : 0 };
  }
  // zoom contrôlé : la caméra suit le défilement (zoomAmount entre 0 et 1), sans saut
  function frame() {
    if (desk.matches) { viewer.style.height = '100%'; viewer.style.bottom = '0px'; }
    const t = Math.max(0, Math.min(1, zoomAmount)), e = t * t * (3 - 2 * t);   // adoucissement aux extrémités
    const a = shot(0), b = shot(1), rad = Math.PI / 180, lerp = (x, y) => x + (y - x) * e;
    // champ interpolé en échelle logarithmique : le rapprochement paraît régulier
    const ta = Math.tan(a.fov * rad / 2), tb = Math.tan(b.fov * rad / 2);
    const fov = 2 * Math.atan(Math.exp(lerp(Math.log(ta), Math.log(tb)))) / rad;
    viewer.cameraTarget = `${lerp(a.tx, b.tx).toFixed(4)}m ${lerp(a.ty, b.ty).toFixed(4)}m ${lerp(a.tz, b.tz).toFixed(4)}m`;
    viewer.fieldOfView = fov.toFixed(3) + 'deg';
  }
  refreshFrame = frame;

  function restoreImages() {
    events.abort();
    viewer.remove();
    fallback.style.removeProperty('display');
    label.style.removeProperty('z-index');
  }

  viewer.addEventListener('error', restoreImages, options);
  viewer.addEventListener('load', async () => {
    const buttons = section.querySelectorAll('input[name="cr-coloris"]');
    if (![...buttons].every(button => viewer.availableVariants.includes(button.value))) {
      restoreImages();
      return;
    }
    try {
      await Promise.all(viewer.model.materials.map(material => material.ensureLoaded()));
    } catch {
      restoreImages();
      return;
    }
    if (events.signal.aborted) return;
    section.addEventListener('change', event => {
      if (event.target.name === 'cr-coloris') setColor();
    }, options);
    setColor();
    frame();
    viewer.jumpCameraToGoal();
    addEventListener('resize', frame, options);
    label.style.zIndex = '2';
    fallback.style.display = 'none';
    viewer.style.opacity = '1';
  }, { ...options, once: true });

  stage.insertBefore(viewer, label);
  viewer.src = modelUrl;
}


function onApproach(element, mount) {
  if (!element) return;
  async function start() {
    try {
      if (!customElements.get('model-viewer')) {
        // décodeur Draco hébergé sur le site : plus aucune dépendance externe pour afficher les modèles 3D
        self.ModelViewerElement = { ...(self.ModelViewerElement || {}), dracoDecoderLocation: '/js/draco/' };
        await import('/js/model-viewer.min.js?v=4.4.0');
      }
      mount();
    } catch (error) {
      console.warn('cr. — modèle 3D indisponible', error);
    }
  }
  if (!('IntersectionObserver' in window)) return start();
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      start();
    }
  }, { rootMargin: '350px' });
  observer.observe(element);
}

if (zoom && fallback && selected()) {
  // le t-shirt est montré en 3D : les images ne servent qu'en secours, si le modèle ne peut pas se charger
  fallback.style.display = 'none';
  onApproach(stage, mountShirt);
}

// Défilement (étapes gérées par cr-aimant.js via data-holds="4" sur #tshirt) :
// de 0 à 1, zoom contrôlé sur le logo — la caméra suit le défilement et les infos s'effacent progressivement ;
// à 2, 3, 4 : versions suivantes, en gros plan. Après la 4e, le défilement passe à la suite.
const part = document.getElementById('tshirt');
const side = section?.querySelector('.cr-side');
if (part && section) part.addEventListener('cr:defile', e => {
  const t = e.detail;
  zoomAmount = Math.max(0, Math.min(1, t));
  if (side) {
    const o = Math.max(0, 1 - zoomAmount * 2.5);               // les infos disparaissent dès le début du zoom
    side.style.opacity = o.toFixed(3);
    side.style.visibility = o > 0 ? '' : 'hidden';
  }
  if (zoom) zoom.checked = zoomAmount >= 0.5;                  // pour les images de secours (sans 3D)
  refreshFrame();
  const radios = [...section.querySelectorAll('input[name="cr-coloris"]')];
  const v = t < 1.5 ? 0 : Math.min(radios.length - 1, Math.round(t - 1));
  if (radios[v] && !radios[v].checked) { radios[v].checked = true; radios[v].dispatchEvent(new Event('change', { bubbles: true })); }
  // menu de gauche : en gros plan il passe sur le t-shirt → blanc sur le t-shirt noir, noir sinon (fond vert, t-shirts clairs)
  document.documentElement.dataset.crMenu = zoomAmount >= 0.45 && radios[v]?.value === 'noirblanc' ? 'blanc' : 'noir';
});
