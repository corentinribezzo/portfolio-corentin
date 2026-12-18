const modelUrl = '/models/cr-jersey.glb';
const section = document.querySelector('#tshirt .cr-fit');
const stage = section?.querySelector('.cr-view');
const fallback = stage?.querySelector('.cr-art');
const zoom = stage?.querySelector('input[type="checkbox"]');
const TURN = 10;                                             // amplitude des rotations (degrés)
let riseTurn = -TURN, zoomAmount = 0, scrubT = 0, whiteZoom = 0, refreshFrame = () => {};
const selected = () => section.querySelector('input[name="cr-coloris"]:checked');


function fixedViewer() {
  const viewer = document.createElement('model-viewer');
  viewer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;--progress-bar-height:0px';
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('min-field-of-view', '0.05deg');
  viewer.style.transformOrigin = '50% 0';
  viewer.setAttribute('max-field-of-view', '60deg');
  viewer.setAttribute('min-camera-orbit', 'auto auto 0.5m');   // la caméra peut reculer (présentation des 4 maillots)
  viewer.setAttribute('max-camera-orbit', 'auto auto 10m');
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

  // Deux vues 3D superposées pour le carrousel des versions : le t-shirt courant part à gauche
  // pendant que le suivant arrive par la droite, au rythme du défilement.
  const twin = fixedViewer();
  twin.cameraOrbit = viewer.cameraOrbit;
  // présentation des 4 maillots : une vue 3D par version
  const extra = [fixedViewer(), fixedViewer()];
  extra.forEach(v => { v.cameraOrbit = viewer.cameraOrbit; });
  const views = [viewer, twin, ...extra];
  // Ombres de contact entre les couches 3D. Le contour suit la manche droite
  // du modèle à 10° (coordonnées en mm par rapport au centre du maillot).
  const shadows = views.slice(0, -1).map(() => {
    const shadow = document.createElement('div');
    shadow.setAttribute('aria-hidden', 'true');
    shadow.style.cssText = 'position:absolute;pointer-events:none;opacity:0;transform-origin:0 0;width:150px;height:300px;filter:blur(10px)';
    shadow.innerHTML = '<svg width="150" height="300" viewBox="165 -305 150 300"><path fill="#000" d="M169 -287 C222 -275 245 -233 259 -186 L292 -68 Q297 -42 209 -28 Z"/></svg>';
    return shadow;
  });
  const loaded = new Set();
  const pair = [viewer, twin];
  const names = [...section.querySelectorAll('input[name="cr-coloris"]')].map(r => r.value);
  let twinReady = false;
  const role = new Map();                                    // vue → version affichée la dernière fois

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
      // en gros plan, le logo est centré sur l'écran (et non sur la zone 3D, plus courte que l'écran)
      const off = z ? Math.max(0, innerHeight / 2 - r.top - Hv / 2) : top + SH * ppm / 2 - Hv / 2;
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
    const T = Math.max(0, Math.min(names.length, scrubT));
    const a = shot(0), b = shot(1), rad = Math.PI / 180, lerp = (x, y) => x + (y - x) * e;
    // champ interpolé en échelle logarithmique : le rapprochement paraît régulier
    const ta = Math.tan(a.fov * rad / 2), tb = Math.tan(b.fov * rad / 2);
    const fov = 2 * Math.atan(Math.exp(lerp(Math.log(ta), Math.log(tb)))) / rad;
    const tx = lerp(a.tx, b.tx), ty = lerp(a.ty, b.ty), tz = lerp(a.tz, b.tz);
    twin.style.height = viewer.style.height; twin.style.bottom = viewer.style.bottom;
    const place = (v, name, dx, visible, turn = 0) => {
      const swapped = role.get(v) !== name;
      if (swapped) { role.set(v, name); v.variantName = name; }
      let angle = fov, x = tx + dx, y = ty, cover = 1;
      const z = visible && name === 'noirblanc' && scrubT >= names.length ? whiteZoom : 0;
      if (z > 0) {
        // Centre du carré blanc imprimé sur le GLB, en mètres, dans l'axe du gros plan.
        const dotX = 0.1223, dotY = 1.4757;
        const w = stage.clientWidth, h = stage.clientHeight, vh = Math.max(1, v.clientHeight);
        const tan = Math.tan(fov * rad / 2);
        const ppm = vh * Math.min(1, w / vh / idealAspect) / (2 * RG * tan);
        // Les 7 mm au centre du carré remplissent la vue. Sur mobile, le cadre
        // recouvre aussi la zone qui contenait le texte sous le modèle.
        const scale = Math.pow(Math.max(w, h) / (0.007 * ppm), z);
        cover = Math.pow(Math.max(1, h / vh), z);
        angle = 2 * Math.atan(tan * cover / scale) / rad;
        // Réduire l'écart à la cible à mesure que le champ se resserre.
        x = dotX + (tx - dotX) * (1 - z) / scale;
        y = dotY + (ty - dotY) * (1 - z) / scale;
      }
      v.style.transform = cover > 1 ? `scale(${cover})` : '';
      v.fieldOfView = angle.toFixed(5) + 'deg';
      // rotation (degrés, négatif = t-shirt tourné vers la droite) ; la caméra pivote autour du logo, qui reste au centre
      v.cameraOrbit = `${turn.toFixed(2)}deg 90deg 1.6m`;
      v.cameraTarget = `${x.toFixed(6)}m ${y.toFixed(6)}m ${tz.toFixed(4)}m`;
      v.jumpCameraToGoal();                                   // suit exactement le défilement (pas de retard ni de saut)
      v.style.opacity = visible ? '1' : '0';
    };
    // La lumière suit le recul et s'efface avant de plonger dans le point blanc.
    const dim = Math.max(0, Math.min(1, (T - 1) / .70));
    const studio = loaded.size === views.length ? dim * dim * (3 - 2 * dim) * (1 - Math.min(1, whiteZoom * 2)) : 0;
    section.style.setProperty('--cr-studio', studio.toFixed(3));
    if (T <= 1 || loaded.size < views.length) {
      // montée : le t-shirt tourne légèrement vers la droite (riseTurn) ; zoom : il revient vers la gauche, logo de face
      place(viewer, names[0], 0, true, riseTurn * (1 - e));
      views.slice(1).forEach(v => { v.style.opacity = '0'; });
      shadows.forEach(s => { s.style.opacity = '0'; });
      return;
    }
    // Présentation des maillots (étape suivante) : on dézoome du logo, et les trois autres versions arrivent par la
    // droite l'une après l'autre, comme entraînées ; à la fin, les 4 forment un bloc centré, légèrement tournés vers la gauche.
    const sP = Math.max(0, Math.min(1, T - 1));
    const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const ez = sm(sP / .7);
    const cols = desk.matches ? 4 : 2, rows = desk.matches ? 1 : 2;
    const S = .5, SHG = .7, YC = 1.303;                        // pas de référence du cadrage (m)
    const vw = Math.max(1, viewer.clientWidth), vh = Math.max(1, viewer.clientHeight);
    // Une colonne par quart d'écran : les manches extérieures débordent,
    // les quatre logos restent dans le cadre. En portrait, garder les deux rangées visibles.
    const scaleG = 1.145;
    const frameStep = S * .78 / scaleG;
    const Sd = frameStep * .85, SHd = SHG; // resserrer les colonnes sans changer la taille
    const ppmG = desk.matches ? vw / (cols * frameStep)
                              : Math.min(scaleG * vw / (S * .78 + .50), .97 * vh / (SHd + .37));
    // Sur écran très large, recadrer le bas du torse pour préserver les cols.
    const CUT = desk.matches ? Math.max(1.05, 1.65 - .90 * vh / ppmG) : 1.28;
    const baseSy = -(vh / 2) / ppmG + (YC - CUT);
    // Aligner la zone éclairée sur les épaules, même si les cols remontent en écran large.
    const collar = vh - (1.65 - CUT + (rows - 1) * SHd) * ppmG;
    section.style.setProperty('--cr-collar', Math.max(0, collar).toFixed(1) + 'px');
    // caméra reculée pendant le dézoom (perspective presque nulle : les 4 maillots se voient de la même façon)
    const RG = 1.6 + 6.4 * ez;
    const gFov = 2 * Math.atan((vh / 2) / ppmG / RG * Math.min(1, (vw / vh) / idealAspect)) / rad;
    // taille apparente interpolée en échelle logarithmique (pixels par mètre)
    const ppmB = (vh / 2) * Math.min(1, (vw / vh) / idealAspect) / (1.6 * Math.tan(b.fov * rad / 2));
    const ppmNow = Math.exp(Math.log(ppmB) + (Math.log(ppmG) - Math.log(ppmB)) * ez);
    const fovG = 2 * Math.atan((vh / 2) / ppmNow / RG * Math.min(1, (vw / vh) / idealAspect)) / rad;
    const yaw = 10 * ez; // légère rotation vers la gauche pendant le dézoom
    // dézoom centré sur le logo du premier maillot : le logo reste au centre de l'écran pendant le recul,
    // puis glisse vers sa place dans le bloc (déplacement en pixels lié au recul, surtout en fin de mouvement)
    const LX = 0.102, LY = 1.485;
    // Le premier maillot suit sa trajectoire vers le groupe final. Au départ,
    // la manche du suivant reste hors cadre, même sur un écran très large.
    const halfView = vw / (2 * ppmB);
    const startGap = Math.max(S, LX + .32 + 1.15 * halfView); // demi-maillot et marge de perspective
    const extraGap = (startGap - Sd) * (1 - sm((ez - .08) / .92));
    const rowSy = row => baseSy + (rows - 1 - row) * SHd;
    const sx0 = (0 - (cols - 1) / 2) * Sd, sy0 = rowSy(0);
    const g = ez * ez;
    const Px = (LX + sx0) * ppmG * g, Pu = (LY - YC + sy0) * ppmG * g;   // position du logo (px, vers le haut)
    const s0x = Px / ppmNow - LX, s0y = Pu / ppmNow - (LY - YC);         // centre du 1er maillot (m, à l'échelle courante)
    views.forEach((v, k) => {
      const name = names[k];
      if (role.get(v) !== name) { role.set(v, name); v.variantName = name; }
      const col = k % cols, row = Math.floor(k / cols);
      const sx = (col - (cols - 1) / 2) * Sd, sy = rowSy(row);
      let x, y, tzz = 0, ang = fovG;
      if (k === 0) {
        x = -s0x; y = YC - s0y; tzz = b.tz * (1 - ez);
      } else {
        // Les colonnes se resserrent au rythme du dézoom, sans déplacer le premier maillot.
        const px = s0x + (sx - sx0) + col * extraGap, py = s0y + (sy - sy0);
        x = -px; y = YC - py;
      }
      // Seulement quand une autre manche se trouve derrière, sur la même rangée.
      const shadow = shadows[k];
      if (shadow) {
        const contact = col < cols - 1 ? sm((.065 - extraGap) / .065) * sm((ez - .8) / .2) : 0;
        const alpha = .24 * contact * (1 - sm(whiteZoom * 5));
        shadow.style.opacity = alpha.toFixed(3);
        if (alpha > 0) {
          const left = vw / 2 + (.165 - x) * ppmNow;
          const top = vh / 2 + (y - YC - .305) * ppmNow;
          shadow.style.transform = `translate(${left}px,${top}px) scale(${ppmNow / 1000})`;
        }
      }
      let cover = 1;
      const z = name === 'noirblanc' ? whiteZoom : 0;
      if (z > 0) {
        // zoom sur le point blanc du maillot noir, depuis sa place dans le bloc
        const dotX = 0.1223, dotY = 1.4757, w = stage.clientWidth, h = stage.clientHeight;
        const tan = Math.tan(fovG * rad / 2);
        const ppm = vh * Math.min(1, w / vh / idealAspect) / (2 * 1.6 * tan);
        const scale = Math.pow(Math.max(w, h) / (0.007 * ppm), z);
        cover = Math.pow(Math.max(1, h / vh), z);
        ang = 2 * Math.atan(tan * cover / scale) / rad;
        x = dotX + (x - dotX) * (1 - z) / scale;
        y = dotY + (y - dotY) * (1 - z) / scale;
      }
      v.style.transform = cover > 1 ? `scale(${cover})` : '';
      v.fieldOfView = ang.toFixed(5) + 'deg';
      // rotation : la caméra tourne autour de la cible, déplacée pour que chaque maillot garde sa place
      // et sa taille à l'écran (il pivote sur lui-même)
      const th = (z > 0 ? yaw * (1 - z) : yaw) * rad, off = -x;
      v.cameraOrbit = `${(th / rad).toFixed(3)}deg 90deg ${RG.toFixed(3)}m`;
      v.cameraTarget = `${(-off * Math.cos(th)).toFixed(6)}m ${y.toFixed(6)}m ${(tzz + off * Math.sin(th)).toFixed(5)}m`;
      v.jumpCameraToGoal();
      v.style.height = viewer.style.height; v.style.bottom = viewer.style.bottom;
      v.style.opacity = name === 'noirblanc' || !whiteZoom ? '1' : String(Math.max(0, 1 - whiteZoom * 3));
    });
  }
  refreshFrame = frame;

  function restoreImages() {
    events.abort();
    viewer.remove();
    twin.remove();
    extra.forEach(v => v.remove());
    shadows.forEach(s => s.remove());
    fallback.style.removeProperty('display');
    refreshFrame = zoomBackup;
    zoomBackup();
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
    frame();
    viewer.jumpCameraToGoal();
    addEventListener('resize', frame, options);
    label.style.zIndex = '2';
    fallback.style.display = 'none';
    viewer.style.opacity = '1';
    // seconde vue pour le carrousel (même modèle, déjà en cache)
    twin.addEventListener('load', () => { twinReady = true; frame(); twin.jumpCameraToGoal(); }, { ...options, once: true });
    twin.addEventListener('error', () => twin.remove(), options);
    // ordre d'empilement : le premier maillot devant, puis les suivants derrière (ils se chevauchent sans cacher les logos)
    viewer.before(twin);
    twin.src = modelUrl;
    loaded.add(viewer);
    views.slice(1).forEach(v => v.addEventListener('load', () => { loaded.add(v); frame(); }, { ...options, once: true }));
    twin.before(extra[1], extra[0]);
    shadows.forEach((s, i) => views[i].before(s));
    extra.forEach(v => { v.addEventListener('error', () => v.remove(), options); v.src = modelUrl; });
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
      fallback.style.removeProperty('display');
      refreshFrame = zoomBackup;
      zoomBackup();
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

// Si le GLB est indisponible, viser le même carré dans le WebP de secours.
function zoomBackup() {
  const shot = fallback.querySelector('[data-cr="noirblanc"]');
  const img = shot?.querySelector('img');
  if (!img) return;
  if (!whiteZoom) { shot.style.transform = ''; return; }
  // Centre du point (1165, 234) dans le rendu 1920 × 1080 après le décalage CSS.
  const dx = (1165 / 1920 - .5 - .0915) * img.offsetWidth;
  const dy = (234 / 1080 - .5 + .296) * img.offsetHeight;
  const scale = Math.pow(Math.max(stage.clientWidth, stage.clientHeight) / Math.max(1, img.offsetHeight * 3.2 * .009), whiteZoom);
  shot.style.transform = `scale(${scale}) translate(${-dx * whiteZoom}px, ${-dy * whiteZoom}px)`;
}

document.getElementById('presentation')?.addEventListener('cr:entree', e => {
  if (whiteZoom === e.detail) return;
  whiteZoom = e.detail;
  refreshFrame();
});

// Défilement (étapes gérées par cr-aimant.js via data-holds="4" sur #tshirt) :
// de 0 à 1, zoom contrôlé sur le logo — la caméra suit le défilement et les infos s'effacent progressivement ;
// à 2, 3, 4 : versions suivantes, en gros plan. La 4e se prolonge par le zoom sur le point blanc.
const part = document.getElementById('tshirt');
const side = section?.querySelector('.cr-side');
if (part && section) part.addEventListener('cr:defile', e => {
  const t = e.detail;
  scrubT = t;
  zoomAmount = Math.max(0, Math.min(1, t));
  if (side) {
    const o = Math.max(0, 1 - zoomAmount * 2.5);               // les infos disparaissent dès le début du zoom
    side.style.opacity = o.toFixed(3);
    side.style.visibility = o > 0 ? '' : 'hidden';
  }
  if (zoom) zoom.checked = zoomAmount >= 0.5;                  // pour les images de secours (sans 3D)
  // version la plus présente à l'écran (images de secours, couleur du menu)
  const radios = [...section.querySelectorAll('input[name="cr-coloris"]')];
  const v = Math.max(0, Math.min(radios.length - 1, Math.round(t - 1)));
  if (radios[v] && !radios[v].checked) radios[v].checked = true;
  refreshFrame();
  // menu de gauche : en gros plan il passe sur le t-shirt → blanc sur le t-shirt noir, noir sinon
  document.documentElement.dataset.crMenu = t > 1.38 ? 'blanc' : 'noir';
});

// Entrée du t-shirt : il monte depuis le bas de l'écran avec une légère rotation, puis se pose à sa place
// (progression envoyée par cr-aimant.js pendant le zoom dans le carré vert).
document.getElementById('tshirt')?.addEventListener('cr:montee', e => {
  const r = Math.max(0, Math.min(1, e.detail));
  const k = 1 - Math.pow(1 - r, 3);                              // arrivée qui ralentit en se posant
  document.querySelectorAll('#tshirt model-viewer').forEach(v => {
    v.style.translate = k >= 1 ? '' : `0 ${((1 - k) * 75).toFixed(2)}%`;
  });
  riseTurn = TURN * 0.8 * (1 - k) - TURN * k;                  // de légèrement à gauche à légèrement à droite
  refreshFrame();
});
