/* Espace admin, avant l'affichage : tout doit apparaître d'un coup.
   Pas encore connecté : la page de connexion s'affiche tout de suite, entière.
   Déjà connecté sur ce navigateur : les données sont demandées ici, avant même la page, qui s'affiche entière dès qu'elles arrivent. */
(() => {
  let deja = false; try { deja = localStorage.getItem('admin-connecte') === '1'; } catch {}
  if (deja) document.documentElement.classList.add('patience');
  window.adminDebut = fetch('/api/admin', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{"action":"tout"}' });
  window.adminDebut.catch(() => {});
})();
