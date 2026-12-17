const modelUrl = '/models/cr-jersey.glb';
const section = document.querySelector('#tshirt .cr-fit');
const stage = section?.querySelector('.cr-view');
const fallback = stage?.querySelector('.cr-art');
const zoom = stage?.querySelector('input[type="checkbox"]');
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
  function frame() {
    const z = zoom.checked, rad = Math.PI / 180;
    const r = stage.getBoundingClientRect(), W = r.width, H = Math.max(1, r.height), aspect = W / H;
    let fov, tx, ty;
    if (desk.matches) {
      // ordinateur : t-shirt décalé vers la gauche, le texte occupe la droite
      fov = z ? 9 : 24;
      const half = 1.6 * Math.tan(fov * rad / 2);
      tx = z ? 0.102 : half * aspect * 0.2;               // en gros plan, le logo est centré (les infos sont masquées)
      ty = z ? 1.485 : 1.46;
    } else {
      // mobile : t-shirt sur toute la largeur de l'écran, descendu dans la vue ; la zone 3D s'arrête net
      // au-dessus du texte (le bas du t-shirt est coupé par ce bord), avec un espace avant le texte
      const side = section.querySelector('.cr-side');
      const GAP = 24;                                              // espace entre le bord net et le texte
      const Hv = Math.max(120, (side ? side.getBoundingClientRect().top - r.top : H) - GAP);   // hauteur de la zone 3D
      viewer.style.height = Hv + 'px'; viewer.style.bottom = 'auto';
      const SW = 0.6, SH = 0.69, YC = 1.303, VIS = 0.72;          // t-shirt : largeur, hauteur, centre (m) ; part visible
      const ppm = z ? W / 0.28 : W / SW;
      const top = Hv - VIS * SH * ppm;                             // le haut du t-shirt descend, le bas passe sous le bord
      const off = z ? 8 : top + SH * ppm / 2 - Hv / 2;
      // en portrait, model-viewer élargit lui-même le champ (pour un format plus étroit que idealAspect) : on compense
      fov = 2 * Math.atan((Hv / 2) / ppm / 1.6 * Math.min(1, (W / Hv) / idealAspect)) / rad;
      tx = z ? 0.102 : 0;
      ty = (z ? 1.485 : YC) + off / ppm;
    }
    if (desk.matches) { viewer.style.height = '100%'; viewer.style.bottom = '0px'; }
    viewer.cameraTarget = `${tx.toFixed(3)}m ${ty.toFixed(3)}m ${z ? 0.074 : 0}m`;
    viewer.fieldOfView = fov.toFixed(2) + 'deg';
  }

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
    zoom.addEventListener('change', frame, options);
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

// Défilement : la vue du t-shirt a 4 étapes (data-holds sur #tshirt, gérées par cr-aimant.js).
// 0 = t-shirt présenté avec ses infos ; 1 = rapprochement sur le logo (infos masquées), version 1 ;
// 2, 3, 4 = versions suivantes, toujours en gros plan. Après la 4e, le défilement passe à la suite.
const part = document.getElementById('tshirt');
if (part && section) part.addEventListener('cr:etape', e => {
  const k = e.detail;
  const radios = [...section.querySelectorAll('input[name="cr-coloris"]')];
  const target = radios[Math.max(0, Math.min(radios.length - 1, k - 1))];
  if (target && !target.checked) { target.checked = true; target.dispatchEvent(new Event('change', { bubbles: true })); }
  if (zoom && zoom.checked !== (k >= 1)) { zoom.checked = k >= 1; zoom.dispatchEvent(new Event('change', { bubbles: true })); }
});
