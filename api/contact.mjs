/* Formulaire de contact : garde une copie du message pour l'espace admin.
   L'e-mail, lui, continue de partir par FormSubmit (js/main.js) : si cette copie échoue, rien n'est perdu. */
import { randomUUID } from 'node:crypto';
import { actif, redis, json, lire, tropDEssais } from './_commun.mjs';

const t = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
export async function POST(req) {
  if (!actif()) return json(503, { erreur: 'inactif' });
  const d = await lire(req, 8000);
  const m = d && { id: randomUUID(), recu: Date.now(), nom: t(d.nom, 200), email: t(d.email, 254), theme: t(d.theme, 100), date: t(d.date, 100), message: t(d.message, 1000), lu: false, repondu: 0, corbeille: 0 };
  if (!m || !m.nom || !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]{2,}$/.test(m.email)) return json(400, { erreur: 'demande' });
  try {
    if (await tropDEssais(req, 'contact', 5, 3600)) return json(429, { erreur: 'essais' });
    const [n] = await redis(['HLEN', 'messages']);
    if (n >= 2000) return json(507, { erreur: 'plein' });
    await redis(['HSET', 'messages', m.id, JSON.stringify(m)]);
    return json(200, {});
  } catch (e) { console.error(e.message); return json(502, { erreur: 'base' }); }
}
