/* Essai du moteur de recherche : node tools/essai-recherche.cjs (178 recherches et la réponse attendue en tête ; « tout » pour les voir toutes) */
const M=require('../js/recherche.js');
const I=M.prepare(JSON.parse(require('fs').readFileSync(__dirname+'/../js/recherche-index.json','utf8')));
const T=`n|Noctalis
no|Noctalis
noc|Noctalis
noctalis|Noctalis
nocatlis|Noctalis
noktalis|Noctalis
noctalys|Noctalis
noctali|Noctalis
c|cr.;Contact;Collabs
co|Contact;Collabs
con|Contact
cr|cr.
cr.|cr.
contact|Contact
contacter|Contact
kontact|Contact
comment te contacter|Contact
écrire|Contact;E-mail
mail|E-mail;Contact
e-mail|E-mail
e mail|E-mail
email|E-mail
telephone|Contact
rdv|Contact
rendez vous|Contact
devis|Contact
prix|Contact
insta|Instagram
instagram|Instagram
instgram|Instagram
où trouver ton instagram|Instagram
linkedin|LinkedIn
linkdin|LinkedIn
réseaux|Instagram;LinkedIn
réseaux sociaux|Instagram;LinkedIn
cv|LinkedIn;Background
parcours|Background
formation|Background
expérience|Background;LinkedIn
logo|Logo>Noctalis
logos|Logo>Noctalis
logo noctalis|Logo>Noctalis
logo cr|cr.;Charte graphique
typo|Typographies
tipo|Typographies
police|Typographies
poppins|Typographies
funnel|Typographies
syne|Le projet>Noctalis
inter medium|Charte graphique
couleur|Charte graphique;Le projet>Noctalis
vert|Charte graphique
palette|Charte graphique;Le projet>Noctalis
carte|Carte de visite;Cartes de visite
cartes|Cartes de visite;Carte de visite
carte de visite|Carte de visite;Cartes de visite
carte visite elise|Cartes de visite>Ely Light Studio
carte noctalis|Cartes de visite>Noctalis
cartedevisite|Carte de visite
tshirt|T-shirt
t-shirt|T-shirt
t shirt|T-shirt
tee shirt|T-shirt
tee-shirt blanc|T-shirt
teeshirt|T-shirt
maillot|T-shirt
coton|T-shirt
blender|Le procédé
blendeur|Le procédé
3d|Le procédé;T-shirt;Carte de visite
illustrator|Le procédé
ilustrator|Le procédé
glb|Le procédé
webp|Le procédé
prompt|Le procédé
ia|Le procédé
intelligence artificielle|Le procédé
figma|Le projet
github|Le procédé;Le projet>cr.
vercel|Hébergeur;Le projet
photo|Ely Light Studio
photographe|Ely Light Studio
fotographe|Ely Light Studio
elise|Ely Light Studio
rouget|Ely Light Studio
ely|Ely Light Studio
elylight|Ely Light Studio
light studio|Ely Light Studio
boudoir|Site web>Ely Light Studio
portrait|Ely Light Studio;Site web>Ely Light Studio
sport|Site web>Ely Light Studio
narbonne|Noctalis
agence|Noctalis
stage|Noctalis;Recruteurs
thomas milhau|Site web>Noctalis;Cartes de visite>Noctalis
qr code|Carte de visite;Cartes de visite>Noctalis
qrcode|Carte de visite;Cartes de visite>Noctalis
cookies|Cookies
cookie|Cookies
rgpd|Politique de confidentialité;Vos droits
donnees|Données personnelles;Données du formulaire
données personnelles|Données personnelles
cnil|Vos droits
mentions|Mentions légales
mention legale|Mentions légales
confidentialité|Politique de confidentialité
confidencialite|Politique de confidentialité
hebergeur|Hébergeur
recruteur|Recruteurs
recrutement|Recruteurs
embaucher|Recruteurs;Contact
ux|Recruteurs;Product Designers
ui|Recruteurs;Product Designers
da|Directeurs artistiques
directeur artistique|Directeurs artistiques
direction artistique|Directeurs artistiques
product designer|Product Designers
projet|Collabs
projets|Collabs
derniers projets|Derniers projets
portfolio|Collabs
travaux|Collabs
collab|Collabs
kolab|Collabs
art|Art
digital|Digital
bien etre|Bien-être
bien-être|Bien-être
mii|Mii
charte|Charte graphique
charte graphique|Charte graphique
pdf|Charte graphique
brandbook|Charte graphique
accueil|Accueil
home|Accueil
corentin|Accueil;cr.;LinkedIn
corentin ribezzo|Accueil;cr.;LinkedIn
silence|Directeurs artistiques
négatif|T-shirt
galerie|Ely Light Studio
quadrillage|Logo>Noctalis
procédé|Le procédé
comment c'est fait|Le procédé
process|Le procédé
making of|Le procédé
site|Site web;À propos du site
site web|Site web
site noctalis|Site web>Noctalis;noctalis.digital
site internet|Site web
zzzzqx|∅
azerty|∅
toulon|∅
aide|∅
bonjour|∅
numéro|Contact
whatsapp|Contact
facebook|Instagram;LinkedIn
boutique|T-shirt
dm sans|Le projet>Noctalis
projets digital|Digital
projet noctalis|Le projet>Noctalis
cv pdf|LinkedIn;Background
supprimer mes données|Vos droits
qui a fait le site|Conception du site
cdi|Recruteurs
application mobile|Product Designers
animation|Le procédé
lgoo|Logo
crate|Carte de visite
conatct|Contact
ely ligth|Ely Light Studio
ux/ui|Recruteurs;Product Designers
prix t-shirt|T-shirt
stage noctalis|Noctalis
site d'elise|Site web>Ely Light Studio
montre moi le tshirt|T-shirt
comment faire un tshirt en 3d|T-shirt;Le procédé
où est l'agence|Noctalis`.split('\n').map(l=>l.split('|'));
let ko=0;
for(const [q,att] of T){const r=M.chercher(I,q);const b=r[0];const nom=b?b.t+(b.l?'>'+b.l:''):'∅';
 const ok=att==='∅'?!b:att.split(';').some(a=>a===nom||a===(b&&b.t));
 if(!ok)ko++;
 if(!ok||process.argv[2]==='tout')console.log((ok?'  ':'✗ ')+q.padEnd(26),'→',r.map(e=>e.t+(e.l?' ('+e.l+')':'')).join(' · ')||'rien',ok?'':'   attendu : '+att);}
console.log(`${T.length-ko}/${T.length} bonnes réponses en tête`);
