/* Espace admin : une seule adresse, une action par demande. Tout sauf « entrer » et « sortir » exige d'être connecté. */
import { actif, redis, json, lire, tropDEssais, bonMotDePasse, cookieOuvert, cookieFerme, connecte } from './_commun.mjs';

const GARDE = 30 * 86400000;                       // corbeille : 30 jours
const ID = /^[\w-]{8,40}$/;
const texte = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const date = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

async function tout() {
  const [notes, messages, signatures] = await redis(['HVALS', 'notes'], ['HVALS', 'messages'], ['GET', 'signatures']);
  const out = { notes: notes.map(JSON.parse), messages: messages.map(JSON.parse), signatures: signatures ? JSON.parse(signatures) : [] };
  const menage = [];
  for (const t of ['notes', 'messages']) out[t] = out[t].filter(x => {
    if (!x.corbeille || Date.now() - x.corbeille < GARDE) return true;
    menage.push(['HDEL', t, x.id]); return false;
  });
  if (menage.length) await redis(...menage);
  return out;
}

const actions = {
  tout,
  async note({ note: n }) {
    if (!n || !ID.test(n.id)) return null;
    const v = { id: n.id, titre: texte(n.titre, 300), html: texte(n.html, 200000), cree: date(n.cree) || Date.now(), maj: Date.now(), corbeille: date(n.corbeille) };
    await redis(['HSET', 'notes', v.id, JSON.stringify(v)]);
    return {};
  },
  /* un message reçu ne se réécrit pas : seuls changent lu, répondu et corbeille */
  async message({ id, lu, repondu, corbeille }) {
    if (!ID.test(id)) return null;
    const [m] = await redis(['HGET', 'messages', id]);
    if (!m) return null;
    const v = JSON.parse(m);
    if (lu !== undefined) v.lu = !!lu;
    if (repondu !== undefined) v.repondu = date(repondu);
    if (corbeille !== undefined) v.corbeille = date(corbeille);
    await redis(['HSET', 'messages', id, JSON.stringify(v)]);
    return {};
  },
  async effacer({ type, id }) {
    if (!['notes', 'messages'].includes(type) || !ID.test(id)) return null;
    await redis(['HDEL', type, id]);
    return {};
  },
  async signatures({ signatures: l }) {
    if (!Array.isArray(l) || l.length > 20) return null;
    const v = l.filter(s => s && ID.test(s.id)).map(s => ({ id: s.id, texte: texte(s.texte, 2000), choisie: !!s.choisie }));
    await redis(['SET', 'signatures', JSON.stringify(v)]);
    return {};
  }
};

export async function POST(req) {
  if (!actif()) return json(503, { erreur: 'inactif' });
  const d = await lire(req, 400000);
  if (!d) return json(400, { erreur: 'demande' });
  try {
    if (d.action === 'sortir') return json(200, {}, { 'Set-Cookie': cookieFerme });
    if (d.action === 'entrer') {
      if (await tropDEssais(req, 'entrer', 8, 900)) return json(429, { erreur: 'essais' });
      return bonMotDePasse(d.mdp) ? json(200, {}, { 'Set-Cookie': cookieOuvert() }) : json(401, { erreur: 'mdp' });
    }
    if (!connecte(req)) return json(401, { erreur: 'connexion' });
    const r = Object.hasOwn(actions, d.action) ? await actions[d.action](d) : null;
    return r ? json(200, r) : json(400, { erreur: 'demande' });
  } catch (e) {
    console.error(e.message);
    return json(502, { erreur: 'base' });
  }
}
