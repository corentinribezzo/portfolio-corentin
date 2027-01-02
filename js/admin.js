/* Espace admin : notes, messages, signatures, corbeille. Le serveur : api/admin.mjs */
(() => {
  const $ = s => document.querySelector(s), corps = document.body;
  const D = { notes: [], messages: [], signatures: [] };
  const etroit = matchMedia('(max-width:820px)');
  const el = (tag, o = {}, ...enfants) => {
    const e = document.createElement(tag);
    for (const k in o) k.startsWith('on') ? e.addEventListener(k.slice(2), o[k]) : k in e && k !== 'list' ? e[k] = o[k] : e.setAttribute(k, o[k]);
    e.append(...enfants.filter(x => x != null)); return e;
  };
  /* dessins des boutons : textes fixes du site, jamais un contenu reçu */
  const I = {
    poubelle: '<svg viewBox="0 0 18 18"><path class="plein" d="M4 6h10l-.7 8.6a1.5 1.5 0 0 1-1.5 1.4H6.2a1.5 1.5 0 0 1-1.5-1.4zM7 2h4l.7 1.3H15V5H3V3.300h3.300z"/></svg>',
    copie: '<svg viewBox="0 0 18 18"><path class="plein" d="M7 3h8v8H7zM3 7h3v5h5v3H3z"/></svg>',
    gauche: 'M3 5h12M3 9h7M3 13h10', centre: 'M3 5h12M6 9h6M4 13h10', droite: 'M3 5h12M8 9h7M5 13h10', plein: 'M3 5h12M3 9h12M3 13h12',
    liste: 'M7 5h8M7 9h8M7 13h8M3.500 5h.01M3.500 9h.01M3.500 13h.01', retour: 'M7 4L3 8l4 4M3 8h7a4 4 0 0 1 0 8H8', ok: 'M4 9.500l3.500 3.500L14 6'
  };
  const ico = n => I[n][0] === '<' ? I[n] : `<svg viewBox="0 0 18 18"><path d="${I[n]}"/></svg>`;
  const rond = (dessin, nom, clic, cl = '') => el('button', { type: 'button', className: 'rond ' + cl, innerHTML: I[dessin] ? ico(dessin) : dessin, 'aria-label': nom, title: nom, onclick: clic });

  /* ---------- échanges avec le serveur ---------- */
  async function api(action, d = {}, keepalive = false) {
    const debut = action === 'tout' && window.adminDebut; window.adminDebut = null;      // demande déjà partie (js/admin-debut.js)
    const r = await (debut || fetch('/api/admin', { method: 'POST', credentials: 'same-origin', keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...d }) }));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.erreur || 'serveur'), { code: r.status });
    return j;
  }
  let enCours = 0, efface;
  const dire = (t, ko = false) => { clearTimeout(efface); $('#etat').textContent = t; $('#etat').classList.toggle('ko', ko); if (t && !ko) efface = setTimeout(() => dire(''), 1500); };
  async function garder(action, d, keepalive) {
    enCours++;
    try { await api(action, d, keepalive); dire('Enregistré'); return true; }
    catch (e) {
      if (e.message === 'connexion') { dire('Session terminée : ouvrir un autre onglet pour se reconnecter', true); }
      else dire('Non enregistré', true);
      return false;
    } finally { enCours--; }
  }

  /* ---------- connexion ---------- */
  const INFO = { mdp: 'Mot de passe incorrect.', essais: 'Trop d’essais. Réessayer dans 15 minutes.', inactif: 'L’espace admin n’est pas encore activé.' };
  async function charger() {
    try { Object.assign(D, await api('tout')); } catch (e) {
      corps.dataset.etat = 'ferme'; montrerTout(false);
      $('#entree-info').textContent = e.message === 'connexion' ? '' : INFO[e.message] || 'Connexion impossible. Réessayer.';
      $('#entree button').disabled = e.message === 'inactif';
      if (!etroit.matches && !$('#mdp').value) $('#mdp').focus();
      return;
    }
    corps.dataset.etat = 'ouvert'; ouvrirDepart(); aller(location.hash.slice(1)); dessinerMessages(); horloge(); montrerTout(true);
  }
  /* la page apparaît entière ; on retient seulement « déjà connecté », jamais le contenu */
  function montrerTout(connecte) {
    try { connecte ? localStorage.setItem('admin-connecte', '1') : localStorage.removeItem('admin-connecte'); } catch {}
    document.documentElement.classList.remove('patience');
  }
  $('#entree').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('#entree button'); b.disabled = true; $('#entree-info').textContent = '';
    try { await api('entrer', { mdp: $('#mdp').value }); $('#mdp').value = ''; await charger(); }
    catch (x) { $('#entree-info').textContent = INFO[x.message] || 'Connexion impossible. Réessayer.'; $('#mdp').select(); }
    b.disabled = false;
  });
  $('#sortir').addEventListener('click', async () => { await vider(); try { await api('sortir'); } catch { return dire('Déconnexion impossible', true); } location.replace('/admin'); });

  /* ---------- onglets du haut ---------- */
  const VUES = ['notes', 'messages', 'reglages', 'corbeille'];
  function aller(v) {
    if (!VUES.includes(v)) v = 'notes';
    corps.dataset.vueActive = v; history.replaceState(null, '', v === 'notes' ? '/admin' : '#' + v);
    document.querySelectorAll('header [data-vue]').forEach(b => b.dataset.vue === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (v === 'corbeille') dessinerCorbeille();
    if (v === 'reglages') dessinerSignatures();
    if (v === 'messages') signature();
    compter();
  }
  document.querySelectorAll('header [data-vue]').forEach(b => b.addEventListener('click', () => aller(b.dataset.vue)));
  addEventListener('hashchange', () => corps.dataset.etat === 'ouvert' && aller(location.hash.slice(1)));
  function compter() {
    const n = D.messages.filter(m => !m.lu && !m.corbeille).length;
    $('#nb').textContent = n ? `(${n})` : '';
    $('#bac').classList.toggle('pleine', [...D.notes, ...D.messages].some(x => x.corbeille));
  }

  /* ---------- notes ---------- */
  const neuve = () => ({ id: crypto.randomUUID(), titre: '', html: '', cree: Date.now(), maj: Date.now(), corbeille: 0, brouillon: true });
  const vivantes = () => D.notes.filter(n => !n.corbeille).sort((a, b) => a.cree - b.cree);
  let ouvertes = [], derniere = 0;
  const retenir = () => { try { localStorage.setItem('admin-notes', JSON.stringify(ouvertes)); } catch {} };
  function ouvrirDepart() {
    let l = []; try { l = JSON.parse(localStorage.getItem('admin-notes')) || []; } catch {}
    ouvertes = l.filter(id => vivantes().some(n => n.id === id)).slice(0, 2); completer(); dessinerNotes();
  }
  function completer() {
    for (const n of vivantes()) if (ouvertes.length < 2 && !ouvertes.includes(n.id)) ouvertes.push(n.id);
    while (ouvertes.length < 2) { const n = neuve(); D.notes.push(n); ouvertes.push(n.id); }
  }
  function ouvrir(id) {
    let i = ouvertes.indexOf(id);
    if (etroit.matches) { ouvertes = [id, ...ouvertes.filter(x => x !== id)].slice(0, 2); i = 0; }
    else if (i < 0) { i = 1 - derniere; ouvertes[i] = id; }
    derniere = i; retenir(); dessinerNotes();
    if (!etroit.matches) document.querySelectorAll('.titre')[i]?.focus();
  }
  $('.plus').addEventListener('click', () => {
    const b = vivantes().find(n => n.brouillon && !n.titre && !n.html);
    const n = b || neuve(); if (!b) D.notes.push(n); ouvrir(n.id);
  });

  /* enregistrement tout seul, un instant après la dernière frappe */
  const attente = new Map();
  const note = id => D.notes.find(n => n.id === id);
  async function envoyer(n, keepalive) {
    clearTimeout(attente.get(n.id)); attente.delete(n.id);
    const { brouillon, ...v } = n;
    if (await garder('note', { note: v }, keepalive)) delete n.brouillon;
    else if (!attente.has(n.id)) attente.set(n.id, setTimeout(() => envoyer(n), 8000));   // échec : nouvel essai
  }
  const plusTard = n => { clearTimeout(attente.get(n.id)); attente.set(n.id, setTimeout(() => envoyer(n), 900)); };
  const vider = (k = false) => Promise.all([...attente.keys()].map(id => note(id) && envoyer(note(id), k && JSON.stringify(note(id)).length < 50000)));
  document.addEventListener('visibilitychange', () => document.hidden && vider(true));
  addEventListener('beforeunload', e => { if (attente.size || enCours) e.preventDefault(); });

  /* le contenu enregistré est nettoyé avant affichage : seules les mises en forme de la barre passent */
  const PERMIS = new Set('B STRONG I EM U UL OL LI BR DIV P SPAN'.split(' '));
  function propre(html) {
    const src = new DOMParser().parseFromString(html, 'text/html').body, out = document.createDocumentFragment();
    (function suite(de, vers) {
      for (const n of de.childNodes) {
        if (n.nodeType === 3) vers.append(n.data);
        else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|TEMPLATE)$/.test(n.tagName)) {
          let c = vers;
          if (PERMIS.has(n.tagName)) {
            c = document.createElement(n.tagName); vers.append(c);
            const t = parseInt(n.style.fontSize), a = n.style.textAlign || n.getAttribute('align');
            if (t >= 8 && t <= 120) c.style.fontSize = t + 'px';
            if (/^(left|center|right|justify)$/.test(a)) c.style.textAlign = a;
          }
          suite(n, c);
        }
      }
    })(src, out);
    return out;
  }
  const brut = html => { const d = el('div'); d.append(propre(html.replace(/<(br|\/div|\/p|\/li)[^>]*>/gi, '$&\n'))); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); };

  const extrait = n => n.titre || brut(n.html).split('\n')[0] || 'Titre';
  function dessinerOnglets() {
    $('.onglets').replaceChildren(...vivantes().map(n => el('button', { type: 'button', textContent: extrait(n), 'aria-pressed': (etroit.matches ? ouvertes[0] === n.id : ouvertes.includes(n.id)) + '', onclick: () => ouvrir(n.id) })));
  }
  function dessinerNotes() { $('.fiches').replaceChildren(...ouvertes.map((id, i) => fiche(note(id), i))); dessinerOnglets(); compter(); }
  etroit.addEventListener('change', dessinerOnglets);

  function fiche(n, i) {
    const change = () => { plusTard(n); dessinerOnglets(); };
    const titre = el('input', { className: 'titre', value: n.titre, placeholder: 'Titre', maxLength: 300, 'aria-label': 'Titre de la note', oninput: () => { n.titre = titre.value; change(); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); txt.focus(); } } });
    const txt = el('div', { className: 'corps', contentEditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Description de la note' });
    txt.append(propre(n.html));
    let taille = 20, plage = null, figee = false;   // figee : taille choisie, en attente de la prochaine frappe
    const lire = () => { if (!txt.textContent.trim() && !txt.querySelector('li')) txt.replaceChildren(); n.html = txt.innerHTML; change(); };
    txt.addEventListener('input', () => { polices(); figee = false; lire(); });
    txt.addEventListener('pointerdown', () => figee = false);
    txt.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
    txt.addEventListener('drop', e => e.preventDefault());
    /* la taille choisie passe par <font size=7>, aussitôt remplacé par la vraie taille */
    const polices = () => txt.querySelectorAll('font').forEach(f => {
      const s = el('span'); s.style.fontSize = taille + 'px'; const r = getSelection().rangeCount && getSelection().getRangeAt(0);
      const [a, ao, b, bo] = r ? [r.startContainer, r.startOffset, r.endContainer, r.endOffset] : [];
      s.append(...f.childNodes); s.querySelectorAll('span').forEach(x => x.style.fontSize = ''); f.replaceWith(s);
      if (a && txt.contains(a) && txt.contains(b)) getSelection().setBaseAndExtent(a, ao, b, bo);
    });
    const faire = (cmd, v) => {
      txt.focus(); if (plage) { const s = getSelection(); s.removeAllRanges(); s.addRange(plage); }
      document.execCommand('styleWithCSS', false, false); document.execCommand(cmd, false, v); polices(); lire(); voir();
    };
    const mode = (nom, dessin, cmd) => { const b = rond(dessin, nom, () => faire(cmd)); b.dataset.cmd = cmd; b.setAttribute('aria-pressed', 'false'); return b; };
    const nb = el('output', { textContent: '020' });
    const regler = d => { taille = Math.min(96, Math.max(10, taille + d)); figee = true; faire('fontSize', 7); montrer(); };
    const montrer = () => nb.textContent = String(taille).padStart(3, '0');
    const fl = (nom, d, p) => el('button', { type: 'button', 'aria-label': nom, innerHTML: `<svg viewBox="0 0 12 8"><path class="plein" d="${p}"/></svg>`, onclick: () => regler(d) });
    const copier = rond('copie', 'Copier la note', async () => { try { await navigator.clipboard.writeText([n.titre, brut(n.html)].filter(Boolean).join('\n\n')); copier.classList.add('fait'); setTimeout(() => copier.classList.remove('fait'), 1200); } catch { dire('Copie impossible', true); } }, 'fin');
    const barre = el('div', { className: 'barre', role: 'toolbar', 'aria-label': 'Mise en forme', onmousedown: e => e.preventDefault() },
      el('div', { className: 'taille' }, nb, el('span', {}, fl('Agrandir le texte', 2, 'M6 1l5 6H1z'), fl('Réduire le texte', -2, 'M6 7L1 1h10z'))),
      mode('Gras', 'G', 'bold'), mode('Italique', '<i>I</i>', 'italic'), mode('Souligné', '<u>S</u>', 'underline'),
      mode('Aligner à gauche', 'gauche', 'justifyLeft'), mode('Centrer', 'centre', 'justifyCenter'), mode('Aligner à droite', 'droite', 'justifyRight'), mode('Justifier', 'plein', 'justifyFull'), mode('Liste', 'liste', 'insertUnorderedList'),
      copier, rond('poubelle', 'Mettre la note à la corbeille', () => jeter(n), 'vert'));
    const voir = () => {
      const s = getSelection(); if (!s.rangeCount || !txt.contains(s.anchorNode)) return;
      plage = s.getRangeAt(0).cloneRange();
      barre.querySelectorAll('[data-cmd]').forEach(b => b.setAttribute('aria-pressed', document.queryCommandState(b.dataset.cmd) + ''));
      const p = s.anchorNode.nodeType === 3 ? s.anchorNode.parentElement : s.anchorNode;
      if (txt.textContent && !figee) { taille = Math.round(parseFloat(getComputedStyle(p).fontSize)); montrer(); }
    };
    const f = el('article', { className: 'fiche', onfocusin: () => derniere = i }, barre, titre, txt);
    f.voir = voir; return f;
  }
  document.addEventListener('selectionchange', () => document.querySelectorAll('.fiche').forEach(f => f.voir()));

  async function jeter(n) {
    clearTimeout(attente.get(n.id)); attente.delete(n.id);
    if (!n.titre && !brut(n.html) && n.brouillon) D.notes = D.notes.filter(x => x !== n);
    else { n.corbeille = Date.now(); envoyer(n); }
    ouvertes = ouvertes.filter(id => id !== n.id); completer(); retenir(); dessinerNotes();
  }

  /* ---------- messages ---------- */
  let choisi = null; const reponses = new Map();
  const simple = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const sujet = m => [m.theme, m.nom].filter(Boolean).join(' — ');
  const jour = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  function dessinerMessages() {
    const q = simple($('#q').value.trim());
    const recus = D.messages.filter(m => !m.corbeille).sort((a, b) => b.recu - a.recu);
    const l = recus.filter(m => !q || simple([m.nom, m.email, m.theme, m.date, m.message].join(' ')).includes(q));
    $('#cartes').replaceChildren(...l.map(m => el('button', { type: 'button', className: 'carte' + (m.lu ? ' lu' : ''), 'aria-pressed': (m === choisi) + '', 'aria-label': `${m.lu ? '' : 'Non lu. '}${m.nom}. ${m.message}`, onclick: () => lireMessage(m) }, el('span', { textContent: m.message || sujet(m) }))));
    if (!l.length) $('#cartes').append(el('p', { className: 'vide', textContent: recus.length ? 'Aucun résultat.' : 'Aucun message.' }));
    compter();
    const zone = $('.lecture'), rep = $('.reponse textarea'), b = $('.reponse button');
    rep.disabled = b.disabled = !choisi;
    rep.placeholder = choisi ? `Répondre au message de ${choisi.nom.split(' ')[0]}…` : 'Choisir un message.';
    rep.value = choisi ? reponses.get(choisi.id) || '' : '';
    if (!choisi) return zone.replaceChildren(el('p', { className: 'vide', textContent: recus.length ? 'Choisir un message.' : 'Les messages du formulaire de contact arriveront ici.' }));
    const m = choisi;
    zone.replaceChildren(rond('poubelle', 'Mettre le message à la corbeille', () => { m.corbeille = Date.now(); choisi = null; garder('message', { id: m.id, corbeille: m.corbeille }); dessinerMessages(); }, 'vert'),
      el('h2', { textContent: sujet(m) }),
      el('p', { className: 'qui' }, el('a', { href: 'mailto:' + encodeURIComponent(m.email).replace('%40', '@'), textContent: m.email }), el('br'), `Reçu le ${jour(m.recu)}`, m.date ? el('br') : null, m.date ? `Date souhaitée : ${m.date}` : null, m.repondu ? el('br') : null, m.repondu ? `Réponse préparée le ${jour(m.repondu)}` : null),
      el('p', { className: 'dit', textContent: m.message || 'Sans message.' }));
  }
  function lireMessage(m) { choisi = m; if (!m.lu) { m.lu = true; garder('message', { id: m.id, lu: true }); } dessinerMessages(); $('.lecture').scrollTop = 0; }
  $('#q').addEventListener('input', dessinerMessages);
  $('#vider').addEventListener('click', () => { $('#q').value = ''; dessinerMessages(); $('#q').focus(); });
  const signee = () => D.signatures.find(s => s.choisie)?.texte.trim() || '';
  const signature = () => $('.signe').textContent = signee();
  $('.reponse textarea').addEventListener('input', e => choisi && reponses.set(choisi.id, e.target.value));
  /* gratuit et sans service de plus : la réponse s'ouvre, prête à partir, dans la messagerie habituelle */
  $('.reponse').addEventListener('submit', e => {
    e.preventDefault(); const m = choisi, t = $('.reponse textarea').value.trim();
    if (!m || !t) return $('.reponse textarea').focus();
    const corpsMail = [t, signee()].filter(Boolean).join('\n\n');
    location.href = `mailto:${encodeURIComponent(m.email).replace('%40', '@')}?subject=${encodeURIComponent('Re: ' + sujet(m))}&body=${encodeURIComponent(corpsMail.replace(/\n/g, '\r\n'))}`;
    m.repondu = Date.now(); garder('message', { id: m.id, repondu: m.repondu }); dessinerMessages();
  });

  /* ---------- horloge (trotteuse verte) ---------- */
  function horloge() {
    if ($('#traits').childNodes.length) return;
    for (let i = 0; i < 12; i++) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M50 6v5'); p.setAttribute('transform', `rotate(${i * 30} 50 50)`); p.style.transformOrigin = '0 0'; $('#traits').append(p); }
    const tic = () => {
      const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
      $('#s').style.transform = `rotate(${s * 6}deg)`; $('#m').style.transform = `rotate(${m * 6}deg)`; $('#h').style.transform = `rotate(${h * 30}deg)`;
      setTimeout(tic, 1000 - d.getMilliseconds());
    }; tic();
  }

  /* ---------- signatures ---------- */
  let attSign; const sauverSign = () => { clearTimeout(attSign); attSign = setTimeout(() => garder('signatures', { signatures: D.signatures }), 700); };
  function dessinerSignatures() {
    $('#signatures').replaceChildren(...D.signatures.map(s => {
      const choix = rond('ok', 'Utiliser cette signature', () => { const v = !s.choisie; D.signatures.forEach(x => x.choisie = false); s.choisie = v; sauverSign(); dessinerSignatures(); });
      choix.setAttribute('aria-pressed', !!s.choisie + '');
      return el('div', { className: 'ligne' + (s.choisie ? ' choisie' : '') },
        el('textarea', { value: s.texte, maxLength: 2000, placeholder: 'Prénom, nom, coordonnées…', 'aria-label': 'Signature', oninput: e => { s.texte = e.target.value; sauverSign(); } }),
        choix, rond('poubelle', 'Supprimer la signature', () => { if (s.texte.trim() && !confirm('Supprimer cette signature ?')) return; D.signatures = D.signatures.filter(x => x !== s); sauverSign(); dessinerSignatures(); }, 'vert'));
    }));
    $('#signer').hidden = D.signatures.length >= 20;
  }
  $('#signer').addEventListener('click', () => { D.signatures.push({ id: crypto.randomUUID(), texte: '', choisie: !D.signatures.length }); dessinerSignatures(); $('#signatures .ligne:last-child textarea').focus(); });

  /* ---------- corbeille ---------- */
  function dessinerCorbeille() {
    const l = ['notes', 'messages'].flatMap(t => D[t].filter(x => x.corbeille).map(x => [t, x])).sort((a, b) => b[1].corbeille - a[1].corbeille);
    $('#jetes').replaceChildren(...l.map(([t, x]) => el('div', { className: 'ligne' },
      el('p', {}, el('small', { textContent: t === 'notes' ? 'Note' : 'Message' }), t === 'notes' ? extrait(x) : sujet(x)),
      rond('retour', 'Restaurer', async () => { x.corbeille = 0; if (t === 'notes') { await envoyer(x); dessinerNotes(); } else { await garder('message', { id: x.id, corbeille: 0 }); dessinerMessages(); } dessinerCorbeille(); }),
      rond('poubelle', 'Effacer pour de bon', async () => { if (!confirm('Effacer pour de bon ? Impossible de revenir en arrière.')) return; if (await garder('effacer', { type: t, id: x.id })) { D[t] = D[t].filter(y => y !== x); dessinerCorbeille(); compter(); } }, 'vert'))));
    if (!l.length) $('#jetes').append(el('p', { className: 'vide', textContent: 'Vide.' }));
  }

  /* ---------- quitter : la page se ferme comme une fenêtre, l'accueil apparaît derrière ---------- */
  const calme = matchMedia('(prefers-reduced-motion:reduce)');
  document.querySelectorAll('a[href="/"]').forEach(a => a.addEventListener('click', async e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || calme.matches) return;
    e.preventDefault(); await vider();
    if ('onpagereveal' in window) { try { sessionStorage.setItem('sortie-admin', '1'); } catch {} }
    else await corps.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.86)', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.3,0,.6,1)', fill: 'forwards' }).finished;
    location.href = '/';
  }));
  addEventListener('pageshow', e => e.persisted && corps.getAnimations().forEach(x => x.cancel()));

  charger();
})();
