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
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.interpolationDecay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 50;
  return viewer;
}

function mountCollar() {
  const viewer = fixedViewer();
  viewer.cameraOrbit = '0deg 60deg 1.5m';
  viewer.cameraTarget = '0m 1.565m 0m';
  viewer.exposure = 1.35;
  viewer.addEventListener('load', () => {
    viewer.fieldOfView = '11.6deg';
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

  function frame() {
    viewer.cameraTarget = zoom.checked ? '0.102m 1.485m 0.074m' : '0m 1.46m 0m';
    viewer.fieldOfView = zoom.checked ? '9deg' : '15.5deg';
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
        await import('https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js');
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
if (zoom && fallback && selected()) onApproach(stage, mountShirt);
