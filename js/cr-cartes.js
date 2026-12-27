/* cr. — du logotype au recto de la carte, puis dézoom et retournement 3D. */
const part = document.getElementById('supports');
const stage = part?.querySelector('.cr-view');
const cartel = part?.querySelector('.cr-cartel');
const MODEL = '/models/cartes-cr.glb?v=2';
const LOGO = '/img/cr-declinaison-4.svg?v=1';
const CARD_W = 0.085, CARD_H = 0.057, IDEAL = CARD_W / CARD_H, R = 1.5, rad = Math.PI / 180;
// Mobile : les vues descendent sous la barre flottante du navigateur (--crBleed) ; on cale le contenu sur la partie visible
let bleedProbe = null;
const bleedPx = () => {
  if (!bleedProbe) { bleedProbe = document.createElement('div'); bleedProbe.setAttribute('aria-hidden', 'true');
    bleedProbe.style.cssText = 'position:absolute;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:var(--crBleed, 0px)'; document.body.append(bleedProbe); }
  return bleedProbe.offsetHeight || 0;
};
const MV_IDEAL = 0.94;
// Montée : la carte est tenue par une main (même direction artistique que la référence, style pâte à modeler).
// main 1 → face QR / coordonnées (vue à 180°) ; main 2 → face cr. (vue à 0°), autre prise : pincée au coin haut droit.
const MAINS = ['/models/main-carte-1.glb?v=1', '/models/main-carte-2.glb?v=1'];
// rapport idéal de model-viewer pour chaque GLB, cible au centre de la carte (secours : il est relu sur le modèle chargé)
const MAINS_IDEAL = [0.4293, 0.9515];
const ROT = 26, TILT = 7;       // légère rotation (°) de la carte et de sa main pendant leurs déplacements
const MAIN_D = 10 / 85;         // la carte se décale à gauche (la main est à droite), en largeur de carte
const MAIN_R = 52 / 85;         // débord de la main et du bras à droite de la carte, en largeur de carte
const R_MAIN = 0.35;            // caméra plus proche qu'avec la carte seule : la rotation se voit (perspective)
// Mesures de la texture h-recto-blanche du GLB (1280 × 859) :
// le filigrane #E5E5E5 commence à (44,198), largeur complète ≈ 1235 px.
const MARK = { x: 44.6 / 1280, y: 198.4 / 859, width: 1235.2 / 1280 };
const INK = 229 / 255;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const ramp = (p, a, b) => smooth((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const montee = part?.dataset.entree === 'montee';
// sans partie charte (masquée), la carte est centrée sur le vert et tenue par une main
const HANDS = montee && !!document.querySelector('#presentation')?.hidden;
const RV = HANDS ? R_MAIN : R;
let entry = part?.dataset.entree === 'raccord' || montee ? 0 : 1, scrub = 0, viewer = null, ready = false;
let twin = null, twinReady = false, bigLogo = null, noir = null, overlay, poster, original, front, back, fallbackTitle;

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
  const Hv = Math.max(1, H - (montee ? bleedPx() : 0));        // hauteur visible (sans le débord sous la barre du navigateur)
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
  let width = entry < 1 ? lerp(matchW, bigW, reveal) : lerp(bigW, finW, z);
  let tx = entry < 1 ? lerp(matchX, 0, reveal) : dx * z;
  let ty = entry < 1 ? lerp(matchY, 0, reveal) : dy * z;
  let turn = 180 * ramp(scrub, 1.25, 1.75);
  let cartelAt = null, montage = null;
  if (montee) {
    // la carte (version noire) se pose sous « Bref, une signature sobre. » une fois la phrase remontée,
    // avec le même écart qu'entre la phrase et le bouton (qui, lui, s'efface) ; elle monte en même temps que la phrase,
    // toujours en dessous d'elle, puis se retourne au défilement suivant
    const desk = innerWidth > 820;
    const info = document.querySelector('#presentation .project-info');
    const btn = info?.querySelector('.cr-dl');
    const keep = [...document.querySelectorAll('#presentation [data-garde]')];
    const shift = parseFloat(info?.dataset.shift) || 0, lift = parseFloat(info?.dataset.lift) || 0;
    const ir = info?.getBoundingClientRect();
    const curBottom = keep.length ? Math.max(...keep.map(k => k.getBoundingClientRect().bottom)) - pr.top : H * .45;
    const restBottom = curBottom - shift, finalBottom = restBottom - lift;
    const gap = btn ? Math.max(8, btn.getBoundingClientRect().top - pr.top - shift - restBottom) : H * .04;
    const left = ir ? ir.left - pr.left : W * .1;
    let finalTop = finalBottom + gap;
    const centred = !info || !!info.closest('[hidden]');      // plus de partie charte : carte centrée dans l'écran
    const k = smooth(entry);                                    // même rythme que la phrase
    let top, cxC;
    if (centred && HANDS) {
      // la carte et sa main arrivent de la droite : carte un peu plus petite, décalée à gauche pour laisser la place à la main
      width = desk ? Math.min(W * .4, Hv * .58 * IDEAL) : Math.min(W * .7, Hv * .46 * IDEAL);
      finalTop = (Hv - width / IDEAL) / 2;
      top = finalTop;
      cxC = W / 2 - width * MAIN_D;
    } else if (centred) {
      width = Math.min(desk ? W * .42 : W - 32, H * .6 * IDEAL);
      finalTop = (H - width / IDEAL) / 2;
      top = finalTop + (1 - k) * (H - finalTop + 20);
      cxC = W / 2;
    } else {
      const areaH = Math.max(60, H * (desk ? .9 : .7) - finalTop);
      width = Math.min(areaH * IDEAL, desk ? W * .42 : W - 2 * Math.max(16, left));
      top = curBottom + gap + (1 - k) * (H - finalTop + 20);
      cxC = desk ? left + width / 2 : W / 2;
    }
    tx = cxC - W / 2;
    ty = top + width / IDEAL / 2 - H / 2;
    // Étape 2 : défilement — le verso part à gauche, le recto (grand cr. en filigrane) arrive de la droite à sa place.
    // Étape 3 : le cr. du recto quitte la carte et rejoint la place exacte du logo de départ, en passant au blanc ; la main,
    // la carte et le vert s'effacent vers le noir. La visite se replie alors sans que rien ne bouge à l'écran (cr-aimant.js, sortir).
    const u = clamp((scrub - .1) / .8), sl = u * u * (3 - 2 * u);
    const z = smooth(scrub - 1);
    // agrandissement ancré en bas à gauche du cr. : ce coin reste fixe, le logo grandit vers le haut et la droite
    const h0 = width / IDEAL, mk = width * MARK.width;
    const ax = cxC - width / 2 + MARK.x * width;
    const ay = top + MARK.y * h0 + mk * 130 / 234;
    // à l'arrivée : même taille et même place que le logo de l'écran de départ
    const dep = document.querySelector('.cr-head .project-tile--cr img')?.getBoundingClientRect();
    const logoW = dep?.width || Math.min(W * .9, Hv * .85 * 234 / 130);
    const bx = dep?.width ? dep.left - pr.left : (W - logoW) / 2, by = dep?.width ? dep.top - pr.top + (dep.height + logoW * 130 / 234) / 2 : (Hv + logoW * 130 / 234) / 2;
    const endW = logoW / MARK.width;
    const markOff = w => ({ x: MARK.x * w + w * MARK.width / 2 - w / 2, y: MARK.y * w / IDEAL + w * MARK.width * 130 / 234 / 2 - w / IDEAL / 2 });
    const cx0 = cxC, cy0 = top + width / IDEAL / 2;
    // distance pour sortir entièrement de l'écran (avec les mains : la main, à droite de la carte, doit sortir aussi)
    const D = HANDS && centred ? cx0 + width / 2 + width * MAIN_R + 40 : Math.max(cx0, W - cx0) + width / 2 + 24;
    // entrées par la droite : la carte part de hors de l'écran (sa main, plus à droite encore, aussi)
    const Din = W - cx0 + width / 2 + 24;
    const ent = HANDS && centred ? (1 - k) * Din : 0;
    const off = markOff(endW);
    const cx1 = W / 2 - off.x, cy1 = Hv / 2 - off.y;
    const w0 = width;
    // agrandissement (et non zoom) : le cr. grandit régulièrement, son coin bas gauche glisse vers celui du grand logo
    const wz = lerp(w0, endW, z), sc = wz / w0;
    const px = lerp(ax, bx, z), py = lerp(ay, by, z);
    // légère rotation : la carte (et sa main) se tourne vers où elle va, puis se redresse face à nous en s'arrêtant
    const rot = HANDS && centred ? ROT : 0;
    montage = {
      z, sl,
      verso: { w: w0, cx: cx0 + ent - sl * D, cy: cy0, on: sl < 1, theta: 180 + rot * ((1 - k) + sl), phi: 90 - (rot ? TILT : 0) * ((1 - k) + sl) },
      recto: { w: wz, cx: z > 0 ? px + (cx0 - ax) * sc : cx0 + (1 - sl) * (HANDS && centred ? Din : D), cy: z > 0 ? py + (cy0 - ay) * sc : cy0,
               on: sl > 0, theta: z > 0 ? 0 : rot * (1 - sl), phi: z > 0 ? 90 : 90 - (rot ? TILT : 0) * (1 - sl) }
    };
    montage.width = montage.recto.w; montage.cx = montage.recto.cx; montage.cy = montage.recto.cy;
    turn = 180;
  }

  // Un seul mouvement : le papier et son filigrane apparaissent à mesure
  // que le logo recule. Seule la surface de la carte s'éclaircit, jamais le fond.
  const paper = ramp(entry, 0, .7);
  overlay.style.backgroundColor = '#000';
  overlay.style.visibility = entry > 0 ? 'visible' : 'hidden';
  overlay.style.display = montee ? 'none' : '';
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

  if (viewer && montee) {
    // champ de vision calculé pour la taille voulue (pas d'agrandissement CSS : la carte reste nette en gros plan)
    const placeV = (v, w, cx, cy, theta, op, ideal = MV_IDEAL, pan = false, phi = 90) => {
      const ppm = w / CARD_W;
      // model-viewer élargit le champ quand l'écran est plus étroit que le « rapport idéal » du modèle :
      // on lit ce rapport sur le modèle chargé (il dépend du modèle et de la cible de la caméra au chargement)
      const loaded = v === twin ? twinReady : ready;
      const id = loaded && v.getIdealAspect?.() || ideal;
      const fov = 2 * Math.atan((H / 2) / ppm / RV * Math.min(1, aspect / id)) / rad;
      v.fieldOfView = fov.toFixed(4) + 'deg';
      if (pan && !loaded) {
        // pas de décalage avant la fin du chargement : model-viewer calcule son cadrage (et son rapport idéal)
        // autour de la cible de la caméra à cet instant, qui doit être le centre de la carte
        v.cameraTarget = '0m 0m 0m';
        v.style.transform = 'none';
      } else if (pan) {
        // c'est la caméra qui se décale (et non l'élément) : le bras qui dépasse de la carte n'est jamais coupé
        // par le bord du canevas. La cible est prise dans le plan droite/haut de la caméra : la carte reste à la même
        // distance (même taille) et tourne bien sur elle-même, à l'endroit voulu de l'écran, quel que soit l'angle.
        const dx = (cx - W / 2) / ppm, dy = (cy - H / 2) / ppm, t = theta * rad, f = phi * rad;
        const r = [Math.cos(t), 0, -Math.sin(t)], d = [Math.sin(f) * Math.sin(t), Math.cos(f), Math.sin(f) * Math.cos(t)];
        const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];     // haut de l'écran
        v.cameraTarget = [0, 1, 2].map(i => (-dx * r[i] + dy * u[i]).toFixed(5) + 'm').join(' ');
        v.style.transform = 'none';
      } else {
        v.cameraTarget = '0m 0m 0m';
        v.style.transform = `translate3d(${(cx - W / 2).toFixed(2)}px,${(cy - H / 2).toFixed(2)}px,0)`;
      }
      v.cameraOrbit = `${theta.toFixed(3)}deg ${phi.toFixed(3)}deg ${RV}m`;
      v.style.opacity = op.toFixed(3);
      v.jumpCameraToGoal?.();
    };
    const m = montage;
    if (m) {
      placeV(viewer, m.verso.w, m.verso.cx, m.verso.cy, m.verso.theta, ready && entry > 0 && m.verso.on ? 1 : 0, HANDS ? MAINS_IDEAL[0] : MV_IDEAL, HANDS, m.verso.phi);
      if (twin) placeV(twin, m.recto.w, m.recto.cx, m.recto.cy, m.recto.theta, twinReady && m.recto.on ? 1 - ramp(m.z, .06, .38) : 0,
                       HANDS ? MAINS_IDEAL[1] : MV_IDEAL, HANDS, m.recto.phi);
    }
  } else if (viewer) {
    const ppm = bigW / CARD_W;
    const fov = 2 * Math.atan((H / 2) / ppm / R * Math.min(1, aspect / MV_IDEAL)) / rad;
    viewer.fieldOfView = fov.toFixed(3) + 'deg';
    viewer.style.transform = `translate3d(calc(${tx.toFixed(2)}px + var(--entree, 0px)),${ty.toFixed(2)}px,0) scale(${(width / bigW).toFixed(5)})`;
    viewer.cameraOrbit = `${turn.toFixed(2)}deg 90deg ${R}m`;
    viewer.style.opacity = ready && entry > 0 ? '1' : '0';
  }
  if (montee) {
    // grand logo cr. posé exactement sur le filigrane : il apparaît pendant que la carte s'efface
    ensureBigLogo();
    const m = montage, lw = (m ? m.width : width) * MARK.width;
    const cx = m ? m.cx : W / 2 + tx, cy = m ? m.cy : H / 2 + ty, w = m ? m.width : width;
    bigLogo.style.width = lw + 'px';
    bigLogo.style.transform = `translate(${(cx - w / 2 + MARK.x * w).toFixed(2)}px, ${(cy - w / IDEAL / 2 + MARK.y * w / IDEAL).toFixed(2)}px)`;
    // il se pose d'abord dans la teinte du filigrane (#191919 sur la carte noire), invisible tant que la carte est là,
    // puis passe au blanc pendant que la carte s'efface et que le fond devient noir
    bigLogo.style.opacity = m ? ramp(m.z, 0, .05).toFixed(3) : '0';
    bigLogo.style.filter = m ? `invert(${lerp(25 / 255, 1, ramp(m.z, .12, .6)).toFixed(4)})` : '';
    noir.style.opacity = m ? ramp(m.z, .04, .5).toFixed(3) : '0';
    // tant que la carte est là, le logo est coupé à ses bords (le filigrane déborde de la carte), puis libéré en s'effaçant
    if (m) {
      const lx = cx - w / 2 + MARK.x * w, ly = cy - w / IDEAL / 2 + MARK.y * w / IDEAL, lh = lw * 130 / 234;
      const f = 1 - ramp(m.z, .06, .38);
      const cl = Math.max(0, (cx - w / 2) - lx), cr = Math.max(0, (lx + lw) - (cx + w / 2));
      const ct = Math.max(0, (cy - w / IDEAL / 2) - ly), cb = Math.max(0, (ly + lh) - (cy + w / IDEAL / 2));
      bigLogo.style.clipPath = f > 0 ? `inset(${(ct * f).toFixed(1)}px ${(cr * f).toFixed(1)}px ${(cb * f).toFixed(1)}px ${(cl * f).toFixed(1)}px)` : '';
    }
    // « Bref, une signature sobre. » remonte et sort de l'écran pendant le zoom
    const info = document.querySelector('#presentation .project-info');
    if (info) {
      const zz = m ? m.z : 0, sh = parseFloat(info.dataset.shift) || 0;
      if (zz > 0 || info.dataset.sortie) {
        info.style.translate = `0 ${(sh - ramp(zz, 0, .25) * H * .12).toFixed(2)}px`;
        info.style.opacity = zz > 0 ? (1 - ramp(zz, 0, .18)).toFixed(3) : '';
        info.dataset.sortie = zz > 0 ? '1' : '';
      }
    }
  }
  if (cartel) {
    const o = montee ? 0 : clamp((scrub - 1 - .45) / .4);
    cartel.style.opacity = o.toFixed(3);
    cartel.style.visibility = o > 0 ? '' : 'hidden';
    // ordinateur, version « montée » : le texte se place à droite de la carte, aligné sur son haut
    cartel.style.translate = '';
    if (cartelAt) {
      const c = cartel.getBoundingClientRect();
      cartel.style.translate = `${(cartelAt.x - (c.left - pr.left)).toFixed(1)}px ${(cartelAt.y - (c.top - pr.top)).toFixed(1)}px`;
    }
  }
}

// grand logo cr. de la fin du zoom : placé SOUS les cartes 3D (même plan, avant elles dans le document) ;
// il se révèle à mesure que la carte (et la main qui la tient) s'efface, sans jamais passer devant le pouce.
function ensureBigLogo() {
  if (bigLogo || !montee) return;
  bigLogo = document.createElement('img');
  bigLogo.src = '/img/cr-declinaison-1-clair.svg?v=1'; bigLogo.alt = ''; bigLogo.setAttribute('aria-hidden', 'true');
  bigLogo.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:0;transform-origin:0 0;opacity:0';
  part.prepend(bigLogo);
  noir = document.createElement('div'); noir.setAttribute('aria-hidden', 'true');   // le noir de l'écran de départ, sous le logo et la carte
  noir.style.cssText = 'position:absolute;inset:0;background:#000;pointer-events:none;z-index:0;opacity:0';
  part.prepend(noir);
}

async function mountCards() {
  ensureBigLogo();
  if (!customElements.get('model-viewer')) {
    self.ModelViewerElement = { ...(self.ModelViewerElement || {}), dracoDecoderLocation: '/js/draco/' };
    await import('/js/model-viewer.min.js?v=4.4.0');
  }
  viewer = document.createElement('model-viewer');
  viewer.setAttribute('loading', 'eager');
  viewer.setAttribute('interaction-prompt', 'none');
  viewer.setAttribute('inert', '');
  viewer.setAttribute('aria-hidden', 'true');
  viewer.setAttribute('min-camera-orbit', `auto 0deg ${RV}m`);
  viewer.setAttribute('max-camera-orbit', `auto 180deg ${RV}m`);
  viewer.setAttribute('min-field-of-view', '0.5deg');
  viewer.setAttribute('max-field-of-view', '60deg');
  viewer.setAttribute('shadow-intensity', '0');
  viewer.setAttribute('exposure', '1.05');
  viewer.interpolationDecay = 40;
  viewer.cameraTarget = '0m 0m 0m';
  // Le recto texturé est sur la face +Z du GLB ; le verso vient ensuite.
  viewer.cameraOrbit = `0deg 90deg ${RV}m`;
  viewer.addEventListener('load', () => {
    if (!HANDS) viewer.variantName = montee ? 'noire' : 'blanche';
    ready = true;
    apply();
    viewer.jumpCameraToGoal();
  }, { once: true });
  if (bigLogo) bigLogo.after(viewer); else part.prepend(viewer);
  if (montee) {
    // seconde carte (recto) pour le défilement verso → recto
    twin = viewer.cloneNode(false);
    twin.interpolationDecay = 40; twin.cameraTarget = '0m 0m 0m';
    twin.cameraOrbit = `0deg 90deg ${RV}m`;
    twin.style.opacity = '0';
    twin.addEventListener('load', () => { if (!HANDS) twin.variantName = 'noire'; twinReady = true; apply(); twin.jumpCameraToGoal(); }, { once: true });
    viewer.after(twin);
    twin.src = HANDS ? MAINS[1] : MODEL;
  }
  apply();
  viewer.src = HANDS ? MAINS[0] : MODEL;
}

if (part && stage) {
  setupPoster();
  part.addEventListener('cr:entree', e => { if (entry !== e.detail) { entry = e.detail; apply(); } });
  part.addEventListener('cr:defile', e => { scrub = e.detail; apply(); });
  addEventListener('resize', apply);
  addEventListener('load', apply);
  // Préchargement dès l'ouverture pour que la carte soit prête au premier scroll.
  // (en montée, le raccord 2D n'est jamais affiché : inutile de télécharger la carte seule)
  if (!montee) loadFaces().catch(error => console.warn('cr. — textures de carte indisponibles', error));
  ensureBigLogo();
  const monter = () => mountCards().catch(error => console.warn('cr. — cartes 3D indisponibles', error));
  // pendant l'ouverture (zoom du logo puis arrivée du menu), la 3D attend : sa préparation bloquerait l'animation
  if (document.documentElement.classList.contains('cr-ouvre')) addEventListener('cr:ouvert', () => setTimeout(monter, 600), { once: true });
  else monter();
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
