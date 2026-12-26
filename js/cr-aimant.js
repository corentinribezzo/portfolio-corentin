/* Revenir sur la page projet (lien, bouton retour, nouvel onglet) = comme une première visite : la visite repart
   du début et les flèches de navigation ne sont plus affichées. Seule une actualisation reprend où l'on était. */
(() => {
  let reload = false;
  try { reload = performance.getEntriesByType('navigation')[0]?.type === 'reload'; } catch (e) {}
  if (!reload) try { sessionStorage.removeItem('cr-etape'); sessionStorage.removeItem('cr-fleches'); } catch (e) {}
  // retour par le bouton « précédent » depuis le cache du navigateur : la page reviendrait telle quelle, on la recharge à neuf
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { sessionStorage.removeItem('cr-etape'); sessionStorage.removeItem('cr-fleches'); } catch (err) {}
    location.replace(location.href);
  });
})();

/* cr. — mécanique de « rideau » inspirée de vincentdelhaye.fr, sur ordinateur comme sur mobile :
   toutes les vues (le carré de marque puis chaque partie) sont épinglées au même endroit de l'écran ;
   au fil du défilement, la vue suivante se dévoile du bas vers le haut (clip-path) par-dessus la précédente,
   sans que son contenu ne bouge.
   Ordinateur : vues plein écran ; un geste de molette = une vue, et la page se pose en douceur sur la vue la plus proche.
   Mobile : vues épinglées sous la barre du haut ; un geste du doigt = une vue, via l'accroche native du défilement
   (des points d'accroche invisibles, un par vue, sont placés dans l'espaceur). */
/* Ouverture : un seul zoom continu, du premier logo blanc jusqu'à ce que le carré vert couvre l'écran.
   u = position dans la visite (0 → 1 : les couleurs du logo, 1 → 1,5 : l'entrée dans le carré vert) ; rend l'avancée du zoom, de 0 à 1.
   Il se voit dès la première couleur (le logo a doublé quand arrive le point vert), puis accélère sans jamais s'arrêter. */
const CR_COULEURS = 1500, CR_CARRE = 1950;                     // durées (ms) des deux temps ; le vert couvre l'écran à la moitié du second
const crZoom = u => {
  const t = Math.max(0, Math.min(1, (u <= 1 ? u * CR_COULEURS : CR_COULEURS + (u - 1) * CR_CARRE) / (CR_COULEURS + CR_CARRE / 2)));
  return .18 * t + .82 * Math.pow(t, 3.8);                     // une part régulière, visible dès le blanc et le gris, puis l'accélération
};
(() => {
  const root = document.documentElement;
  const desk = matchMedia('(min-width: 821px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const panel = document.querySelector('[data-panel="cr"]');
  const head = document.querySelector('.cr-head');
  if (!panel || !head) return;
  let layers = [], pos = [], free = [], stops = 0, spacer = null, start = 0, step = innerHeight, timer = 0, until = 0, touching = false, frame = 0;
  const shown = new WeakSet(), etape = new WeakMap(), defile = new WeakMap();
  const inZone = ([a, b], y, dir) => dir > 0 ? (y >= a * step - 2 && y < b * step - 2) : (y > a * step + 2 && y <= b * step + 2);
  const inFree = (y, dir) => free.some(f => inZone(f, y, dir));
  // Mobile : défilement « virtuel ». Safari (iOS 26) ne dessine jamais un élément épinglé (fixed / sticky) sous
  // l'heure ni sous sa barre du bas. Sur mobile, la visite n'utilise donc plus le défilement de la page : les vues
  // sont posées dans le flux normal, en haut de la page (qui reste à 0), et la position dans la visite (VU, en vues)
  // est tenue ici ; elles passent alors sous les barres de Safari, comme sur le site d'Apple. Après la dernière vue,
  // la page défile pour de vrai vers le pied de page, qui passe par-dessus la dernière vue (alors fixée : « cr-pied »).
  let VU = 0, vueCourante = null;
  const virt = () => root.classList.contains('cr-virt');
  const Y = () => scrollY - (window.cale || 0);                  // cale : app Google déjà décalée, voir main.js (0 partout ailleurs)
  // Au repos (écran de départ) : la visite est repliée sur sa première vue et la page défile normalement, du logo au texte
  // du projet, comme sur la Cidrerie de la Baleine. Un clic sur le logo la déplie et la démarre ; revenir au tout début la replie.
  let repos = false, depart = false;
  const replier = on => { repos = on; root.classList.toggle('cr-repos', on); };
  const sy = () => repos ? start : !virt() ? scrollY : start + (Y() > .5 ? (stops - 1) * step + Y() : VU * step);
  const pied = on => root.classList.toggle('cr-pied', on);
  function st(top) {
    if (repos) {
      if (top <= start + .5) { scrollTo({ top: 0, behavior: 'instant' }); return; }
      if (virt() && Y() > .5) scrollTo({ top: 0, behavior: 'instant' });
      replier(false); depart = true;
    }
    if (!virt()) { scrollTo({ top, behavior: 'instant' }); return; }
    const last = (stops - 1) * step, y = top - start;
    if (y <= last + .5) {
      VU = Math.max(0, Math.min(stops - 1, y / step));
      if (y < last - .5 && !touching) pied(false);
      if (Y() > .5) scrollTo({ top: 0, behavior: 'instant' });
    } else {
      VU = stops - 1; pied(true);
      scrollTo({ top: y - last + (window.cale || 0), behavior: 'instant' });
    }
    cancelAnimationFrame(frame); paint();
  }

  // Le carré de la 4e déclinaison devient le fond du t-shirt. Le zoom
  // s'applique au SVG entier pour que les lettres sortent du cadre avec lui.
  const shirt = panel.querySelector('#tshirt');
  const fit = shirt?.querySelector('.cr-fit');
  let lastZoom = -1;
  function revealShirt(p) {
    if (p === lastZoom && (p === 0 || p === 1)) return;
    lastZoom = p;
    // Une fois le vert plein écran, le t-shirt monte depuis le bas avec une légère rotation et se pose (cr-jersey.js)
    const rise = reduce.matches || p >= 1 ? (p > 0 ? 1 : 0) : Math.max(0, Math.min(1, (p - .5) / .5));
    shirt.dispatchEvent(new CustomEvent('cr:montee', { detail: rise }));
    const logo = head.querySelector('.cr-grow img:last-child');
    shirt.style.visibility = p > 0 ? '' : 'hidden';
    // Sans découpe au repos, le modèle peut précharger dès la première vue.
    shirt.style.clipPath = 'none';
    shirt.style.opacity = p === 0 ? '0' : '';
    if (logo && p) logo.style.transform = 'translate(-50%, -50%)';   // à 0, le zoom des couleurs (plus bas) tient déjà le logo
    if (!logo || !p || p === 1 || reduce.matches) {
      fit.style.opacity = '';
      if (reduce.matches && p > 0 && p < 1) shirt.style.opacity = String(p);
      return;
    }

    // viewBox 253 149 234 130. Le point occupe x = 438.791…487,
    // y = 226.248…274.458. Toutes les mesures sont en pixels de la vue.
    const W = shirt.clientWidth, H = shirt.clientHeight;
    const unit = parseFloat(logo.style.width) / 234;
    if (!(unit > 0)) return;
    const dx = (462.8955 - 370) * unit, dy = (250.353 - 214) * unit;
    const side = 48.209 * unit;
    // centre réel du logo dans la vue (sur mobile il est remonté au centre de la partie visible) : le carré vert
    // grandit exactement depuis le point du logo, sans décalage, et reste un carré jusqu'à couvrir l'écran
    const lr = logo.getBoundingClientRect(), sr = shirt.getBoundingClientRect();
    const ox = lr.left + lr.width / 2 - sr.left, oy = lr.top + lr.height / 2 - sr.top;
    const z = p >= .5 ? 1 : crZoom(1 + p);                    // suite du zoom commencé avec les couleurs ; il occupe la première moitié
    const reach = 2 * Math.max(ox, W - ox, oy, H - oy) + 4;
    const scale = Math.pow(reach / side, z);
    const cx = ox + dx * (1 - z), cy = oy + dy * (1 - z);
    const half = side * scale / 2;
    if (z < 1) {
      const shift = 1 - z - scale;
      logo.style.transform = `translate(-50%, -50%) translate(${dx * shift}px, ${dy * shift}px) scale(${scale})`;
      // Le masque suit les quatre bords du carré, à l'aller comme au retour.
      const inset = [cy - half, W - cx - half, H - cy - half, cx - half];
      shirt.style.clipPath = 'inset(' + inset.map(v => Math.max(0, v) + 'px').join(' ') + ')';
    }
    // le cadre vert du t-shirt prend le relais dès que le carré couvre l'écran ; le t-shirt, lui, monte ensuite
    const show = Math.max(0, Math.min(1, (p - .44) / .1));
    fit.style.opacity = String(show * show * (3 - 2 * show));
  }

  // Le dernier t-shirt s'agrandit jusqu'au point blanc. Le texte arrive
  // seulement lorsque le blanc recouvre le cadre, sans rideau vertical.
  const isWhiteZoom = el => el?.dataset.transition === 'logo-blanc';
  // Entrée de la charte (plus de zoom) : les t-shirts partent tous vers la gauche, puis la page de la charte suit,
  // arrivant de la droite pour se caler (le texte dans la colonne de gauche)
  function revealCharte(el, p) {
    const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const reduced = reduce.matches;
    const k = reduced ? (p > 0 ? 1 : 0) : sm((p - .22) / .78);
    el.style.clipPath = 'none';
    el.style.visibility = k > 0 ? '' : 'hidden';
    el.style.opacity = '';
    el.style.transform = k >= 1 || k <= 0 ? '' : `translate3d(${((1 - k) * 100).toFixed(3)}%, 0, 0)`;
    const info = el.querySelector('.project-info');
    if (info) { info.style.opacity = ''; info.style.transform = ''; }
    el.dispatchEvent(new CustomEvent('cr:entree', { detail: reduced ? 0 : Math.min(1, p / .7) }));
  }

  function setup() {
    const auRepos = repos && scrollY;                                  // mesures prises visite dépliée, puis on revient au même endroit
    replier(false);
    if (head.parentNode !== panel) panel.prepend(head);                // le carré de marque devient la première vue
    root.classList.add('cr-pin');
    const wasVirt = virt(), wasY = wasVirt ? VU : null;
    root.classList.toggle('cr-virt', !desk.matches);
    if (virt() && !wasVirt) { VU = 0; pied(false); }
    // t-shirt : étapes différentes selon l'écran (ordinateur : présentation des 4 maillots ; mobile : carrousel)
    [shirt, head].forEach(el => {
      if (!el?.dataset.holdsMobile) return;
      const m = !desk.matches;
      el.dataset.holds = m ? el.dataset.holdsMobile : el.dataset.holdsDesk;
      el.dataset.duree = m ? el.dataset.dureeMobile : el.dataset.dureeDesk;
    });
    layers = [head, ...panel.querySelectorAll(':scope > .part')].filter(el => !el.hidden);
    // une vue peut avoir des étapes en plus (data-holds) : elle reste affichée pendant ces défilements
    // (ex. t-shirt : zoom sur le logo puis une version par défilement) avant que la suivante ne se dévoile
    pos = []; stops = 0; free = [];
    layers.forEach(el => {
      pos.push(stops);
      // data-libre : toutes les étapes internes se parcourent librement (zoom puis carrousel, au défilement)
      // une vue qui entre par la droite (data-entree) : son entrée suit aussi le défilement
      if (el.dataset.libre && parseInt(el.dataset.holds, 10)) free.push([el.dataset.entree && stops ? stops - 1 : stops, stops + parseInt(el.dataset.holds, 10), el]);
      stops += 1 + (parseInt(el.dataset.holds, 10) || 0);
    });
    if (!spacer) { spacer = document.createElement('div'); spacer.className = 'cr-pin-spacer'; spacer.setAttribute('aria-hidden', 'true'); }
    if (spacer.parentNode !== panel || panel.lastElementChild !== spacer) panel.append(spacer);
    // hauteur de défilement d'une vue = hauteur d'une vue (100vh sur ordinateur, écran sous la barre sur mobile)
    step = Math.round(layers[0].getBoundingClientRect().height) || innerHeight;
    const top = parseFloat(getComputedStyle(layers[0]).top) || 0;   // 0 sur ordinateur, hauteur de la barre sur mobile
    // un point d'accroche par vue (utilisé seulement sur mobile, où l'accroche du défilement est activée en CSS)
    if (spacer.children.length !== stops) {
      spacer.replaceChildren(...Array.from({ length: stops }, () => { const s = document.createElement('div'); s.className = 'cr-snap'; return s; }));
    }
    [...spacer.children].forEach((s, i) => {
      const zone = free.find(([a]) => a === i), apres = free.some(([a, b]) => i > a && i <= b);
      s.classList.toggle('is-libre', !!zone);
      // zone libre : un seul point d'accroche couvrant toute la zone ; les suivants sont absorbés
      s.style.height = (zone ? (zone[1] - zone[0] + 1) * step : apres ? 0 : step) + 'px';
      s.style.display = apres ? 'none' : '';
    });
    spacer.style.height = stops * step + 'px';
    start = panel.getBoundingClientRect().top + scrollY - top;   /* position réelle (document) */
    defile.delete(head); // Recaler le logo et son point après un changement de format.
    if (wasVirt && !virt()) scrollTo({ top: start + wasY * step, behavior: 'instant' });
    if (auRepos !== false) { if (scrollY) scrollTo({ top: 0, behavior: 'instant' }); depart = false; }
    paint();
    if (auRepos && repos) scrollTo({ top: auRepos, behavior: 'instant' });
  }

  // vue j (j ≥ 1) : se dévoile entre start + (j-1)·step et start + j·step
  let procedurePhase = 'away';
  function positionProcedure(el, progress) {
    // cachée par le pied de page : elle est remise en haut sans que ça se voie, pour qu'on la retrouve toujours au début
    const cachee = progress > 1.2 && document.querySelector('.site-footer')?.getBoundingClientRect().top <= innerHeight * .2;
    const phase = progress <= 0 || cachee ? 'away'
      : progress < .999 ? 'entering' : 'reading';
    if (phase === procedurePhase) return;
    const previous = procedurePhase;
    procedurePhase = phase;
    // Réinitialiser la liste avant le glissement puis à l'arrivée, jamais pendant la lecture.
    if (phase === 'reading' || phase === 'away' || (phase === 'entering' && previous === 'away')) {
      el.scrollTop = 0;
    }
  }

  function paint() {
    frame = 0;
    if (!layers.length || repos) return;
    const y = sy() - start;
    if (y > step * .5) depart = false;
    // vue affichée (pour adapter le menu à son fond) : la dernière dévoilée à plus de moitié
    let vue = layers[0];
    layers.forEach((el, j) => {
      // La navigation reste claire jusqu'à ce que le vert atteigne le bord gauche.
      const seuil = reduce.matches ? .5 : isWhiteZoom(el) ? .71 : el === shirt && j === 1 ? .8 : .5;
      if (j && y - (pos[j] - 1) * step >= step * seuil) vue = el;
    });
    const past = y > (stops - 1) * step + step / 2;              // on est passé au pied de page
    vueCourante = vue;
    root.dataset.crVue = past ? '' : (vue.id || 'marque');
    updateNav(y / step);
    layers.forEach((el, j) => {
      // étapes internes : 0 = vue telle que présentée, puis 1, 2… à chaque défilement (événement cr:etape)
      const holds = parseInt(el.dataset.holds, 10) || 0;
      if (holds) {
        const k = Math.max(0, Math.min(holds, Math.round((y - pos[j] * step) / step)));
        if (etape.get(el) !== k) { etape.set(el, k); el.dispatchEvent(new CustomEvent('cr:etape', { detail: k })); }
        let t = Math.max(0, Math.min(holds, (y - pos[j] * step) / step));
        // petit espace de défilement au début de l'animation : l'élan de la partie précédente ne l'entame pas
        if (t < 1 && j) t = Math.max(0, (t - 0.1) / 0.9);
        if (defile.get(el) !== t) { defile.set(el, t); el.dispatchEvent(new CustomEvent('cr:defile', { detail: t })); }
      }
      if (!j) return;
      const p = Math.min(1, Math.max(0, (y - (pos[j] - 1) * step) / step));
      if (j === 1 && el === shirt && fit) {
        revealShirt(p);
        return;
      }
      if (isWhiteZoom(el) && layers[j - 1] === shirt) {
        revealCharte(el, p);
        if (p >= .75 && !shown.has(el)) { shown.add(el); el.dispatchEvent(new CustomEvent('cr:vue', { bubbles: true })); }
        return;
      }
      if (el.dataset.entree === 'montee') {
        // la carte monte depuis le bas, pendant que « Bref, une signature sobre. » remonte à la place du texte effacé
        // (après une autre vue que les t-shirts, comme « Le procédé » : la vue verte se dévoile en rideau, les mains montent dedans)
        const rideau = layers[j - 1] !== shirt;
        el.classList.toggle('cr-rideau', rideau);
        el.style.clipPath = rideau ? `inset(${((1 - p) * 100).toFixed(3)}% 0 0 0)` : 'none';
        el.style.visibility = p > 0 ? '' : 'hidden';
        layers[j - 1].dispatchEvent(new CustomEvent('cr:remonte', { detail: p }));   // la phrase d'abord : la carte se cale dessous
        if (layers[j - 1] === shirt) shirt.dispatchEvent(new CustomEvent('cr:sortie', { detail: reduce.matches ? 0 : Math.min(1, p / .7) }));
        el.dispatchEvent(new CustomEvent('cr:entree', { detail: p }));
        if (p >= .6 && !shown.has(el)) { shown.add(el); el.dispatchEvent(new CustomEvent('cr:vue', { bubbles: true })); }
        return;
      }
      if (el.dataset.entree === 'raccord') {
        // Le recto prend le relais du grand logo sans déplacement latéral.
        el.style.clipPath = 'none';
        el.style.visibility = p > 0 ? '' : 'hidden';
        el.style.setProperty('--entree', '0px');
        layers[j - 1].style.setProperty('--sortie', '0px');
        el.dispatchEvent(new CustomEvent('cr:entree', { detail: p }));
        return;
      }
      if (el.dataset.entree === 'glisse') {
        if (el.id === 'procede') positionProcedure(el, (y - (pos[j] - 1) * step) / step);
        // la vue arrive de la droite, en bloc, pendant que les t-shirts sont poussés vers la gauche
        const e = p * p * (3 - 2 * p);
        el.style.clipPath = 'none';
        el.style.transform = e < 1 ? `translate3d(${((1 - e) * 100).toFixed(3)}%,0,0)` : '';
        el.style.visibility = p > 0 ? '' : 'hidden';
        if (layers[j - 1] === shirt) shirt.dispatchEvent(new CustomEvent('cr:sortie', { detail: reduce.matches ? 0 : e }));
        else if (layers[j - 1].id === 'supports') layers[j - 1].style.translate = e > 0 ? `${(-e * 100).toFixed(3)}% 0` : '';   // le grand cr. sort à gauche, sur le vert
        if (p >= .6 && !shown.has(el)) { shown.add(el); el.dispatchEvent(new CustomEvent('cr:vue', { bubbles: true })); }
        return;
      }
      if (el.dataset.entree === 'droite') {
        // entrée par la droite, sur un fond continu : seuls les contenus glissent (le contenu précédent part à gauche,
        // celui-ci arrive de la droite) ; pas de panneaux qui se suivent, donc pas de trait de séparation
        const e = p * p * (3 - 2 * p), W = el.clientWidth;
        el.style.clipPath = 'none';
        el.style.background = e < 1 ? 'transparent' : '';
        el.style.setProperty('--entree', ((1 - e) * W).toFixed(1) + 'px');
        layers[j - 1].style.setProperty('--sortie', (-e * W).toFixed(1) + 'px');
        el.style.visibility = p > 0 ? '' : 'hidden';
        return;
      } else
      if (layers[j - 1] === shirt) shirt.dispatchEvent(new CustomEvent('cr:sortie', { detail: reduce.matches ? 0 : Math.min(1, p / .7) }));
      el.style.clipPath = `inset(${((1 - p) * 100).toFixed(3)}% 0 0 0)`;
      el.style.visibility = p > 0 ? '' : 'hidden';                     // une vue pas encore dévoilée ne capte rien
      if (p >= 0.6 && !shown.has(el)) { shown.add(el); el.dispatchEvent(new CustomEvent('cr:vue', { bubbles: true })); }
    });
    if (y <= .5 && !depart) replier(true);
  }

  // Ordinateur seulement : sur mobile, c'est l'accroche native du défilement qui pose la page sur chaque vue
  // Aimant : il va toujours dans le sens du dernier défilement (jamais de retour en arrière non voulu)
  let lastDir = 1;
  function settle() {
    if (!layers.length || repos || touching || performance.now() < until || document.body.matches(desk.matches ? '.menu-open' : '.menu-open, .search-open')) return;
    const y = sy() - start;
    const zone = free.find(([a, b]) => y > a * step + 2 && y < b * step - 2);
    if (zone) {
      const [a, b] = zone;
      const k = Math.max(a, Math.min(b, lastDir > 0 ? Math.ceil(y / step - 1e-3) : Math.floor(y / step + 1e-3)));
      const d = k * step - y;
      // carrousel des t-shirts : on va toujours au suivant (dans le sens du geste) ; première animation : seulement tout près de la fin
      // on termine toujours l'étape dans le sens du geste, sauf sur une vue data-pause (zoom du t-shirt : arrêt libre)
      const pause = zone[2] && zone[2].dataset.pause && y < (a + 1) * step;   // première étape de la zone : arrêt libre
      const reach = pause ? step * 0.3 : step;
      if (Math.abs(d) > 2 && Math.abs(d) < reach) {
        const dur = Math.max(350, duration(Math.floor(y / step), k) * Math.abs(d) / step);
        until = performance.now() + dur + 50;
        glide(start + k * step, dur);
      }
      return;
    }
    if (!desk.matches) return;
    if (y < -step * 0.3 || y > (stops - 1) * step + step * 0.3) return;
    const k = lastDir > 0 ? Math.ceil(y / step - 0.02) : Math.floor(y / step + 0.02);
    const target = start + Math.max(0, Math.min(stops - 1, k)) * step;
    if (Math.abs(target - sy()) < 2) return;
    until = performance.now() + 800;
    glide(target, 700);
  }


  // Blocage franc : un geste de molette / pavé tactile = une vue. Le défilement s'arrête sur chaque vue ;
  // il faut un nouveau geste pour passer à la suivante (l'inertie du pavé tactile est ignorée).
  // Durée d'une étape (ms) : data-duree sur la vue, une valeur par étape interne (« 700,1600 ») ; 750 par défaut
  const REACT = .75;                                           // animations plus réactives
  function duration(fromStop, toStop) {
    const unit = Math.min(fromStop, toStop);                   // étape parcourue : de unit à unit + 1
    for (let j = layers.length - 1; j >= 0; j--) {
      if (unit >= pos[j] - 1) {
        const list = (layers[j].dataset.duree || '').split(',').map(Number);
        const k = unit - pos[j];                                // -1 = entrée de la vue, 0… = étapes internes
        // Réserver au moins 3,64 s aux maillots, puis 1,56 s à la charte.
        if (k === -1 && isWhiteZoom(layers[j])) return (list[0] || 1600) * REACT;
        const v = list[k + 1];
        // l'ouverture (carré + déclinaisons) garde son rythme : une couleur toutes les 2 s
        if (layers[j] === head && k === 0) return v;
        return (v > 0 ? v : 750) * REACT;
      }
    }
    return 750;
  }
  // défilement animé maison : durée maîtrisée (le défilement doux du navigateur est trop rapide pour certaines animations)
  let anim = 0, introRunning = false, introNeedsGesture = false;
  const introEnd = () => (parseInt(head.dataset.holds, 10) || 0);
  const introTarget = () => pos[1] ?? introEnd();
  // Ouverture en deux temps, comme le reste : un geste = le carré s'étend ; un autre geste = le logo grandit et change
  // de couleur. L'ouverture automatique d'un seul tenant est désactivée.
  const wantsIntro = (y, dir) => false && desk.matches && !reduce.matches && dir > 0 &&
    introEnd() === 2 && y >= -2 && y < introEnd() * step - 2;

  // Première impulsion : toute l'ouverture se joue à une cadence constante.
  // Les trois fondus laissent chaque déclinaison lisible avant la suivante.
  function playIntro() {
    cancelAnimationFrame(anim);
    clearTimeout(timer);
    introRunning = true;
    introNeedsGesture = true;
    until = Infinity;
    const from = Math.max(0, Math.min(2, (sy() - start) / step));
    // Un seul mouvement continu, sans palier : le carré s'étend, puis le logo grandit en changeant
    // de couleur en fondu, jusqu'à la dernière déclinaison, où l'ouverture s'arrête.
    const keyframes = [
      { to: introEnd(), ms: 3600, hold: 0 }
    ];
    let prev = from, total = 0;
    const segments = [];
    for (const [i, k] of keyframes.entries()) {
      if (k.to <= prev + 0.001) continue;
      const full = k.to - (i ? keyframes[i - 1].to : 0);
      const ms = Math.max(120, k.ms * (k.to - prev) / full);
      segments.push({ from: prev, to: k.to, at: total, ms, hold: k.hold });
      total += ms + k.hold;
      prev = k.to;
    }
    const t0 = performance.now();
    const tick = now => {
      const elapsed = now - t0;
      const seg = segments.find(s => elapsed < s.at + s.ms + s.hold);
      if (!seg) {
        st(start + introEnd() * step);
        introRunning = false;
        until = now + 150;
        return;
      }
      const p = Math.max(0, Math.min(1, (elapsed - seg.at) / seg.ms));
      const eased = p * p * (3 - 2 * p);
      st(start + (seg.from + (seg.to - seg.from) * eased) * step);
      anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  function glide(top, dur, zoom = false) {
    cancelAnimationFrame(anim);
    if (reduce.matches) { st(top); return; }
    const from = sy(), t0 = performance.now();
    root.classList.add('cr-glisse');                          // mobile : l'aimantation natif ne doit pas contrarier le glissement
    // Le glissement et le zoom ont déjà chacun leur accélération dans cr-jersey.js.
    // départ franc (pas de lente mise en route) puis arrivée en douceur : l'animation réagit dès l'appui
    const ease = typeof zoom === 'function' ? zoom : zoom ? x => x : x => 1 - Math.pow(1 - x, 3);
    const tick = now => {
      const x = Math.min(1, (now - t0) / dur);
      st(from + (top - from) * ease(x));
      if (x < 1) anim = requestAnimationFrame(tick);
      else root.classList.remove('cr-glisse');
    };
    anim = requestAnimationFrame(tick);
  }
  let autoNext = 0, bouge = false;                             // bouge : la visite a commencé, l'adresse ne la replace plus
  function go(dir) {
    lastDir = dir; bouge = true;
    clearTimeout(autoNext);
    const y = (sy() - start) / step;
    // ouverture : les couleurs du logo et le zoom dans le carré vert s'enchaînent d'un seul mouvement, à l'aller comme au retour
    if (layers[1] === shirt && pos[1] === 2 && (dir > 0 ? y < 2 - 1e-3 : y > 1e-3 && y <= 2 + 1e-3)) {
      const temps = u => u <= 1 ? u * CR_COULEURS : CR_COULEURS + (u - 1) * CR_CARRE;
      const place = t => t <= CR_COULEURS ? t / CR_COULEURS : 1 + (t - CR_COULEURS) / CR_CARRE;
      const but = dir > 0 ? 2 : 0, t0 = temps(y), t1 = temps(but), dur = Math.abs(t1 - t0);
      until = performance.now() + dur + 50;
      hideNavFor(dur);
      glide(start + but * step, dur, x => x >= 1 ? 1 : (place(t0 + (t1 - t0) * x) - y) / (but - y));
      return dur;
    }
    const next = Math.max(0, Math.min(stops - 1, dir > 0 ? Math.floor(y + 1e-3) + 1 : Math.ceil(y - 1e-3) - 1));
    const dur = duration(Math.round(y), next);
    until = performance.now() + dur + 50;
    hideNavFor(dur);
    const entering = layers[pos.indexOf(dir > 0 ? next : next + 1)];
    glide(start + next * step, dur, Math.max(next, Math.round(y)) <= 1);   // ouverture : rythme régulier
    return dur;
  }
  function inStage(dir) {
    if (!layers.length) return false;
    const y = sy() - start, last = (stops - 1) * step;
    if (y < -2 || y > last + 2) return false;                  // au-dessus ou dans le pied de page : défilement normal
    if (dir > 0 && y >= last - 2) return false;                // dernière vue : on laisse descendre vers le pied de page
    if (dir < 0 && y <= 2) return false;
    if (inFree(y, dir)) return false;                          // zoom contrôlé : défilement libre
    return true;
  }
  // Molette / pavé tactile — « mini-verrouillage » en fin de chaque animation, comme sur les sites qui le font bien :
  //  • zones libres (carré qui s'étend, texte, zoom et carrousel du t-shirt) : le défilement suit le geste,
  //    mais s'arrête net sur chaque point d'arrivée (fin d'animation, chaque t-shirt centré) ;
  //  • ailleurs : un geste = une vue ;
  //  • après chaque arrivée, verrou court : 350 ms où tout est ignoré, puis on ignore toute la traîne d'inertie
  //    du pavé tactile (événements qui faiblissent, jusqu'à 2-3 s sur Mac) : seul un vrai nouveau geste
  //    (pause, ou geste qui repart) fait avancer — la partie suivante n'est jamais entamée par l'élan de la précédente.
  // Distinguer l'inertie d'un défilement volontaire : l'inertie faiblit (deltas qui baissent jusqu'à 1-2) ;
  // une molette qu'on continue de tourner, ou un doigt qui continue de glisser, garde des deltas stables ou croissants.
  let steadyRun = 0, lastT = 0, lastD = 0, lockMin = 0, lockAt = 0, locked = false, acc = 0, notch = false;
  const lock = (from, extra = 0) => { lockMin = from + extra + 350; lockAt = from + extra; locked = true; };
  addEventListener('wheel', e => {
    if (repos || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = Math.sign(e.deltaY);
    if (!dir || !layers.length || document.body.classList.contains('menu-open')) return;
    // recherche ouverte : la molette fait défiler ses suggestions, ou la referme, sans toucher à la visite
    if (e.target.closest?.('.search-panel')) return;
    if (desk.matches) {} else if (document.body.classList.contains('search-open') || performance.now() - (window.Recherche?.fermeeA ?? -1e9) < 700) { e.preventDefault(); return; }
    const y = sy() - start;
    // Ordinateur : on ne navigue plus à la molette / au pavé tactile dans la mise en scène, seulement avec les boutons
    // flottants (ou les flèches du clavier). Au-delà de la dernière vue, défilement normal vers le pied de page.
    if (defileur(e.target, dir)) return;                          // « Le procédé » : défilement de son contenu
    if (desk.matches) {
      const last = (stops - 1) * step;
      const free = (dir > 0 && y >= last - 2) || (dir < 0 && y > last + 2);
      if (!free && y > -2) e.preventDefault();
      return;
    }
    const now = performance.now(), d = Math.abs(e.deltaY);
    // On bloque uniquement pendant l'ouverture automatique. Dès que la
    // première vue est en place, tout geste est accepté, même un départ très léger.
    // Ne pas exiger une pause ET un delta minimal sur le même événement :
    // un trackpad commence souvent à moins de 3 px, puis accélère.
    if (introRunning) {
      e.preventDefault();
      lastT = now; lastD = d;
      return;
    }
    if (introNeedsGesture) {
      introNeedsGesture = false;
      locked = false;
      lockMin = 0;
      acc = 0;
      lastT = 0; lastD = 0; notch = false;
      until = now;
    }
    if (wantsIntro(y, dir)) {
      e.preventDefault();
      lastT = now; lastD = d; lastDir = dir;
      playIntro();
      return;
    }
    const zone = free.find(f => inZone(f, y, dir));
    if (!zone && !inStage(dir)) return;                        // hors de la mise en scène : défilement normal
    e.preventDefault();
    const fresh = now - lastT > 160 || d > lastD * 1.3 + 3;    // nouveau geste (et non la traîne d'inertie)
    const prevD = lastD;
    lastT = now; lastD = d;
    lastDir = dir;
    // souris à crans : un geste qui commence d'emblée par un grand pas (ou en lignes) ; pavé tactile : départ en douceur
    if (fresh) notch = e.deltaMode !== 0 || d >= 50;
    if (now < lockMin) return;                                 // mini-verrouillage
    if (locked && !fresh) {
      // défilement volontaire qui continue (deltas qui ne faiblissent pas, plusieurs fois de suite) : on repart après 0,6 s ;
      // l'inertie d'un geste appuyé (deltas qui faiblissent) reste ignorée jusqu'au bout, même longue
      steadyRun = d >= 4 && d >= prevD * 0.95 ? steadyRun + 1 : 0;
      if (!(steadyRun >= 3 && now - lockAt > 600)) return;
    }
    locked = false; steadyRun = 0;
    // Quelle que soit l'intensité (petit glissement au pavé tactile, cran de molette ou geste appuyé) :
    // un geste = l'étape suivante, animation jouée jusqu'au bout ; le reste du geste et son inertie sont ignorés.
    if (Math.abs(e.deltaY) < 1) return;
    const dur = go(dir);
    lock(now, dur - 100);
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const map = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 };
    const dir = map[e.key];
    if (repos) {                                                 // au repos, ↓ et Espace font défiler la page ; → ou Entrée démarrent la visite
      if ((e.key === 'ArrowRight' || (e.key === 'Enter' && e.target === document.body)) && !document.body.matches('.menu-open, .search-open')) { e.preventDefault(); demarrer(); }
      return;
    }
    if (!dir) return;
    if (introRunning || (introNeedsGesture && (e.repeat || performance.now() < until))) {
      e.preventDefault();
      return;
    }
    if (introNeedsGesture) introNeedsGesture = false;
    if (wantsIntro(sy() - start, dir)) {
      e.preventDefault();
      lastDir = dir;
      playIntro();
      return;
    }
    if (!inStage(dir)) return;
    e.preventDefault();
    if (performance.now() >= until) go(dir);
  });

  // Boutons flottants « précédent / suivant » (ordinateur : touches fléchées ; mobile : boutons aux codes de la charte).
  // Leur couleur suit le fond : noirs sur fond clair, blancs sur fond sombre.
  const nav = document.createElement('div');
  nav.className = 'cr-nav';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Navigation du projet');
  const svg = (d, vb = '0 0 22 14') => `<svg viewBox="${vb}" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONS = {
    up: svg('M7 21V1.5M1 7.5l6-6 6 6', '0 0 14 22'), down: svg('M7 1v19.5M1 14.5l6 6 6-6', '0 0 14 22'),
    left: svg('M21 7H1.5M7.5 1l-6 6 6 6'), right: svg('M1 7h19.5M14.5 1l6 6-6 6')
  };
  nav.innerHTML = `<button type="button" class="cr-nav-btn" data-dir="-1" aria-label="Étape précédente"></button>`
    + `<button type="button" class="cr-nav-btn" data-dir="1" aria-label="Étape suivante"></button>`;
  document.body.append(nav);
  const [btnPrev, btnNext] = nav.querySelectorAll('button');
  // Présentation des t-shirts : bouton en haut à droite qui fait glisser un panneau avec le texte de la charte
  const panelBtn = document.createElement('button');
  panelBtn.type = 'button';
  panelBtn.className = 'cf-submit cr-panneau-btn';
  panelBtn.setAttribute('aria-expanded', 'false');
  panelBtn.setAttribute('aria-controls', 'cr-panneau');
  // même icône que le menu mobile (deux traits), qui devient une croix
  const ICON_OPEN = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M0 7.75h22M0 14.75h22"/></svg>';
  const ICON_CLOSE = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M3.5 3.5l15 15M18.5 3.5l-15 15"/></svg>';
  panelBtn.innerHTML = ICON_OPEN;
  panelBtn.setAttribute('aria-label', 'Afficher le texte de la charte');
  panelBtn.classList.add('is-out');
  const panel2 = document.createElement('aside');
  panel2.id = 'cr-panneau';
  panel2.className = 'cr-panneau';
  panel2.setAttribute('aria-label', 'La charte en quelques mots');
  const charteTxt = document.querySelector('#presentation .cr-texte');
  const lines = charteTxt ? charteTxt.innerHTML.split(/<br\s*\/?>/i).map(h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim().replace(/\s+/g, ' '); }).filter(Boolean) : [];
  panel2.innerHTML = '<p>' + lines.map(l => l.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])).join(' ') + '</p>';   // sans retours à la ligne
  // sous le texte : téléchargement de la charte graphique (PDF), mêmes codes que le bouton Envoyer de la page Contact
  const srcDl = document.querySelector('#presentation .cr-dl');
  const panelDl = document.createElement('a');
  panelDl.className = 'cf-submit cr-panneau-dl';
  panelDl.href = srcDl?.getAttribute('href') || '/docs/charte-graphique-cr.pdf';
  // la charte ne se télécharge plus : elle s'ouvre dans un nouvel onglet
  const versOnglet = a => { a.target = '_blank'; a.rel = 'noopener'; a.title = 'S’ouvre dans un nouvel onglet'; a.setAttribute('aria-label', 'Ouvrir la charte graphique (PDF, dans un nouvel onglet)'); };
  const ICON_ONGLET = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M7.5 3h-6v13.5H15v-6M10.5 1.5h6v6M16.5 1.5L8 10"/></svg>';
  versOnglet(panelDl);
  panelDl.innerHTML = 'Ouvrir la charte graphique' + ICON_ONGLET;
  // ordinateur : pas de carré ni de panneau, un simple bouton icône + texte en haut à droite, comme sur la Cidrerie de la Baleine
  const charteBtn = document.createElement('a');
  charteBtn.className = 'cf-submit cr-charte is-out';
  charteBtn.href = panelDl.href;
  versOnglet(charteBtn);
  charteBtn.innerHTML = ICON_ONGLET + 'Ouvrir la charte graphique';
  panel2.append(panelDl);
  panel2.inert = true;
  // cadre fixe qui masque le panneau hors écran (sinon, sur mobile, il élargit la page)
  const panelFrame = document.createElement('div');
  panelFrame.className = 'cr-panneau-cadre';
  panelFrame.append(panel2);
  document.body.append(panelFrame, panelBtn, charteBtn);
  const setPanel = open => {
    panel2.classList.toggle('is-open', open);
    panel2.inert = !open;
    panelBtn.setAttribute('aria-expanded', String(open));
    panelBtn.setAttribute('aria-label', open ? 'Fermer le texte de la charte' : 'Afficher le texte de la charte');
    panelBtn.innerHTML = open ? ICON_CLOSE : ICON_OPEN;
    panelBtn.classList.toggle('is-open', open);
    if (open) {
      root.style.setProperty('--crPanneauH', panel2.offsetHeight + 'px');
      const bar = document.querySelector('.sb-tint');                 // mobile : même fond que la barre du haut (prolongement)
      if (bar) root.style.setProperty('--crBarre', getComputedStyle(bar).backgroundColor);
    }   // mobile : le t-shirt descend d'autant
    if (lastFond) teinteBarres(lastFond);
    root.classList.toggle('cr-pousse', open);                    // les t-shirts sont repoussés (gauche sur ordinateur, bas sur mobile)
  };
  panelBtn.addEventListener('click', () => setPanel(!panel2.classList.contains('is-open')));
  // un clic (ou un toucher) ailleurs que dans le panneau ou sur sa croix referme la description
  document.addEventListener('pointerdown', e => {
    if (panel2.classList.contains('is-open') && !panel2.contains(e.target) && !panelBtn.contains(e.target)) { setPanel(false); fermeAt = performance.now(); }
  }, true);
  let fermeAt = -1e9;
  // « Le procédé » : la vue défile elle-même (toutes les étapes sur la même page) ; molette et doigt y font défiler
  // le contenu au lieu d'être bloqués, tant qu'il reste de quoi défiler dans ce sens
  const defileur = (t, dy) => {
    const el = t?.closest?.('#procede');
    if (!el || el.scrollHeight <= el.clientHeight + 2) return false;
    return dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : dy < 0 ? el.scrollTop > 0 : true;
  };
  try { if (sessionStorage.getItem('cr-fleches')) root.classList.add('cr-fleches'); } catch (e) {}                                          // ce toucher a refermé la description : il ne fait pas avancer la visite
  addEventListener('keydown', e => { if (e.key === 'Escape' && panel2.classList.contains('is-open')) { setPanel(false); panelBtn.classList.add('sans-cadre'); panelBtn.addEventListener('blur', () => panelBtn.classList.remove('sans-cadre'), { once: true }); panelBtn.focus(); } });

  // partie charte graphique : le bouton de téléchargement rejoint les boutons flottants, au milieu
  const pageDl = document.querySelector('#presentation .cr-dl');
  const navDl = document.createElement('a');
  navDl.className = 'cr-nav-btn is-texte cr-nav-dl';
  if (pageDl) {
    navDl.href = pageDl.getAttribute('href');
    navDl.setAttribute('download', pageDl.getAttribute('download') || '');
    navDl.setAttribute('aria-label', pageDl.getAttribute('aria-label') || 'Charte graphique');
    navDl.innerHTML = 'Charte graphique' + svg('M7 1v19.5M1 14.5l6 6 6-6', '0 0 14 22');
    navDl.hidden = true;
    btnPrev.after(navDl);
    pageDl.closest('p')?.classList.add('cr-dl-page');            // le bouton de la page est masqué (il vit dans la barre)
  }
  // bouton « Démarrer la visite » sous le carré de marque
  const tileEl = head?.querySelector('.project-tile--cr');
  // (plus de bouton) : un texte gris sous le carré invite à cliquer sur le carré pour démarrer la visite
  const startBtn = document.createElement('p');
  startBtn.className = 'cr-start';
  startBtn.textContent = matchMedia('(hover: none)').matches ? 'Toucher pour naviguer' : 'Cliquer pour naviguer';
  startBtn.setAttribute('aria-hidden', 'true');
  document.body.append(startBtn);                              // au-dessus des couches empilées (clics garantis)
  // clic sur le carré (ou sur le texte) au départ : la visite démarre
  // Plus de boutons de navigation : un clic (ordinateur) ou un toucher (mobile) n'importe où sur la visite passe à la
  // suite ; sur mobile, glisser vers le haut / la gauche = suivant, vers le bas / la droite = précédent ; au clavier,
  // les flèches. Le clic part dès l'appui de la souris ; au doigt, au relâchement (pour distinguer toucher et glissé).
  const horsVisite = t => t.closest?.('.side-nav, .menu-toggle, .back-link, .contact-icon, .profil-icon, .search-toggle, .search-panel, .site-footer, .cid-barre, a, button, input, label, select, textarea, .cr-panneau, .cr-panneau-btn, .cr-panneau-cadre');
  const dansVisite = () => layers.length && (repos || Y() <= .5 + (virt() ? 0 : 1e9)) && sy() - start <= (stops - 1) * step + 2
    && !document.body.matches('.menu-open, .search-open')   /* recherche ouverte : ce clic ne fait que la fermer */ && !panel2.classList.contains('is-open') && performance.now() - fermeAt > 700
    && performance.now() - (window.Recherche?.fermeeA ?? -1e9) > 700;          // ce toucher vient de refermer la recherche
  // départ : si la page a un peu défilé, elle remonte d'abord jusqu'au logo
  function demarrer() {
    if (scrollY < 3 || reduce.matches) { navGo(1); return; }
    scrollTo({ top: 0, behavior: 'smooth' });
    const t = performance.now(), f = () => scrollY < 3 ? navGo(1) : performance.now() - t < 1500 && requestAnimationFrame(f);
    f();
  }
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button || !dansVisite() || horsVisite(e.target)) return;
    e.preventDefault(); repos ? demarrer() : navGo(1);
  }, true);
  let tx0 = 0, ty0 = 0, tt0 = 0, tCible = null, auBord = 0;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; tx0 = t.clientX; ty0 = t.clientY; tt0 = performance.now(); tCible = e.target;
    auBord = !tCible.closest?.('#procede') ? 0 : !defileur(tCible, 1) ? 1 : !defileur(tCible, -1) ? -1 : 0; }, { passive: true, capture: true });
  document.addEventListener('touchend', e => {
    const t = e.changedTouches[0]; if (!t || e.touches.length || !tCible || horsVisite(tCible) || !dansVisite()) return;
    const dx = t.clientX - tx0, dy = t.clientY - ty0, ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 12 && ay < 12 && performance.now() - tt0 < 600) { e.preventDefault(); repos ? demarrer() : navGo(1); return; }   // toucher
    if (repos) { if (ax > ay && ax >= 40 && dx < 0) demarrer(); return; }   // au repos, le doigt fait défiler la page
    if (Math.max(ax, ay) < 40) return;
    // « Le procédé » : le glissé fait défiler son contenu ; déjà en bas, il mène au pied de page, déjà en haut, à la vue précédente
    if (ay >= ax && tCible.closest?.('#procede') && defileur(tCible, 0)) { if (auBord && auBord === (dy < 0 ? 1 : -1)) navGo(auBord); return; }
    const dir = ay >= ax ? (dy < 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
    const y = sy() - start, last = (stops - 1) * step;
    if (dir > 0 && y >= last - 2) return;                      // dernière vue : le glissé fait défiler vers le pied de page
    if (dir < 0 && y < 2) return;                              // tout en haut : tirer vers le bas actualise la page
    navGo(dir);
  }, { passive: false, capture: true });
  let autoStart = 0;                                           // (plus de démarrage automatique : un clic / toucher est nécessaire)
  const placeStart = () => {
    if (!tileEl || !head) return;
    const r = tileEl.getBoundingClientRect();
    startBtn.style.top = '';                                    // petit texte posé en bas de l'écran (CSS)
  };
  addEventListener('resize', placeStart);
  addEventListener('load', placeStart);
  if (window.ResizeObserver && tileEl) new ResizeObserver(placeStart).observe(tileEl);
  new MutationObserver(placeStart).observe(root, { attributes: true, attributeFilter: ['style'] });   // --sat posé après coup
  // l'animation part dès le contact du doigt / de la souris (pointerdown), pas au relâchement ;
  // le « click » qui suit est ignoré ; le clavier (Entrée, Espace) passe toujours par « click »
  let pressedAt = -1e9;
  nav.addEventListener('pointerdown', e => {
    if (e.button || !e.target.closest('.cr-nav-btn[data-dir]')) return;
    pressedAt = performance.now(); navPress(e);
  });
  nav.addEventListener('click', e => { if (performance.now() - pressedAt > 900) navPress(e); });
  let queued = 0, lastFond = null;
  // Safari iOS 26 : chaque barre (heure en haut, barre d'adresse en bas) prend la couleur de l'élément fixe
  // collé à son bord. Deux bandes fixes de 12 px, quasi invisibles (opacité .12, même couleur que la vue),
  // servent de « donneuses » de couleur ; elles sont recréées à chaque changement pour que Safari relise la couleur.
  { const h = document.createElement('div'); h.className = 'cr-heure'; h.setAttribute('aria-hidden', 'true'); document.body.append(h); }
  const iosSafari = /iPhone|iPad|iPod/.test(navigator.userAgent) && !(matchMedia('(display-mode: standalone)').matches || navigator.standalone);
  let bandes = [];
  function teinteBarres(c) {
    bandes.forEach(b => b.remove()); bandes = [];
    if (!c || !iosSafari || virt()) return;    // mobile virtuel : rien de fixé au bord, Safari montre le contenu sous l'heure
    const haut = panel2.classList.contains('is-open') ? getComputedStyle(panel2).backgroundColor : c;   // menu ouvert : sa couleur en haut
    for (const bord of ['top']) {   // en bas, pas de bande (elle se voyait par-dessus le t-shirt) : Safari reprend alors le fond de la page, déjà à la couleur de la vue
      const b = document.createElement('div');
      b.setAttribute('aria-hidden', 'true'); b.className = 'cr-bande';
      b.style.cssText = `position:fixed;${bord}:0;left:0;right:0;height:12px;pointer-events:none;opacity:.12;z-index:2147483647;background-color:${bord === 'top' ? haut : c}`;
      document.body.appendChild(b); bandes.push(b);
    }
  }
  function navPress(e) {
    const b = e.target.closest('.cr-nav-btn[data-dir]');
    if (b) navGo(+b.dataset.dir);
  }
  function navGo(dir) {
    if (!layers.length) return;
    const y = sy() - start, last = (stops - 1) * step;
    // un appui pendant une animation est mis en attente et part dès qu'elle se termine
    if (performance.now() < until) {
      clearTimeout(queued);
      queued = setTimeout(() => navGo(dir), Math.max(0, until - performance.now()) + 10);
      return;
    }
    if (dir > 0 && y >= last - 2) {                              // dernière vue : on descend au pied de page
      const foot = document.querySelector('.project-page .site-footer');
      if (virt()) pied(true);
      foot ? foot.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' })   /* le pied de page = la dernière page du projet, lue depuis le haut */ : scrollBy({ top: innerHeight, behavior: 'smooth' });
      return;
    }
    if (dir < 0 && y > last + 2) { glide(start + last, 900); until = performance.now() + 950; return; }
    go(dir);
  }
  let navKey = '', navTimer = 0;
  function hideNavFor(ms) {
    nav.classList.add('is-anim');
    clearTimeout(navTimer);
    navTimer = setTimeout(() => nav.classList.remove('is-anim'), ms);
  }
  // couleur de ce qu'il y a sous un élément (hors lui) : fond opaque, ou image du t-shirt (noir / clair)
  function tonSous(el) {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    // t-shirts (images non cliquables, invisibles pour elementsFromPoint) : celle qui est affichée sous le texte
    if (root.dataset.crVue === 'tshirt') {
      let best = null, bo = .5;
      for (const im of document.querySelectorAll('#tshirt img[src*="tshirts/"]')) {
        const b = im.getBoundingClientRect(), o = +getComputedStyle(im).opacity;
        if (o > bo && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) { best = im; bo = o; }
      }
      if (best) return /noirblanc/.test(best.src) ? 'sombre' : 'clair';
    }
    for (const n of document.elementsFromPoint(x, y)) {
      if (n === el || el.contains(n) || n.closest('.cr-nav, .cr-heure')) continue;
      if (n.tagName === 'IMG' && /tshirts\//.test(n.src) && getComputedStyle(n).opacity > .5) return /noirblanc/.test(n.src) ? 'sombre' : 'clair';
      const c = getComputedStyle(n), m = c.backgroundColor.match(/[\d.]+/g);
      if (c.opacity < .5 || !m || (m.length > 3 && +m[3] < .5)) continue;
      const [rr, g, b] = m.map(Number);
      return (.2126 * rr + .7152 * g + .0722 * b) > 140 ? 'clair' : 'sombre';
    }
    return 'clair';
  }
  function updateNav(u) {
    const last = stops - 1;
    placeStart();
    // avant le départ de la visite : seul le bouton « Démarrer la visite », pas de flèches
    const atStart = u < .02;
    root.classList.toggle('cr-visite', !atStart);                 // menu du haut : seulement sur l'écran de départ
    // « Cliquer / Toucher pour naviguer » : sur toute la visite, en noir ou en blanc selon ce qu'il y a dessous
    startBtn.style.opacity = ''; startBtn.style.visibility = u > last + .5 ? 'hidden' : '';
    startBtn.dataset.ton = tonSous(startBtn);
    // une fois le pied de page atteint, des flèches (précédent / suivant) remplacent le texte « pour naviguer »,
    // sur toute la visite, pour revoir ce qu'on a manqué (mémorisé pour la session)
    if (u > last + .5 && !root.classList.contains('cr-fleches')) { root.classList.add('cr-fleches'); try { sessionStorage.setItem('cr-fleches', '1'); } catch (e) {} }
    const fleches = root.classList.contains('cr-fleches');
    root.classList.toggle('cr-au-pied', u > last + .5);          // au pied de page : flèches en bas à droite, loin des liens
    nav.hidden = !layers.length || !fleches;
    btnPrev.disabled = u <= .02;
    btnNext.disabled = u > last + .5;
    // carrousel des t-shirts : flèches gauche / droite ; ailleurs : haut / bas
    const ti = layers.indexOf(shirt), tt = ti >= 0 ? u - pos[ti] : -9, holds = +(shirt?.dataset.holds || 0);
    const carousel = !desk.matches && tt > -.02 && tt < holds + .02;   // mobile : carrousel dès le premier t-shirt
    // partie charte graphique (texte affiché) : bouton texte à la place de la flèche
    const pres = layers.find(isWhiteZoom), pi = pres ? pos[layers.indexOf(pres)] : -9;
    const charte = Math.abs(u - pi) < .02;
    const key = (carousel ? 'c' : 'v') + (charte ? 't' : '');
    if (key !== navKey) {
      navKey = key;
      navDl.hidden = !charte || !pageDl;
      btnPrev.innerHTML = carousel ? ICONS.left : ICONS.up;
      btnNext.innerHTML = charte ? 'Voir la carte de visite' + ICONS.down : carousel ? ICONS.right : ICONS.down;
      btnNext.classList.toggle('is-texte', charte);
      btnPrev.setAttribute('aria-label', carousel ? 'T-shirt précédent' : 'Étape précédente');
      btnNext.setAttribute('aria-label', charte ? 'Voir la carte de visite' : carousel ? 'T-shirt suivant' : 'Étape suivante');
    }
    // bouton du panneau : sur la présentation des t-shirts (ordinateur : vue des 3 maillots ; mobile : carrousel)
    const expo = desk.matches ? Math.abs(tt - holds) < .02 : carousel;
    panelBtn.classList.toggle('is-out', !expo);                   // entre et sort par la droite de l'écran
    panelBtn.tabIndex = expo ? 0 : -1;
    charteBtn.classList.toggle('is-out', !expo);
    if (!expo && panel2.classList.contains('is-open')) setPanel(false);
    // fond sombre : carré noir déployé et logo (ouverture), puis le gros plan du maillot noir avant le zoom blanc
    const dark = u >= .2 && u < pos[1] - .55;
    nav.dataset.ton = nav.hidden ? (dark ? 'sombre' : 'clair') : tonSous(nav);
    // mobile : dès l'arrivée, tout l'écran est noir d'un coup, barre d'état et bas de l'écran compris
    // (jusqu'à ce que la vue suivante la recouvre) ; idem pour la couleur de la barre d'état du navigateur
    const tsStart = (ti >= 0 ? pos[ti] : pos[1]) - 1;                // début du zoom dans le point vert
    const barNoire = !desk.matches && u < tsStart + .43;   // jusqu'à ce que le vert atteigne le haut
    // Safari (iOS 26) peint le haut (sous l'heure) et le bas (sous sa barre) avec la couleur de fond de la page :
    // on lui donne la couleur de la vue affichée (noir dès l'arrivée sur la page, puis le vert), pour que ces bandes se fondent
    let fondVue = u > last + .5 ? '' : u < tsStart + .43 ? '#000' : '';
    if (fondVue === '' && u >= .2 && u <= last + .5) {
      const v = vueCourante && vueCourante !== head ? vueCourante : shirt, c = v ? getComputedStyle(v).backgroundColor : '';
      fondVue = !c || c === 'transparent' || /,\s*0\)$/.test(c) ? '#00e476' : c;                // vue transparente (cartes) : posée sur le vert
    }
    if (fondVue !== lastFond) {
      lastFond = fondVue;
      // barre du menu (mobile) : couleur de la vue, icônes contrastées
      if (fondVue) {
        root.style.setProperty('--crBande', fondVue);
        const m = getComputedStyle(document.body).color, probe = document.createElement('i');
        probe.style.color = fondVue; document.body.append(probe);
        const [r, g, b] = (getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0]).map(Number); probe.remove();
        root.dataset.crBande = (.2126 * r + .7152 * g + .0722 * b) > 140 ? 'clair' : 'sombre';
      } else { root.style.removeProperty('--crBande'); delete root.dataset.crBande; }
      root.style.backgroundColor = fondVue; document.body.style.backgroundColor = fondVue;
      teinteBarres(fondVue);
    }
    if (root.classList.contains('cr-barre-noire') !== barNoire) {
      root.classList.toggle('cr-barre-noire', barNoire);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', barNoire ? '#000000' : '#ffffff');
    }
  }
  // Mobile : on navigue avec les boutons plutôt qu'au doigt dans la mise en scène (au-delà, défilement normal)
  let touchY0 = 0;
  addEventListener('touchstart', e => { touchY0 = e.touches?.[0]?.clientY || 0; }, { passive: true });
  addEventListener('touchmove', e => {
    if (repos || desk.matches || !layers.length || e.target.closest?.('.cr-nav, .site-footer, nav, .menu, .search-panel, [role=dialog]')) return;
    const y = sy() - start, last = (stops - 1) * step, down = (e.touches?.[0]?.clientY || 0) > touchY0;
    // sur le carré de marque (tout en haut), tirer vers le bas reste possible : actualisation de la page
    if (y < 2 && down) return;
    if (e.target.closest?.('#procede') && defileur(e.target, 0)) return;   // « Le procédé » : son contenu défile au doigt
    if (virt()) {
      if (Y() > .5) return;                                      // pied de page : défilement normal
      if (y >= last - 2 && !down) return;                        // dernière vue : on descend vers le pied de page
      e.preventDefault();
      return;
    }
    if (y > -2 && y < last - 2) e.preventDefault();
  }, { passive: false });

  const later = () => { clearTimeout(timer); timer = setTimeout(settle, 170); };
  addEventListener('scroll', () => {
    if (repos) return;
    if (virt()) { if (Y() > .5) pied(true); else if (!touching) pied(false); }
    if (!frame) frame = requestAnimationFrame(paint);
    if (performance.now() >= until) later();
  }, { passive: true });
  addEventListener('touchstart', e => {
    touching = true; clearTimeout(timer);
    if (Y() <= .5 && e.target.closest?.('#procede') && defileur(e.target, 0)) return;   // son contenu défile : rien ne bouge sous le doigt
    // dernière vue : elle se fixe avant que le doigt ne fasse défiler la page, pour que le pied de page passe par-dessus
    if (virt() && layers.length && sy() - start >= (stops - 1) * step - 2) pied(true);
  }, { passive: true });
  addEventListener('touchend', () => { touching = false; later(); if (virt() && Y() <= .5) setTimeout(() => { if (!touching && Y() <= .5) pied(false); }, 120); }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; later(); }, { passive: true });
  // iPhone : la barre de Safari qui se replie déclenche « resize » (hauteur seulement) ; les vues mobiles
  // ont une hauteur fixe (svh / lvh), donc on ne recalcule que si la largeur change
  let rs = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (!desk.matches && innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(rs); rs = setTimeout(setup, 150);
  });
  desk.addEventListener('change', setup);
  addEventListener('load', setup);
  // Actualisation : on revient directement sur l'étape où l'on était, sans rejouer les animations précédentes
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  addEventListener('pagehide', () => {
    try { if (layers.length) sessionStorage.setItem('cr-etape', String(Math.round((sy() - start) / step))); } catch (e) {}
  });
  // Recherche, et adresses comme /collabs/cr#procede : on se place directement sur la bonne vue (sans nom : le départ ;
  // « projet » : l'explication en pied de page)
  function allerVue(nom, arrivee) {
    if (!layers.length || (arrivee && !nom)) return false;
    const pp = nom === 'projet' && document.querySelector('.project-page .site-footer');
    const j = pp ? layers.length - 1 : nom ? layers.findIndex(el => el.id === nom) : 0;
    if (j < 0) return false;
    cancelAnimationFrame(anim); clearTimeout(timer); clearTimeout(autoNext); clearTimeout(queued);
    root.classList.remove('cr-glisse');
    if (panel2.classList.contains('is-open')) setPanel(false);
    until = performance.now() + 200;
    if (pp || !j) {                                              // le départ, ou le texte du projet juste en dessous
      depart = false; st(start);
      if (pp) pp.scrollIntoView({ behavior: 'instant', block: 'start' });
      return true;
    }
    st(start + pos[j] * step);
    return true;
  }
  addEventListener('recherche:aller', e => { if (allerVue(e.detail)) e.preventDefault(); });
  addEventListener('hashchange', () => { if (allerVue(decodeURIComponent(location.hash.slice(1)), true)) history.replaceState(null, '', location.pathname + location.search); });
  const restore = () => {
    let k = null;
    try { k = sessionStorage.getItem('cr-etape'); sessionStorage.removeItem('cr-etape'); } catch (e) {}
    if (k === null || !layers.length) { if (!bouge) allerVue(window.crVue, true); return; }
    let n = Math.max(0, Math.min(stops - 1, +k || 0));
    if (n === 1 && pos[1] === 2) n = 0;                         // milieu du zoom d'ouverture : on repart du début
    if (n > 0) { until = performance.now() + 200; st(start + n * step); }
  };
  addEventListener('load', () => requestAnimationFrame(restore), { once: true });
  // vue demandée par l'adresse : tout de suite, sans attendre les images (puis recalée une fois la page chargée)
  document.addEventListener('DOMContentLoaded', () => {
    try { if (sessionStorage.getItem('cr-etape')) return; } catch (e) {}
    allerVue(window.crVue, true);
  }, { once: true });
  setup();
  // ouverture : écran noir le temps que la visite se mette en place, le logo restant à sa place dans le carré touché ;
  // puis le logo de la visite lui-même part de là et rejoint le centre en grandissant (sans carré touché : il grandit au centre)
  // (un seul logo du début à la fin : rien ne peut sauter) ; les icônes et le texte n'arrivent qu'une fois le zoom terminé
  if (root.classList.contains('cr-ouvre')) {
    const logo = head.querySelector('img');
    Promise.race([logo?.decode?.().catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]).then(async () => {
      root.classList.add('cr-zoome'); root.classList.remove('cr-ouvre');
      if (logo?.animate && !reduce.matches) {
        const o = { duration: 1000, easing: 'cubic-bezier(.5, 0, .1, 1)', fill: 'backwards' };
        const d = window.crDepart, r = logo.getBoundingClientRect();
        const zoom = logo.animate([{ transform: d ? `translate(${d[0] + d[2] / 2 - r.left - r.width / 2}px, ${d[1] + d[3] / 2 - r.top - r.height / 2}px) scale(${d[2] / r.width})` : 'scale(.4)' }, { transform: 'none' }], o);
        if (!d) logo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out', fill: 'backwards' });
        const finir = () => zoom.finish();                       // un toucher termine le zoom : la visite démarre aussitôt
        const gestes = ['pointerdown', 'wheel', 'keydown'];
        gestes.forEach(g => addEventListener(g, finir, { passive: true, capture: true }));
        await zoom.finished.catch(() => {});
        gestes.forEach(g => removeEventListener(g, finir, { capture: true }));
      }
      root.classList.remove('cr-zoome'); dispatchEvent(new Event('cr:ouvert'));
      if (reduce.matches) return;
      document.querySelectorAll('.side-nav, .menu-toggle, .back-link, .contact-icon, .search-toggle, .profil-icon, .cr-start, .cid-barre').forEach(el => {
        el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], { duration: 500, easing: 'ease-out' });
      });
    });
  }
})();

/* cr. — carré de marque, au défilement :
   1) le carré s'étend progressivement jusqu'à couvrir toute la partie visible ;
   2) puis, dans la foulée, le logo passe en fondu continu d'une déclinaison à l'autre
      (blanc, gris, vert, blanc au point vert), sans palier, et grandit en même temps.
   Un seul geste lance les couleurs puis, sans pause, le zoom dans le point vert. */
(() => {
  const head = document.querySelector('.cr-head');
  const tile = head?.querySelector('.project-tile--cr');
  const logo = tile?.querySelector('img');
  if (!head || !tile || !logo) return;
  const grow = document.createElement('div');
  grow.className = 'cr-grow';
  grow.setAttribute('aria-hidden', 'true');
  grow.style.cssText = 'position:absolute;z-index:1;display:none;pointer-events:none;overflow:hidden';
  const sources = [logo.currentSrc || logo.src, '/img/cr-declinaison-2.svg?v=1', '/img/cr-declinaison-3.svg?v=1', '/img/cr-declinaison-4.svg?v=1'];
  const imgs = sources.map((src, i) => {
    const img = document.createElement('img'); img.alt = ''; img.src = src; img.decoding = 'async';
    img.style.cssText = 'position:absolute;left:50%;top:calc(50% - var(--crBleed, 0px) / 2);height:auto;transform:translate(calc(-50% + var(--sortie, 0px)),-50%);opacity:' + (i ? 0 : 1);
    grow.append(img);
    return img;
  });
  head.append(grow);
  let base = null;
  head.addEventListener('cr:defile', e => {
    // une seule étape, jouée d'un trait au départ de la visite : le carré s'étend et, en même temps, le logo grandit ;
    // les déclinaisons se succèdent toutes les 2 s (T va de 0 à 2 ; l'étape dure 2 s par déclinaison)
    const T = Math.max(0, Math.min(2, e.detail * 2 / (+head.dataset.holds || 2)));
    if (T <= 0) { grow.style.display = 'none'; tile.style.visibility = ''; base = null; return; }
    if (!base) {
      const h = head.getBoundingClientRect(), r = tile.getBoundingClientRect(), cs = getComputedStyle(tile), l = logo.getBoundingClientRect();
      base = { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height, W: h.width, H: h.height,
               lw: l.width, ox: l.left + l.width / 2 - h.left, oy: l.top + l.height / 2 - h.top };
      // taille d'arrivée : la hauteur qu'avait le bloc des quatre déclinaisons (≈ 85 % de la vue),
      // sans dépasser 90 % de la largeur
      const gh = base.H * 0.85;
      const ratio = (logo.naturalWidth / logo.naturalHeight) || 1.81;
      base.tw = Math.max(base.lw, Math.min(gh * ratio || base.lw * 2.4, base.W * 0.9));
      grow.style.background = cs.backgroundColor;
      imgs[0].style.filter = getComputedStyle(logo).filter;
      if (getComputedStyle(head).position === 'static') head.style.position = 'relative';
    }
    // 1) agrandissement du carré
    const t = Math.min(1, T / .4), e2 = t * t * (3 - 2 * t), lerp = (a, b) => a + (b - a) * e2;
    grow.style.display = 'block';
    grow.style.left = lerp(base.x, 0) + 'px';
    grow.style.top = lerp(base.y, 0) + 'px';
    grow.style.width = lerp(base.w, base.W) + 'px';
    grow.style.height = lerp(base.h, base.H) + 'px';
    // 2) déclinaisons : fondu continu de l'une à l'autre, sans palier, et logo qui grandit en même temps
    const n = imgs.length - 1, q = Math.max(0, Math.min(1, T / 2)), v = q * n;
    const i = Math.min(n - 1, Math.floor(v - 1e-9)), f = v - i;
    // chaque déclinaison reste affichée, puis passe à la suivante en fondu sur le dernier quart de son intervalle
    const mm = Math.max(0, Math.min(1, (f - .75) / .25)), m = q >= 1 ? 1 : mm * mm * (3 - 2 * mm);
    const size = base.lw;
    // zoom vers le point vert, commun à toutes les couleurs ; revealShirt le poursuit jusqu'au plein écran vert (mêmes mesures)
    const unit = size / 234, dx = 92.8955 * unit, dy = 36.353 * unit, z = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : crZoom(T / 2);
    const echelle = Math.pow((2 * Math.max(base.ox, base.W - base.ox, base.oy, base.H - base.oy) + 4) / (48.209 * unit), z), sh = 1 - z - echelle;
    imgs.forEach((img, k) => {
      img.style.width = size + 'px';
      img.style.transform = `translate(calc(-50% + var(--sortie, 0px)), -50%) translate(${dx * sh}px, ${dy * sh}px) scale(${echelle})`;
      img.style.opacity = T <= 0 ? (k ? 0 : 1) : k === i ? (m >= 0.999 ? 0 : 1) : k === i + 1 ? m : 0;   // la suivante se pose par-dessus (pas de creux), puis la précédente est masquée
    });
    tile.style.visibility = 'hidden';
  });
  addEventListener('resize', () => { base = null; });
  // changement de thème : on reprend la couleur du carré au prochain défilement
  new MutationObserver(() => { base = null; window.dispatchEvent(new Event('scroll')); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();

/* cr. — texte de présentation : au défilement, les lettres basculent une à une, dans l'ordre de lecture,
   vers le gris de la charte graphique (noir à 50 % sur fond blanc, blanc à 50 % sur fond noir : #808080).
   Même principe que le t-shirt : suit le scroll, arrêt possible à mi-chemin. */
(() => {
  const part = document.getElementById('presentation');
  const text = part?.querySelector('.cr-texte');
  if (!part || !text) return;
  // le texte peut contenir des retours à la ligne voulus (<br>) : on les garde
  // une ligne marquée data-garde (ex. « Bref, une signature sobre. ») garde sa couleur et ne passe pas au gris
  const lines = text.innerHTML.split(/<br\s*\/?>/i).map(h => { const d = document.createElement('div'); d.innerHTML = h; return { txt: d.textContent.trim().replace(/\s+/g, ' '), keep: !!d.querySelector('[data-garde]') }; });
  const full = lines.map(l => l.txt).join(' ');
  // texte lisible tel quel par les lecteurs d'écran ; découpage visuel en mots (insécables) puis en lettres
  const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = full;
  const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
  const letters = [];
  lines.forEach((line, n) => { if (n) vis.append(document.createElement('br')); line.txt.split(' ').forEach((word, k) => {
    if (k) vis.append(' ');
    const w = document.createElement('span'); w.style.whiteSpace = 'nowrap'; w.style.display = 'inline-block'; if (line.keep) w.dataset.garde = '';
    for (const ch of word) { const l = document.createElement('span'); l.textContent = ch; w.append(l); if (!line.keep) letters.push(l); }
    vis.append(w);
  }); });
  text.replaceChildren(sr, vis);
  const GRIS = [128, 128, 128];
  const N = letters.length, W = 0.12;                             // chaque lettre bascule sur 12 % du parcours
  let base = null, last = -1;
  const paint = t => {
    if (!base) base = (getComputedStyle(text).color.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number);
    // les lettres s'effacent sur les 80 premiers % ; juste après, le bouton s'efface à son tour
    const btn = part.querySelector('.cr-dl');
    if (btn) {
      const b = Math.max(0, Math.min(1, (t - .78) / .22)), e = b * b * (3 - 2 * b);
      btn.style.opacity = e > 0 ? (1 - e).toFixed(3) : '';
      btn.style.visibility = e >= 1 ? 'hidden' : '';
    }
    const tl = Math.min(1, t / .8);
    letters.forEach((l, i) => {
      const p = Math.max(0, Math.min(1, (tl * (1 + W) - (i / N)) / W));
      // les lettres s'effacent (transparentes) au lieu de passer au gris
      l.style.opacity = p <= 0 ? '' : (1 - p).toFixed(3);
    });
  };
  // entrée de la carte : « Bref, une signature sobre. » et le bouton remontent à la place de la première ligne
  const info = part.querySelector('.project-info');
  let lift = null, lastR = -1;
  part.addEventListener('cr:remonte', e => {
    const r = Math.max(0, Math.min(1, e.detail));
    if (!info || r === lastR) return; lastR = r;
    if (lift === null || r === 0) {
      const prev = info.style.translate; info.style.translate = '';
      const first = vis.querySelector('span'), keep = vis.querySelector('[data-garde]');
      lift = first && keep ? keep.getBoundingClientRect().top - first.getBoundingClientRect().top : 0;
      info.style.translate = prev;
    }
    const k = r * r * (3 - 2 * r), shift = -lift * k;
    info.style.translate = k > 0 ? `0 ${shift.toFixed(2)}px` : '';
    info.dataset.lift = lift.toFixed(2); info.dataset.shift = shift.toFixed(2);
  });
  addEventListener('resize', () => { lift = null; lastR = -1; });
  part.addEventListener('cr:defile', e => {
    const t = Math.max(0, Math.min(1, e.detail));
    if (t === last) return; last = t; paint(t);
  });
  // changement de thème : la couleur de départ du texte change (noir ↔ blanc)
  new MutationObserver(() => { base = null; if (last > 0) paint(last); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
