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
      // mobile : le t-shirt tient dans l'espace libre au-dessus du texte (sous le bouton +)
      const side = section.querySelector('.cr-side');
      const top = 56, bottom = (side ? side.getBoundingClientRect().top - r.top : H) - 20;
      const off = (top + bottom) / 2 - H / 2;                    // centre de l'espace libre / centre de la vue
      const ppm = z ? W / 0.18                                   // zoom : environ 18 cm de large à l’écran
                    : Math.min(Math.max(80, bottom - top) / 0.5, W * 0.9 / 0.42);   // t-shirt ≈ 42 × 50 cm
      fov = 2 * Math.atan((H / 2) / ppm / 1.6) / rad;
      tx = z ? 0.102 : 0;
      ty = (z ? 1.485 : 1.275) + off / ppm;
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
