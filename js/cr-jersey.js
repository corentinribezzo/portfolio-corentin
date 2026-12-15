// JS
const section = document.querySelector('#tshirt .cr-fit');
const stage = section?.querySelector('.cr-view');
const fallback = stage?.querySelector('.cr-art');
const zoom = stage?.querySelector('input[type="checkbox"]');
const selected = () => section.querySelector('input[name="cr-coloris"]:checked');

async function mountShirt() {
  if (!customElements.get('model-viewer')) {
    await import('https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js');
  }

  const viewer = document.createElement('model-viewer');
  const label = zoom.closest('label');
  const events = new AbortController();
  const options = { signal: events.signal };
  viewer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;--progress-bar-height:0px';
  for (const attr of ['camera-controls', 'disable-zoom', 'disable-pan', 'disable-tap']) {
    viewer.setAttribute(attr, '');
  }
  viewer.setAttribute('touch-action', 'pan-y');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('min-camera-orbit', 'auto 48deg auto');
  viewer.setAttribute('max-camera-orbit', 'auto 132deg auto');
  viewer.setAttribute('min-field-of-view', '6deg');
  viewer.setAttribute('loading', 'eager');
  viewer.cameraOrbit = '0deg 90deg 100%';
  viewer.fieldOfView = '30deg';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) viewer.interpolationDecay = 0;

  function setColor() {
    const button = selected();
    viewer.alt = 'T-shirt cr. en 3D — ' + button.getAttribute('aria-label') + '. Faire glisser pour tourner.';
    viewer.variantName = button.value;
  }

  function frame() {
    if (zoom.checked) viewer.cameraOrbit = '0deg 90deg 100%';
    viewer.cameraTarget = zoom.checked ? '0.102m 1.485m 0.074m' : 'auto auto auto';
    viewer.fieldOfView = zoom.checked ? '10deg' : '30deg';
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
    zoom.addEventListener('change', frame, options);
    label.style.zIndex = '2';
    fallback.style.display = 'none';
    viewer.style.opacity = '1';
    viewer.style.pointerEvents = 'auto';
  }, { ...options, once: true });

  stage.insertBefore(viewer, label);
  viewer.src = '/models/cr-jersey.glb';
}

function start() {
  mountShirt().catch(error => console.warn('cr. — aperçu en images conservé', error));
}

if (stage && zoom && fallback && selected()) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        start();
      }
    }, { rootMargin: '250px' });
    observer.observe(stage);
  } else {
    start();
  }
}
