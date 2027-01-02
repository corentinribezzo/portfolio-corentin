/* Outils communs à l'espace admin : base de données (Upstash Redis, par simples requêtes), connexion, réponses.
   Deux réglages à faire dans Vercel, jamais dans ce dépôt :
     ADMIN_MOT_DE_PASSE                    le mot de passe (12 caractères minimum)
     KV_REST_API_URL / KV_REST_API_TOKEN   ajoutés tout seuls quand la base Upstash est reliée au projet
   Tant qu'il en manque un, tout reste fermé. */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const URL_BASE = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const JETON = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const MDP = () => process.env.ADMIN_MOT_DE_PASSE || '';
export const actif = () => !!(URL_BASE() && JETON() && MDP().length >= 12);

export async function redis(...commandes) {
  const r = await fetch(URL_BASE().replace(/\/$/, '') + '/pipeline', {
    method: 'POST', headers: { Authorization: 'Bearer ' + JETON(), 'Content-Type': 'application/json' }, body: JSON.stringify(commandes)
  });
  if (!r.ok) throw new Error('base ' + r.status);
  const l = await r.json();
  const ko = l.find(x => x.error);
  if (ko) throw new Error('base : ' + ko.error);
  return l.map(x => x.result);
}

export const json = (code, corps, entetes = {}) => new Response(JSON.stringify(corps), {
  status: code, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...entetes }
});

/* la demande doit venir du site lui-même, en JSON, et rester petite */
export async function lire(req, max) {
  const o = req.headers.get('origin');
  const h = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let hote = ''; try { hote = new URL(o).host; } catch {}
  if (!hote || hote !== h || !/^application\/json/.test(req.headers.get('content-type') || '')) return null;
  const t = await req.text();
  if (t.length > max) return null;
  try { const d = JSON.parse(t); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; }
}

/* nombre d'essais par visiteur ; l'adresse IP n'est jamais gardée en clair, et s'efface à la fin du délai */
export async function tropDEssais(req, nom, max, secondes) {
  const ip = req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '?';
  const cle = `essais:${nom}:${createHmac('sha256', JETON()).update(ip).digest('hex').slice(0, 24)}`;
  const [, n] = await redis(['SET', cle, 0, 'EX', secondes, 'NX'], ['INCR', cle]);
  return n > max;
}

/* ---------- connexion : un cookie signé, illisible par la page, valable 30 jours ---------- */
const COOKIE = '__Host-admin', DUREE = 30 * 86400;
const h = s => createHash('sha256').update(s).digest();
const signer = t => createHmac('sha256', h(MDP() + '\n' + JETON())).update(t).digest('base64url');
const egal = (a, b) => timingSafeEqual(h(a), h(b));
export const bonMotDePasse = m => typeof m === 'string' && egal(m, MDP());
export const cookieOuvert = () => {
  const fin = String(Math.floor(Date.now() / 1000) + DUREE);
  return `${COOKIE}=${fin}.${signer(fin)}; Path=/; Max-Age=${DUREE}; HttpOnly; Secure; SameSite=Strict`;
};
export const cookieFerme = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
export function connecte(req) {
  const c = (req.headers.get('cookie') || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  if (!c) return false;
  const [fin, s] = c.slice(COOKIE.length + 1).split('.');
  return !!s && egal(s, signer(fin)) && +fin > Date.now() / 1000;
}
