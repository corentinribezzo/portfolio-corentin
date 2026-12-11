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
  const pitches = window.__pitches = {
    all: "Je suis un designer très observateur, qui cherche à rendre n’importe quel usage simple et naturel pour tout le monde.",
    rec: "Je suis un designer UX/UI formé en agence, qui transforme des besoins flous en interfaces claires, testées et prêtes à livrer.",
    da:  "Je suis un designer qui pense chaque contraste, chaque silence et chaque typographie pour qu’une image dise juste ce qu’il faut.",
    pd:  "Je suis un designer qui part de l’usage réel, teste tôt et itère vite pour que chaque parcours paraisse évident."
  };
  document.querySelectorAll('.audiences button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return;
      document.querySelectorAll('.audiences button').forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn);
      });
      if (pitch) pitch.textContent = btn.dataset.pitch || pitches[btn.dataset.aud];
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
toggleBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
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
  const wheel = () => isMobile() && (isHome || document.body.dataset.page === 'collabs');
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

/* --- Pages projet : sommaire flottant sous le menu --- */
document.querySelectorAll('.project-switch').forEach(sw => {
  const btn = sw.querySelector('.ps-current');
  const list = sw.querySelector('.ps-list');
  const close = () => { sw.classList.remove('open'); btn.setAttribute('aria-expanded', false); document.body.classList.remove('ps-open'); };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const open = sw.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    /* Mobile : la liste agrandit le bandeau flouté du haut (un seul et même menu) */
    document.body.style.setProperty('--ps-list-h', list.offsetHeight + 'px');
    document.body.classList.toggle('ps-open', open);
  });
  document.addEventListener('click', e => { if (!sw.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  sw.querySelectorAll('.ps-list a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault(); close();
    t.scrollIntoView({behavior:'smooth', block:'start'});
  }));
  /* Une fois accroché en haut (sous le menu), le bandeau flouté apparaît derrière */
  /* Une fois accroché, il passe en position fixe (comme la flèche) : il ne bouge plus avec l'effet élastique en bas de page.
     Un repère invisible garde sa place dans la page pour éviter tout saut. */
  const mark = document.createElement('div'); mark.className = 'ps-mark'; sw.before(mark);
  const stuck = () => {
    sw.classList.remove('is-fixed'); mark.style.height = '0px';
    const top = parseFloat(getComputedStyle(sw).top) || 0;
    const on = scrollY > 0 && mark.getBoundingClientRect().top <= top + .5;
    if (on) { mark.style.height = sw.offsetHeight + 'px'; sw.classList.add('is-fixed'); }
    document.body.classList.toggle('ps-stuck', on);
  };
  addEventListener('scroll', rafify(stuck), {passive:true}); addEventListener('resize', stuck); stuck();

  /* Le nom affiché suit la partie en cours (Sommaire tant qu'aucune partie n'est atteinte) */
  const label = sw.querySelector('.ps-label');
  const items = [...sw.querySelectorAll('.ps-list a[href^="#"]')].map(a => ({a, t: document.querySelector(a.getAttribute('href'))})).filter(o => o.t);
  let current = null;
  const spy = () => {
    const line = sw.getBoundingClientRect().bottom + innerHeight * .25;
    let best = null, bestTop = -Infinity;
    items.forEach(o => { const top = o.t.getBoundingClientRect().top; if (top <= line && top > bestTop) { bestTop = top; best = o; } });
    /* tout en bas de la page : la dernière partie visible gagne */
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
      const vis = items.filter(o => o.t.getBoundingClientRect().top < innerHeight);
      if (vis.length) best = vis.reduce((m, o) => o.t.getBoundingClientRect().top > m.t.getBoundingClientRect().top ? o : m);
    }
    if (best === current) return;
    current = best;
    items.forEach(o => { o.a.classList.toggle('current', o === best); o.a.parentElement.hidden = (o === best); });
    label.textContent = best ? best.a.textContent : 'Présentation';
    document.body.style.setProperty('--ps-list-h', sw.querySelector('.ps-list').offsetHeight + 'px');
    label.classList.remove('ps-swap'); void label.offsetWidth; label.classList.add('ps-swap');
  };
  addEventListener('scroll', rafify(spy), {passive:true}); addEventListener('resize', spy); addEventListener('load', spy); spy();
});

/* --- Menu burger ou sommaire ouvert : ils se referment dès qu'on fait défiler la page --- */
(function(){
  let y0 = scrollY;
  const watch = () => { y0 = scrollY; };
  document.addEventListener('click', () => setTimeout(watch, 0), true);
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - y0) < 8) return;
    if (document.body.classList.contains('menu-open')) setMenu(false);
    document.querySelectorAll('.project-switch.open').forEach(sw => {
      /* repli rapide quand on fait défiler la page */
      document.body.classList.add('ps-fast');
      clearTimeout(window.__psFastT); window.__psFastT = setTimeout(() => document.body.classList.remove('ps-fast'), 260);
      sw.classList.remove('open');
      sw.querySelector('.ps-current').setAttribute('aria-expanded', false);
      document.body.classList.remove('ps-open');
    });
    y0 = scrollY;
  }, {passive:true});
})();

/* --- Mobile : quand le menu burger est ouvert, la ligne de progression se pose en bas du panneau --- */
new MutationObserver(() => {
  if (document.body.classList.contains('menu-open'))
    document.body.style.setProperty('--nav-h', document.querySelector('.side-nav').getBoundingClientRect().height + 'px');
}).observe(document.body, {attributes:true, attributeFilter:['class']});

/* --- Mobile : menu burger ouvert → il se referme dès qu'on touche et fait glisser la page ailleurs --- */
(function(){
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, {passive:true});
  document.addEventListener('touchmove', e => {
    if (!document.body.classList.contains('menu-open')) return;
    if (e.target.closest('.side-nav, .menu-toggle')) return;
    const t = e.touches[0];
    if (Math.abs(t.clientY - sy) > 6 || Math.abs(t.clientX - sx) > 6) setMenu(false);
  }, {passive:true});
})();

/* --- Sommaire : pendant sa fermeture, la ligne remonte exactement au rythme du bandeau --- */
(function(){
  let was = document.body.classList.contains('ps-open'), t = 0;
  new MutationObserver(() => {
    const now = document.body.classList.contains('ps-open');
    if (was && !now) { document.body.classList.add('ps-closing'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('ps-closing'), 700); }
    was = now;
  }).observe(document.body, {attributes:true, attributeFilter:['class']});
})();

/* --- iPhone : après un « tirer pour recharger », la page peut se charger légèrement décalée vers le bas
   (le contenu passe sous le menu). Une fois la page affichée, on la ramène tout en haut si le décalage est petit. --- */
(function(){
  if (location.hash) return;
  const top = () => { if (scrollY > 0 && scrollY < 250 && !document.body.classList.contains('menu-open')) scrollTo({top:0, behavior:'instant'}); };
  addEventListener('pageshow', () => requestAnimationFrame(top));
  addEventListener('load', () => { requestAnimationFrame(top); setTimeout(top, 150); setTimeout(top, 500); });
})();

/* --- iPhone (Safari) : un vrai bandeau fixe noir collé en haut, que Safari reprend pour teinter la zone de l'heure --- */
(function(){
  const d = document.createElement('div'); d.className = 'sb-tint'; d.setAttribute('aria-hidden','true');
  document.body.prepend(d);
})();

/* --- Ordinateur, pages projet : petit aimant — quand le défilement s'arrête près du début d'une partie,
   la page s'y cale en douceur (Safari ignore presque l'aimant CSS « proximity ») --- */
(function(){
  if (!document.body.classList.contains('project-page')) return;
  const parts = [...document.querySelectorAll('.project-page .part, .project-page .type-specimen')];
  if (!parts.length) return;
  let t = 0, busy = false;
  addEventListener('scroll', () => {
    if (innerWidth <= 820 || busy) return;
    clearTimeout(t);
    t = setTimeout(() => {
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const zone = Math.min(200, innerHeight * .22);
      let best = null, bd = Infinity;
      parts.forEach(p => { const d = p.getBoundingClientRect().top - pad; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = p; } });
      if (!best || Math.abs(bd) < 2 || Math.abs(bd) > zone) return;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2 && bd > 0) return;
      busy = true;
      scrollBy({ top: bd, behavior: 'smooth' });
      setTimeout(() => { busy = false; }, 600);
    }, 160);
  }, { passive: true });
  addEventListener('wheel', () => { if (busy) busy = false; }, { passive: true });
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
  const TO = 'contact@corentinribezzo.fr';
  const status = form.querySelector('.cf-status');
  const fields = ['cf-nom', 'cf-email', 'cf-message'].map(id => document.getElementById(id));
  fields.forEach(f => f.addEventListener('input', () => f.classList.remove('cf-invalid')));
  // Compteur de caractères du message (limite fixée par maxlength)
  const msg = document.getElementById('cf-message'), count = document.getElementById('cf-count');
  if (msg && count) {
    const max = +msg.getAttribute('maxlength') || 1000;
    const upd = () => { count.textContent = msg.value.length + ' / ' + max; count.classList.toggle('is-full', msg.value.length >= max - 10); };
    msg.addEventListener('input', upd); upd();
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const [nom, email, message] = fields;
    if (!form.querySelector('input[name=sujet]:checked')) {
      const g = form.querySelector('.cf-subjects');
      g.classList.add('is-missing');
      status.textContent = 'Choisissez d’abord un thème.';
      g.querySelector('input').focus({preventScroll: true});
      g.scrollIntoView({block: 'center', behavior: 'smooth'});
      return;
    }
    const bad = fields.filter(f => !f.value.trim() || (f.type === 'email' && !f.checkValidity()));
    fields.forEach(f => f.classList.toggle('cf-invalid', bad.includes(f)));
    if (bad.length) {
      status.textContent = bad.includes(email) && email.value.trim() ? 'L’adresse e-mail ne semble pas valide.' : 'Merci de remplir tous les champs.';
      bad[0].focus();
      return;
    }
    const sujet = form.querySelector('input[name=sujet]:checked').value;
    const subject = sujet + ' — ' + nom.value.trim();
    const cal = document.getElementById('cal-inline');
    const rdv = cal && cal.dataset.rdv ? 'Rendez-vous proposé : ' + cal.dataset.rdv + '\n\n' : '';
    const body = rdv + message.value.trim() + '\n\n— \n' + nom.value.trim() + '\n' + email.value.trim();
    location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    status.textContent = 'Votre messagerie s’ouvre avec le message prêt à partir.';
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
  document.getElementById('contact-form').addEventListener('submit', () => { if (!checked()) run(); });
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

/* Page Contact : calendrier de prise de rendez-vous, fait main dans la DA du site.
   On choisit un jour (jours ouvrés à venir), puis un créneau ; la proposition est ajoutée au message envoyé.
   Recliquer sur le jour ou le créneau choisi le désélectionne. Aucun service extérieur, aucun cookie. */
(function(){
  const box = document.getElementById('cal-inline');
  if (!box) return;
  const SLOTS = ['9h', '10h', '11h', '14h', '15h', '16h', '17h'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const maxMonth = new Date(today.getFullYear(), today.getMonth() + 2, 1);
  let view = new Date(minMonth), day = null, slot = null;
  const fmtMonth = d => { const s = d.toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'}); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fmtDay = d => d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'});
  const same = (a, b) => a && b && a.getTime() === b.getTime();

  box.innerHTML = '<div class="cal-ui">' +
    '<div class="cal-month"><button type="button" class="cal-nav cal-prev" aria-label="Mois précédent">‹</button><span class="cal-title" aria-live="polite"></span><button type="button" class="cal-nav cal-next" aria-label="Mois suivant">›</button></div>' +
    '<div class="cal-grid" role="grid"></div>' +
    '<div class="cal-slots" hidden><p class="cal-sub">Choisir un créneau.</p><div class="cal-slot-list"></div></div>' +
    '<p class="cal-summary" aria-live="polite"></p></div>';
  const $ = s => box.querySelector(s);
  const grid = $('.cal-grid'), slots = $('.cal-slots'), list = $('.cal-slot-list'), summary = $('.cal-summary');

  const render = () => {
    $('.cal-title').textContent = fmtMonth(view);
    $('.cal-prev').disabled = view <= minMonth;
    $('.cal-next').disabled = view >= maxMonth;
    const y = view.getFullYear(), m = view.getMonth();
    const first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
    let h = ['L','M','M','J','V','S','D'].map(d => '<b aria-hidden="true">' + d + '</b>').join('');
    for (let i = 0; i < first; i++) h += '<i class="empty"></i>';
    for (let d = 1; d <= n; d++) {
      const date = new Date(y, m, d), wd = (date.getDay() + 6) % 7;
      const ok = wd < 5 && date > today;
      h += '<button type="button" class="cal-day' + (same(date, day) ? ' is-on' : '') + '" data-d="' + date.getTime() + '"' +
           (ok ? '' : ' disabled') + ' aria-pressed="' + same(date, day) + '" aria-label="' + fmtDay(date) + '">' + d + '</button>';
    }
    grid.innerHTML = h;
    slots.hidden = !day;
    list.innerHTML = SLOTS.map(t => '<button type="button" class="cal-slot' + (t === slot ? ' is-on' : '') + '" aria-pressed="' + (t === slot) + '">' + t + '</button>').join('');
    summary.textContent = day ? ('Rendez-vous proposé : ' + fmtDay(day) + (slot ? ', ' + slot : '') + '.') : '';
    box.dataset.rdv = day && slot ? fmtDay(day) + ', ' + slot : (day ? fmtDay(day) : '');
  };
  $('.cal-prev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  $('.cal-next').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  grid.addEventListener('click', e => {
    const b = e.target.closest('.cal-day'); if (!b || b.disabled) return;
    const d = new Date(+b.dataset.d);
    if (same(d, day)) { day = null; slot = null; } else { day = d; }
    render();
  });
  list.addEventListener('click', e => {
    const b = e.target.closest('.cal-slot'); if (!b) return;
    slot = (slot === b.textContent) ? null : b.textContent; render();
  });
  render();
})();

/* ===== Mode clair / sombre : bouton en dernière ligne du menu, choix mémorisé ===== */
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const btns = [...document.querySelectorAll('.theme-toggle')];
  if (!btns.length) return;
  const apply = (t) => {
    if (t === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
    if (meta) meta.content = t === 'light' ? '#ffffff' : '#000000';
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
