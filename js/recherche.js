/* Recherche sur tout le site : la loupe de la barre du haut.
   1) le moteur : compare ce qui est tapé (même incomplet, mal accentué ou mal orthographié) à l'index du site ;
   2) le panneau : se déroule comme le menu, avec le champ puis les suggestions, la plus proche en premier.
   L'index (js/recherche-index.json) est tiré des pages elles-mêmes à chaque mise en ligne : voir tools/index-recherche.mjs.
   Tout se passe dans le navigateur : rien de ce qui est tapé n'est envoyé. */

/* ============================== 1) Le moteur ============================== */
const RechercheMoteur = (() => {
  /* minuscules, sans accents */
  const plat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  /* mots d'un texte ; un mot composé compte aussi en un seul morceau (t-shirt → t, shirt, tshirt) */
  const mots = s => {
    const out = [];
    for (const [m] of plat(s).matchAll(/[a-z0-9]+(?:[-./@][a-z0-9]+)*/g)) {
      const p = m.split(/[^a-z0-9]+/);
      out.push(...p);
      if (p.length > 1) out.push(p.join(''));
    }
    return out;
  };
  const colle = s => plat(s).replace(/[^a-z0-9]+/g, '');
  /* petits mots qui n'aident pas à trouver (« comment te contacter » → contacter) */
  const VIDES = new Set(('a au aux avec c ce ces cet cette comment d dans de des du elle en es est et eu il ils j je l la le les leur lui m ma mais me mes moi mon n ne nos notre nous on ou par pas pour qu que quel quelle quels quelles qui quoi s sa se ses son sont sur t ta te tes toi ton tu un une vos votre vous y fr '
    + 'ai as avoir faire fait peut peux puis dois cherche chercher trouver trouve voir veux voudrais aimerais savoir montre montrer the of and to my').split(' '));
  /* le son d'un mot, à la française : fotografe ~ photographe, kolab ~ collabs, noktalis ~ noctalis */
  const son = m => m.replace(/ph/g, 'f').replace(/eau|au/g, 'o').replace(/ai|ei/g, 'e').replace(/qu|q|ck/g, 'k').replace(/c(?=[eiy])/g, 's')
    .replace(/ch/g, '#').replace(/c/g, 'k').replace(/y/g, 'i').replace(/z/g, 's').replace(/h/g, '').replace(/(.)\1+/g, '$1');

  /* fautes de frappe : nombre d'erreurs entre ce qui est tapé et le début d'un mot (lettre en trop, oubliée, changée,
     ou deux lettres inversées). Renvoie 9 au-delà de la tolérance. */
  const ecart = (q, w, max) => {
    const n = q.length, L = Math.min(w.length, n + max);
    if (L < n - max) return 9;
    let a = null, b = Array.from({ length: L + 1 }, (_, j) => j);
    for (let i = 1; i <= n; i++) {
      const c = [i]; let mini = i;
      for (let j = 1; j <= L; j++) {
        let v = Math.min(b[j] + 1, c[j - 1] + 1, b[j - 1] + (q[i - 1] === w[j - 1] ? 0 : 1));
        if (a && j > 1 && q[i - 1] === w[j - 2] && q[i - 2] === w[j - 1]) v = Math.min(v, a[j - 2] + 1);
        c.push(v); if (v < mini) mini = v;
      }
      if (mini > max) return 9;
      a = b; b = c;
    }
    let m = 9;
    for (let j = Math.max(0, n - max); j <= L; j++) m = Math.min(m, b[j]);
    return m <= max ? m : 9;
  };
  const tolerance = q => q.length < 4 ? 0 : q.length < 8 ? 1 : 2;

  /* à quel point un mot de l'index répond à un mot tapé : 1 = le même, 0 = rien à voir */
  const accord = (q, w, souple) => {
    if (w === q) return 1;
    if (w.startsWith(q)) return .82 + .13 * q.length / w.length;                              // frappe en cours : noct… → noctalis
    if (w.length > 3 && q.length === w.length + 1 && /[sxe]$/.test(q) && q.startsWith(w)) return .8;   // pluriel, féminin : logos → logo
    if (q.length > 5 && w.includes(q)) return .45;
    if (!souple || q.length < 4 || w.length < 3) return 0;
    if (w.length > 3 && q.startsWith(w) && q.length - w.length < 5) return .72;               // photographies → photographie, blenders…
    const sq = son(q);
    if (sq.length > 2 && son(w).startsWith(sq)) return .62;
    if (q.length < 5 && Math.abs(w.length - q.length) > 1) return 0;                          // mot court : pas de faute sur un simple début de mot
    const max = tolerance(q), d = w[0] === q[0] || w[1] === q[0] || w[0] === q[1] || son(w)[0] === sq[0] ? ecart(q, w, max) : 9;
    return d === 1 ? .56 : d === 2 ? .4 : 0;
  };

  const POIDS = { t: 10, a: 10, m: 7, l: 5, g: 3, x: 2.6 };                                  // titre, autres noms, mots proches, lieu, mots du lieu, texte
  const prepare = index => index.map((e, i) => {
    const lieu = !e.p && index.find(p => p.p && p.t === e.l);
    return {
      ...e, i, dehors: /^https?:/.test(e.u),
      c: { t: mots(e.t).filter((w, k, l) => !VIDES.has(w) || l.length === 1), a: (e.a || []).flatMap(mots).filter(w => !VIDES.has(w) || w.length > 3), m: mots(e.m || ''), l: mots(e.l), g: lieu ? mots([lieu.m || '', ...(lieu.a || [])].join(' ')).filter(w => !VIDES.has(w)) : [], x: mots(e.x + ' ' + (e.y || '')) },
      noms: [e.t, ...(e.a || [])].map(n => ({ entier: colle(n), utile: mots(n).filter(m => !/^(l|la|le|les|un|une|d|de|des|du)$/.test(m)).join('') || colle(n) }))
    };
  });

  /* ce qui est tapé → [{ entrée, score }], du plus proche au plus lointain */
  const classer = (prets, saisie) => {
    const serre = colle(saisie);
    if (!serre) return [];
    let q = [...new Set(plat(saisie).split(/[^a-z0-9]+/).filter(Boolean))];
    const utiles = q.filter(m => !VIDES.has(m) && (m.length > 1 || q.length === 1));
    // « t shirt », « e mail » : une lettre seule se recolle au mot suivant
    const paires = q.flatMap((m, k) => m.length === 1 && q[k + 1] ? [m + q[k + 1]] : []);
    if (utiles.length) q = utiles.filter(m => !paires.some(p => p.slice(1) === m)).concat(paires);
    if (!q.length) q = [serre];
    // un mot qui existe tel quel (ou dont c'est le début) quelque part sur le site n'est pas une faute de frappe
    const juste = new Set(q.filter(m => prets.some(e => Object.keys(POIDS).some(k => e.c[k].some(w => w === m || (m.length > 2 && w.startsWith(m)))))));
    // plusieurs mots : la suite tapée, telle quelle (« je s », « je su » … « je suis un »), passe avant les mots pris séparément (s'il y en a de petits, qui sinon ne comptent pas)
    const mots = plat(saisie).split(/[^a-z0-9]+/).filter(Boolean);
    const suite = mots.length > 1 && utiles.length < mots.length ? new RegExp('(^|[^a-z0-9])' + mots.join('[^a-z0-9]+')) : null;
    const res = [];
    for (const e of prets) {
      const telle = suite && (suite.test(plat(e.t)) || suite.test(plat(e.x || '')));
      let somme = 0, vus = 0;
      for (const [rang, m] of q.entries()) {
        let best = 0;
        for (const k in POIDS) {
          if (k === 'x' && m.length < 3) {                                                     // une ou deux lettres : le mot exact dans les textes,
            if (m.length === 2 && best < POIDS.x && e.c.x.includes(m)) best = POIDS.x;
            continue;
          }
          const cache = m.length < 3 && (k === 'a' || k === 'm' || k === 'g') ? (m.length - 1) / 2 : 1;   // et peu (deux lettres) ou rien (une) pour le début d'un mot qui ne se voit pas
          for (let n = 0; n < e.c[k].length; n++) {
            const w = e.c[k][n], v = accord(m, w, k !== 'x' && !juste.has(m)) * POIDS[k] * (w === m ? 1 : cache) * (k === 't' && n > 1 ? .94 : 1);
            if (v > best) best = v;
          }
        }
        if (best) { somme += best * (q.length > 1 && !rang ? 1.15 : 1); vus++; }
      }
      // nom entier tapé d'une traite, avec ou sans espaces : elylight → Ely Light Studio, mentionsle → Mentions légales
      let nom = 0;
      for (const { entier, utile } of e.noms) {
        if (entier === serre || utile === q.join('')) nom = Math.max(nom, 9);
        else if (serre.length > 1 ? entier.startsWith(serre) || utile.startsWith(q.join('')) : utile === e.noms[0].utile && utile.startsWith(serre)) nom = Math.max(nom, 4);
      }
      if ((nom || telle) && !vus) { somme = nom ? 8 : 4; vus = q.length; }
      if (!vus) continue;
      const part = vus / q.length;
      let score = somme / q.length * part + nom * (part === 1 ? 1 : .3) + (e.p && q.length === 1 ? 1.4 : 0) * part;
      if (telle) score += 6;
      if (e.dehors && nom < 9) score *= .9;
      if (e.k && nom < 9) score *= e.k;                                                        // pages légales : après le reste
      if (part < 1) score *= .55;                                                              // une partie seulement des mots tapés
      res.push({ e, score });
    }
    return res.sort((a, b) => b.score - a.score || a.e.i - b.e.i);
  };

  /* la meilleure réponse, puis de quoi compléter : autres correspondances, puis ce qui l'entoure sur la même page */
  const chercher = (prets, saisie, max = 5) => {
    const r = classer(prets, saisie);
    if (!r.length) return [];
    const haut = r[0].score, pris = [], annee = e => /^\d{4}$/.test(e.t);                  // page Background : ses parties sont des années
    const ajoute = e => {
      if (e.p && pris.some(p => annee(p) && p.l === e.t)) return;                              // l'année trouvée suffit, sans la page en double
      if (pris.length < max && !pris.some(p => p.u === e.u || (p.t === e.t && p.l === e.l))) pris.push(e);
    };
    r.filter(x => x.score >= haut * .24).forEach(x => ajoute(x.e));
    const un = r[0].e, groupe = un.p ? un.t : un.l, page = un.u.split('#')[0];
    if (groupe) prets.filter(e => e !== un && !annee(e) && ((e.p && e.t === groupe) || e.l === groupe || e.u.split('#')[0] === page)).forEach(ajoute);
    return pris;
  };

  /* le passage qui répond à la recherche, avec les mots trouvés repérés : [[texte, trouvé ?], …]
     Pour une page, on le cherche aussi dans ses parties (« stage » → la phrase de « Le projet » qui en parle). */
  const extrait = (prets, e, saisie, long = 118, montre = false) => {   // montre : le mot trouvé doit être visible sur une seule ligne
    const tapes = plat(saisie).split(/[^a-z0-9]+/).filter(Boolean), q = tapes.filter(m => m.length > 1 && !VIDES.has(m));
    const reperes = (x, souple) => {
      // (seuls œ et æ changent la longueur d'un texte une fois sans accents : on compare alors tel quel)
      const p = plat(x), calque = p.length === x.length ? p : x.toLowerCase();
      // ce qui est tapé se trouve tel quel dans le texte (« je suis ») : on ne repère que ça, au caractère près
      if (!souple && tapes.length) {
        const re = new RegExp('(^|[^a-z0-9\\u00c0-\\u024f])(' + tapes.join('[^a-z0-9]+') + ')', 'g'), tels = [];
        for (const m of calque.matchAll(re)) tels.push([m.index + m[1].length, m.index + m[0].length]);
        if (tels.length) return tels;
      }
      const repond = mot => q.some(k => k.length < 3 ? k === plat(mot) : accord(k, plat(mot), souple) >= .56), out = [];   // (deux lettres : le mot exact)
      for (const m of calque.matchAll(/[a-z0-9\u00c0-\u024f]+(?:-[a-z0-9\u00c0-\u024f]+)*/g)) {
        if (repond(m[0].replace(/-/g, ''))) { out.push([m.index, m.index + m[0].length]); continue; }                    // « tshirt » → T-shirt, en entier
        for (const n of m[0].matchAll(/[^-]+/g)) if (repond(n[0])) out.push([m.index + n.index, m.index + n.index + n[0].length]);
      }
      // « mise en page » : deux mots trouvés, séparés seulement par un petit mot tapé lui aussi, ne font qu'un
      return out.reduce((l, r) => {
        const d = l[l.length - 1];
        if (d && plat(x.slice(d[1], r[0])).split(/[^a-z0-9]+/).filter(Boolean).every(m => tapes.includes(m)) && !/[.,;:!?]/.test(x.slice(d[1], r[0]))) d[1] = r[1]; else l.push([...r]);
        return l;
      }, []);
    };
    const parNom = !montre && q.length && q.every(k => [...e.c.t, ...e.c.a].some(w => accord(k, w, true) >= .56));
    const page = e.u.split('#')[0], textes = [e, ...(e.p ? prets.filter(p => p !== e && p.l === e.t && p.u.startsWith(page + '#')) : [])].map(p => p.x).filter(Boolean);
    let x = textes[0] || '', trouve = [];
    for (const souple of [false, true]) {
      if (trouve.length || !tapes.length) break;
      for (const t of textes) { const r = reperes(t, souple); if (r.length) { x = t; trouve = r; break; } }
    }
    if (parNom && textes[0]) { x = textes[0]; trouve = reperes(x, false); }
    if (!x) return [];
    let de = 0;
    if (!parNom && trouve.length && trouve[0][0] > long * .62) {
      // le mot est loin dans le texte : on part du début de la phrase où il arrive le plus tôt, sinon d'un peu avant lui
      const debut = k => { let d = 0; for (const m of x.slice(0, k).matchAll(/(\S*)[.!?…] /g)) if (m[1] !== 'cr') d = m.index + m[0].length; return d; };   // (« cr. » n'est pas une fin de phrase)
      const [k] = trouve.map(r => r[0]).sort((a, b) => (a - debut(a)) - (b - debut(b)) || a - b);
      de = k - debut(k) < long * .62 ? debut(k) : Math.max(0, x.lastIndexOf(' ', k - long * .34) + 1);
    }
    const a = x.length - de > long * 1.9 ? x.lastIndexOf(' ', de + long * 1.9) : x.length;
    const out = []; let k = de;
    for (const [s, f] of trouve) { if (s < de || f > a) continue; if (s > k) out.push([x.slice(k, s), false]); out.push([x.slice(s, f), true]); k = f; }
    out.push([x.slice(k, a), false]);
    if (de > 0 && !/[.!?] $/.test(x.slice(0, de))) out.unshift(['… ', false]);
    if (a < x.length) out.push(['…', false]);
    return out.filter(o => o[0]);
  };
  return { prepare, classer, chercher, extrait, plat };
})();

/* ============================== 2) Le panneau ============================== */
if (typeof document !== 'undefined') (() => {
  const corps = document.body, loupe = document.querySelector('.search-toggle'), croix = document.querySelector('.menu-toggle');
  if (!loupe || !croix) return;
  const mobile = matchMedia('(max-width:820px)'), calme = matchMedia('(prefers-reduced-motion:reduce)');
  const cree = (balise, classe, texte) => { const n = document.createElement(balise); if (classe) n.className = classe; if (texte) n.textContent = texte; return n; };

  const panneau = cree('div', 'search-panel');
  panneau.id = 'search-panel';
  panneau.innerHTML = '<div class="search-fond"></div><div class="search-in"><form class="search-form" role="search" action="/">'
    + '<input class="search-champ" type="text" name="recherche" placeholder="Rechercher sur corentinribezzo.fr" aria-label="Rechercher sur le site" role="combobox" aria-autocomplete="list"'
    + ' aria-expanded="false" aria-controls="search-list" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" maxlength="80">'
    + '<button class="search-vider" type="button" aria-label="Effacer"><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9"/><path d="M6.2 6.2l5.6 5.6M11.8 6.2l-5.6 5.6"/></svg></button>'
    + '</form><p class="search-rien" hidden></p><div class="search-list" id="search-list" role="listbox" aria-label="Suggestions" hidden>'
    + '<div class="search-groupe" role="group" aria-label="Meilleur résultat"><p class="search-grand" aria-hidden="true">Meilleur résultat.</p></div>'
    + '<div class="search-groupe" role="group" aria-label="Autres résultats"><p class="search-grand" aria-hidden="true">Autres résultats.</p></div></div>'
    + '<p class="sr-only" role="status"></p></div>';
  panneau.inert = true;
  /* mobile : derrière le menu, la page devient floue ; derrière la recherche, elle est couverte par la couleur du panneau. Ce voile est posé sur la page (et non collé à l'écran), il
     déborde donc comme elle sous la barre du navigateur, tout en bas, au lieu de s'arrêter au-dessus en laissant un bandeau noir. */
  const flou = corps.appendChild(cree('div', 'page-floue'));
  let flouPose = false;
  new MutationObserver(() => {
    const o = corps.classList.contains('menu-open') || corps.classList.contains('search-open');
    if (o && !flouPose) {
      flou.style.height = '0';
      const y = scrollY, haut = Math.max(0, y - 500);
      flou.style.top = haut + 'px';
      flou.style.height = Math.min(document.documentElement.scrollHeight - haut, y - haut + screen.height + 500) + 'px';
    }
    flouPose = o;
  }).observe(corps, { attributes: true, attributeFilter: ['class'] });
  const etroit = matchMedia('(max-width:384px)');
  const libelle = () => { champ.placeholder = etroit.matches ? 'Rechercher…' : 'Rechercher sur corentinribezzo.fr'; };   // petits téléphones : la place de la phrase entière manque
  loupe.after(panneau);                                        // juste après la loupe : l'ordre de tabulation reste logique
  const dedans = panneau.lastChild, formulaire = panneau.querySelector('form'), champ = panneau.querySelector('input'),
    rien = panneau.querySelector('.search-rien'), liste = panneau.querySelector('.search-list'), annonce = panneau.querySelector('[role=status]');
  libelle(); etroit.addEventListener('change', libelle);

  /* L'index n'est chargé que quand on s'approche de la loupe (rien à télécharger pour qui ne cherche pas) */
  let prets = null, attente = null, ouvert = false, actif = 0, annonceT = 0;
  const charger = () => attente = attente || fetch('/js/recherche-index.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => { prets = RechercheMoteur.prepare(j); if (ouvert) suggerer(); })
    .catch(() => { attente = null; });
  ['pointerenter', 'pointerdown', 'focus'].forEach(t => loupe.addEventListener(t, charger));

  /* Ouverte, la recherche n'est d'abord que la barre du haut : la page reste visible. Elle prend toute la page (--h), jusque derrière le
     clavier et la barre du navigateur sur mobile, dès qu'il y a des suggestions ; sur ordinateur, elle revient à la barre une fois un résultat
     choisi (« replie »). --cache : ce que le clavier cache, ajouté au défilement. */
  let replie = false;
  /* mobile : la page est entièrement couverte par la couleur du panneau, une fois celui-ci descendu (sous la barre du navigateur aussi) */
  let couverte = false, fondT = 0;
  const couvrir = o => {
    if (o === couverte) return;
    couverte = o; corps.classList.toggle('recherche-pleine', o);
    clearTimeout(fondT); document.documentElement.style.backgroundColor = corps.style.backgroundColor = '';
    if (!o || !mobile.matches) return;
    const fond = getComputedStyle(panneau).getPropertyValue('--fond').trim();
    flou.style.setProperty('--couleur', fond);
    fondT = setTimeout(() => { document.documentElement.style.backgroundColor = corps.style.backgroundColor = fond; }, 500);
  };
  const mesurer = () => {
    const v = window.visualViewport, place = Math.max(200, Math.round(v ? v.height + v.offsetTop : innerHeight));
    const ecran = mobile.matches ? Math.max(screen.height, place) : Math.max(innerHeight, place);
    dedans.style.maxHeight = 'none'; dedans.style.setProperty('--cache', '0px');
    const h = dedans.offsetHeight, H = Math.min(h, ecran), cache = mobile.matches ? Math.max(0, H - place) : 0, longue = h > H || cache > 0;
    dedans.style.maxHeight = longue ? H + 'px' : '';
    dedans.style.setProperty('--cache', cache + 'px');
    panneau.classList.toggle('est-longue', longue); 
    const pleine = !replie && (!liste.hidden || !rien.hidden);
    panneau.classList.toggle('est-pleine', pleine);
    panneau.style.setProperty('--h', pleine ? ecran + 'px' : mobile.matches ? 'var(--barh)' : h + 'px');
    panneau.style.setProperty('--ecran', ecran + 'px');
    couvrir(ouvert && pleine);
  };

  /* ---------- les suggestions ---------- */
  const [premier, autres] = liste.children;                    // les deux blocs, chacun sous son grand titre
  const lignes = () => [...liste.querySelectorAll('.search-item')];
  const activer = k => {
    actif = k;
    lignes().forEach((n, i) => { n.classList.toggle('est-active', i === k); n.setAttribute('aria-selected', String(i === k)); });
  };
  /* le nom de la page où mène un résultat : le sien si c'est une page entière, sinon celle qui le contient */
  const estPage = e => !e.l || !/[#:]|\.pdf$/.test(e.u), ou = e => estPage(e) ? e.t : e.l;
  const ligne = e => {
    const a = cree('a', 'search-item est-neuve');
    a.dataset.cle = e.u + ' ' + e.t; a.href = e.u; a.tabIndex = -1; a.setAttribute('role', 'option');
    if (/^https?:|\.pdf$/.test(e.u)) { a.target = '_blank'; a.rel = 'noopener'; }
    a.append(cree('span', 'search-titre', e.t), ' ', cree('span', 'search-extrait'), ' ', cree('span', 'search-lieu', ou(e)));   // (le titre : pour les lecteurs d'écran)
    a.addEventListener('animationend', () => a.classList.remove('est-neuve'));
    return a;
  };
  /* Une ligne : à gauche la phrase où se trouve ce qui est tapé (mots repérés), à droite la page. Rien d'autre.
     Si seul l'intitulé contient ces mots (« Carte de visite »), c'est lui qu'on montre, suivi de sa phrase pour la meilleure réponse. */
  const contenu = (e, saisie, meilleure) => {
    if (e.reponse) return e.reponse;
    const p = RechercheMoteur.extrait(prets, e, saisie, meilleure ? 118 : mobile.matches ? 38 : 50, !meilleure);
    if (p.some(m => m[1]) || (estPage(e) && p.length)) return p;
    if (/^\d{4}$/.test(e.t)) return [[e.x.split('. ')[0].replace(/\.?$/, '.'), false]];       // une année : sa phrase plutôt que « 2022 »
    const t = RechercheMoteur.extrait([], { t: '', l: e.l || e.t, u: '', x: e.t, c: e.c }, saisie, 118, true);
    const titre = t.length ? t : [[e.t, false]];
    return meilleure && p.length ? [...titre, [/[.!?]$/.test(e.t) ? ' ' : '. ', false], ...p] : titre;
  };
  /* ce qui est tapé est surligné en vert, d'un trait qui avance ; à la lettre suivante il continue d'où il en était, sans tout rejouer */
  const surligner = (p, morceaux) => {
    const signature = JSON.stringify(morceaux);
    if (p.dataset.vu === signature) return;
    p.dataset.vu = signature;
    const avant = [...p.querySelectorAll('mark')].map(m => m.textContent);
    let n = 0;
    p.replaceChildren(...morceaux.map(([texte, trouve]) => {
      if (!trouve) return texte;
      const m = cree('mark', '', texte), deja = avant[n++] || '';
      if (deja) m.classList.add('suite');
      if (deja && texte.startsWith(deja)) m.style.setProperty('--de', Math.round(deja.length / texte.length * 100) + '%');
      else if (deja.startsWith(texte)) m.style.setProperty('--de', '100%');
      return m;
    }));
  };
  const montrer = (r, saisie) => {
    // les lignes déjà affichées restent en place : seules les nouvelles apparaissent, une à une
    // les résultats d'une même page se suivent, et le nom de la page n'est écrit qu'une fois
    const lieux = [...new Set(r.slice(1).map(ou))];
    r = r.slice(0, 1).concat(lieux.flatMap(l => r.slice(1).filter(e => ou(e) === l)));
    const cle = e => e.u + ' ' + e.t, voulues = new Set(r.map(cle));
    lignes().forEach(n => { if (!voulues.has(n.dataset.cle)) n.remove(); });
    const deja = new Map(lignes().map(n => [n.dataset.cle, n]));
    let neuves = 0;
    r.forEach((e, k) => {
      let a = deja.get(cle(e));
      if (!a) { a = ligne(e); a.style.setProperty('--n', neuves++); }
      const bloc = k ? autres : premier, place = k || 1;         // (en 0 : le titre du bloc)
      if (bloc.children[place] !== a) bloc.insertBefore(a, bloc.children[place] || null);
      a.id = 'search-item-' + k;
      a.classList.toggle('meme-lieu', k > 1 && ou(r[k - 1]) === ou(e));
      surligner(a.querySelector('.search-extrait'), contenu(e, saisie, !k));
    });
    liste.hidden = !r.length; autres.hidden = r.length < 2;
    premier.firstChild.hidden = !rien.hidden;                    // « aucun résultat » : pas de « meilleur résultat »
    champ.setAttribute('aria-expanded', String(!!r.length)); champ.removeAttribute('aria-activedescendant');
    if (r.length) activer(0);
  };
  const suggerer = () => {
    const saisie = champ.value.trim(); retenir();
    dedans.scrollTop = 0;
    if (!saisie || replie || !prets) { rien.hidden = true; montrer([], ''); mesurer(); dire(''); return; }
    let r = RechercheMoteur.chercher(prets, saisie);
    rien.hidden = !!r.length || saisie.length < 2;
    if (!rien.hidden) {                                            // rien trouvé : on propose de poser la question
      rien.textContent = `Aucun résultat pour « ${saisie} ».`;
      r = prets.filter(e => e.u === '/contact').map(e => ({ ...e, reponse: [['Posez-moi directement la question.', false]] }));
    }
    montrer(r, saisie); mesurer();
    dire(!r.length ? '' : rien.hidden ? `${r.length} suggestion${r.length > 1 ? 's' : ''}. La plus proche : ${r[0].t}${r[0].l ? ', ' + r[0].l : ''}.` : rien.textContent);
  };
  const dire = t => { clearTimeout(annonceT); annonceT = setTimeout(() => { annonce.textContent = t; }, 600); };   // lecteurs d'écran, une fois la frappe posée

  /* ---------- ouvrir, fermer ---------- */
  /* Ordinateur : la barre reste ouverte tant qu'on ne la ferme pas (croix ou Échap), même en défilant ou en changeant de page.
     « replie » : un résultat vient d'être choisi, seul le champ reste ; y revenir remontre les suggestions. */
  const CLE = 'recherche-ouverte';
  const retenir = () => { try { if (ouvert && !mobile.matches) sessionStorage.setItem(CLE, JSON.stringify([champ.value, replie])); else sessionStorage.removeItem(CLE); } catch (e) {} };
  const retrouver = () => {
    let m = null; try { m = JSON.parse(sessionStorage.getItem(CLE)); } catch (e) {}
    if (!m || mobile.matches) { if (ouvert) fermer(); return; }
    champ.value = m[0]; replie = m[1]; mesurer();
    corps.classList.add('deja-ouverte'); etat(true); charger(); suggerer();   // d'une page à l'autre, la barre est déjà là : elle ne redescend pas
    void corps.offsetHeight; corps.classList.remove('deja-ouverte');
  };
  const etat = o => {
    ouvert = o; panneau.inert = !o;
    corps.classList.add('icones-nettes'); corps.classList.toggle('search-open', o);
    void corps.offsetHeight; corps.classList.remove('icones-nettes');   // loupe ⇄ croix d'un coup, sans transition
    loupe.setAttribute('aria-expanded', String(o));
    croix.setAttribute('aria-label', o ? 'Fermer la recherche' : 'Ouvrir le menu');
  };
  const ouvrir = () => {
    if (ouvert) return;
    if (corps.classList.contains('menu-open')) setMenu(false);
    champ.value = ''; replie = false; rien.hidden = true; montrer([], ''); mesurer();
    void panneau.offsetHeight;                                  // (départ de l'animation)
    etat(true); retenir();
    // on peut écrire tout de suite ; sur mobile, le clavier s'ouvre du même appui (à faire ici même : l'iPhone le refuse s'il y a une attente)
    champ.focus({ preventScroll: true });
    charger();
  };
  const fermer = () => {
    if (!ouvert) return;
    champ.blur(); etat(false); retenir(); dire('');
    fermer.a = performance.now();                               // (la visite de cr. ignore le toucher qui a fermé la recherche)
    champ.value = ''; replie = false; rien.hidden = true; montrer([], ''); mesurer();   // tout disparaît d'un coup
  };
  window.Recherche = { ouvrir, fermer, get fermeeA() { return fermer.a || -1e9; } };

  loupe.addEventListener('click', () => ouvert ? fermer() : ouvrir());
  addEventListener('pageshow', e => { if (e.persisted) retrouver(); });
  /* mobile : toucher ailleurs que le champ ou la liste de résultats ferme la recherche, comme la croix ; la page dessous ne reçoit rien */
  const ailleursDedans = t => ouvert && (mobile.matches ? !t.closest('.search-form, .search-list') : !dedans.contains(t));
  const ailleurs = t => ouvert && mobile.matches && !panneau.contains(t) && !croix.contains(t) && !loupe.contains(t);
  ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(n => flou.addEventListener(n, e => {
    if (!ouvert) { if (n === 'touchmove' && corps.classList.contains('menu-open') && e.cancelable) e.preventDefault(); return; }   // menu ouvert : pareil
    e.stopPropagation();
    if (n === 'touchmove' || n === 'wheel') { if (e.cancelable) e.preventDefault(); }   // la page dessous ne bouge pas, la recherche reste ouverte
    if (n === 'click') fermer();
  }, { passive: false }));
  document.addEventListener('focusin', e => { if (ailleurs(e.target)) e.target.blur(); });
  panneau.addEventListener('click', e => { if (e.target.isConnected && ailleursDedans(e.target)) fermer(); });   // (un résultat choisi vient de quitter la liste)
  /* ordinateur : elle reste ouverte quand on défile ; un clic dans la page (hors menu et flèche retour) la ferme, comme la croix */
  document.addEventListener('click', e => {
    if (ouvert && !mobile.matches && !panneau.contains(e.target) && !e.target.closest('.side-nav, .back-link, .menu-toggle, .search-toggle')) fermer();
  }, true);
  /* une page choisie dans le menu, ou la flèche retour : la recherche se replie dans la barre, pour laisser voir la page */
  document.addEventListener('click', e => {
    if (ouvert && !mobile.matches && !replie && e.target.closest('.side-nav a, .back-link')) { replie = true; suggerer(); }
  }, true);
  /* glisser dans le panneau : c'est lui qui défile s'il est trop long, jamais la page derrière */
  panneau.addEventListener('touchmove', e => { if (!panneau.classList.contains('est-longue')) e.preventDefault(); }, { passive: false });

  /* ---------- la frappe ---------- */
  /* mobile : le rond à droite efface ce qui est écrit, clavier toujours ouvert ; champ déjà vide, il ferme la recherche */
  const effacer = panneau.querySelector('.search-vider');
  ['pointerdown', 'mousedown'].forEach(n => effacer.addEventListener(n, e => e.preventDefault()));   // le curseur reste dans le champ
  effacer.addEventListener('click', () => {
    if (!champ.value) { fermer(); return; }
    champ.value = ''; replie = false; suggerer(); champ.focus({ preventScroll: true });
  });
  champ.addEventListener('input', () => { replie = false; suggerer(); });
  champ.addEventListener('pointerdown', () => { if (replie) { replie = false; suggerer(); } });
  champ.addEventListener('keydown', e => {
    const l = lignes(), n = l.length;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); loupe.focus({ preventScroll: true }); return; }
    if (!n || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    activer((actif + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    champ.setAttribute('aria-activedescendant', l[actif].id);
    l[actif].scrollIntoView({ block: 'nearest' });
  });
  /* « Entrée » ne lance pas de recherche : les résultats sont déjà là. Mobile : elle ferme la recherche, comme la croix.
     Clavier d'ordinateur : elle ouvre la ligne choisie avec les flèches, s'il y en a une. */
  formulaire.addEventListener('submit', e => {
    e.preventDefault();
    if (mobile.matches) fermer(); else if (champ.hasAttribute('aria-activedescendant')) lignes()[actif]?.click();
  });
  /* iPhone : le ✓ au-dessus du clavier n'envoie rien, il retire le curseur du champ et range le clavier. L'un ou l'autre, sans que la page
     ait été touchée (ni résultat, ni défilement) : c'est lui, la recherche se ferme aussi.
     (pas de document.hasFocus() ici : l'iPhone répond « non » après ce ✓, comme si on avait changé d'app) */
  let toucher = -1e9, clavier = false;
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(n => addEventListener(n, () => { toucher = performance.now(); }, { capture: true, passive: true }));
  const pasTouchee = ms => performance.now() - toucher > ms;
  champ.addEventListener('blur', () => {
    if (!mobile.matches || !pasTouchee(400)) return;
    setTimeout(() => { if (ouvert && document.activeElement !== champ && document.visibilityState === 'visible') fermer(); }, 60);
  });
  const vue = window.visualViewport;
  if (vue && /iP(hone|ad|od)/.test(navigator.userAgent)) vue.addEventListener('resize', () => {
    const la = innerHeight - vue.height * vue.scale > 150 || document.documentElement.clientHeight - vue.height * vue.scale > 150, avant = clavier;
    clavier = la;
    if (avant && !la && ouvert && mobile.matches && pasTouchee(1000)) setTimeout(() => { if (ouvert && !clavier && document.visibilityState === 'visible') fermer(); }, 60);
  });
  liste.addEventListener('pointermove', e => {                  // souris : la ligne survolée devient la ligne choisie
    const a = e.pointerType === 'mouse' && e.target.closest('.search-item');
    if (a && !a.classList.contains('est-active')) activer(lignes().indexOf(a));
  });

  /* ---------- à l'arrivée : ce qui était en vert dans le résultat l'est aussi dans la page ----------
     On retient les mots surlignés du résultat choisi, avec la suite de la phrase ; dans la page, ils sont surlignés du même trait qui avance,
     dès qu'ils sont à l'écran, et jusqu'à ce qu'on touche l'écran. Un logo (« Unity ») : c'est son carré qui passe au vert. */
  const CLE_T = 'recherche-trouve', plat1 = t => t.replace(/[\s\u00a0]+/g, ' ');
  const retenirTrouve = a => {
    const ex = a.querySelector('.search-extrait'), mots = [];
    ex.querySelectorAll('mark').forEach(m => {
      let suite = ''; for (let n = m.nextSibling; n && suite.length < 14; n = n.nextSibling) suite += n.textContent;
      mots.push([plat1(m.textContent), plat1(suite).replace(/\s*…$/, '').slice(0, 14)]);
    });
    try { sessionStorage.setItem(CLE_T, JSON.stringify({ page: chemin(a.pathname), ancre: decodeURIComponent(a.hash.slice(1)), mots, quand: Date.now() })); } catch (e) {}
  };
  const montrerTrouve = () => {
    let v = null; try { v = JSON.parse(sessionStorage.getItem(CLE_T)); sessionStorage.removeItem(CLE_T); } catch (e) {}
    if (!v || !v.mots.length || v.page !== chemin(location.pathname) || Date.now() - v.quand > 20000) return;
    const main = document.querySelector('main') || corps;
    const lieu = v.ancre && (document.getElementById(v.ancre) || document.getElementById('annee-' + v.ancre));
    const visible = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    /* où est ce mot ? d'abord suivi de la même suite, sinon le premier qui se présente ; dans la partie visée, sinon dans la page */
    const chercherDans = (racine, mot, suite) => {
      const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => {
        if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
        if (n.matches('script,style,noscript,template,svg,button,input,textarea,select,[contenteditable],[hidden],.sr-only,.trouve')) return NodeFilter.FILTER_REJECT;
        return n.tagName === 'IMG' ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      } });
      let simple = null;
      for (let n; (n = w.nextNode());) {
        if (n.nodeType === 1) { if (!simple && plat1(n.alt || '').startsWith(mot) && n.closest('.project-tile') && visible(n)) simple = { tuile: n.closest('.project-tile') }; continue; }
        if (!n.data.trim()) continue;
        let t = '', ou = [];                                     // le texte aux espaces réunis, et la place de chaque lettre
        for (let i = 0; i < n.data.length; i++) { const c = /[\s\u00a0]/.test(n.data[i]) ? ' ' : n.data[i]; if (c === ' ' && t.endsWith(' ')) continue; t += c; ou.push(i); }
        for (let k = t.indexOf(mot); k >= 0; k = t.indexOf(mot, k + 1)) {
          if (k && /[\p{L}\p{N}]/u.test(t[k - 1])) continue;
          const exact = suite.trim() && t.startsWith(suite, k + mot.length);
          if ((!simple || exact) && visible(n.parentElement)) { const r = { n, de: ou[k], a: ou[k + mot.length - 1] + 1 }; if (exact) return r; simple = r; }
        }
      }
      return simple;
    };
    const poses = [];
    for (const [mot, suite] of v.mots) {
      const r = (lieu && chercherDans(lieu, mot, suite)) || chercherDans(main, mot, suite);
      if (!r) continue;
      if (r.tuile) { r.tuile.classList.add('trouve'); poses.push(r.tuile); continue; }
      const m = cree('mark', 'trouve'), g = document.createRange();
      g.setStart(r.n, r.de); g.setEnd(r.n, r.a); g.surroundContents(m); poses.push(m);
    }
    if (!poses.length) return;
    const retirer = e => { e.classList.remove('va'); setTimeout(() => {
      if (e.tagName !== 'MARK') { e.classList.remove('trouve'); return; }
      const p = e.parentNode; if (p) { e.replaceWith(...e.childNodes); p.normalize(); }
    }, 600); };
    /* le vert reste tant qu'on n'a pas touché l'écran (ordinateur : clic, molette ou touche du clavier) */
    const auToucher = e => {
      const gestes = ['pointerdown', 'touchstart', 'wheel', 'keydown'], fin = () => { gestes.forEach(g => removeEventListener(g, fin, true)); retirer(e); };
      gestes.forEach(g => addEventListener(g, fin, { capture: true, passive: true }));
    };
    const io = new IntersectionObserver(l => l.forEach(x => {
      if (!x.isIntersecting) return;
      io.unobserve(x.target); setTimeout(() => x.target.classList.add('va'), 120); setTimeout(auToucher, 700, x.target);
    }), { threshold: .5 });
    poses.forEach(e => io.observe(e));
    // hors de l'écran : on y va (sauf dans la visite de cr., qui se place toute seule)
    const b = poses[0].getBoundingClientRect(), haut = 90;
    if (!document.documentElement.classList.contains('cr-pin') && (b.top < haut || b.bottom > innerHeight - 40))
      scrollTo({ top: scrollY + b.top - Math.max(haut, (innerHeight - b.height) / 2.6), behavior: calme.matches ? 'instant' : 'smooth' });
  };
  addEventListener('load', () => setTimeout(montrerTrouve, 500));

  /* ---------- aller au résultat ---------- */
  const chemin = p => p.replace(/(\/index)?(\.html)?\/?$/, '') || '/';
  liste.addEventListener('click', e => {
    const a = e.target.closest('.search-item');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;                       // (nouvel onglet demandé au clavier : on laisse faire)
    const ailleursQuIci = a.target !== '_blank' && a.protocol !== 'mailto:' && chemin(a.pathname) !== chemin(location.pathname);
    if (mobile.matches) { if (!ailleursQuIci) fermer(); } else if (a.target !== '_blank' && a.protocol !== 'mailto:') { replie = true; champ.blur(); suggerer(); }
    if (a.target === '_blank' || a.protocol === 'mailto:') return;                             // réseaux, sites des marques, PDF, e-mail : s'ouvrent à côté
    e.preventDefault();
    retenirTrouve(a);
    if (chemin(a.pathname) !== chemin(location.pathname)) {
      location.href = a.href;                                   // mobile : la recherche reste affichée jusqu'à l'arrivée de la page
      return;
    }
    // même page : les mots-clés (main.js) et la visite de cr. (cr-aimant.js) s'en chargent ; sinon on défile jusqu'à la partie
    const ancre = decodeURIComponent(a.hash.slice(1));
    setTimeout(montrerTrouve, 450);
    if (!dispatchEvent(new CustomEvent('recherche:aller', { detail: ancre, cancelable: true }))) return;
    history.replaceState(null, '', a.pathname + a.hash);
    const cible = ancre && document.getElementById(ancre), behavior = calme.matches ? 'instant' : 'smooth';
    if (!cible) { scrollTo({ top: 0, behavior }); return; }
    cible.scrollIntoView({ behavior, block: 'start' });
    cible.tabIndex = -1; cible.style.outline = 'none'; cible.focus({ preventScroll: true });   // la lecture (clavier, lecteur d'écran) reprend là
  });

  mesurer(); retrouver();
  addEventListener('resize', mesurer);
  addEventListener('load', mesurer);
  window.visualViewport?.addEventListener('resize', mesurer);
  document.fonts?.ready.then(mesurer);
})();
if (typeof module === 'object') module.exports = RechercheMoteur;   // (essais hors navigateur)
