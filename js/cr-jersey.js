const collar = document.querySelector('.cr-collar');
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

function mountCollar() {
  const viewer = fixedViewer();
  viewer.cameraOrbit = '0deg 48deg 1.5m';
  viewer.cameraTarget = '0m 1.595m 0m';
  viewer.exposure = 1.35;
  viewer.addEventListener('load', () => {
    viewer.fieldOfView = '9.8deg';
    viewer.jumpCameraToGoal();
    viewer.style.opacity = '1';
    collar.classList.add('is-ready');
  }, { once: true });
  viewer.addEventListener('error', () => {
    collar.closest('.cr-textile').hidden = true;
    viewer.remove();
  });
  collar.prepend(viewer);
  viewer.src = modelUrl;
}

function mountShirt() {
  const viewer = fixedViewer();
  const label = zoom.closest('label');
  const events = new AbortController();
  const options = { signal: events.signal };
  viewer.cameraOrbit = '0deg 90deg 1.6m';

  function setColor() {
    viewer.variantName = selected().value;
  }

  // Le t-shirt occupe toute la vue : on garde le même cadrage qu'avant (ordinateur : même hauteur ;
  // mobile : même largeur qu'une vue 4:5) et on le décale pour laisser la place au texte
  // (à droite sur ordinateur, en bas sur mobile).
  const desk = matchMedia('(min-width: 821px)');
  let idealAspect = 0;   // format en dessous duquel model-viewer élargit le champ (mesuré au chargement)
  function frame() {
    const z = zoom.checked, rad = Math.PI / 180;
    const r = stage.getBoundingClientRect(), W = r.width, H = Math.max(1, r.height), aspect = W / H;
    let fov, tx, ty;
    if (desk.matches) {
      // ordinateur : t-shirt décalé vers la gauche, le texte occupe la droite
      fov = z ? 9 : 24;
      const half = 1.6 * Math.tan(fov * rad / 2);
      tx = (z ? 0.102 : 0) + half * aspect * 0.2;
      ty = z ? 1.485 : 1.46;
    } else {
      // mobile : le t-shirt occupe toute la largeur de l'écran (d'une manche à l'autre), juste sous la barre du haut,
      // et s'arrête au-dessus du texte (sur un écran très court, il rétrécit plutôt que de passer sous le texte)
      const side = section.querySelector('.cr-side');
      const top = 16, bottom = (side ? side.getBoundingClientRect().top - r.top : H) - 16;
      const SW = 0.6, SH = 0.69, YC = 1.303;                      // t-shirt : largeur, hauteur et centre (m)
      const ppm = z ? W / 0.28 : Math.min(W / SW, Math.max(80, bottom - top) / SH);
      const off = z ? (top + bottom) / 2 - H / 2 : top + SH * ppm / 2 - H / 2;
      // en portrait, model-viewer élargit lui-même le champ (pour un format plus étroit que idealAspect) : on compense
      fov = 2 * Math.atan((H / 2) / ppm / 1.6 * Math.min(1, aspect / idealAspect)) / rad;
      tx = z ? 0.102 : 0;
      ty = (z ? 1.485 : YC) + off / ppm;
    }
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
    // mesure : champ réellement appliqué / champ demandé → format idéal du modèle, puis recadrage exact
    if (!desk.matches) {
      requestAnimationFrame(() => {
        const r = stage.getBoundingClientRect(), aspect = r.width / Math.max(1, r.height), rad = Math.PI / 180;
        const asked = parseFloat(viewer.fieldOfView), got = viewer.getFieldOfView();
        const k = Math.tan(got * rad / 2) / Math.tan(asked * rad / 2);
        idealAspect = k > 1.01 ? k * aspect : aspect;
        frame();
        viewer.jumpCameraToGoal();
      });
    }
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
      if (element === collar) collar.closest('.cr-textile').hidden = true;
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

onApproach(collar, mountCollar);
if (zoom && fallback && selected()) {
  // le t-shirt est montré en 3D : les images ne servent qu'en secours, si le modèle ne peut pas se charger
  fallback.style.display = 'none';
  onApproach(stage, mountShirt);
}

// Bouton « Version suivante » : passe à la version de T-shirt suivante (et revient à la première après la dernière)
const next = section?.querySelector('.cr-next');
if (next) next.addEventListener('click', () => {
  const radios = [...section.querySelectorAll('input[name="cr-coloris"]')];
  const i = radios.findIndex(r => r.checked);
  const target = radios[(i + 1) % radios.length];
  target.checked = true;
  target.dispatchEvent(new Event('change', { bubbles: true }));
});
