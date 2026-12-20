// Mobile : les vues descendent sous la barre flottante du navigateur (--crBleed) ; on cale le contenu sur la partie visible
let bleedProbe = null;
const bleedPx = () => {
  if (!bleedProbe) { bleedProbe = document.createElement('div'); bleedProbe.setAttribute('aria-hidden', 'true');
    bleedProbe.style.cssText = 'position:absolute;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:var(--crBleed, 0px)'; document.body.append(bleedProbe); }
  return bleedProbe.offsetHeight || 0;
};
const modelUrl = 'images';
const section = document.querySelector('#tshirt .cr-fit');
const stage = section?.querySelector('.cr-view');
const fallback = stage?.querySelector('.cr-art');
const zoom = stage?.querySelector('input[type="checkbox"]');
const TURN = 10;
const GROUP_YAW = 6;                                          // inclinaison des t-shirts dans le groupe (degrés)                                             // amplitude des rotations (degrés)
let pushK = 0;                                               // menu ouvert : maillots resserrés (0 → 1)
let riseTurn = matchMedia('(min-width: 821px)').matches ? -TURN : 0, zoomAmount = 0, scrubT = 0, whiteZoom = 0, refreshFrame = () => {};
const selected = () => section.querySelector('input[name="cr-coloris"]:checked');


// T-shirts en images (plus de 3D) : chaque maillot a été rendu une fois pour toutes, en très haute définition
// (4 500 px par mètre, fond transparent), sous plusieurs angles. Un petit « faux model-viewer » reprend la même
// interface (caméra, champ, coloris) : tout le cadrage existant est conservé, mais l'écran n'affiche plus que des
// images déplacées et agrandies (beaucoup plus léger et fluide). Entre deux angles rendus, fondu enchaîné.
const SHIRTS = {"blancnoir":[{"t":-10.0,"src":"blancnoir_-10.webp","w":2652,"h":3104,"ox":1372.0,"oy":1508.0},{"t":-8.0,"src":"blancnoir_-8.webp","w":2663,"h":3101,"ox":1371.0,"oy":1506.0},{"t":-6.0,"src":"blancnoir_-6.webp","w":2671,"h":3098,"ox":1368.0,"oy":1503.0},{"t":-4.0,"src":"blancnoir_-4.webp","w":2678,"h":3096,"ox":1365.0,"oy":1501.0},{"t":-2.0,"src":"blancnoir_-2.webp","w":2681,"h":3094,"ox":1360.0,"oy":1499.0},{"t":0.0,"src":"blancnoir_0.webp","w":2680,"h":3092,"ox":1353.0,"oy":1497.0},{"t":2.0,"src":"blancnoir_2.webp","w":2677,"h":3088,"ox":1345.0,"oy":1494.0},{"t":4.0,"src":"blancnoir_4.webp","w":2672,"h":3087,"ox":1335.0,"oy":1493.0},{"t":6.0,"src":"blancnoir_6.webp","w":2663,"h":3090,"ox":1324.0,"oy":1496.0},{"t":8.0,"src":"blancnoir_8.webp","w":2652,"h":3092,"ox":1312.0,"oy":1498.0}],"grisnoir":[{"t":0.0,"src":"grisnoir_0.webp","w":2680,"h":3092,"ox":1353.0,"oy":1497.0},{"t":3.0,"src":"grisnoir_3.webp","w":2675,"h":3087,"ox":1340.0,"oy":1493.0},{"t":6.0,"src":"grisnoir_6.webp","w":2663,"h":3090,"ox":1324.0,"oy":1496.0}],"noirblanc":[{"t":0.0,"src":"noirblanc_0.webp","w":2680,"h":3092,"ox":1353.0,"oy":1497.0},{"t":3.4,"src":"noirblanc_3-4.webp","w":2675,"h":3087,"ox":1339.0,"oy":1493.0},{"t":6.8,"src":"noirblanc_6-8.webp","w":2659,"h":3091,"ox":1319.0,"oy":1497.0},{"t":10.2,"src":"noirblanc_10-2.webp","w":2636,"h":3094,"ox":1296.0,"oy":1501.0}]};
const SHIRT_PPM = 4500, SHIRT_O = [0, 1.3, 0], SHIRT_IDEAL = 0.79;
const shirtPreload = (() => {
  let p = null;
  return () => p || (p = Promise.all(Object.values(SHIRTS).flat().map(e => {
    const im = new Image(); im.decoding = 'async'; im.src = '/img/tshirts/' + e.src + '?v=1';
    e.img = im;
    return (im.decode ? im.decode() : new Promise(r => { im.onload = r; })).catch(() => {});
  })));
})();
function fixedViewer() {
  const el = document.createElement('div');
  el.className = 'cr-shirt2d';
  el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;overflow:hidden;contain:strict';
  const mk = () => { const i = document.createElement('img'); i.alt = ''; i.decoding = 'async'; i.draggable = false;
    i.style.cssText = 'position:absolute;left:0;top:0;max-width:none;transform-origin:0 0;will-change:transform,opacity;pointer-events:none'; el.append(i); return i; };
  const A = mk(), B = mk();
  const st = { variant: Object.keys(SHIRTS)[0], theta: 0, R: 1.6, T: [0, 1.3, 0], fov: 30, loaded: false, orbit: '', target: '', fovStr: '' };
  const num = s => (String(s).match(/-?[\d.]+(e-?\d+)?/g) || []).map(Number);
  const rad = Math.PI / 180;
  // même élargissement du champ que model-viewer en portrait : le code de cadrage le mesure et le compense
  const effFov = () => { const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
    return 2 * Math.atan(Math.tan(st.fov * rad / 2) * Math.max(1, SHIRT_IDEAL / (w / h))) / rad; };
  const put = (img, e, x, y, k, op) => {
    if (img.dataset.src !== e.src) { img.dataset.src = e.src; img.src = e.img?.src || ('/img/tshirts/' + e.src + '?v=1'); img.style.width = e.w + 'px'; img.style.height = e.h + 'px'; }
    img.style.transform = `translate3d(${(x - e.ox * k).toFixed(2)}px,${(y - e.oy * k).toFixed(2)}px,0) scale(${k.toFixed(5)})`;
    img.style.opacity = op;
  };
  const render = () => {
    if (!st.loaded) return;
    const list = SHIRTS[st.variant] || Object.values(SHIRTS)[0];
    const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
    const ppm = (h / 2) / (st.R * Math.tan(effFov() * rad / 2)), k = ppm / SHIRT_PPM;
    const t = st.theta * rad, r = [Math.cos(t), 0, -Math.sin(t)];
    const d = [SHIRT_O[0] - st.T[0], SHIRT_O[1] - st.T[1], SHIRT_O[2] - st.T[2]];
    const x = w / 2 + (d[0] * r[0] + d[2] * r[2]) * ppm, y = h / 2 - d[1] * ppm;
    let i = 0; while (i < list.length - 2 && list[i + 1].t <= st.theta) i++;
    const a = list[i], b = list[Math.min(list.length - 1, i + 1)];
    const f = b === a ? 0 : Math.max(0, Math.min(1, (st.theta - a.t) / (b.t - a.t)));
    put(A, f < 1 ? a : b, x, y, k, '1');
    if (f > 0 && f < 1) put(B, b, x, y, k, f.toFixed(3)); else B.style.opacity = '0';
  };
  let raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  Object.defineProperties(el, {
    cameraOrbit: { get: () => st.orbit, set(v) { st.orbit = v; const n = num(v); if (n.length) st.theta = n[0]; if (n.length > 2) st.R = n[2]; later(); } },
    cameraTarget: { get: () => st.target, set(v) { st.target = v; const n = num(v); if (n.length >= 3) st.T = n.slice(0, 3); later(); } },
    fieldOfView: { get: () => st.fovStr, set(v) { st.fovStr = v; const n = num(v); if (n.length) st.fov = n[0]; later(); } },
    variantName: { get: () => st.variant, set(v) { if (SHIRTS[v]) st.variant = v; later(); } },
    loaded: { get: () => st.loaded },
    availableVariants: { get: () => Object.keys(SHIRTS) },
    model: { get: () => ({ materials: [] }) },
    interpolationDecay: { get: () => 0, set() {} },
    src: { get: () => '', set() { shirtPreload().then(() => { st.loaded = true; render(); el.dispatchEvent(new Event('load')); }); } },
  });
  el.getFieldOfView = () => effFov();
  el.jumpCameraToGoal = () => render();
  const viewer = el;
  viewer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;overflow:hidden';
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('min-field-of-view', '0.005deg');
  viewer.style.transformOrigin = '50% 0';
  viewer.setAttribute('max-field-of-view', '60deg');
  viewer.setAttribute('min-camera-orbit', 'auto auto 0.5m');   // la caméra peut reculer (présentation des maillots)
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

  // Une vue par coloris présent dans la page.
  const names = [...section.querySelectorAll('input[name="cr-coloris"]')].map(r => r.value);
  const views = names.map((_, i) => i ? fixedViewer() : viewer);
  const others = views.slice(1);
  others.forEach(v => { v.cameraOrbit = viewer.cameraOrbit; });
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
    const SH = 0.69, YC = 1.303, TOPY = YC + SH / 2;            // t-shirt : hauteur, centre, haut du col (m)
    const side = section.querySelector('.cr-side');
    if (desk.matches) {
      // ordinateur : t-shirt plus grand, son haut aligné sur la marge du dessus (comme le texte, à droite) ;
      // en gros plan, logo centré
      const M = Math.round(H * .1);
      if (side) { side.style.top = M + 'px'; side.style.bottom = ''; }
      fov = z ? 11 : 21;                                        // gros plan un peu plus large : t-shirt plus bas, logo au centre
      const half = 1.6 * Math.tan(fov * rad / 2), ppm = (H / 2) / half;
      // colonnes (comme Noctalis) : le t-shirt est centré dans la colonne de gauche, le texte occupe celle de droite
      const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 24;
      const colA = Math.min(230, Math.max(170, W * .13)), colW = (W - colA - pad) * .36;
      const c1 = (colA + (W - pad - colW - W * .04)) / 2;
      tx = z ? 0.102 : -(c1 - W / 2) / ppm;
      ty = z ? 1.485 : TOPY - (H / 2 - M) / ppm;
    } else {
      // mobile : t-shirt plus grand, en haut (marge du dessus respectée), coupé net au-dessus du texte, qui suit juste
      // dessous ; la vue 3D occupe tout l'écran (le bas est masqué au repos, dévoilé pendant le zoom)
      // mobile : t-shirt grand et entier, en haut (marge du dessus respectée) ; la description s'ouvre
      // dans une fenêtre (bouton « i » à côté des flèches), elle ne recouvre plus le t-shirt
      const M = 64;                                              // plus bas
      const ppm0 = W / 0.48;                                     // plus grand
      viewer.style.height = '100%'; viewer.style.bottom = '0px';
      section.style.setProperty('--crCut', '0px');
      const ppm = z ? W / 0.28 : ppm0;
      fov = 2 * Math.atan((H / 2) / ppm / 1.6 * Math.min(1, aspect / idealAspect)) / rad;
      tx = z ? 0.102 : 0;
      ty = z ? 1.485 : TOPY - (H / 2 - M) / ppm;
    }
    return { fov, tx, ty, tz: z ? 0.074 : 0 };
  }
  // model-viewer élargit lui-même le champ en portrait, mais pas du même facteur pour chaque vue (mesuré : la
  // première vue l'élargit moins). On mesure ce facteur par vue et on corrige, pour que toutes cadrent pareil.
  const amp = new WeakMap(), lastSet = new WeakMap();
  let remeasure = 0;
  const setFov = (v, deg) => {
    const rad = Math.PI / 180, w = Math.max(1, v.clientWidth), h = Math.max(1, v.clientHeight);
    const want = Math.max(1, idealAspect / (w / h));            // facteur supposé dans nos calculs
    const prev = lastSet.get(v);
    if (prev && v.loaded && v.getFieldOfView) {
      const got = Math.tan(v.getFieldOfView() * rad / 2) / Math.tan(prev.set * rad / 2);
      // seulement à l'arrêt (le champ demandé n'a presque pas changé) : la mesure n'est pas faussée par le mouvement
      const still = Math.abs(prev.deg - deg) < deg * .002;
      if (still && isFinite(got) && got > .5 && got < 4 && prev.key === w + 'x' + h) amp.set(v, { k: got, key: prev.key });
    }
    const a = amp.get(v), k = a && a.key === w + 'x' + h ? a.k : want;
    if (!a || a.key !== w + 'x' + h) { clearTimeout(remeasure); remeasure = setTimeout(() => refreshFrame(), 300); }   // re-mesure une fois immobile
    const set = 2 * Math.atan(Math.tan(deg * rad / 2) * want / k) / rad;
    lastSet.set(v, { set, deg, key: w + 'x' + h });
    v.fieldOfView = set.toFixed(5) + 'deg';
  };
  // zoom contrôlé : la caméra suit le défilement (zoomAmount entre 0 et 1), sans saut
  function frame() {
    if (desk.matches) { viewer.style.height = '100%'; viewer.style.bottom = '0px'; }
    const t = Math.max(0, Math.min(1, zoomAmount)), e = t * t * (3 - 2 * t);   // adoucissement aux extrémités
    const T = Math.max(0, Math.min(names.length + 1, scrubT));
    const a = shot(0), b = shot(1), rad = Math.PI / 180, lerp = (x, y) => x + (y - x) * e;
    // champ interpolé en échelle logarithmique : le rapprochement paraît régulier
    const ta = Math.tan(a.fov * rad / 2), tb = Math.tan(b.fov * rad / 2);
    const fov = 2 * Math.atan(Math.exp(lerp(Math.log(ta), Math.log(tb)))) / rad;
    const tx = lerp(a.tx, b.tx), ty = lerp(a.ty, b.ty), tz = lerp(a.tz, b.tz);
    others.forEach(v => { v.style.height = viewer.style.height; v.style.bottom = viewer.style.bottom; });
    // mobile : au repos, le t-shirt est coupé net au-dessus du texte ; pendant le zoom, il prend tout l'écran
    const cutPx = parseFloat(section.style.getPropertyValue('--crCut')) || 0;
    const clip = !desk.matches && cutPx && T < 1 ? `inset(0 0 ${((stage.clientHeight - cutPx) * (1 - e)).toFixed(1)}px 0)` : '';
    views.forEach(v => { v.style.clipPath = clip; });
    const place = (v, name, dx, visible, turn = 0) => {
      const swapped = role.get(v) !== name;
      if (swapped) { role.set(v, name); v.variantName = name; }
      let angle = fov, x = tx + dx, y = ty, cover = 1;
      const z = 0;                                              // plus de zoom sur le point blanc
      if (z > 0) {
        // Centre du carré blanc imprimé sur le GLB, en mètres, dans l'axe du gros plan.
        const dotX = 0.1223, dotY = 1.4757;
        const w = stage.clientWidth, h = stage.clientHeight, vh = Math.max(1, v.clientHeight);
        const tan = Math.tan(fov * rad / 2);
        const ppm = vh * Math.min(1, w / vh / idealAspect) / (2 * 1.6 * tan);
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
      setFov(v, angle);
      // rotation (degrés, négatif = t-shirt tourné vers la droite) ; la caméra pivote autour du logo, qui reste au centre
      v.cameraOrbit = `${turn.toFixed(2)}deg 90deg 1.6m`;
      v.cameraTarget = `${x.toFixed(6)}m ${y.toFixed(6)}m ${tz.toFixed(4)}m`;
      v.jumpCameraToGoal();                                   // suit exactement le défilement (pas de retard ni de saut)
      v.style.opacity = visible ? '1' : '0';
    };
    // Avant le dézoom (T ≤ 1), les autres maillots sont déjà rendus à leur place de départ, masqués :
    // au dézoom, ils apparaissent sans image périmée (on voyait brièvement le maillot noir).
    const restOnly = T <= 1;
    if (restOnly) {
      // montée : le t-shirt tourne légèrement vers la droite (riseTurn) ; zoom : il revient vers la gauche, logo de face
      // ordinateur : le premier t-shirt est incliné comme les autres dès le départ (6°), sans rotation — les images
      // pré-rendues ne se fondent plus entre plusieurs angles (effet de mirage)
      place(viewer, names[0], 0, true, desk.matches ? GROUP_YAW : riseTurn * (1 - e));
      shadows.forEach(s => { s.style.opacity = '0'; });
      if (loaded.size < views.length) { views.slice(1).forEach(v => { v.style.opacity = '0'; }); return; }
    }
    const T1 = Math.max(1, T);
    if (desk.matches) {
      // ordinateur : présentation des maillots (dézoom qui révèle les quatre coloris côte à côte)
      views.forEach(v => { v.style.clipPath = ''; });
      // Le dézoom révèle les autres coloris autour du premier logo.
      const sP = Math.max(0, Math.min(1, T1 - 1));
      const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      const ez = sm(sP / .7);
      const cols = desk.matches ? views.length : Math.min(2, views.length);
      const rows = Math.ceil(views.length / cols);
      const S = .5, SHG = .7, YC = 1.303;                        // pas de référence du cadrage (m)
      const vw = Math.max(1, viewer.clientWidth), vh = Math.max(1, viewer.clientHeight);
      // Une colonne par coloris sur ordinateur, deux par rangée sur mobile.
      const scaleG = 1.08;
      const frameStep = S * .78 / scaleG;
      const Sd = frameStep * .8, SHd = SHG; // maillots rapprochés : plus de fond visible entre eux
      const ppmG = desk.matches ? vw / (cols * frameStep)
                                : Math.min(scaleG * vw / (S * .78 + .50), .97 * vh / (SHd + .37));
      // Sur écran très large, recadrer le bas du torse pour préserver les cols.
      const CUT = desk.matches ? Math.max(1.05, 1.65 - .90 * vh / ppmG) + .07 : 1.28;   // un peu plus bas
      const baseSy = -(vh / 2) / ppmG + (YC - CUT);
      // caméra reculée pendant le dézoom (perspective presque nulle : les maillots se voient de la même façon)
      const RG = 1.6 + 6.4 * ez;
      const gFov = 2 * Math.atan((vh / 2) / ppmG / RG * Math.min(1, (vw / vh) / idealAspect)) / rad;
      // taille apparente interpolée en échelle logarithmique (pixels par mètre)
      const ppmB = (vh / 2) * Math.min(1, (vw / vh) / idealAspect) / (1.6 * Math.tan(b.fov * rad / 2));
      const ppmNow = Math.exp(Math.log(ppmB) + (Math.log(ppmG) - Math.log(ppmB)) * ez);
      const fovG = 2 * Math.atan((vh / 2) / ppmNow / RG * Math.min(1, (vw / vh) / idealAspect)) / rad;
      const yaw = desk.matches ? GROUP_YAW : GROUP_YAW * ez; // ordinateur : même inclinaison du début à la fin
      // dézoom centré sur le logo du premier maillot : le logo reste au centre de l'écran pendant le recul,
      // puis glisse vers sa place dans le bloc (déplacement en pixels lié au recul, surtout en fin de mouvement)
      const LX = 0.102, LY = 1.485;
      // Le premier maillot suit sa trajectoire vers le groupe final. Au départ,
      // la manche du suivant reste hors cadre, même sur un écran très large.
      const halfView = vw / (2 * ppmB);
      const startGap = Math.max(S, LX + .32 + 1.15 * halfView); // demi-maillot et marge de perspective
      const extraGap = (startGap - Sd) * (1 - sm((ez - .08) / .92));
      const rowSy = row => baseSy + (rows - 1 - row) * SHd;
      // bloc décalé de la position du logo sur le maillot : les logos sont centrés dans la vue
      const sx0 = (0 - (cols - 1) / 2) * Sd - LX, sy0 = rowSy(0);
      const g = ez * ez;
      const Px = (LX + sx0) * ppmG * g, Pu = (LY - YC + sy0) * ppmG * g;   // position du logo (px, vers le haut)
      const s0x = Px / ppmNow - LX, s0y = Pu / ppmNow - (LY - YC);         // centre du 1er maillot (m, à l'échelle courante)
      views.forEach((v, k) => {
      if (restOnly && v === viewer) return;
        const name = names[k];
        if (role.get(v) !== name) { role.set(v, name); v.variantName = name; }
        const col = k % cols, row = Math.floor(k / cols);
        const rowSize = Math.min(cols, views.length - row * cols);
        const sx = (col - (rowSize - 1) / 2) * Sd - LX, sy = rowSy(row);
        let x, y, tzz = 0, ang = fovG;
        if (k === 0) {
          x = -s0x; y = YC - s0y; tzz = b.tz * (1 - ez);
        } else {
          // Les colonnes se resserrent au rythme du dézoom, sans déplacer le premier maillot.
          // à la sortie, les maillots se resserrent derrière le premier (illusion d'accélération)
          const squeeze = (1 - .6 * sm(whiteZoom / .8)) * (1 - .45 * sm(pushK));   // menu ouvert : maillots mis de côté, resserrés
          const px = s0x + ((sx - sx0) + col * extraGap) * squeeze, py = s0y + (sy - sy0);
          x = -px; y = YC - py;
        }
        // Sortie : au défilement suivant, tous les maillots partent ensemble vers la gauche (whiteZoom = progression)
        const black = name === 'noirblanc';
        const slide = 0;
        const ex = Math.max(0, Math.min(1, whiteZoom));
        x += ex * ex * (vw / ppmNow + 1.4);                       // départ lent puis accélération vers la gauche
        // Seulement quand une autre manche se trouve derrière, sur la même rangée.
        const shadow = shadows[k];
        if (shadow) {
          const contact = col < rowSize - 1 ? sm((.065 - extraGap) / .065) * sm((ez - .8) / .2) : 0;
          const alpha = .07 * contact * (1 - sm(whiteZoom * 5));
          shadow.style.opacity = alpha.toFixed(3);
          if (alpha > 0) {
            const left = vw / 2 + (.165 - x) * ppmNow;
            const top = vh / 2 + (y - YC - .305) * ppmNow;
            shadow.style.transform = `translate(${left}px,${top}px) scale(${ppmNow / 1000})`;
          }
        }
        let cover = 1;
        const z = 0;
        if (z > 0) {
          // zoom sur le point blanc du maillot noir, après recentrage
          const dotX = 0.1223, dotY = 1.4757, w = stage.clientWidth, h = stage.clientHeight;
          const tan = Math.tan(fovG * rad / 2);
          const ppm = vh * Math.min(1, w / vh / idealAspect) / (2 * RG * tan);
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
        // le noir paraît moins tourné (son volume se lit moins) : on accentue un peu sa rotation pour qu'il suive les autres
        const th = yaw * (black ? 1.7 : 1) * rad, off = -x;
        v.cameraOrbit = `${(th / rad).toFixed(3)}deg 90deg ${RG.toFixed(3)}m`;
        v.cameraTarget = `${(-off * Math.cos(th)).toFixed(6)}m ${y.toFixed(6)}m ${(tzz + off * Math.sin(th)).toFixed(5)}m`;
        v.jumpCameraToGoal();
        v.style.height = viewer.style.height; v.style.bottom = viewer.style.bottom;
        v.style.opacity = !restOnly ? '1' : '0';
      });

      return;
    }
    // mobile — Dézoom (T 1 → 2), centré sur le logo, jusqu'au t-shirt entier qui prend toute la place disponible ;
    // puis carrousel (T 2 → 2 + n − 1) : un t-shirt par vue, le suivant arrive de la droite.
    const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    shadows.forEach(sh => { sh.style.opacity = '0'; });
    const vw = Math.max(1, stage.clientWidth), vh = Math.max(1, stage.clientHeight);
    const comp = Math.min(1, (vw / vh) / idealAspect);
    const ppmOf = f => (vh / 2) * comp / (1.6 * Math.tan(f * rad / 2));
    const fovOf = p => 2 * Math.atan((vh / 2) * comp / p / 1.6) / rad;
    const SW = 0.62, SHF = 0.72, YCF = 1.303, LX = 0.102, LY = 1.485;
    // même placement que le t-shirt blanc au repos : grand, en haut de l'écran (marge de 16 px)
    // vue par défaut = gros plan sur le logo (plus d'étape de zoom) ; le carrousel présente chaque t-shirt ainsi
    const ppmB = ppmOf(b.fov), ppmF = ppmB, ppmNow = ppmB, ez = 1;
    const fovNow = fovOf(ppmNow);
    const cx0 = LX, cy0 = LY;                                   // logo au centre de l'écran
    // carrousel : position (en vues) avec un arrêt net sur chaque t-shirt
    const u = Math.max(0, Math.min(names.length - 1, T1 - 2)), ui = Math.min(names.length - 2, Math.floor(u));
    const c = T1 <= 2 ? 0 : ui + sm((u - ui - .08) / .84);
    // pas du carrousel (m, fixe) : les t-shirts sont déjà à leur place pendant le dézoom, qui les révèle
    const viewM = Math.max(vw / ppmF, SW) + .04;                // une vue par t-shirt, sans que le voisin dépasse
    views.forEach((v, k) => {
      if (restOnly && v === viewer) return;
      const name = names[k];
      if (role.get(v) !== name) { role.set(v, name); v.variantName = name; }
      let x = cx0 - (k - c) * viewM, y = cy0 - bleedPx() / 2 / ppmNow, ang = fovNow, cover = 1;   // logo au centre de la partie visible
      const z = 0;
      x += sm(whiteZoom) * (vw / ppmNow + SW);                  // sortie vers la gauche avec les autres
      if (z > 0) {
        // zoom sur le point blanc du maillot noir (centré dans sa vue)
        const dotX = 0.1223, dotY = 1.4757;
        const tan = Math.tan(fovNow * rad / 2);
        const scale = Math.pow(Math.max(vw, vh) / (0.007 * ppmNow), z);
        ang = 2 * Math.atan(tan / scale) / rad;
        x = dotX + (x - dotX) * (1 - z) / scale;
        y = dotY + (y - dotY) * (1 - z) / scale;
      }
      const onScreen = Math.abs(k - c) < 1.2 || (whiteZoom > 0 && Math.abs(k - c) < 2.2);
      v.style.opacity = !restOnly && onScreen ? '1' : '0';
      // fluidité du carrousel : un maillot hors de l'écran est sorti de la fenêtre (model-viewer cesse alors de le
      // dessiner) et sa caméra n'est pas recalculée
      v.style.transform = onScreen || restOnly ? '' : 'translate3d(300vw,0,0)';
      v.style.clipPath = '';
      if (!onScreen && !restOnly) return;
      setFov(v, ang);
      v.cameraOrbit = '0deg 90deg 1.6m';
      v.cameraTarget = `${x.toFixed(6)}m ${y.toFixed(6)}m ${b.tz.toFixed(5)}m`;
      v.jumpCameraToGoal();
      v.style.height = '100%'; v.style.bottom = '0px';
    });
  }
  refreshFrame = frame;

  function restoreImages() {
    events.abort();
    viewer.remove();
    others.forEach(v => v.remove());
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
    loaded.add(viewer);
    others.forEach((v, i) => {
      v.addEventListener('load', () => { loaded.add(v); frame(); }, { ...options, once: true });
      v.addEventListener('error', restoreImages, options);
      views[i].before(v);
      v.src = modelUrl;
    });
    shadows.forEach((s, i) => views[i].before(s));
  }, { ...options, once: true });

  stage.insertBefore(viewer, label);
  viewer.src = modelUrl;
}


function onApproach(element, mount) {
  if (!element) return;
  async function start() {
    try {
      mount();                                                 // t-shirts en images : pas de moteur 3D à charger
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
  shot.style.transform = ''; return;                            // plus de zoom de secours (sortie par la gauche)
  // Centre du point (1165, 234) dans le rendu 1920 × 1080 après le décalage CSS.
  const dx = (1165 / 1920 - .5 - .0915) * img.offsetWidth;
  const dy = (234 / 1080 - .5 + .296) * img.offsetHeight;
  const scale = Math.pow(Math.max(stage.clientWidth, stage.clientHeight) / Math.max(1, img.offsetHeight * 3.2 * .009), whiteZoom);
  shot.style.transform = `scale(${scale}) translate(${-dx * whiteZoom}px, ${-dy * whiteZoom}px)`;
}

// sortie des t-shirts vers la gauche quand la partie suivante (la carte) entre
document.getElementById('tshirt')?.addEventListener('cr:sortie', e => {
  if (whiteZoom === e.detail) return;
  whiteZoom = e.detail;
  refreshFrame();
});
document.getElementById('presentation')?.addEventListener('cr:entree', e => {
  if (whiteZoom === e.detail) return;
  whiteZoom = e.detail;
  refreshFrame();
});

// Défilement (étapes gérées par cr-aimant.js via data-holds="2" sur #tshirt) :
// de 0 à 1, zoom contrôlé sur le logo — la caméra suit le défilement et les infos s'effacent progressivement ;
// à 2, les coloris sont groupés avant le zoom sur le point blanc.
const part = document.getElementById('tshirt');
const side = section?.querySelector('.cr-side');
if (part && section) part.addEventListener('cr:defile', e => {
  let t = e.detail;
  // Plus d'étape de zoom : la vue par défaut est le gros plan sur le logo.
  // Ordinateur : gros plan (T = 1), puis présentation des maillots (T = 2).
  // Mobile : carrousel de gros plans (T = 2 + rang du t-shirt).
  const deskM = matchMedia('(min-width: 821px)').matches;
  t = deskM ? 1 + t : 2 + t;                                   // mobile : carrousel dès le premier t-shirt
  scrubT = t;
  zoomAmount = 1;
  if (side) {
    const o = Math.max(0, 1 - (t - 1) * 7);                    // la description s'efface dès le début du dézoom
    side.style.opacity = o.toFixed(3);
    side.style.visibility = o > 0 ? '' : 'hidden';
  }
  if (zoom) zoom.checked = zoomAmount >= 0.5;                  // pour les images de secours (sans 3D)
  // version la plus présente à l'écran (images de secours, couleur du menu)
  const radios = [...section.querySelectorAll('input[name="cr-coloris"]')];
  const v = Math.max(0, Math.min(radios.length - 1, Math.round(t - (deskM ? 1 : 2))));
  if (radios[v] && !radios[v].checked) radios[v].checked = true;
  refreshFrame();
  // menu de gauche : en gros plan il passe sur le t-shirt → blanc sur le t-shirt noir, noir sinon
  document.documentElement.dataset.crMenu = 'noir';
});

// Entrée du t-shirt : il monte depuis le bas de l'écran avec une légère rotation, puis se pose à sa place
// (progression envoyée par cr-aimant.js pendant le zoom dans le carré vert).
document.getElementById('tshirt')?.addEventListener('cr:montee', e => {
  const r = Math.max(0, Math.min(1, e.detail));
  const k = 1 - Math.pow(1 - r, 3);                              // arrivée qui ralentit en se posant
  document.querySelectorAll('#tshirt .cr-shirt2d').forEach(v => {
    v.style.translate = k >= 1 ? '' : `0 ${((1 - k) * 75).toFixed(2)}%`;
  });
  // ordinateur : finit légèrement tourné vers le texte ; mobile : finit de face pour la présentation
  riseTurn = matchMedia('(min-width: 821px)').matches ? TURN * 0.8 * (1 - k) - TURN * k : TURN * 0.8 * (1 - k);
  refreshFrame();
});

// Menu déplié (classe cr-pousse) : les maillots se resserrent en même temps qu'ils sont poussés de côté
(() => {
  let target = 0, raf = 0, t0 = 0, from = 0;
  const DUR = 450;
  const tick = now => {
    const x = Math.min(1, (now - t0) / DUR);
    pushK = from + (target - from) * x;
    refreshFrame();
    raf = x < 1 ? requestAnimationFrame(tick) : 0;
  };
  new MutationObserver(() => {
    const next = document.documentElement.classList.contains('cr-pousse') ? 1 : 0;
    if (next === target) return;
    target = next; from = pushK; t0 = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();
