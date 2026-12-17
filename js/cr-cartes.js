/* cr. — du logotype au recto de la carte, puis dézoom et retournement 3D. */
const part = document.getElementById('supports');
const stage = part?.querySelector('.cr-view');
const cartel = part?.querySelector('.cr-cartel');
const MODEL = '/models/cartes-cr.glb?v=2';
const LOGO = '/img/cr-declinaison-4.svg?v=1';
const CARD_W = 0.085, CARD_H = 0.057, IDEAL = CARD_W / CARD_H, R = 1.5, rad = Math.PI / 180;
const MV_IDEAL = 0.94;
// Mesures de la texture h-recto-blanche du GLB (1280 × 859) :
// le filigrane #E5E5E5 commence à (44,198), largeur complète ≈ 1235 px.
const MARK = { x: 44.6 / 1280, y: 198.4 / 859, width: 1235.2 / 1280 };
const INK = 229 / 255;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const ramp = (p, a, b) => smooth((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
let entry = part?.dataset.entree === 'raccord' ? 0 : 1, scrub = 0, viewer = null, ready = false;
let overlay, poster, original, front, back, fallbackTitle;

function setupPoster() {
  overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.className = 'cr-card-raccord';
  overlay.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;visibility:hidden;background:#000;isolation:isolate';
  poster = document.createElement('div');
  poster.className = 'cr-card-poster';
  poster.style.cssText = 'position:absolute;left:50%;top:50%;transform-origin:center;transform-style:preserve-3d;overflow:visible';
  const face = document.createElement('div');
  face.style.cssText = 'position:absolute;inset:0;background:#fff;overflow:hidden;backface-visibility:hidden';
  // Le dessin de secours utilise le logo original ; la vraie texture est chargée ci-dessous.
  const mark = document.createElement('img');
  mark.src = LOGO; mark.alt = '';
  mark.style.cssText = `position:absolute;left:${MARK.x * 100}%;top:${MARK.y * 100}%;width:${MARK.width * 100}%;height:auto;filter:brightness(0) invert(${INK})`;
  fallbackTitle = document.createElement('div');
  fallbackTitle.textContent = 'Design de produit numérique';
  fallbackTitle.style.cssText = 'position:absolute;left:3.5%;top:7.5%;color:#000;letter-spacing:-.06em;line-height:1;font-weight:500;white-space:nowrap';
  front = document.createElement('img'); front.alt = '';
  front.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill;visibility:hidden';
  face.append(mark, fallbackTitle, front);
  back = document.createElement('img'); back.alt = '';
  back.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill;background:#fff;backface-visibility:hidden;transform:rotateY(180deg)';
  poster.append(face, back);
  const logoStyle = 'position:absolute;left:50%;top:50%;height:auto;transform:translate(-50%,-50%);pointer-events:none';
  original = document.createElement('img'); original.src = LOGO; original.alt = '';
  original.style.cssText = logoStyle + ';mix-blend-mode:plus-lighter';
  overlay.append(poster, original);
  part.append(overlay);
}

// Les deux faces 2D proviennent du même GLB, et servent de raccord ainsi que
// de secours si WebGL est indisponible. Aucun nouveau visuel n'est redessiné.
async function loadFaces() {
  const response = await fetch(MODEL);
  if (!response.ok) throw new Error('Texture carte indisponible');
  const bytes = await response.arrayBuffer(), view = new DataView(bytes);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('GLB invalide');
  const jsonLength = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonLength)));
  const bin = 20 + jsonLength + 8;
  for (const [img, name] of [[front, 'h-recto-blanche'], [back, 'h-verso-blanche']]) {
    const source = gltf.images.find(x => x.name === name);
    if (!source) continue;
    const bv = gltf.bufferViews[source.bufferView], offset = bin + (bv.byteOffset || 0);
    const url = URL.createObjectURL(new Blob([bytes.slice(offset, offset + bv.byteLength)], { type: source.mimeType }));
    img.addEventListener('load', () => { img.style.visibility = 'visible'; URL.revokeObjectURL(url); }, { once: true });
    img.src = url;
  }
}

function apply() {
  if (!overlay) return;
  const W = Math.max(1, part.clientWidth), H = Math.max(1, part.clientHeight), aspect = W / H;
  const bigW = Math.min(W * 0.82, H * 0.7 * IDEAL);
  const pr = part.getBoundingClientRect(), vr = stage.getBoundingClientRect();
  const finW = Math.min(vr.width * .9, vr.height * .9 * IDEAL);
  const dx = (vr.left - pr.left + vr.width / 2) - W / 2;
  const dy = (vr.top - pr.top + vr.height / 2) - H / 2;

  // Au premier instant, le filigrane occupe exactement le rectangle du
  // dernier logo affiché. La carte se révèle autour de lui, puis recule.
  const hero = document.querySelector('.cr-grow img:last-child');
  const lr = hero?.getBoundingClientRect();
  const logoW = lr?.width > 0 ? lr.width : Math.min(W * .9, H * .85 * 234 / 130);
  const logoH = lr?.height > 0 ? lr.height : logoW * 130 / 234;
  const lx = lr?.width > 0 ? lr.left - pr.left : (W - logoW) / 2;
  const ly = lr?.height > 0 ? lr.top - pr.top : (H - logoH) / 2;
  const matchW = logoW / MARK.width, matchH = matchW / IDEAL;
  const matchX = lx - MARK.x * matchW + matchW / 2 - W / 2;
  const matchY = ly - MARK.y * matchH + matchH / 2 - H / 2;
  // Le dézoom commence au même instant que le raccord, sans étape de fond blanc.
  const reveal = clamp(entry), z = smooth(scrub);
  const width = entry < 1 ? lerp(matchW, bigW, reveal) : lerp(bigW, finW, z);
  const tx = entry < 1 ? lerp(matchX, 0, reveal) : dx * z;
  const ty = entry < 1 ? lerp(matchY, 0, reveal) : dy * z;
  const turn = 180 * ramp(scrub, 1.25, 1.75);

  // Un seul mouvement : le papier et son filigrane apparaissent à mesure
  // que le logo recule. Seule la surface de la carte s'éclaircit, jamais le fond.
  const paper = ramp(entry, 0, .7);
  overlay.style.backgroundColor = '#000';
  overlay.style.visibility = entry > 0 ? 'visible' : 'hidden';
  overlay.style.zIndex = entry >= 1 ? '0' : '2';
  overlay.style.opacity = entry >= 1 && ready ? '0' : String(1 - (ready ? ramp(entry, .86, 1) : 0));
  overlay.style.transition = entry >= 1 ? 'opacity .25s ease' : 'none';
  poster.style.width = width + 'px'; poster.style.height = width / IDEAL + 'px';
  poster.style.transform = `translate(calc(-50% + ${tx}px),calc(-50% + ${ty}px)) rotateY(${turn}deg)`;
  poster.style.opacity = String(paper);
  fallbackTitle.style.fontSize = width * .037 + 'px';
  // Le logo de raccord est attaché aux coordonnées du filigrane de la carte
  // pendant tout le dézoom ; les deux formes ne peuvent pas se séparer.
  const markW = width * MARK.width, markH = markW * 130 / 234;
  const planeX = (W - width) / 2 + tx, planeY = (H - width / IDEAL) / 2 + ty;
  original.style.width = markW + 'px';
  original.style.left = planeX + MARK.x * width + markW / 2 + 'px';
  original.style.top = planeY + MARK.y * width / IDEAL + markH / 2 + 'px';
  original.style.opacity = String(1 - paper);

  if (viewer) {
    const ppm = bigW / CARD_W;
    const fov = 2 * Math.atan((H / 2) / ppm / R * Math.min(1, aspect / MV_IDEAL)) / rad;
    viewer.fieldOfView = fov.toFixed(3) + 'deg';
    viewer.style.transform = `translate3d(calc(${tx.toFixed(2)}px + var(--entree, 0px)),${ty.toFixed(2)}px,0) scale(${(width / bigW).toFixed(5)})`;
    viewer.cameraOrbit = `${turn.toFixed(2)}deg 90deg ${R}m`;
    viewer.style.opacity = ready && entry > 0 ? '1' : '0';
  }
  if (cartel) {
    const o = clamp((scrub - 1 - .45) / .4);
    cartel.style.opacity = o.toFixed(3);
    cartel.style.visibility = o > 0 ? '' : 'hidden';
  }
}

async function mountCards() {
  if (!customElements.get('model-viewer')) {
    self.ModelViewerElement = { ...(self.ModelViewerElement || {}), dracoDecoderLocation: '/js/draco/' };
    await import('/js/model-viewer.min.js?v=4.4.0');
  }
  viewer = document.createElement('model-viewer');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('min-camera-orbit', 'auto 0deg 1.5m');
  viewer.setAttribute('max-camera-orbit', 'auto 180deg 1.5m');
  viewer.setAttribute('min-field-of-view', '0.5deg');
  viewer.setAttribute('max-field-of-view', '60deg');
  viewer.setAttribute('shadow-intensity', '0');
  viewer.setAttribute('exposure', '1.05');
  viewer.interpolationDecay = 40;
  viewer.cameraTarget = '0m 0m 0m';
  // Le recto texturé est sur la face +Z du GLB ; le verso vient ensuite.
  viewer.cameraOrbit = `0deg 90deg ${R}m`;
  viewer.addEventListener('load', () => {
    viewer.variantName = 'blanche';
    ready = true;
    apply();
    viewer.jumpCameraToGoal();
  }, { once: true });
  part.prepend(viewer);
  apply();
  viewer.src = MODEL;
}

if (part && stage) {
  setupPoster();
  part.addEventListener('cr:entree', e => { if (entry !== e.detail) { entry = e.detail; apply(); } });
  part.addEventListener('cr:defile', e => { scrub = e.detail; apply(); });
  addEventListener('resize', apply);
  addEventListener('load', apply);
  // Préchargement dès l'ouverture pour que la carte soit prête au premier scroll.
  loadFaces().catch(error => console.warn('cr. — textures de carte indisponibles', error));
  mountCards().catch(error => console.warn('cr. — cartes 3D indisponibles', error));
  apply();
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
