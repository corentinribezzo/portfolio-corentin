/* Index de la recherche du site.
   Lit toutes les pages HTML et en tire js/recherche-index.json, que la loupe (js/recherche.js) charge à l'ouverture.
   Lancé automatiquement à chaque mise en ligne (vercel.json, « buildCommand ») ; à la main : node tools/index-recherche.mjs

   Dans les pages, chaque élément à retrouver porte ses propres repères :
     data-recherche="Titre"   le nom affiché dans les suggestions (sur <main> : la page elle-même)
     data-alias="…, …"        autres noms possibles (séparés par des virgules), qui comptent autant que le titre
     data-mots="…"            mots proches, jamais affichés
     data-extrait="…"         texte affiché sous la meilleure suggestion (sinon : le texte de l'élément)
     data-lieu="…"            où ça se trouve (sinon : le titre de la page) ; data-court sur <main> : titre abrégé
     data-lien="…"            adresse à ouvrir (sinon : la page + l'id de l'élément, ou le href du lien)
     data-ancre="…"           pour un bouton de filtre : ce qui suit le # dans l'adresse
     data-texte               dans un élément repéré : seul ce texte compte
     data-phrase              sur un titre qui est une vraie phrase (page Background) : elle peut être affichée comme le reste du texte
     data-poids="0.8"         sur <main> : page moins importante (pages légales), ses réponses passent après les autres
   Une page sans aucun repère est quand même trouvée, par son titre et son texte.
   Les pages marquées « noindex » (essais, confirmation d'envoi) sont ignorées. */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = join(RACINE, 'js', 'recherche-index.json');
const IGNORE = new Set(['node_modules', '_test', '_reserve', 'tools', '.git', '.vercel', '.github', 'docs', 'img', 'js', 'css', 'fonts', 'models']);

/* ---------- lecture du HTML (petit analyseur, sans dépendance) ---------- */
const VIDES = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', mdash: '—', ndash: '–', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', copy: '©' };
const entites = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e] ?? m);

function lire(html) {
  const doc = { tag: '#doc', a: {}, n: [], p: null };
  let ici = doc, i = 0;
  while (i < html.length) {
    if (html[i] !== '<') {
      let j = html.indexOf('<', i); if (j < 0) j = html.length;
      ici.n.push(entites(html.slice(i, j))); i = j; continue;
    }
    if (html.startsWith('<!--', i)) { const j = html.indexOf('-->', i + 4); i = j < 0 ? html.length : j + 3; continue; }
    if (html[i + 1] === '!') { i = html.indexOf('>', i) + 1; continue; }
    // fin de la balise : le premier « > » hors guillemets
    let j = i + 1, q = '';
    for (; j < html.length; j++) { const c = html[j]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; }
    const brut = html.slice(i + 1, j); i = j + 1;
    if (brut[0] === '/') {
      const t = brut.slice(1).trim().toLowerCase();
      let x = ici; while (x.p && x.tag !== t) x = x.p;
      if (x.p) ici = x.p;
      continue;
    }
    const tag = brut.match(/^[^\s/>]+/)[0].toLowerCase(), a = {};
    for (const m of brut.slice(tag.length).matchAll(/([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)) a[m[1].toLowerCase()] = entites(m[2] ?? m[3] ?? m[4] ?? '');
    const el = { tag, a, n: [], p: ici }; ici.n.push(el);
    if (tag === 'script' || tag === 'style') { const f = html.toLowerCase().indexOf('</' + tag, i); i = f < 0 ? html.length : html.indexOf('>', f) + 1; continue; }
    if (!VIDES.has(tag) && !brut.endsWith('/')) ici = el;
  }
  return doc;
}
const tous = (el, ok, out = []) => { for (const c of el.n) if (typeof c !== 'string') { if (ok(c)) out.push(c); tous(c, ok, out); } return out; };
const net = s => s.replace(/\s+/g, ' ').replace(/\s+([.,…])(?=\s|$)/g, '$1').trim();

/* ---------- texte d'un élément : phrases d'abord, descriptions des images ensuite ---------- */
const HORS = new Set(['script', 'style', 'svg', 'template', 'noscript', 'button', 'input', 'select', 'textarea', 'nav']);
const TITRES = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'dt', 'legend', 'figcaption']);
const LIGNE = new Set(['span', 'a', 'em', 'strong', 'b', 'i', 'mark', 'small']);
function contenu(racine) {
  const phrases = [], images = [], titres = [];
  const choisis = tous(racine, e => 'data-texte' in e.a);
  let bloc = '';
  const fin = () => { const t = net(bloc); if (t) phrases.push(t); bloc = ''; };
  const brut = e => net(e.n.map(c => typeof c === 'string' ? c : c.tag === 'svg' ? '' : brut(c)).join(' '));
  const va = e => {
    for (const c of e.n) {
      if (typeof c === 'string') { bloc += c; continue; }
      if (HORS.has(c.tag) || 'hidden' in c.a || c.a['data-recherche'] !== undefined) continue;
      if (c.tag === 'img') { if (c.a.alt) images.push(net(c.a.alt)); continue; }
      if (c.tag === 'br') { bloc += ' '; continue; }
      if (TITRES.has(c.tag) && !('data-texte' in c.a) && !('data-phrase' in c.a)) { titres.push(brut(c)); continue; }
      if (LIGNE.has(c.tag) && c.a.role !== 'option') { va(c); continue; }
      fin(); va(c); fin();
    }
  };
  if (choisis.length) choisis.forEach(e => { fin(); bloc = brut(e); fin(); }); else { va(racine); fin(); }
  const morceaux = [...phrases, ...images].filter(t => !/^\d+$/.test(t));                 // (sans les numéros des légendes)
  const point = t => /[.!?…:»]$/.test(t) ? t : t + '.';
  return { texte: morceaux.length > 1 ? morceaux.map(point).join(' ') : morceaux[0] || '', titres: titres.filter(Boolean) };
}

/* ---------- les pages ---------- */
const fichiers = [];
(function parcourir(d) {
  for (const f of readdirSync(join(RACINE, d), { withFileTypes: true })) {
    if (f.isDirectory()) { if (!IGNORE.has(f.name) && f.name[0] !== '.') parcourir(join(d, f.name)); }
    else if (f.name.endsWith('.html')) fichiers.push(join(d, f.name).replace(/\\/g, '/'));
  }
})('.');
const adresse = f => '/' + f.replace(/^\.\//, '').replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '').replace(/\/$/, '');
const ORDRE = ['/', '/collabs', '/background', '/contact'];
const rang = u => { const i = ORDRE.indexOf(u); return i < 0 ? (u.startsWith('/collabs/') ? 10 : 20) : i; };
const pages = fichiers.map(f => ({ f, u: adresse(f) })).sort((a, b) => rang(a.u) - rang(b.u) || a.u.localeCompare(b.u));

const index = [];
for (const { f, u } of pages) {
  const doc = lire(readFileSync(join(RACINE, f), 'utf8'));
  if (tous(doc, e => e.tag === 'meta' && e.a.name === 'robots' && /noindex/i.test(e.a.content || '')).length) continue;
  const main = tous(doc, e => e.tag === 'main')[0] || tous(doc, e => e.tag === 'body')[0];
  if (!main) continue;
  const h1 = tous(doc, e => e.tag === 'h1')[0], title = tous(doc, e => e.tag === 'title')[0];
  const nom = main.a['data-recherche'] || (h1 && net(contenu({ n: [{ tag: 'p', a: {}, n: h1.n }] }).texte.replace(/\.$/, ''))) || (title && net(title.n.join('')).split(' — ')[0]) || u;
  const entree = (el, page) => {
    const c = contenu(el), a = el.a, href = a.href;
    const ancre = a['data-ancre'] || a.id;
    let lien = a['data-lien'] || (el.tag === 'a' && href) || (page ? u : ancre ? u + '#' + ancre : u);
    if (lien[0] === '#') lien = u + lien;
    const t = page ? nom : a['data-recherche'];
    const extrait = a['data-extrait'] || a['data-pitch'], x = net(extrait || c.texte);
    const y = extrait && c.texte !== t ? c.texte : '';                                    // texte cherché mais jamais affiché
    const m = net([a['data-mots'], ...c.titres.filter(z => z !== t)].filter(Boolean).join(' '));
    const e = { t, l: a['data-lieu'] ?? (page ? '' : main.a['data-court'] || nom), u: lien, x };
    if (a['data-alias']) e.a = a['data-alias'].split(',').map(net).filter(Boolean);
    if (m) e.m = m;
    if (y) e.y = y;
    if (page) e.p = 1;
    if (+main.a['data-poids']) e.k = +main.a['data-poids'];
    return e;
  };
  const laPage = entree(main, true);
  const parties = tous(doc, e => e.a['data-recherche'] !== undefined && e !== main).map(e => entree(e, false));
  // page sans texte à elle : on reprend celui de sa partie « Le projet » (pages projet), sinon celui de sa première partie
  if (laPage.x.length < 12) laPage.x = (parties.find(e => e.u.endsWith('#projet')) || parties[0] || laPage).x;
  index.push(laPage, ...parties);
}
writeFileSync(SORTIE, '[\n' + index.map(e => JSON.stringify(e)).join(',\n') + '\n]\n');
console.log(`Recherche : ${index.length} entrées, ${pages.length} pages lues → js/recherche-index.json`);
