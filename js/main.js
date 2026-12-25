/* exécute au plus une fois par image (évite les lectures de mise en page répétées pendant le défilement) */
const rafify = fn => { let r = 0; return () => { if (!r) r = requestAnimationFrame(() => { r = 0; fn(); }); }; };
/* Script commun : accueil (index.html) et pages projet */
const isMobile = () => matchMedia('(max-width:820px)').matches;
/* Menu en panneau (bouton deux barres) : sur mobile, et sur les pages projet à toutes les tailles */
const overlayNav = () => isMobile();
const isHome = document.body.dataset.page === 'home';

/* --- Phrase d'accroche selon le public (accueil) --- */
const pitch = document.getElementById('pitch');
if (document.querySelector('.audiences')) {
  document.querySelectorAll('.audiences button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return;
      document.querySelectorAll('.audiences button').forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn);
      });
      if (pitch && btn.dataset.pitch) pitch.textContent = btn.dataset.pitch;   // chaque phrase est écrite dans la page, sur son mot-clé (data-pitch)
      /* Page Collabs : n'afficher que les projets du filtre choisi */
      document.querySelectorAll('.project-tile[data-cat]').forEach(t => { t.hidden = btn.dataset.aud !== 'tout' && t.dataset.cat !== btn.dataset.aud; });
      if (pitch) { pitch.classList.remove('pitch-in'); void pitch.offsetWidth; pitch.classList.add('pitch-in'); }
    });
  });
}

/* --- Menu latéral --- */
const sideNav = document.querySelector('.side-nav');
const links = [...document.querySelectorAll('.side-nav a')];
const navGroup = document.querySelector('.nav-group');

/* Centre le menu sur sa hauteur fermée, pour que l'ouverture du sous-menu ne fasse pas remonter les autres liens */
function anchorNav(){
  if (overlayNav()) { sideNav.style.transform = ''; return; }
  sideNav.style.transform = 'none';
  sideNav.style.transform = `translateY(-${sideNav.offsetHeight / 2}px)`;
}
anchorNav(); addEventListener('resize', anchorNav); document.fonts && document.fonts.ready.then(anchorNav);

/* Mobile : bouton deux barres */
const toggleBtn = document.querySelector('.menu-toggle');
function setMenu(open){
  document.body.classList.toggle('menu-open', open);
  toggleBtn.setAttribute('aria-expanded', open);
  toggleBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  if (!open && navGroup) navGroup.classList.remove('open');
}
toggleBtn.addEventListener('click', () => {
  if (document.body.classList.contains('search-open')) { window.Recherche.fermer(); return; }   // recherche ouverte : la croix la referme
  setMenu(!document.body.classList.contains('menu-open'));
});
/* Un clic en dehors du panneau le referme */
document.addEventListener('click', e => {
  if (document.body.classList.contains('menu-open') && !sideNav.contains(e.target) && !toggleBtn.contains(e.target)) setMenu(false);
});

/* Menu statique : liens vers les pages ; sur mobile, le panneau se referme au clic */
links.forEach(a => a.addEventListener('click', e => {
  if (!overlayNav()) return;
  const href = a.getAttribute('href') || '';
  const toPage = href && !href.startsWith('#') && !a.classList.contains('active');
  setMenu(false);
  /* Mobile : on laisse le menu (et sa ligne) remonter entièrement, puis on change de page */
  if (toPage && document.body.classList.contains('menu-open') === false) {
    e.preventDefault();
    setTimeout(() => { location.href = a.href; }, 800);
  } else if (!toPage && a.classList.contains('active')) e.preventDefault();
}));

/* --- Pages projet : le dock flottant apparaît une fois le titre passé --- */
const dock = document.querySelector('.project-dock');
if (dock) {
  const head = document.querySelector('.project-head');
  const updateDock = () => {
    const on = !head || head.getBoundingClientRect().bottom < innerHeight * .6;
    dock.classList.toggle('show', on);
  };
  addEventListener('scroll', rafify(updateDock), {passive:true});
  addEventListener('resize', updateDock);
  updateDock();
}

/* --- Apparition des blocs --- */
const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(el => rv.observe(el));

/* --- Filtres mobiles (accueil) : molette — le mot-clé calé à gauche devient actif, change la phrase et fait vibrer --- */
(function(){
  const box = document.querySelector('.audiences');
  if (!box) return;
  const tick = () => {};   // vibration retirée à la demande
  const btns = [...box.querySelectorAll('button')];
  /* une seule vibration par mot, qu'elle vienne du doigt ou du défilement */
  let buzzed = null;
  const buzz = b => { if (b !== buzzed) { buzzed = b; tick(); } };
  const nearest = () => { const x0 = box.getBoundingClientRect().left + anchor(); let best = null, bd = Infinity;
    btns.forEach(b => { const d = Math.abs(b.getBoundingClientRect().left - x0); if (d < bd) { bd = d; best = b; } }); return best; };
  const wheel = () => isMobile() && (isHome || document.body.dataset.page === 'collabs' || box.hasAttribute('data-molette'));
  /* le mot actif se cale à gauche, sur la marge de la page ; le dernier mot doit pouvoir y venir */
  const anchor = () => parseFloat(getComputedStyle(document.querySelector('.menu-toggle')).left) || 16;
  const pad = () => {
    if (!wheel()) { box.style.paddingLeft = box.style.paddingRight = ''; box.classList.remove('wheel'); return; }
    box.classList.add('wheel');
    const w = box.clientWidth, m = anchor();
    box.style.paddingLeft = m + 'px';
    box.style.paddingRight = Math.max(0, w - m - btns[btns.length-1].offsetWidth) + 'px';
    const a = box.querySelector('button.active') || btns[0];
    box.scrollLeft += a.getBoundingClientRect().left - (box.getBoundingClientRect().left + m);
  };
  /* iPhone : la barre de Safari qui se replie pendant le défilement déclenche « resize » (hauteur seulement) ;
     on ne recale la molette que si la largeur change, sinon elle se bat avec le doigt */
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; pad(); } });
  addEventListener('load', pad);
  if (document.fonts) document.fonts.ready.then(pad);
  pad();
  let fromScroll = false;
  let jumping = null, jumpT = 0;   // mot touché : on file directement dessus sans activer les mots traversés
  box.addEventListener('scroll', () => {
    if (!wheel()) return;
    if (jumping) { if (Math.abs(jumping.getBoundingClientRect().left - (box.getBoundingClientRect().left + anchor())) < 2) jumping = null; return; }
    const x0 = box.getBoundingClientRect().left + anchor();
    let best = null, bd = Infinity;
    btns.forEach(b => { const r = b.getBoundingClientRect(); const d = Math.abs(r.left - x0); if (d < bd) { bd = d; best = b; } });
    if (best && !best.classList.contains('active')) { fromScroll = true; best.click(); fromScroll = false; buzz(best); }
  }, {passive:true});
  /* iPhone : le glissement horizontal est géré à la main — sinon, quand la page défile encore,
     Safari donne le geste au défilement vertical et la rangée ne bouge pas */
  let sx = 0, sy = 0, sl = 0, dir = null, lx = 0, lt = 0, v = 0, snapT = 0;
  box.addEventListener('touchstart', e => {
    if (!wheel()) return;
    const t = e.touches[0]; sx = lx = t.clientX; sy = t.clientY; sl = box.scrollLeft; dir = null; v = 0; lt = performance.now(); buzzed = nearest(); jumping = null;
  }, {passive:true});
  box.addEventListener('touchmove', e => {
    if (!wheel()) return;
    const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (!dir) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      dir = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (dir === 'x') { clearTimeout(snapT); box.style.scrollSnapType = 'none'; sl = box.scrollLeft + dx; }
    }
    if (dir !== 'x') return;
    e.preventDefault();
    box.scrollLeft = sl - dx;
    buzz(nearest());   // vibration déclenchée pendant le geste du doigt (iPhone ne la joue que dans un geste)
    const now = performance.now(); v = (t.clientX - lx) / Math.max(1, now - lt); lx = t.clientX; lt = now;
  }, {passive:false});
  box.addEventListener('touchend', () => {
    if (dir !== 'x') return;
    dir = null;
    const proj = box.scrollLeft - v * 220, x0 = box.getBoundingClientRect().left + anchor();
    let tgt = box.scrollLeft, bd = Infinity;
    btns.forEach(b => { const L = box.scrollLeft + b.getBoundingClientRect().left - x0; if (Math.abs(L - proj) < bd) { bd = Math.abs(L - proj); tgt = L; } });
    box.scrollTo({left: tgt, behavior: 'smooth'});
    btns.forEach(b => { if (Math.abs(box.scrollLeft + b.getBoundingClientRect().left - x0 - tgt) < 2) buzz(b); });
    snapT = setTimeout(() => { box.style.scrollSnapType = ''; }, 500);
  });
  /* toucher un mot l'amène au centre */
  btns.forEach(b => b.addEventListener('click', () => {
    if (!wheel() || fromScroll) return;
    jumping = b; buzzed = b; clearTimeout(jumpT); jumpT = setTimeout(() => { jumping = null; }, 900);
    box.scrollBy({left: b.getBoundingClientRect().left - (box.getBoundingClientRect().left + anchor()), behavior: 'smooth'});
  }));
})();

/* --- Mots-clés dans l'adresse (/#recruteurs, /collabs#art…) : la page s'ouvre directement dessus. Sert à la recherche, et aux liens qu'on partage --- */
(function(){
  const mots = [...document.querySelectorAll('.audiences button[data-ancre]')];
  if (!mots.length) return;
  const ancre = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } };
  const choisir = nom => {
    const b = nom ? mots.find(m => m.dataset.ancre === nom) : mots[0];     // sans mot-clé : le premier (« Tout public », « Tout »)
    if (!b) return false;
    scrollTo({top:0, behavior:'instant'});
    history.replaceState(null, '', location.pathname + location.search + (nom ? '#' + nom : ''));
    b.click();
    return true;
  };
  addEventListener('recherche:aller', e => { if (choisir(e.detail)) e.preventDefault(); });
  addEventListener('hashchange', () => { if (ancre()) choisir(ancre()); });
  if (ancre() && choisir(ancre())) {                                       // à l'arrivée : sans glissement, la molette se cale elle-même une fois la page chargée
    const rangee = document.querySelector('.audiences');
    rangee.scrollTo({left:rangee.scrollLeft, behavior:'instant'});
  }
  /* un autre mot-clé est choisi à la main : l'adresse ne garde pas l'ancien */
  mots.forEach(m => m.addEventListener('click', () => {
    if (ancre() !== m.dataset.ancre && mots.some(x => x.dataset.ancre === ancre())) history.replaceState(null, '', location.pathname + location.search);
  }));
})();

/* --- Fin du chargement : on réactive les transitions (rien ne bouge à l'affichage) --- */
addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('is-loading'))));

/* --- Filtres : fondu gauche / droite seulement quand ça dépasse de ce côté --- */
document.querySelectorAll('.audiences').forEach(box => {
  const upd = () => {
    const max = box.scrollWidth - box.clientWidth;
    box.classList.toggle('fade-l', box.scrollLeft > 1);
    box.classList.toggle('fade-r', max - box.scrollLeft > 1);
  };
  box.addEventListener('scroll', upd, {passive:true});
  addEventListener('resize', upd); addEventListener('load', upd);
  if (document.fonts) document.fonts.ready.then(upd);
  upd();
});

/* --- Mobile : quand le menu burger est ouvert, la ligne de progression se pose en bas du panneau --- */
new MutationObserver(() => {
  if (document.body.classList.contains('menu-open'))
    document.body.style.setProperty('--nav-h', document.querySelector('.side-nav').getBoundingClientRect().height + 'px');
}).observe(document.body, {attributes:true, attributeFilter:['class']});

/* --- Mobile : menu burger ouvert → il reste ouvert quand on fait glisser le doigt, et la page dessous ne bouge pas
   (il se ferme avec la croix ou en touchant ailleurs ; la page floue est gérée dans recherche.js) --- */
sideNav.addEventListener('touchmove', e => {
  if (document.body.classList.contains('menu-open') && sideNav.scrollHeight <= sideNav.clientHeight + 1 && e.cancelable) e.preventDefault();
}, {passive:false});

/* --- Chrome et l'app Google sur iPhone, et eux seuls (classe « app-google », posée en tête de chaque page) ---
   Quand on tire la page pour l'actualiser, l'app affiche un rond : elle ajoute 60 px en haut de la page, puis les retire. Avec une page
   prévue pour passer sous les barres de l'iPhone (viewport-fit=cover, utile à Safari seulement), elle les retire une fois de trop : sur
   toutes les pages, le contenu reste 60 px trop haut, sous le menu, et le geste ne répond plus. (Décalage mesuré sur une capture ; cause
   lue dans le code de WebKit, WKWebViewIOS.mm, non rejouée sur un vrai iPhone.)
   En tête de page, pour ces apps : plus de viewport-fit=cover, et plus d'étirement de la page (overscroll-behavior), donc plus de rond. --- */
(function(){
  const racine = document.documentElement;
  if (!racine.classList.contains('app-google')) return;

  /* 1. L'app garde son décalage tant que son onglet reste ouvert : la page ne peut alors plus remonter jusqu'à 0, elle bute à 60.
        On le vérifie au chargement (deux essais) et, si c'est le cas, toute la page descend d'autant (la page cr. lit aussi window.cale). */
  let cale = 0, essais = 0, touche = false;
  const caler = v => {
    window.cale = cale = v;
    racine.style.position = v ? 'relative' : ''; racine.style.top = v ? v + 'px' : '';
    dispatchEvent(new Event('scroll'));
  };
  const verifier = () => {
    if (touche || cale || scrollY <= 0 || scrollY > 130) return;
    if (location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))) return;      // lien vers une partie de la page
    if (essais++ < 2) { scrollTo({top:0, behavior:'instant'}); setTimeout(verifier, 90); }
    else caler(scrollY);
  };
  addEventListener('touchstart', () => { touche = true; }, {passive:true, capture:true, once:true});
  addEventListener('scroll', () => { if (cale && scrollY < cale - 1) caler(0); }, {passive:true});   // de nouveau libre
  [60, 700, 1800].forEach(ms => setTimeout(() => { essais = 0; verifier(); }, ms));

  /* 2. « Tirer pour actualiser », géré par le site : une ligne se remplit sous le menu, elle passe au vert, on relâche, la page se recharge. */
  const ligne = document.createElement('div'); ligne.className = 'tirer-ligne'; ligne.setAttribute('aria-hidden', 'true');
  document.body.append(ligne);
  const SEUIL = 110;
  let x0 = 0, y0 = 0, etat = '', part = 0;      // etat : '' (rien), 'defile' (la page n'est pas en haut), 'attente' (sens pas encore connu), 'tire'
  const enHaut = () => scrollY <= cale + 1;
  const permis = t => !document.body.matches('.menu-open, .search-open')
    && (!racine.classList.contains('cr-pin') || !racine.dataset.crVue || racine.dataset.crVue === 'marque')
    && !t.closest?.('.cr-panneau, .cr-panneau-cadre') && !(t.closest?.('textarea')?.scrollTop > 0);
  const montrer = p => { part = p; ligne.style.transform = 'scaleX(' + p + ')'; ligne.classList.toggle('pret', p >= 1); };
  document.addEventListener('touchstart', e => {
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY;
    etat = e.touches.length > 1 || !permis(e.target) ? '' : enHaut() ? 'attente' : 'defile';
    ligne.classList.remove('fin'); if (part) montrer(0);
  }, {passive:true, capture:true});
  document.addEventListener('touchmove', e => {
    if (!etat) return;
    if (e.touches.length > 1) { etat = ''; montrer(0); return; }
    const t = e.touches[0];
    if (etat === 'defile') {                    // la page remonte sous le doigt : arrivée tout en haut, le geste commence
      if (enHaut() && t.clientY > y0) etat = 'attente';
      x0 = t.clientX; y0 = t.clientY; return;
    }
    const dx = t.clientX - x0, dy = t.clientY - y0, vers = dy > 0 && dy >= Math.abs(dx);
    if (etat === 'attente') {                   // le tout premier mouvement d'un doigt part souvent un peu de travers : on attend 6 px pour juger
      if (Math.hypot(dx, dy) >= 6) etat = vers ? 'tire' : dy < 0 && Math.abs(dx) <= -dy ? 'defile' : '';
      if (etat !== 'tire') { if (vers && e.cancelable) e.preventDefault(); return; }
    }
    if (e.cancelable) e.preventDefault();
    montrer(Math.min(1, Math.max(0, dy - 10) / SEUIL));
  }, {passive:false, capture:true});
  const lacher = e => {
    const tire = etat === 'tire'; etat = '';
    if (!tire) return;
    if (e.type === 'touchend' && part >= 1) { location.reload(); return; }
    ligne.classList.add('fin'); montrer(0);
  };
  document.addEventListener('touchend', lacher, {capture:true});
  document.addEventListener('touchcancel', lacher, {capture:true});
})();

/* --- iPhone (Safari) : un vrai bandeau fixe noir collé en haut, que Safari reprend pour teinter la zone de l'heure --- */
(function(){
  const d = document.createElement('div'); d.className = 'sb-tint'; d.setAttribute('aria-hidden','true');
  document.body.prepend(d);
})();

/* --- Mobile : zone de l'heure de la même couleur que la barre du menu (bandeau fixe .sb-heure, voir style.css).
   Sur la page cr., la page a son propre bandeau (cr-aimant.js). --- */
(function(){
  if (document.getElementById('cr-heure') || document.querySelector('[data-panel="cr"]')) return;
  const h = document.createElement('div'); h.className = 'sb-heure'; h.setAttribute('aria-hidden','true');
  document.body.append(h);
  const tint = document.querySelector('.sb-tint');
  const maj = () => {
    let c = tint ? getComputedStyle(tint).backgroundColor : '';
    if (!c || /rgba\(.*,\s*0\)$/.test(c) || c === 'transparent') c = getComputedStyle(document.body, '::before').backgroundColor;
    if (c) document.documentElement.style.setProperty('--sb-heure', c);
  };
  maj(); addEventListener('load', maj);
  new MutationObserver(() => requestAnimationFrame(maj)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
})();

/* Accueil mobile : flèches du carrousel des derniers projets
   (la flèche de gauche est désactivée au départ, celle de droite à la fin) */
(function(){
  const grid = document.querySelector('body[data-page=home] .project-grid');
  const prev = document.querySelector('.carousel-prev'), next = document.querySelector('.carousel-next');
  if (!grid || !prev || !next) return;
  const step = () => {
    const t = grid.children[0], gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    return t ? t.getBoundingClientRect().width + gap : grid.clientWidth / 2;
  };
  const update = () => {
    const max = grid.scrollWidth - grid.clientWidth;
    prev.disabled = grid.scrollLeft <= 2;
    next.disabled = grid.scrollLeft >= max - 2;
  };
  prev.addEventListener('click', () => grid.scrollBy({left: -step(), behavior: 'smooth'}));
  next.addEventListener('click', () => grid.scrollBy({left: step(), behavior: 'smooth'}));
  grid.addEventListener('scroll', () => requestAnimationFrame(update), {passive: true});
  addEventListener('resize', update);
  update();
})();

/* Page Contact : prépare le message et ouvre la messagerie du visiteur, adressé à contact@corentinribezzo.fr */
(function(){
  const form = document.getElementById('contact-form');
  if (!form) return;
  const TO = '03bbc22d68479b448c7ed38edf51e2ca';   // identifiant FormSubmit (remplace l'adresse Gmail, qui n'apparaît plus dans le code)
  const status = form.querySelector('.cf-status');
  const fields = ['cf-nom', 'cf-email', 'cf-message'].map(id => document.getElementById(id));
  // Erreur affichée DANS la case, en rouge : vide → le libellé devient le message ; mal rempli → le texte passe en rouge + message à droite
  const libelle = f => f.parentElement.querySelector('.cf-ph-txt');   // libellé affiché par-dessus la case (avec le petit carré des champs obligatoires)
  const efface = f => {
    if (!f) return; f.classList.remove('cf-invalid'); f.removeAttribute('aria-invalid');
    if (f.dataset.ph != null) { const t = libelle(f); if (t) t.textContent = f.dataset.ph; else f.placeholder = f.dataset.ph; delete f.dataset.ph; }
    const e = f.parentElement.querySelector('.cf-err'); if (e) e.remove();
  };
  const erreur = (f, vide, plein) => {
    efface(f); f.classList.add('cf-invalid');
    if (!f.value.trim()) { f.value = ''; const t = libelle(f); if (t) { f.dataset.ph = t.textContent; t.textContent = vide; } else { f.dataset.ph = f.placeholder; f.placeholder = vide; } }
    else { const e = document.createElement('span'); e.className = 'cf-err'; e.setAttribute('aria-hidden', 'true'); e.textContent = plein; f.parentElement.appendChild(e); }
    f.setAttribute('aria-invalid', 'true');
  };
  fields.forEach(f => f.addEventListener('input', () => efface(f)));
  // Bouton Envoyer atténué tant que Nom et E-mail ne sont pas correctement remplis
  const pret = () => { const [n, e] = fields; form.classList.toggle('pret', !!n.value.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.value.trim())); };
  fields.slice(0, 2).forEach(f => f.addEventListener('input', pret)); pret();
  // Compteur de caractères du message (limite fixée par maxlength)
  const msg = document.getElementById('cf-message'), count = document.getElementById('cf-count');
  if (msg && count) {
    const max = +msg.getAttribute('maxlength') || 1000;
    const upd = () => { count.textContent = msg.value.length + ' / ' + max; count.classList.toggle('is-full', msg.value.length >= max - 10); };
    msg.addEventListener('input', upd); upd();
  }
  // Date (facultative) : on tape les chiffres, les « / » se placent seuls (jj/mm/aaaa : après 2 chiffres on passe au
  // mois, puis à l'année) ; le calendrier à droite ouvre le sélecteur du système ; pas de date passée
  const date = document.getElementById('cf-date');
  const natif = form.querySelector('.cf-date-natif'), cal = form.querySelector('.cf-date-cal');
  const z = n => String(n).padStart(2, '0');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lire = v => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v); if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d : null; };
  if (date) {
    date.addEventListener('input', e => {
      const effacement = e.inputType && e.inputType.startsWith('delete');
      let d = date.value.replace(/\D/g, '').slice(0, 8);
      if (d.length === 1 && +d > 3) d = '0' + d;                          // « 5 » → « 05 »
      if (d.length === 3 && +d[2] > 1) d = d.slice(0, 2) + '0' + d[2];    // mois « 7 » → « 07 »
      let v = d.slice(0, 2);
      if (d.length > 2 || (d.length === 2 && !effacement)) v += '/' + d.slice(2, 4);
      if (d.length > 4 || (d.length === 4 && !effacement)) v += '/' + d.slice(4, 8);
      date.value = v; efface(date);
    });
    if (natif) {
      natif.min = today.getFullYear() + '-' + z(today.getMonth() + 1) + '-' + z(today.getDate());
      natif.addEventListener('change', () => {
        const [y, m, d] = natif.value.split('-'); if (y) { date.value = d + '/' + m + '/' + y; efface(date); }
      });
      // Ordinateur : calendrier maison dans la colonne de droite ; mobile : sélecteur du système
      const grand = matchMedia('(min-width:821px)');
      const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
      const boite = document.createElement('div');
      boite.className = 'cf-cal'; boite.hidden = true; boite.setAttribute('role', 'dialog'); boite.setAttribute('aria-label', 'Calendrier');
      const fl = d => `<svg viewBox="0 0 22 14" aria-hidden="true"><path d="${d}"/></svg>`;
      boite.innerHTML = '<div class="cf-cal-tete"><span class="cf-cal-mois"></span><span class="cf-cal-nav">'
        + '<button type="button" class="cf-cal-prec" aria-label="Mois précédent">' + fl('M21 7H1.5M7.5 1l-6 6 6 6') + '</button>'
        + '<button type="button" class="cf-cal-suiv" aria-label="Mois suivant">' + fl('M1 7h19.5M14.5 1l6 6-6 6') + '</button></span></div>'
        + '<div class="cf-cal-jours" aria-hidden="true"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>'
        + '<div class="cf-cal-grille"></div>';
      document.getElementById('cf-phrase').after(boite);          // sous la phrase à trous, ouvert par le trou de la date
      let vue = new Date(today.getFullYear(), today.getMonth(), 1);
      const grille = boite.querySelector('.cf-cal-grille'), prec = boite.querySelector('.cf-cal-prec');
      const placer = () => {                                     // du haut de la case Nom au bas de la case Message
        const em = document.getElementById('cf-nom'), ms = document.getElementById('cf-message'), f = form.getBoundingClientRect();
        const a = em.getBoundingClientRect(), b = ms.getBoundingClientRect();
        boite.style.top = (a.top - f.top) + 'px'; boite.style.height = (b.bottom - a.top) + 'px';
      };
      const caler = () => {                                      // espace intérieur = celui de la case Nom, sur les 4 côtés
        const mois = boite.querySelector('.cf-cal-mois'), b = [...grille.children].find((x, i) => i % 7 === 0 && +x.dataset.j >= 10);
        if (!b || !b.offsetParent) return;
        const t = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
        const nom = document.getElementById('cf-message'), cn = getComputedStyle(nom);
        const X = parseFloat(cn.paddingLeft) + parseFloat(cn.borderLeftWidth);
        const rangs = [boite.querySelector('.cf-cal-tete'), boite.querySelector('.cf-cal-jours'), grille];
        rangs.forEach(e => e.style.marginLeft = e.style.marginRight = '');
        mois.style.paddingLeft = '0px';
        boite.style.padding = X + 'px';
        // colonnes élargies sous les marges pour que les chiffres de L et D tombent pile sur l'espace intérieur
        const W = grille.getBoundingClientRect().width, w = t(b).width, m = Math.max(0, (W - 7 * w) / 12);
        rangs.forEach(e => { e.style.marginLeft = e.style.marginRight = -m + 'px'; });
        mois.style.paddingLeft = Math.max(0, t(b).left - mois.getBoundingClientRect().left) + 'px';
        // haut et bas : du bord au texte, même valeur
        const C = boite.getBoundingClientRect(), jours = grille.querySelectorAll('button[data-j]');
        boite.style.paddingTop = Math.max(0, X + X - (t(mois).top - C.top)) + 'px';
        const der = jours[jours.length - 1], fond = der.getBoundingClientRect().bottom - t(der).bottom;   // marge du bouton sous le chiffre
        boite.style.paddingBottom = Math.max(0, X - fond) + 'px';
        grille.style.rowGap = grille.style.paddingTop = '';
        if (grand.matches) {                                     // ordinateur : hauteur fixe → rangées réparties, la dernière en bas
          const n = Math.ceil(grille.querySelectorAll('button:not(.est-fin)').length / 7), h = der.getBoundingClientRect().height;
          const g = Math.max(2, (grille.getBoundingClientRect().height - n * h) / n);
          grille.style.rowGap = grille.style.paddingTop = g + 'px';
        }
      };
      const dessiner = () => {
        const mo = boite.querySelector('.cf-cal-mois'), sj = form.querySelector('.cf-subjects');
        mo.innerHTML = '<span>' + MOIS[vue.getMonth()] + '</span><span>' + vue.getFullYear() + '</span>';
        mo.setAttribute('aria-label', MOIS[vue.getMonth()] + ' ' + vue.getFullYear());
        mo.style.columnGap = sj ? getComputedStyle(sj).columnGap : '1em';   // même espace qu'entre Projet / Collab / Autre
        prec.disabled = vue <= new Date(today.getFullYear(), today.getMonth(), 1);
        const choisi = lire(date.value), debut = (vue.getDay() + 6) % 7, n = new Date(vue.getFullYear(), vue.getMonth() + 1, 0).getDate();
        let h = '';
        for (let i = 0; i < 42; i++) {
          const j = i - debut + 1, d = new Date(vue.getFullYear(), vue.getMonth(), j);
          if (j < 1 || j > n) { h += `<button type="button" class="est-hors${i >= Math.ceil((debut + n) / 7) * 7 ? ' est-fin' : ''}" tabindex="-1" aria-hidden="true"></button>`; continue; }
          const sel = choisi && +choisi === +d, auj = +d === +today;
          h += `<button type="button" data-j="${j}"${d < today ? ' disabled' : ''}${auj ? ' class="est-auj"' : ''} aria-pressed="${!!sel}" aria-label="${j} ${MOIS[vue.getMonth()]} ${vue.getFullYear()}">${j}</button>`;
        }
        grille.innerHTML = h;
        caler();
      };
      // Le calendrier est toujours affiché (colonne de droite sur ordinateur, sous la date sur mobile) ;
      // la case Date n'est plus une zone de saisie : elle affiche seulement la date choisie
      date.readOnly = true; date.tabIndex = -1; date.setAttribute('aria-readonly', 'true');
      boite.setAttribute('role', 'group');
      prec.addEventListener('click', () => { vue = new Date(vue.getFullYear(), vue.getMonth() - 1, 1); dessiner(); });
      boite.querySelector('.cf-cal-suiv').addEventListener('click', () => { vue = new Date(vue.getFullYear(), vue.getMonth() + 1, 1); dessiner(); });
      grille.addEventListener('click', e => {
        const b = e.target.closest('button[data-j]'); if (!b || b.disabled) return;
        const v = z(b.dataset.j) + '/' + z(vue.getMonth() + 1) + '/' + vue.getFullYear();
        date.value = date.value === v ? '' : v;                  // retoucher le jour choisi l'efface
        efface(date); dessiner(); window.cfAjuste?.(date); if (date.value) basculer(false);
      });
      const montrer = () => { if (!boite.hidden) caler(); };
      boite.hidden = true; dessiner();
      const basculer = ouvrir => { boite.hidden = !ouvrir; date.setAttribute('aria-expanded', String(ouvrir)); if (ouvrir) { dessiner(); caler(); } };
      date.addEventListener('click', () => basculer(boite.hidden));
      date.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer(boite.hidden); } });
      addEventListener('resize', montrer); grand.addEventListener('change', montrer);
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(montrer);
    }
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const [nom, email, message] = fields;
    // Obligatoires : Nom et E-mail. Facultatifs : thème, date, message
    const bad = [nom, email].filter(f => !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value.trim())));
    fields.forEach(efface); efface(date); status.textContent = '';
    if (bad.includes(nom)) erreur(nom, nom.placeholder, '');           // vide : l'indication reste la même, elle passe en vert
    if (bad.includes(email)) erreur(email, email.placeholder, 'E-mail non valide');
    // thème et date : à choisir aussi ; pas encore touchés → en vert
    const mt = document.querySelector('.cf-molette:not(.cf-molette--date)'), dt = document.getElementById('cf-date-txt');
    const sansTheme = mt && !mt.classList.contains('est-touchee'), sansDate = dt && !document.getElementById('cf-date').value;
    mt?.classList.toggle('cf-invalid', !!sansTheme); dt?.classList.toggle('cf-invalid', !!sansDate);
    if (sansTheme) bad.push(mt); if (sansDate) bad.push(dt);
    // une erreur : on remonte à la phrase pour la voir (en haut de page, comme à l'arrivée)
    if (bad.length) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (date && date.value) {
      const d = lire(date.value);
      if (!d || d < today) {
        erreur(date, '', !d ? 'Format jj/mm/aaaa' : 'Date déjà passée');
        return;
      }
    }
    const sujet = document.getElementById('cf-sujet')?.value || '';
    const subject = (sujet ? sujet + ' — ' : 'Contact — ') + nom.value.trim();
    const quand = date && lire(date.value) ? lire(date.value).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const body = (quand ? 'Date : ' + quand + '\n\n' : '') + (message.value.trim() ? message.value.trim() + '\n\n' : '') + '— \n' + nom.value.trim() + '\n' + email.value.trim();
    // envoi direct depuis le site (FormSubmit, gratuit, sans messagerie externe) vers l'adresse de contact
    // le service transmet bien le message mais met très longtemps à répondre : on envoie en arrière-plan
    // et on confirme tout de suite à la personne (fenêtre « Message envoyé. »)
    if (form.classList.contains('en-cours')) return;
    form.classList.add('en-cours');
    const theme = document.querySelector('.cf-molette:not(.cf-molette--date) [aria-selected=true]')?.textContent || '';
    fetch('https://formsubmit.co/ajax/' + TO, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ _subject: subject, _template: 'table', _replyto: email.value.trim(), _captcha: 'false',
        Nom: nom.value.trim(), 'E-mail': email.value.trim(), Thème: theme, Date: quand || '—', Message: message.value.trim() || '—' })
    }).catch(() => {});
    status.textContent = 'Message envoyé.';
    // page de confirmation (même quadrillage que l'accueil, croix en haut à gauche → accueil)
    setTimeout(() => { location.href = '/message-envoye'; }, 150);
  });
})();

/* Page Contact : à l'arrivée, les quatre thèmes s'allument une seule fois, l'un après l'autre,
   en 2 secondes (0,5 s par mot), pour montrer qu'il y a un choix à faire. Les mots ne bougent jamais. */
(function(){
  const g = document.querySelector('.cf-subjects');
  if (!g) return;
  const labels = [...g.querySelectorAll('label')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP = 500;                       // 4 mots × 0,5 s = 2 s
  let timer = null, running = false;
  const checked = () => labels.find(l => l.querySelector('input').checked);
  const lit = lab => labels.forEach(l => l.classList.toggle('is-lit', l === lab));
  const stop = () => { clearTimeout(timer); timer = null; running = false; lit(null); };
  const run = () => {
    if (reduce) return;
    stop(); running = true; let i = 0;
    const tick = () => {
      if (!running || checked() || i >= labels.length) return stop();
      lit(labels[i++]); timer = setTimeout(tick, STEP);
    };
    tick();
  };
  labels.forEach(l => {
    l.addEventListener('mouseenter', () => { if (running) stop(); });
    l.querySelector('input').addEventListener('change', () => {
      stop(); g.classList.remove('is-missing');
      const s = document.querySelector('.cf-status'); if (s && /thème/.test(s.textContent)) s.textContent = '';
    });
  });
  // Recliquer (ou retaper) sur le thème déjà choisi le désélectionne, sur ordinateur comme sur mobile
  let last = checked() ? checked().querySelector('input') : null;
  labels.forEach(l => {
    const inp = l.querySelector('input');
    inp.addEventListener('click', () => {
      if (inp === last) { inp.checked = false; last = null; }
      else last = inp;
    });
  });
  // Si on tente d'envoyer sans thème, le passage se rejoue une fois pour montrer où choisir
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(run, 400));
})();

/* Flèche retour des pages légales : revient à la page consultée juste avant (si elle est sur ce site),
   sinon à l'accueil */
(function(){
  const a = document.querySelector('.back-link[data-back]');
  if (!a) return;
  let prev = null;
  try { const r = document.referrer && new URL(document.referrer); if (r && r.origin === location.origin && r.pathname !== location.pathname) prev = r; } catch (e) {}
  if (prev) a.href = prev.pathname + prev.search + prev.hash;
  a.addEventListener('click', e => {
    if (prev && history.length > 1) { e.preventDefault(); history.back(); }
  });
})();


/* ===== Mode clair / sombre : bouton en dernière ligne du menu, choix mémorisé ===== */
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const btns = [...document.querySelectorAll('.theme-toggle')];
  if (!btns.length) return;
  const mobileMenu = matchMedia('(max-width:820px)');
  const syncBar = () => {
    if (!meta) return;
    const light = root.dataset.theme === 'light';
    const matchMenu = mobileMenu.matches && ['home','collabs'].includes(document.body.dataset.page);
    meta.content = matchMenu ? (light ? '#ebebeb' : '#141414') : (light ? '#ffffff' : '#000000');
  };
  mobileMenu.addEventListener('change', syncBar);
  const apply = (t) => {
    if (t === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
    syncBar();
    btns.forEach(b => { b.textContent = t === 'light' ? 'Mode sombre' : 'Mode clair'; });
    document.querySelectorAll('img[data-src-light]').forEach(img => {
      const src = t === 'light' ? img.dataset.srcLight : img.dataset.srcDark;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    });
  };
  apply(root.dataset.theme === 'light' ? 'light' : 'dark');
  let timer;
  btns.forEach(b => b.addEventListener('click', () => {
    const t = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('cr-theme', t); } catch (e) {}
    clearTimeout(timer);
    root.classList.add('theme-switching');
    const swap = () => { apply(t); void root.offsetWidth; };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduce) {
      document.startViewTransition(swap).finished.finally(() => root.classList.remove('theme-switching'));
    } else {
      swap();
      timer = setTimeout(() => root.classList.remove('theme-switching'), 50);
    }
  }));
})();

/* Page Contact : thèmes en grand (Tout / Projet / Collab / Autre), reliés au thème du formulaire (« Tout » = aucun thème) */
document.querySelectorAll('.cf-themes').forEach(g => {
  const bs = [...g.querySelectorAll('button')];
  bs.forEach(btn => btn.addEventListener('click', () => {
    bs.forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-checked', b === btn); });
    document.querySelectorAll('input[name=sujet]').forEach(r => { r.checked = r.value === btn.dataset.sujet; });
  }));
});

/* Page Contact : les trous de la phrase s'élargissent à la taille de leur texte (ou de leur indication) */
(function(){
  const trous = [...document.querySelectorAll('.cf-trou input:not(.cf-cache), .cf-trou select')];
  if (!trous.length) return;
  // mesure avec un vrai texte caché (même police, même approche) : exact dans tous les navigateurs, Safari compris
  const miroir = document.createElement('span');
  miroir.setAttribute('aria-hidden', 'true');
  miroir.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;padding:0;border:0';
  document.body.appendChild(miroir);
  const ajuste = el => {
    el.style.fontSize = '';
    const s = getComputedStyle(el);
    ['fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','fontFeatureSettings','fontKerning','textTransform'].forEach(p => miroir.style[p] = s[p]);
    const txt = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : (el.value || el.placeholder);
    miroir.textContent = txt;
    const curseur = document.activeElement === el ? 2 : 0;
    let w = miroir.getBoundingClientRect().width + curseur;
    // trop long pour la ligne (une longue adresse sur mobile) : ce mot-là se réduit pour tenir, sans couper
    const ph = el.closest('.cf-phrase');
    if (ph) {
      const dispo = ph.clientWidth - parseFloat(getComputedStyle(ph).paddingRight || 0) - parseFloat(getComputedStyle(ph).fontSize) * .4;
      if (w > dispo) {
        el.style.fontSize = parseFloat(s.fontSize) * dispo / w + 'px';
        const s2 = getComputedStyle(el); miroir.style.fontSize = s2.fontSize; miroir.style.letterSpacing = s2.letterSpacing;
        w = miroir.getBoundingClientRect().width + curseur;
      }
    }
    el.style.width = Math.ceil(w) + 'px';
    if (document.activeElement !== el) el.scrollLeft = 0;
  };
  window.cfAjuste = ajuste;
  trous.forEach(el => { ['input', 'change', 'focus', 'blur'].forEach(t => el.addEventListener(t, () => ajuste(el))); new MutationObserver(() => ajuste(el)).observe(el, { attributes: true, attributeFilter: ['placeholder', 'class'] }); });
  const tout = () => trous.forEach(ajuste);
  tout(); (document.fonts ? document.fonts.ready : Promise.resolve()).then(tout); addEventListener('resize', tout);
})();

/* Page Contact : molettes dans la phrase à trous (thème, date) — même logique que les mots-clés de l'accueil :
   on fait défiler, le mot calé au centre est choisi ; bords gauche et droit en fondu pour l'effet de molette */
(function(){
  const molettes = [...document.querySelectorAll('.cf-molette')];
  if (!molettes.length) return;
  // dates proposées : « bientôt » (sans date), puis les jours ouvrés des trois prochaines semaines
  const dm = document.querySelector('.cf-molette--date .cf-molette-piste');
  if (dm) {
    const JOURS = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
    const FERIES = ['1/1','1/5','8/5','14/7','15/8','1/11','11/11','25/12'];
    const z = n => String(n).padStart(2, '0');
    const auj = new Date(); auj.setHours(0, 0, 0, 0);
    let html = '<span role="option" data-v="">bientôt</span>';
    for (let k = 1; k <= 21; k++) {
      const d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + k), w = d.getDay();
      if (w === 0 || w === 6 || FERIES.includes(d.getDate() + '/' + (d.getMonth() + 1))) continue;
      const lib = k === 1 ? 'demain' : JOURS[w] + ' ' + (d.getDate() === 1 ? '1er' : d.getDate());
      html += `<span role="option" data-v="${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}">${lib}</span>`;
    }
    dm.innerHTML = html;
  }
  molettes.forEach((m, n) => {
    const vue = m.querySelector('.cf-molette-vue'), piste = m.querySelector('.cf-molette-piste');
    if (!m.querySelector('.cf-strut')) { const s = document.createElement('span'); s.className = 'cf-strut'; s.setAttribute('aria-hidden', 'true'); s.textContent = '\u200b'; m.prepend(s); }
    const items = [...piste.children], cible = document.getElementById(m.dataset.cible);
    items.forEach((it, k) => { it.id = 'cf-mol-' + n + '-' + k; });
    let actif = 0, fin = 0, acc = 0, verrou = 0;
    // la molette prend juste la largeur du mot choisi : la phrase reste une phrase normale (espaces et points collés)
    const centre = i => items[i].offsetLeft;
    const choisir = i => {
      items.forEach((it, k) => it.setAttribute('aria-selected', String(k === i)));
      m.setAttribute('aria-activedescendant', items[i].id);
      if (cible.value !== items[i].dataset.v) { cible.value = items[i].dataset.v; cible.dispatchEvent(new Event('change', { bubbles: true })); }
    };
    // pas de défilement natif (Safari le recale sur l'ancien mot) : la piste glisse avec une transformation
    const aller = (i, doux = true) => {
      actif = Math.max(0, Math.min(items.length - 1, i));
      if (doux) { m.classList.add('est-touchee'); m.classList.remove('cf-invalid'); }
      const tr = doux ? '.32s cubic-bezier(.2,.7,.2,1)' : '0s';
      piste.style.transition = 'transform ' + tr; vue.style.transition = 'width ' + tr;
      vue.style.width = items[actif].offsetWidth + parseFloat(getComputedStyle(m).fontSize) * .12 + 'px';  // marge invisible : la dernière lettre n'est plus rognée
      piste.style.transform = 'translate3d(' + (-centre(actif)) + 'px,0,0)';
      choisir(actif);
    };
    const largeur = () => {
      piste.style.paddingLeft = piste.style.paddingRight = '0px';
      aller(actif, false);
    };
    // ordinateur : la molette de la souris (ou le pavé tactile) fait tourner d'un mot à la fois
    // un geste = un cran, quelle que soit sa vitesse : après un cran, on attend que le geste soit fini (plus d'événement pendant 220 ms)
    // pavé tactile / souris : les mots suivent le geste tout de suite, puis un cran est validé (un seul par geste)
    // l'élan qui suit un geste (valeurs qui décroissent) est ignoré ; un nouveau geste (valeurs qui remontent) repart aussitôt
    let bloque = false, calme = 0, sensG = 0, dernier = 0, descendu = false, quand = 0;
    const suivre = x => { piste.style.transition = 'none'; piste.style.transform = 'translate3d(' + (-centre(actif) - x) + 'px,0,0)'; };
    m.addEventListener('wheel', e => {
      let d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      if (e.deltaMode === 1) d *= 33;
      const s = d > 0 ? 1 : -1, a = Math.abs(d);
      if (bloque && a < dernier) descendu = true;
      if (bloque && (s !== sensG || (descendu && a > dernier * 1.3 + 1 && performance.now() - quand > 120))) { bloque = false; acc = 0; }
      dernier = a;
      clearTimeout(calme); calme = setTimeout(() => { bloque = false; dernier = 0; if (acc) { acc = 0; aller(actif); } }, 140);
      if (bloque) return;
      acc += d;
      if (Math.abs(acc) >= 10 || a >= 30) { bloque = true; descendu = false; quand = performance.now(); sensG = s; acc = 0; aller(actif + s); return; }
      suivre(acc * 1.2);
    }, { passive: false });
    // doigt : un glissé = un cran, quelle que soit sa longueur ou sa vitesse
    let tx = 0, ty = 0, sens = null;
    m.addEventListener('touchstart', e => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; sens = null; }, { passive: true });
    m.addEventListener('touchmove', e => {
      const t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty;
      if (!sens && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) sens = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (sens === 'x') e.preventDefault();
    }, { passive: false });
    m.addEventListener('touchend', e => {
      if (sens !== 'x') return;
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 15) { aller(actif + (dx < 0 ? 1 : -1)); glisse = performance.now(); }
      sens = null;
    });
    // toucher / cliquer : un voisin vient au centre ; le mot du centre passe au suivant (et repart au début après le dernier)
    let glisse = 0;
    items.forEach((it, k) => it.addEventListener('click', () => { if (performance.now() - glisse < 400) return; aller(k === actif ? (actif + 1) % items.length : k); }));
    m.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); aller(actif + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); aller(actif - 1); }
    });
    largeur();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(largeur);
    let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; largeur(); } });
  });
})();

/* Page Contact : nom et e-mail tapés directement dans la phrase (texte modifiable qui revient à la ligne comme le reste),
   recopiés dans les vrais champs cachés ; l'indication grise, le rouge d'erreur et les messages suivent ces champs */
(function(){
  document.querySelectorAll('.cf-ecrit').forEach(ed => {
    const f = document.getElementById(ed.dataset.cible);
    if (!f) return;
    const net = t => t.replace(/[\r\n\t]+/g, ' ').replace(/\u00a0/g, ' ');
    const vers = () => { const v = net(ed.textContent); if (!v.trim() && ed.innerHTML) ed.innerHTML = ''; if (f.value !== v.trim()) { f.value = v.trim(); f.dispatchEvent(new Event('input', { bubbles: true })); } };
    ed.addEventListener('input', vers);
    ed.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ed.blur(); } });
    ed.addEventListener('paste', e => { e.preventDefault(); const t = net((e.clipboardData || window.clipboardData).getData('text')); document.execCommand('insertText', false, t); });
    ed.addEventListener('drop', e => e.preventDefault());
    ed.addEventListener('blur', () => { const v = net(ed.textContent).replace(/\s+/g, ' ').trim(); if (ed.textContent !== v) ed.textContent = v; vers();
      // e-mail : en quittant la case, une adresse mal formée passe en vert tout de suite (sans attendre l'envoi)
      if (f.type === 'email' && f.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value)) { f.classList.add('cf-invalid'); f.setAttribute('aria-invalid', 'true'); }
    });
    // le champ caché reçoit le focus (erreur) → on le donne au texte
    f.addEventListener('focus', () => ed.focus());
    const miroir = () => { ed.dataset.ph = f.placeholder; ed.classList.toggle('cf-invalid', f.classList.contains('cf-invalid'));
      if (!f.value && ed.textContent) ed.textContent = ''; };
    new MutationObserver(miroir).observe(f, { attributes: true, attributeFilter: ['placeholder', 'class'] });
    // un remplissage par programme (retour arrière du navigateur, etc.)
    if (f.value) ed.textContent = f.value;
    miroir();
  });
})();

/* Page Contact : calendrier à droite de la case Message ; la date choisie s'écrit dans la phrase (« le JJ/MM/AAAA ») */
(function(){
  const form = document.getElementById('contact-form'), champ = document.getElementById('cf-date'), txt = document.getElementById('cf-date-txt');
  const msg = document.getElementById('cf-message');
  if (!form || !champ || !txt || !msg) return;
  const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const z = n => String(n).padStart(2, '0');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const boite = document.createElement('div');
  boite.className = 'cf-cal cf-cal--msg'; boite.setAttribute('role', 'group'); boite.setAttribute('aria-label', 'Sélectionner une date');
  const fl = d => `<svg viewBox="0 0 22 14" aria-hidden="true"><path d="${d}"/></svg>`;
  boite.innerHTML = '<div class="cf-cal-tete"><span class="cf-cal-mois"></span><span class="cf-cal-nav">'
    + '<button type="button" class="cf-cal-prec" aria-label="Mois précédent">' + fl('M21 7H1.5M7.5 1l-6 6 6 6') + '</button>'
    + '<button type="button" class="cf-cal-suiv" aria-label="Mois suivant">' + fl('M1 7h19.5M14.5 1l6 6-6 6') + '</button></span></div>'
    + '<div class="cf-cal-jours" aria-hidden="true"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>'
    + '<div class="cf-cal-grille"></div>';
  const bloc = msg.closest('.cf-field');
  // petit titre au-dessus du calendrier, même écriture que « Compléter votre message. »
  const titre = document.createElement('p'); titre.className = 'cf-cal-titre'; titre.textContent = 'Sélectionner une date.';
  bloc.before(titre, boite);
  let vue = new Date(today.getFullYear(), today.getMonth(), 1), choisi = null;
  const grille = boite.querySelector('.cf-cal-grille'), prec = boite.querySelector('.cf-cal-prec'), mo = boite.querySelector('.cf-cal-mois');
  const dessiner = () => {
    mo.innerHTML = '<span>' + MOIS[vue.getMonth()] + '</span><span>' + vue.getFullYear() + '</span>';
    prec.disabled = vue <= new Date(today.getFullYear(), today.getMonth(), 1);
    const debut = (vue.getDay() + 6) % 7, n = new Date(vue.getFullYear(), vue.getMonth() + 1, 0).getDate(), fin = Math.ceil((debut + n) / 7) * 7;
    let s = '';
    for (let i = 0; i < fin; i++) {
      const j = i - debut + 1, d = new Date(vue.getFullYear(), vue.getMonth(), j);
      if (j < 1 || j > n) { s += '<button type="button" class="est-hors" tabindex="-1" aria-hidden="true"></button>'; continue; }
      const sel = choisi && +choisi === +d;
      s += `<button type="button" data-j="${j}"${d < today ? ' disabled' : ''}${+d === +today ? ' class="est-auj"' : ''} aria-pressed="${!!sel}" aria-label="${j} ${MOIS[vue.getMonth()]} ${vue.getFullYear()}">${j}</button>`;
    }
    grille.innerHTML = s;
    grille.style.setProperty('--rangs', fin / 7);
  };
  const ecrire = () => {
    txt.classList.remove('cf-invalid');
    if (choisi) { champ.value = z(choisi.getDate()) + '/' + z(choisi.getMonth() + 1) + '/' + choisi.getFullYear(); txt.innerHTML = champ.value.replace(/\//g, '/<wbr>'); txt.classList.add('est-choisie'); }
    else { champ.value = ''; txt.innerHTML = 'JJ/<wbr>MM/<wbr>AAAA'; txt.classList.remove('est-choisie'); }
    champ.dispatchEvent(new Event('change', { bubbles: true }));
  };
  prec.addEventListener('click', () => { vue = new Date(vue.getFullYear(), vue.getMonth() - 1, 1); dessiner(); if (!grand.matches) placer(); });
  boite.querySelector('.cf-cal-suiv').addEventListener('click', () => { vue = new Date(vue.getFullYear(), vue.getMonth() + 1, 1); dessiner(); if (!grand.matches) placer(); });
  grille.addEventListener('click', e => {
    const b = e.target.closest('button[data-j]'); if (!b || b.disabled) return;
    const d = new Date(vue.getFullYear(), vue.getMonth(), +b.dataset.j);
    choisi = choisi && +choisi === +d ? null : d;              // retoucher le jour choisi l'efface
    ecrire(); dessiner();
  });
  // toucher la date dans la phrase amène au calendrier
  txt.addEventListener('click', () => boite.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  const grand = matchMedia('(min-width:821px)'), jours = boite.querySelector('.cf-cal-jours');
  const placer = () => {
    if (grand.matches) {
      // ordinateur : le calendrier a la hauteur de la case Message, juste à sa gauche (celle du calendrier si la case est plus basse)
      [jours, grille].forEach(e => { e.style.marginInline = ''; });
      const cs = getComputedStyle(msg); boite.style.padding = cs.paddingTop + ' ' + cs.paddingRight;
      boite.style.height = 'auto'; msg.style.height = '';
      const H = Math.max(boite.getBoundingClientRect().height, msg.getBoundingClientRect().height);
      msg.style.height = H + 'px'; boite.style.height = H + 'px';
      boite.style.top = msg.getBoundingClientRect().top - form.getBoundingClientRect().top + 'px';
      return;
    }
    // mobile : les deux fonds vont d'un bord à l'autre de l'écran ; leur hauteur suit le contenu (semaines du mois, longueur du message)
    boite.style.top = boite.style.height = boite.style.padding = msg.style.height = '';
    // les chiffres de L et de D tombent pile sur les deux bords du texte : les colonnes débordent d'autant dans les marges
    const W = boite.querySelector('.cf-cal-tete').getBoundingClientRect().width, t = document.createRange();
    t.selectNodeContents(grille.querySelector('[data-j="28"]'));
    const m = Math.max(0, (W - 7 * t.getBoundingClientRect().width) / 12);
    [jours, grille].forEach(e => { e.style.marginInline = -m + 'px'; });
    grille.style.setProperty('--cote', Math.min(72, (W + 2 * m) / 7) + 'px');      // des cases carrées
    msg.style.height = Math.max(msg.offsetHeight, msg.scrollHeight + 2) + 'px';     // la case grandit avec le message
  };
  msg.addEventListener('input', () => { if (!grand.matches) placer(); });
  dessiner(); ecrire(); placer();
  addEventListener('resize', placer); grand.addEventListener('change', placer);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(placer);
})();

/* Page Contact : fenêtre de confirmation après l'envoi ; en la fermant, on revient à l'accueil */
(function(){
  const form = document.getElementById('contact-form');
  if (!form) return;
  const d = document.createElement('dialog');
  d.className = 'cf-ok'; d.setAttribute('aria-labelledby', 'cf-ok-titre');
  d.innerHTML = '<p class="cf-ok-txt" id="cf-ok-titre">J’ai bien reçu votre message. Je vous réponds au plus vite.</p>'
    + '<button type="button" class="cf-ok-fermer">Fermer</button>';
  document.body.appendChild(d);
  const fermer = () => { d.classList.remove('est-ouverte'); setTimeout(() => { d.close(); location.href = '/'; }, 250);  /* retour à l'accueil */ };
  d.querySelector('.cf-ok-fermer').addEventListener('click', fermer);
  d.addEventListener('click', e => { if (e.target === d) fermer(); });       // clic à côté
  d.addEventListener('cancel', e => { e.preventDefault(); fermer(); });       // touche Échap
  window.cfConfirme = () => { d.showModal(); requestAnimationFrame(() => d.classList.add('est-ouverte')); d.querySelector('.cf-ok-fermer').focus(); };
})();

/* --- Ordinateur (souris, pavé tactile) : défilement amorti, sur tout le site ---
   La molette donne une destination, la page la rejoint en douceur (petit décalage). Rien sur mobile : l'iPhone amortit déjà lui-même.
   Laissé au navigateur : zoom, défilement de côté, zones qui défilent à l'intérieur de la page, visite de la page cr. (elle a son propre
   pilotage), clavier, barre de défilement, liens, et tout pour qui a demandé moins d'animations. */
(function(){
  const ordi = matchMedia('(min-width:821px) and (hover:hover) and (pointer:fine)'), calme = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = 130;                                   // ms : plus grand = plus de décalage
  const racine = document.documentElement;
  let raf = 0, ici = 0, but = 0, pose = 0, avant = 0;
  const fond = () => racine.scrollHeight - innerHeight;
  const arreter = () => { cancelAnimationFrame(raf); raf = 0; };
  const avancer = t => {
    if (Math.abs(scrollY - pose) > 2) { raf = 0; return; }        // autre chose a fait défiler la page : on lui laisse la main
    const dt = Math.min(50, t - avant); avant = t;
    but = Math.max(0, Math.min(fond(), but));
    ici += (but - ici) * (1 - Math.exp(-dt / TAU));
    const fini = Math.abs(but - ici) < .4;
    if (fini) ici = but;
    scrollTo({top: ici, behavior: 'instant'}); pose = scrollY;
    raf = fini ? 0 : requestAnimationFrame(avancer);
  };
  const interieur = (e, dy) => {                     // une zone, sous le curseur, qui peut encore défiler dans ce sens
    for (let n = e.target; n && n !== document.body && n !== racine; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY) && (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return true;
    }
    return false;
  };
  addEventListener('wheel', e => {
    if (e.defaultPrevented || !e.cancelable || e.ctrlKey || e.metaKey || e.shiftKey || !ordi.matches || calme.matches) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || racine.classList.contains('cr-pin') || fond() <= 0 || interieur(e, e.deltaY)) return;
    e.preventDefault();
    if (!raf) { ici = but = pose = scrollY; }
    but = Math.max(0, Math.min(fond(), but + e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1)));
    if (!raf) { avant = performance.now(); raf = requestAnimationFrame(avancer); }
  }, {passive:false});
  ['keydown', 'pointerdown'].forEach(n => addEventListener(n, arreter, {capture:true, passive:true}));
})();

/* --- Ouverture de cr. : la page est chargée à l'avance, puis le carré s'agrandit en plein écran et la page prend le relais --- */
(() => {
  const carres = [...document.querySelectorAll('a.project-tile--cr[href="/collabs/cr"]')];
  if (!carres.length || !window.fetch || !Element.prototype.animate) return;
  let pret = null;
  // la page, ses styles, ses scripts et ses logos : tout ce que montre la première vue
  const charger = () => pret = pret || fetch('/collabs/cr').then(r => r.text()).then(t => {
    const d = new DOMParser().parseFromString(t, 'text/html');
    const l = [...d.querySelectorAll('link[rel=stylesheet],script[src],.cr-head img')].map(e => e.getAttribute('href') || e.getAttribute('src'));
    return Promise.all([...l, ...[2, 3, 4].map(n => `/img/cr-declinaison-${n}.svg?v=1`)].map(u => fetch(u).then(r => r.blob())));
  }).catch(() => { pret = null; });
  if (window.IntersectionObserver && !navigator.connection?.saveData) addEventListener('load', () => {
    const io = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { io.disconnect(); charger(); } });
    carres.forEach(a => io.observe(a));
  });
  let voile = null, enCours = false;
  carres.forEach(a => {
    a.addEventListener('pointerdown', charger, { passive: true });
    a.addEventListener('click', async e => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault();
      if (enCours) return;
      enCours = true;
      const logo = a.querySelector('img');
      // chargement un peu long : le logo respire doucement pour montrer que le clic est pris en compte
      const souffle = logo.animate([{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 1200, delay: 250, iterations: Infinity, easing: 'ease-in-out' });
      await Promise.race([charger(), new Promise(ok => setTimeout(ok, 5000))]);
      souffle.cancel();
      const c = a.getBoundingClientRect(), g = logo.getBoundingClientRect();
      voile = document.createElement('div'); voile.className = 'vers-cr'; voile.style.top = scrollY + 'px';
      const fond = document.createElement('i'), img = document.createElement('img');
      img.src = logo.currentSrc || logo.src; img.alt = '';
      voile.append(fond, img); document.documentElement.append(voile);
      try { await img.decode(); } catch (err) {}
      const v = voile.getBoundingClientRect(), f = img.getBoundingClientRect();
      const o = { duration: 850, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'both' };
      voile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'both' });
      const fin = fond.animate([{ transform: `translate(${c.left - v.left}px,${c.top - v.top}px) scale(${c.width / v.width},${c.height / v.height})` }, { transform: 'none' }], o);
      img.animate([{ transform: `translate(${g.left + g.width / 2 - f.left - f.width / 2}px,${g.top + g.height / 2 - f.top - f.height / 2}px) scale(${g.width / f.width})` }, { transform: 'none' }], o);
      await Promise.race([fin.finished, new Promise(ok => setTimeout(ok, 1200))]);
      location.href = a.href;
    });
  });
  // retour en arrière : la page revient telle quelle, sans le plein écran noir
  addEventListener('pageshow', e => { if (e.persisted) { voile?.remove(); voile = null; enCours = false; } });
})();
