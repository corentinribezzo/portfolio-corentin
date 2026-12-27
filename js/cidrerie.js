/* La Cidrerie de la Baleine : l'interface du projet de BTS (C et XForms), jouable dans la page.
   Tout est dessiné sur une toile de 800 × 480, à partir des images du programme d'origine : fonds, boutons au repos, survolés
   et enfoncés, chiffres, cadrans et lettres sont ceux du vrai programme. La toile est ensuite agrandie ou réduite d'un bloc.
   Le comportement suit interface.c : mêmes écrans, mêmes règles d'enregistrement. La carte électronique est simulée,
   comme dans bouchon.c ; la base de données est en mémoire et repart de zéro à chaque visite. */
const DONNEES = {"pieces":{"n0":[0,0,124,228],"n1":[124,0,124,228],"n2":[248,0,124,228],"n3":[372,0,124,228],"n4":[496,0,124,228],"n5":[620,0,124,228],"n6":[744,0,124,228],"n7":[868,0,124,228],"n8":[0,228,124,228],"n9":[124,228,124,228],"recolte-ok":[248,228,165,130],"recolte-imp":[413,228,165,130],"fleche-h":[578,228,130,130],"fleche-d":[708,228,130,130],"r-h":[838,228,66,130],"r-d":[904,228,66,130],"r2-h":[0,456,66,130],"r2-d":[66,456,66,130],"msg":[132,456,400,124],"accueil-sac":[532,456,130,110],"accueil-roue":[662,456,130,110],"accueil-bouteille":[792,456,130,110],"accueil-thermo":[0,586,130,110],"gestion-non":[130,586,140,110],"gestion-oui":[270,586,150,110],"admin-plus":[420,586,145,100],"admin-loupe":[565,586,145,100],"admin-gens":[0,696,310,100],"c-h":[310,696,40,100],"c-d":[350,696,40,100],"c2-h":[390,696,40,100],"c2-d":[430,696,40,100],"recolte-retour":[470,696,140,60],"admin-ok":[610,696,150,60],"admin-retour":[760,696,150,60],"campagne-ok":[0,796,150,60],"gestion-ok":[150,796,150,60],"liste":[300,796,168,60],"listeh":[468,796,168,60]},"lettres":{"10":{"32":[3],"33":[3,0,0,1,10,1,-10],"34":[4,2,0,2,3,1,-10],"35":[6,5,0,6,10,0,-10],"36":[6,12,0,6,12,0,-10],"37":[10,19,0,10,10,0,-10],"38":[8,30,0,6,10,1,-10],"39":[2,37,0,1,3,1,-10],"40":[4,39,0,2,12,1,-10],"41":[4,42,0,3,12,0,-10],"42":[4,46,0,3,4,1,-10],"43":[7,50,0,5,7,1,-7],"44":[3,56,0,1,3,1,-1],"45":[4,58,0,2,1,1,-4],"46":[3,61,0,1,1,1,-1],"47":[3,63,0,3,10,0,-10],"48":[6,67,0,6,10,0,-10],"49":[6,74,0,3,10,1,-10],"50":[6,78,0,6,10,0,-10],"51":[6,85,0,6,10,0,-10],"52":[6,92,0,6,9,0,-9],"53":[6,99,0,6,10,0,-10],"54":[6,106,0,6,10,0,-10],"55":[6,113,0,5,10,1,-10],"56":[6,119,0,6,10,0,-10],"57":[6,126,0,6,10,0,-10],"58":[3,133,0,1,7,1,-7],"59":[3,135,0,1,9,1,-7],"60":[7,137,0,5,6,1,-6],"61":[7,143,0,5,4,1,-5],"62":[7,149,0,5,6,1,-6],"63":[6,155,0,5,10,1,-10],"64":[12,161,0,11,12,0,-10],"65":[8,173,0,7,10,0,-10],"66":[8,181,0,6,10,1,-10],"67":[8,188,0,7,10,1,-10],"68":[8,196,0,7,10,1,-10],"69":[8,204,0,6,10,1,-10],"70":[7,211,0,6,10,1,-10],"71":[9,218,0,7,10,1,-10],"72":[8,226,0,6,10,1,-10],"73":[3,233,0,1,10,1,-10],"74":[6,235,0,5,10,0,-10],"75":[8,241,0,6,10,1,-10],"76":[6,248,0,5,10,1,-10],"77":[9,254,0,8,10,1,-10],"78":[8,263,0,6,10,1,-10],"79":[9,270,0,8,10,0,-10],"80":[8,279,0,6,10,1,-10],"81":[9,286,0,8,10,0,-10],"82":[8,295,0,7,10,1,-10],"83":[8,303,0,6,10,1,-10],"84":[7,310,0,7,10,0,-10],"85":[8,318,0,6,10,1,-10],"86":[8,325,0,7,10,0,-10],"87":[11,333,0,10,10,0,-10],"88":[8,344,0,6,10,1,-10],"89":[8,351,0,7,10,0,-10],"90":[7,359,0,7,10,0,-10],"91":[3,367,0,2,13,1,-10],"92":[3,370,0,3,10,0,-10],"93":[3,374,0,2,13,0,-10],"94":[5,377,0,4,6,1,-10],"95":[6,382,0,7,1,0,2],"96":[4,390,0,1,2,1,-10],"97":[6,392,0,5,7,1,-7],"98":[6,398,0,5,10,1,-10],"99":[6,404,0,5,7,0,-7],"100":[6,410,0,6,10,0,-10],"101":[6,417,0,6,7,0,-7],"102":[3,424,0,3,10,0,-10],"103":[6,428,0,5,10,0,-7],"104":[6,434,0,5,10,1,-10],"105":[3,440,0,1,10,1,-10],"106":[3,442,0,2,13,0,-10],"107":[6,445,0,4,10,1,-10],"108":[3,450,0,1,10,1,-10],"109":[9,452,0,8,7,1,-7],"110":[6,461,0,5,7,1,-7],"111":[6,467,0,6,7,0,-7],"112":[6,474,0,5,10,1,-7],"113":[6,480,0,6,10,0,-7],"114":[4,487,0,3,7,1,-7],"115":[6,491,0,5,7,0,-7],"116":[3,497,0,3,9,0,-9],"117":[6,501,0,5,7,1,-7],"118":[6,507,0,5,7,0,-7],"119":[8,0,34,8,7,0,-7],"120":[6,9,34,5,7,0,-7],"121":[6,15,34,5,10,0,-7],"122":[6,21,34,5,7,0,-7],"123":[4,27,34,3,13,0,-10],"124":[3,31,34,1,13,1,-10],"125":[4,33,34,3,13,0,-10],"126":[7,37,34,5,3,1,-6],"160":[3],"161":[4,43,34,1,10,1,-7],"162":[6,45,34,5,10,1,-8],"163":[6,51,34,6,10,0,-10],"164":[6,58,34,5,5,1,-7],"165":[6,64,34,5,9,1,-9],"166":[3,70,34,1,13,1,-10],"167":[6,72,34,5,13,1,-10],"168":[4,78,34,3,1,0,-10],"169":[8,82,34,9,10,0,-10],"170":[4,92,34,4,6,0,-10],"171":[6,97,34,4,4,1,-6],"172":[7,102,34,6,4,0,-5],"173":[3,109,34,2,1,1,-4],"174":[8,112,34,9,10,0,-10],"175":[4,122,34,3,1,0,-9],"176":[5,126,34,3,4,1,-9],"177":[7,130,34,5,9,1,-9],"178":[3,136,34,4,6,0,-10],"179":[3,141,34,4,6,0,-10],"180":[4,146,34,2,2,1,-10],"181":[6,149,34,5,10,1,-7],"182":[6,155,34,5,12,1,-10],"183":[3,161,34,1,1,1,-4],"184":[4,163,34,3,2,0,1],"185":[3,167,34,1,5,1,-9],"186":[4,169,34,4,6,0,-10],"187":[6,174,34,4,4,1,-6],"188":[9,179,34,8,10,1,-10],"189":[9,188,34,9,10,0,-10],"190":[9,198,34,9,10,0,-10],"191":[7,208,34,5,10,1,-7],"192":[8,214,34,7,13,0,-13],"193":[8,222,34,7,13,0,-13],"194":[8,230,34,7,13,0,-13],"195":[8,238,34,7,13,0,-13],"196":[8,246,34,7,12,0,-12],"197":[8,254,34,7,13,0,-13],"198":[11,262,34,11,10,0,-10],"199":[8,274,34,7,13,1,-10],"200":[8,282,34,6,13,1,-13],"201":[8,289,34,6,13,1,-13],"202":[8,296,34,6,13,1,-13],"203":[8,303,34,6,12,1,-12],"204":[3,310,34,2,13,0,-13],"205":[3,313,34,2,13,1,-13],"206":[3,316,34,3,13,0,-13],"207":[3,320,34,3,12,0,-12],"208":[8,324,34,8,10,0,-10],"209":[8,333,34,6,13,1,-13],"210":[9,340,34,8,13,0,-13],"211":[9,349,34,8,13,0,-13],"212":[9,358,34,8,13,0,-13],"213":[9,367,34,8,12,0,-12],"214":[9,376,34,8,12,0,-12],"215":[7,385,34,4,5,1,-6],"216":[9,390,34,8,10,0,-10],"217":[8,399,34,6,13,1,-13],"218":[8,406,34,6,13,1,-13],"219":[8,413,34,6,13,1,-13],"220":[8,420,34,6,12,1,-12],"221":[8,427,34,7,13,0,-13],"222":[8,435,34,6,10,1,-10],"223":[7,442,34,5,10,1,-10],"224":[6,448,34,5,10,1,-10],"225":[6,454,34,5,10,1,-10],"226":[6,460,34,5,10,1,-10],"227":[6,466,34,5,10,1,-10],"228":[6,472,34,5,10,1,-10],"229":[6,478,34,5,10,1,-10],"230":[10,484,34,10,7,0,-7],"231":[6,495,34,5,10,0,-7],"232":[6,501,34,6,10,0,-10],"233":[6,0,68,6,10,0,-10],"234":[6,7,68,6,10,0,-10],"235":[6,14,68,6,10,0,-10],"236":[3,21,68,2,10,0,-10],"237":[3,24,68,2,10,1,-10],"238":[3,27,68,3,10,0,-10],"239":[3,31,68,3,10,0,-10],"240":[6,35,68,6,10,0,-10],"241":[6,42,68,5,10,1,-10],"242":[6,48,68,6,10,0,-10],"243":[6,55,68,6,10,0,-10],"244":[6,62,68,6,10,0,-10],"245":[6,69,68,6,10,0,-10],"246":[6,76,68,6,10,0,-10],"247":[7,83,68,5,6,1,-6],"248":[7,89,68,6,7,0,-7],"249":[6,96,68,5,10,1,-10],"250":[6,102,68,5,10,1,-10],"251":[6,108,68,5,10,1,-10],"252":[6,114,68,5,10,1,-10],"253":[6,120,68,5,13,0,-10],"254":[6,126,68,5,12,1,-9],"255":[6,132,68,5,13,0,-10]},"12":{"32":[4],"33":[4,138,68,1,12,2,-12],"34":[5,140,68,3,3,1,-11],"35":[8,144,68,7,11,0,-11],"36":[8,152,68,6,14,1,-12],"37":[12,159,68,12,12,0,-12],"38":[9,172,68,7,12,1,-12],"39":[3,180,68,1,3,1,-11],"40":[5,182,68,3,15,1,-12],"41":[5,186,68,2,15,1,-12],"42":[5,189,68,4,5,1,-12],"43":[8,194,68,6,7,1,-7],"44":[4,201,68,2,4,1,-2],"45":[5,204,68,3,1,1,-5],"46":[4,208,68,2,2,1,-2],"47":[4,211,68,4,12,0,-12],"48":[8,216,68,6,12,1,-12],"49":[8,223,68,4,12,1,-12],"50":[8,228,68,7,12,0,-12],"51":[8,236,68,7,12,0,-12],"52":[8,244,68,7,12,0,-12],"53":[8,252,68,6,12,1,-12],"54":[8,259,68,6,12,1,-12],"55":[8,266,68,6,12,1,-12],"56":[8,273,68,6,12,1,-12],"57":[8,280,68,6,12,1,-12],"58":[4,287,68,1,9,2,-9],"59":[4,289,68,1,11,2,-9],"60":[8,291,68,6,7,1,-7],"61":[8,298,68,6,4,1,-6],"62":[8,305,68,6,7,1,-7],"63":[8,312,68,6,12,1,-12],"64":[14,319,68,13,14,0,-12],"65":[9,333,68,9,12,0,-12],"66":[9,343,68,8,12,1,-12],"67":[10,352,68,8,12,1,-12],"68":[10,361,68,8,12,1,-12],"69":[9,370,68,7,12,1,-12],"70":[8,378,68,7,12,1,-12],"71":[11,386,68,9,12,1,-12],"72":[10,396,68,8,12,1,-12],"73":[4,405,68,2,12,1,-12],"74":[7,408,68,6,12,0,-12],"75":[9,415,68,8,12,1,-12],"76":[8,424,68,6,12,1,-12],"77":[11,431,68,9,12,1,-12],"78":[10,441,68,8,12,1,-12],"79":[11,450,68,9,12,1,-12],"80":[9,460,68,7,12,1,-12],"81":[11,468,68,9,12,1,-12],"82":[10,478,68,8,12,1,-12],"83":[9,487,68,7,12,1,-12],"84":[8,495,68,8,12,0,-12],"85":[10,504,68,8,12,1,-12],"86":[9,0,102,8,12,1,-12],"87":[13,9,102,13,12,0,-12],"88":[9,23,102,8,12,1,-12],"89":[9,32,102,9,12,0,-12],"90":[8,42,102,8,12,0,-12],"91":[4,51,102,2,15,1,-12],"92":[4,54,102,4,12,0,-12],"93":[4,59,102,3,15,0,-12],"94":[6,63,102,5,6,1,-11],"95":[8,69,102,8,1,0,2],"96":[5,78,102,2,2,1,-12],"97":[8,81,102,6,9,1,-9],"98":[8,88,102,6,12,1,-12],"99":[7,95,102,6,9,0,-9],"100":[8,102,102,7,12,0,-12],"101":[8,110,102,6,9,1,-9],"102":[4,117,102,4,12,0,-12],"103":[8,122,102,7,12,0,-9],"104":[8,130,102,6,12,1,-12],"105":[3,137,102,1,12,1,-12],"106":[3,139,102,2,15,0,-12],"107":[7,142,102,6,12,1,-12],"108":[3,149,102,1,12,1,-12],"109":[11,151,102,9,9,1,-9],"110":[8,161,102,6,9,1,-9],"111":[8,168,102,7,9,0,-9],"112":[8,176,102,6,12,1,-9],"113":[8,183,102,7,12,0,-9],"114":[5,191,102,3,9,1,-9],"115":[7,195,102,6,9,0,-9],"116":[4,202,102,3,11,0,-11],"117":[8,206,102,6,9,1,-9],"118":[7,213,102,6,9,0,-9],"119":[10,220,102,10,9,0,-9],"120":[7,231,102,6,9,0,-9],"121":[7,238,102,6,12,0,-9],"122":[7,245,102,6,9,0,-9],"123":[5,252,102,3,15,1,-12],"124":[4,256,102,1,15,1,-12],"125":[5,258,102,4,15,0,-12],"126":[8,263,102,6,3,1,-7],"160":[4],"161":[5,270,102,1,12,2,-9],"162":[8,272,102,6,11,1,-10],"163":[8,279,102,7,12,0,-12],"164":[8,287,102,6,6,1,-9],"165":[8,294,102,7,12,0,-12],"166":[4,302,102,1,15,1,-12],"167":[8,304,102,6,15,1,-12],"168":[5,311,102,4,2,0,-12],"169":[10,316,102,10,12,0,-12],"170":[5,327,102,4,7,1,-12],"171":[8,332,102,5,5,1,-7],"172":[8,338,102,6,5,1,-6],"173":[4,345,102,3,1,1,-5],"174":[10,349,102,10,12,0,-12],"175":[5,360,102,4,1,0,-11],"176":[5,365,102,4,5,1,-11],"177":[8,370,102,6,10,1,-10],"178":[4,377,102,4,7,0,-12],"179":[4,382,102,4,7,0,-12],"180":[5,387,102,2,2,2,-12],"181":[8,390,102,6,12,1,-9],"182":[7,397,102,6,15,1,-12],"183":[4,404,102,1,2,2,-6],"184":[5,406,102,3,4,1,0],"185":[4,410,102,2,6,1,-11],"186":[5,413,102,3,7,1,-12],"187":[8,417,102,5,5,1,-7],"188":[11,423,102,11,12,0,-12],"189":[11,435,102,11,12,0,-12],"190":[11,447,102,11,12,0,-12],"191":[8,459,102,6,12,1,-9],"192":[9,466,102,9,15,0,-15],"193":[9,476,102,9,15,0,-15],"194":[9,486,102,9,15,0,-15],"195":[9,496,102,9,15,0,-15],"196":[9,0,136,9,15,0,-15],"197":[9,10,136,9,16,0,-16],"198":[14,20,136,13,12,0,-12],"199":[10,34,136,8,16,1,-12],"200":[9,43,136,7,15,1,-15],"201":[9,51,136,7,15,1,-15],"202":[9,59,136,7,15,1,-15],"203":[9,67,136,7,15,1,-15],"204":[4,75,136,3,15,0,-15],"205":[4,79,136,2,15,1,-15],"206":[4,82,136,4,15,0,-15],"207":[4,87,136,4,15,0,-15],"208":[10,92,136,9,12,0,-12],"209":[10,102,136,8,15,1,-15],"210":[11,111,136,9,15,1,-15],"211":[11,121,136,9,15,1,-15],"212":[11,131,136,9,15,1,-15],"213":[11,141,136,9,15,1,-15],"214":[11,151,136,9,15,1,-15],"215":[8,161,136,6,5,1,-6],"216":[11,168,136,10,12,0,-12],"217":[10,179,136,8,15,1,-15],"218":[10,188,136,8,15,1,-15],"219":[10,197,136,8,15,1,-15],"220":[10,206,136,8,15,1,-15],"221":[9,215,136,9,15,0,-15],"222":[9,225,136,7,12,1,-12],"223":[8,233,136,7,12,1,-12],"224":[8,241,136,6,12,1,-12],"225":[8,248,136,6,12,1,-12],"226":[8,255,136,6,12,1,-12],"227":[8,262,136,6,12,1,-12],"228":[8,269,136,6,12,1,-12],"229":[8,276,136,6,13,1,-13],"230":[12,283,136,12,9,0,-9],"231":[7,296,136,6,13,0,-9],"232":[8,303,136,6,12,1,-12],"233":[8,310,136,6,12,1,-12],"234":[8,317,136,6,12,1,-12],"235":[8,324,136,6,12,1,-12],"236":[4,331,136,2,12,0,-12],"237":[4,334,136,2,12,1,-12],"238":[4,337,136,3,12,0,-12],"239":[4,341,136,4,12,0,-12],"240":[8,346,136,7,12,0,-12],"241":[8,354,136,6,12,1,-12],"242":[8,361,136,7,12,0,-12],"243":[8,369,136,7,12,0,-12],"244":[8,377,136,7,12,0,-12],"245":[8,385,136,7,12,0,-12],"246":[8,393,136,7,12,0,-12],"247":[8,401,136,6,8,1,-8],"248":[8,408,136,7,9,0,-9],"249":[8,416,136,6,12,1,-12],"250":[8,423,136,6,12,1,-12],"251":[8,430,136,6,12,1,-12],"252":[8,437,136,6,12,1,-12],"253":[7,444,136,6,15,0,-12],"254":[8,451,136,6,15,1,-12],"255":[7,458,136,6,15,0,-12]},"24":{"32":[8],"33":[8,465,136,3,24,3,-24],"34":[10,469,136,7,8,1,-23],"35":[15,477,136,15,23,0,-23],"36":[15,493,136,13,29,1,-25],"37":[24,0,170,23,24,1,-24],"38":[18,24,170,16,23,1,-23],"39":[5,41,170,3,8,1,-23],"40":[9,45,170,6,30,2,-24],"41":[9,52,170,6,30,1,-24],"42":[11,59,170,8,9,1,-24],"43":[16,68,170,14,16,1,-16],"44":[8,83,170,3,8,2,-3],"45":[9,87,170,7,2,1,-10],"46":[8,95,170,3,3,2,-3],"47":[8,99,170,8,24,0,-24],"48":[15,108,170,13,23,1,-23],"49":[15,122,170,6,23,3,-23],"50":[15,129,170,13,23,1,-23],"51":[15,143,170,13,23,1,-23],"52":[15,157,170,13,23,1,-23],"53":[15,171,170,13,23,1,-23],"54":[15,185,170,13,23,1,-23],"55":[15,199,170,13,23,1,-23],"56":[15,213,170,13,23,1,-23],"57":[15,227,170,13,23,1,-23],"58":[8,241,170,3,17,3,-17],"59":[8,245,170,3,22,3,-17],"60":[16,249,170,14,16,1,-16],"61":[16,264,170,14,7,1,-11],"62":[16,279,170,14,16,1,-16],"63":[15,294,170,12,24,2,-24],"64":[28,307,170,25,28,1,-24],"65":[18,333,170,17,24,1,-24],"66":[18,351,170,15,24,2,-24],"67":[20,367,170,17,24,1,-24],"68":[20,385,170,16,24,2,-24],"69":[18,402,170,15,24,2,-24],"70":[17,418,170,14,24,2,-24],"71":[21,433,170,18,24,1,-24],"72":[20,452,170,16,24,2,-24],"73":[8,469,170,2,24,3,-24],"74":[14,472,170,12,24,0,-24],"75":[18,485,170,16,24,2,-24],"76":[15,0,204,13,24,2,-24],"77":[23,14,204,19,24,2,-24],"78":[20,34,204,16,24,2,-24],"79":[21,51,204,19,24,1,-24],"80":[18,71,204,15,24,2,-24],"81":[21,87,204,19,25,1,-24],"82":[20,107,204,16,24,3,-24],"83":[18,124,204,16,24,1,-24],"84":[17,141,204,15,24,1,-24],"85":[20,157,204,16,24,2,-24],"86":[18,174,204,17,24,1,-24],"87":[26,192,204,24,24,1,-24],"88":[18,217,204,16,24,1,-24],"89":[18,234,204,17,24,1,-24],"90":[17,252,204,15,24,1,-24],"91":[8,268,204,5,31,2,-24],"92":[8,274,204,8,24,0,-24],"93":[8,283,204,5,31,1,-24],"94":[13,289,204,10,12,1,-23],"95":[15,300,204,17,2,-1,4],"96":[9,318,204,5,5,1,-24],"97":[15,324,204,14,17,1,-17],"98":[15,339,204,13,24,1,-24],"99":[14,353,204,12,17,1,-17],"100":[15,366,204,13,24,1,-24],"101":[15,380,204,13,17,1,-17],"102":[8,394,204,7,24,0,-24],"103":[15,402,204,12,23,1,-17],"104":[15,415,204,11,24,2,-24],"105":[6,427,204,2,24,2,-24],"106":[6,430,204,4,31,0,-24],"107":[14,435,204,11,24,2,-24],"108":[6,447,204,2,24,2,-24],"109":[23,450,204,19,17,2,-17],"110":[15,470,204,11,17,2,-17],"111":[15,482,204,13,17,1,-17],"112":[15,496,204,13,23,1,-17],"113":[15,0,238,13,24,1,-17],"114":[9,14,238,7,17,2,-17],"115":[14,22,238,12,17,1,-17],"116":[8,35,238,7,22,0,-22],"117":[15,43,238,11,17,2,-17],"118":[14,55,238,13,17,0,-17],"119":[20,69,238,19,17,0,-17],"120":[14,89,238,12,17,1,-17],"121":[14,102,238,12,24,1,-17],"122":[14,115,238,12,17,1,-17],"123":[9,128,238,7,30,1,-24],"124":[7,136,238,1,30,3,-24],"125":[9,138,238,6,30,1,-24],"126":[16,145,238,12,5,2,-14],"160":[8],"161":[9,158,238,3,24,3,-17],"162":[15,162,238,13,24,1,-20],"163":[15,176,238,13,24,1,-24],"164":[15,190,238,11,14,2,-18],"165":[15,202,238,14,23,1,-23],"166":[7,217,238,1,30,3,-24],"167":[15,219,238,13,31,1,-24],"168":[9,233,238,7,3,1,-23],"169":[20,241,238,21,24,0,-24],"170":[10,263,238,8,14,1,-24],"171":[15,272,238,9,10,3,-14],"172":[16,282,238,14,9,1,-12],"173":[8,297,238,7,2,1,-10],"174":[20,305,238,21,24,0,-24],"175":[9,327,238,7,2,1,-23],"176":[11,335,238,9,10,1,-22],"177":[16,345,238,14,21,1,-21],"178":[8,360,238,9,14,0,-23],"179":[8,370,238,9,14,0,-23],"180":[9,380,238,5,5,3,-24],"181":[15,386,238,13,23,2,-17],"182":[15,400,238,13,29,1,-24],"183":[8,414,238,3,3,3,-11],"184":[9,418,238,7,7,1,0],"185":[8,426,238,5,14,1,-23],"186":[10,432,238,8,14,1,-24],"187":[15,441,238,9,10,3,-14],"188":[23,451,238,21,24,1,-24],"189":[23,473,238,21,24,1,-24],"190":[23,0,272,21,23,1,-23],"191":[17,22,272,11,24,3,-17],"192":[18,34,272,17,31,1,-31],"193":[18,52,272,17,31,1,-31],"194":[18,70,272,17,31,1,-31],"195":[18,88,272,17,30,1,-30],"196":[18,106,272,17,30,1,-30],"197":[18,124,272,17,31,1,-31],"198":[27,142,272,26,24,0,-24],"199":[20,169,272,18,31,1,-24],"200":[18,188,272,15,31,2,-31],"201":[18,204,272,15,31,2,-31],"202":[18,220,272,15,31,2,-31],"203":[18,236,272,15,30,2,-30],"204":[8,252,272,5,31,0,-31],"205":[8,258,272,5,31,2,-31],"206":[8,264,272,8,31,0,-31],"207":[8,273,272,8,30,0,-30],"208":[20,282,272,17,24,1,-24],"209":[20,300,272,16,30,2,-30],"210":[21,317,272,19,30,1,-30],"211":[21,337,272,19,30,1,-30],"212":[21,357,272,19,30,1,-30],"213":[21,377,272,19,30,1,-30],"214":[21,397,272,19,29,1,-29],"215":[16,417,272,10,11,3,-13],"216":[21,428,272,19,24,1,-24],"217":[20,448,272,16,31,2,-31],"218":[20,465,272,16,31,2,-31],"219":[20,482,272,16,31,2,-31],"220":[20,0,306,16,30,2,-30],"221":[18,17,306,17,31,1,-31],"222":[18,35,306,15,24,2,-24],"223":[17,51,306,13,24,2,-24],"224":[15,65,306,14,24,1,-24],"225":[15,80,306,14,24,1,-24],"226":[15,95,306,14,24,1,-24],"227":[15,110,306,14,23,1,-23],"228":[15,125,306,14,23,1,-23],"229":[15,140,306,14,24,1,-24],"230":[24,155,306,22,17,1,-17],"231":[14,178,306,12,24,1,-17],"232":[15,191,306,13,24,1,-24],"233":[15,205,306,13,24,1,-24],"234":[15,219,306,13,24,1,-24],"235":[15,233,306,13,23,1,-23],"236":[8,247,306,5,24,0,-24],"237":[8,253,306,5,24,2,-24],"238":[8,259,306,7,24,0,-24],"239":[8,267,306,7,23,0,-23],"240":[15,275,306,13,23,1,-23],"241":[15,289,306,11,23,2,-23],"242":[15,301,306,13,24,1,-24],"243":[15,315,306,13,24,1,-24],"244":[15,329,306,13,24,1,-24],"245":[15,343,306,13,23,1,-23],"246":[15,357,306,13,23,1,-23],"247":[16,371,306,14,15,1,-15],"248":[17,386,306,13,17,1,-17],"249":[15,400,306,11,24,2,-24],"250":[15,412,306,11,24,2,-24],"251":[15,424,306,11,24,2,-24],"252":[15,436,306,11,23,2,-23],"253":[14,448,306,12,31,1,-24],"254":[15,461,306,13,29,1,-23],"255":[14,475,306,12,30,1,-23]}}};
(() => {
  const W = 800, H = 480, FOND = '#7171c6', BOUTON = '#c67171';
  const dos = '/img/cidrerie/', V = '?v=1';
  const toile = document.createElement('canvas'); toile.width = W; toile.height = H;
  const g = toile.getContext('2d'); g.imageSmoothingEnabled = false;
  const img = {}, noms = ['fonds', 'pieces', 'cadrans', 'lettres'];
  let blanches;
  const charger = () => charger.p = charger.p || Promise.all(noms.map(n => { const i = new Image(); i.src = dos + n + '.png' + V; return i.decode().then(() => { img[n] = i; }); })).then(() => {
    blanches = document.createElement('canvas'); blanches.width = img.lettres.width; blanches.height = img.lettres.height;
    const c = blanches.getContext('2d'); c.drawImage(img.lettres, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, blanches.width, blanches.height);
  }).catch(e => { charger.p = null; throw e; });

  /* ---- Base de données (contenu de suiviproduction_test.db) ---- */
  const base = {
    recoltants: [{ id: 1, nom: 'RIBEZZO CORENTIN', actif: 1 }],
    varietes: ['KERMERRIEN'],
    campagnes: [{ id: 1, d: '2024-06-08', f: '2024-06-11' }, { id: 2, d: '2024-01-02', f: '2024-01-05' }],
    depots: [[2, 0], [0, 1], [6, 1], [2, 1], [2, 1]].map(([sacs, c]) => ({ sacs, r: 1, v: 'KERMERRIEN', c })),
    bouteilles: {}
  };
  const deux = n => String(n).padStart(2, '0');
  const iso = (a, m, j) => a + '-' + deux(m) + '-' + deux(j);
  const jour = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  // ce qu'on enregistre reste en mémoire jusqu'à la fermeture de l'onglet, même si la page est actualisée
  try { Object.assign(base, JSON.parse(sessionStorage.getItem('cid-base') || '{}')); } catch (_) {}
  base.varietes = [...new Set(base.varietes.map(v => v.toUpperCase()))]; base.depots.forEach(q => { q.v = q.v.toUpperCase(); });   // tout s'affiche en majuscules
  const sauver = () => { try { sessionStorage.setItem('cid-base', JSON.stringify(base)); } catch (_) {} };
  // la production du jour a toujours sa campagne : celles d'origine datent de 2024, on en ouvre une aujourd'hui (3 jours, comme les autres)
  const actuelle = () => { const t = jour(); return base.campagnes.filter(c => c.d <= t && c.f >= t).pop(); };
  if (!actuelle()) { const f = new Date(); f.setDate(f.getDate() + 3); base.campagnes.push({ id: base.campagnes.length + 1, d: jour(), f: iso(f.getFullYear(), f.getMonth() + 1, f.getDate()) }); }
  // campagne en cours : la dernière créée parmi celles qui contiennent aujourd'hui ; sinon, comme dans le programme, celle qui finit
  // le plus tôt à partir d'aujourd'hui, ou la dernière terminée
  const enCours = () => {
    const c = actuelle(); if (c) return c.id;
    const t = jour(), l = [...base.campagnes].sort((a, b) => a.f < b.f ? -1 : 1);
    return (l.find(c => c.f >= t) || l[l.length - 1]).id;
  };
  const nomCampagne = c => c.d + ' au ' + c.f;

  /* ---- Carte électronique simulée : 5 températures chaque seconde, 2 pistolets toutes les 5 secondes ---- */
  let temp = [46, 29, 18, 12, 1], total = 0, secondes = 0;         // temp : numéro du dessin de cadran (8 + 0,7 × (n - 1) degrés)
  const seconde = () => {
    temp = temp.map(n => n >= 97 ? 1 : n + 1);
    if (++secondes % 5 === 0) {
      const n = 2 + Math.floor(Math.random() * 3) + Math.floor(Math.random() * 3), c = enCours();
      total += n; base.bouteilles[c] = (base.bouteilles[c] || 0) + n; sauver();
    }
  };

  /* ---- Dessin ---- */
  const lettre = (t, c) => t[c] || t[63];
  const largeur = (s, sz) => { let l = 0; for (const c of s) l += lettre(DONNEES.lettres[sz], c.codePointAt(0))[0]; return l; };
  const texte = (s, x, y, sz, blanc) => {                            // y : ligne de base
    for (const c of s) { const q = lettre(DONNEES.lettres[sz], c.codePointAt(0)); if (q.length > 1) g.drawImage(blanc ? blanches : img.lettres, q[1], q[2], q[3], q[4], x + q[5], y + q[6], q[3], q[4]); x += q[0]; }
  };
  const piece = (n, x, y) => { const p = DONNEES.pieces[n]; g.drawImage(img.pieces, p[0], p[1], p[2], p[3], x, y, p[2], p[3]); };
  const ORDRE = ['accueil', 'recolte', 'remplissage', 'pasteurisation', 'admin', 'campagne', 'infos', 'gestion'];

  /* ---- Éléments d'interface ---- */
  const bouton = (x, y, w, h, image, action) => ({ t: 'b', x, y, w, h, image, action });
  const liste = (x, y, w, items, action) => ({ t: 'l', x, y, w, h: 130, items, i: 0, action });
  const compteur = (x, y, w, h, c, v, min, max, action) => ({ t: 'c', x, y, w, h, c, v, min, max, action, p: h === 130 ? 'r' : 'c' });
  const champ = (x, y, w, h, clavier) => ({ t: 'i', x, y, w, h, v: '', pos: 0, dec: 0, clavier });

  let ecran, focus = null, appui = null, menu = null, message = null, clavier = null, souris = null, chiffres = '8888', horloge = 0;
  const pile = [];
  // le terminal, sous l'interface : les lignes que le programme écrit avec printf(), mot pour mot
  const term = document.querySelector('.cid-terminal');
  const ecrire = (...l) => {
    const enBas = term.scrollHeight - term.scrollTop - term.clientHeight < 24;
    l.forEach(t => { const d = document.createElement('div'); d.textContent = t; term.append(d); });
    while (term.childElementCount > 400) term.firstElementChild.remove();
    if (enBas) term.scrollTop = term.scrollHeight;                   // il suit la dernière ligne, sauf si on est remonté lire
  };
  const f6 = l => l.map(x => x.toFixed(6)).join(', ');
  const capteurs = () => { const t = temp.map(n => 8 + .7 * (n - 1)); ecrire('Valeurs des capteurs stockées dans sensorValues[i] : ' + f6(t), 'Valeurs converties en degrès pour les cadrans : ' + f6(t.map(x => x / 76 * 360))); };
  const ouvrir = e => { ecran = e; focus = e.els.find(o => o.t === 'i') || null; menu = clavier = null; dessiner(); };
  const aller = f => { pile.push(ecran); ouvrir(f()); };
  const retour = () => ouvrir(pile.pop());                           // on revient sur l'écran d'avant, tel qu'il était
  const RET = (x = 630, w = 150) => bouton(x, 400, w, 60, w === 140 ? 'recolte-retour' : 'admin-retour', retour);

  const accueil = () => ({ nom: 'accueil', els: [
    bouton(480, 130, 130, 110, 'accueil-sac', () => { ecrire('Bouton de déclaration de récolte appuyé !'); aller(recolte); }), bouton(630, 130, 130, 110, 'accueil-roue', () => { ecrire('Bouton d\'administration de la BDD appuyé !'); aller(admin); }),
    bouton(630, 260, 130, 110, 'accueil-thermo', () => { ecrire('Bouton d\'affichage de la pasteurisation appuyé !'); aller(pasteurisation); }), bouton(480, 260, 130, 110, 'accueil-bouteille', () => { ecrire('Bouton d\'affichage du nombre de bouteilles remplies appuyé !'); aller(remplissage); })] });

  const recolte = () => {
    const r = liste(40, 40, 330, base.recoltants.filter(q => q.actif).map(q => q.nom)), q = compteur(430, 40, 330, 130, 595, 0, 0, 999999, () => ecrire('Nouvelle quantité : ' + q.v)), v = liste(430, 230, 330, [...base.varietes]);
    return { nom: 'recolte', els: [r, q, v,
      bouton(40, 230, 165, 130, 'recolte-ok', () => {
        const nom = r.items[r.i], vari = v.items[v.i]; if (!nom || !vari) { ecrire('Veuillez sélectionner un récoltant, une variété et entrer le nombre de sacs.'); return; }
        const idR = base.recoltants.find(k => k.nom === nom).id;
        base.depots.push({ sacs: q.v, r: idR, v: vari, c: enCours() });
        sauver(); ecrire('ID du récoltant pour ' + nom + ' : ' + idR, 'ID de la variété pour ' + vari + ' : ' + (base.varietes.indexOf(vari) + 1), 'Dépôt enregistré avec succès !');
      }),
      bouton(205, 230, 165, 130, 'recolte-imp', null),               // l'imprimante : aucune action, comme dans le programme
      RET(640, 140)] };
  };
  const remplissage = () => { chiffres = '8888'; clearTimeout(remplissage.t); remplissage.t = setTimeout(() => { remplissage.pret = 1; afficher(); }, 500); remplissage.pret = 0; return { nom: 'remplissage', els: [RET(640, 140)] }; };
  const afficher = () => { if (!remplissage.pret) return; chiffres = String(total % 10000).padStart(4, '0'); if (ecran.nom === 'remplissage') dessiner(); };
  const pasteurisation = () => ({ nom: 'pasteurisation', els: [RET()] });

  const admin = () => {
    const nom = champ(60, 100, 310, 60, 'maj');
    return { nom: 'admin', els: [nom, bouton(220, 180, 150, 60, 'admin-ok', () => { if (!nom.v.trim()) { ecrire('Veuillez saisir la variété.'); return; } const n = nom.v.trim(); if (!base.varietes.includes(n)) base.varietes.push(n); nom.v = ''; nom.pos = nom.dec = 0; sauver(); ecrire('Variété enregistrée avec succès !'); }),
      bouton(430, 80, 145, 100, 'admin-plus', () => { ecrire('Bouton de création de campagne appuyé !'); aller(campagne); }), bouton(595, 80, 145, 100, 'admin-loupe', () => { ecrire('Bouton de statistique de campagnes appuyé !'); aller(infos); }),
      bouton(430, 240, 310, 100, 'admin-gens', () => { ecrire('Bouton de gestion des récoltants appuyé !'); aller(gestion); }), RET()] };
  };

  const finDe = (j, m, a) => {                                       // date de début + 3 jours
    const nb = () => [4, 6, 9, 11].includes(m) ? 30 : m === 2 ? ((a % 4 === 0 && a % 100 !== 0) || a % 400 === 0 ? 29 : 28) : 31;
    j += 3;
    for (let n = nb(); j > n; n = nb()) { j -= n; if (++m > 12) { m = 1; a++; } }
    return [j, m, a];
  };
  const campagne = () => {
    const maj = () => finDe(d[0].v, d[1].v, d[2].v).forEach((v, i) => { f[i].v = v; });
    const rang = y => [[60, 160, 1, 1, 31], [300, 400, 1, 1, 12], [540, 640, 2024, 2024, 2100]].map(([x, c, v, a, b]) => compteur(x, y, 200, 100, c, v, a, b, maj));
    const d = rang(80), f = rang(240);
    return { nom: 'campagne', els: [...d, ...f, bouton(20, 400, 150, 60, 'campagne-ok', () => {
      const [j, m, a] = finDe(d[0].v, d[1].v, d[2].v), deb = iso(d[2].v, d[1].v, d[0].v), fin = iso(a, m, j);
      if (base.campagnes.some(c => (c.d <= deb && c.f >= fin) || (c.d >= deb && c.f <= fin) || (c.d <= deb && c.f >= fin))) { ecrire('Erreur : Une campagne chevauche déjà les dates spécifiées.'); message = { appui: false, l: ['Erreur', 'Une campagne chevauche déjà les dates spécifiées.'] }; }
      else { base.campagnes.push({ id: base.campagnes.length + 1, d: deb, f: fin }); sauver(); ecrire('Campagne enregistrée avec succès !'); }
    }), RET()] };
  };

  const infos = () => {
    const camps = [...base.campagnes];
    const montrer = () => {
      const c = camps[a.i], dep = base.depots.filter(q => q.c === c.id), qui = [...new Set(dep.map(q => q.r))];
      b.items = qui.map(i => base.recoltants.find(r => r.id === i).nom); b.i = Math.min(b.i, Math.max(0, b.items.length - 1));
      const nb = [base.bouteilles[c.id] || 0, dep.reduce((s, q) => s + q.sacs, 0), qui.length, new Set(dep.map(q => q.v)).size], nc = nomCampagne(c);
      ecrire('Recherche de la campagne pour : ' + nc, 'ID de la campagne sélectionnée : ' + c.id, 'ID de la campagne sélectionnée : ' + c.id, 'Remplissage de la droplist des récoltants pour la campagne ID : ' + c.id, 'Fin du remplissage de la droplist des récoltants.',
        ...['bouteilles pour', 'sacs pour', 'recoltants pour', 'varietes associer à'].map((t, i) => 'Nombre de ' + t + ' la campagne \'' + nc + '\' (ID : ' + c.id + ') : ' + nb[i]));
      nb.forEach((n, i) => { ch[i].v = String(n); ch[i].pos = ch[i].v.length; ch[i].dec = 0; });
    };
    const a = liste(40, 40, 330, camps.map(nomCampagne), montrer), b = liste(40, 190, 330, [], montrer);
    const ch = [[435, 40], [630, 40], [435, 190], [630, 190]].map(([x, y]) => champ(x, y, 130, 130));
    a.i = camps.findIndex(c => c.id === enCours()); montrer();        // ouvert directement sur la campagne en cours, avec ses chiffres
    return { nom: 'infos', els: [a, b, ...ch, RET()] };
  };

  const gestion = () => {
    const nom = champ(60, 100, 310, 60, 'maj'), pre = champ(60, 200, 310, 60, 'maj'), l = liste(430, 80, 310, base.recoltants.map(r => r.nom));
    const actif = v => () => { const r = base.recoltants.find(k => k.nom === l.items[l.i]); if (!r) return; r.actif = v; sauver(); ecrire('ID du récoltant pour ' + r.nom + ' : ' + r.id, 'Récoltant ' + (v ? 'activé' : 'désactivé') + ' avec succès : ' + r.nom + ' (ID : ' + r.id + ')'); };
    const maj = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();   // sans accents et en majuscules
    return { nom: 'gestion', els: [nom, pre, l, bouton(220, 280, 150, 60, 'gestion-ok', () => {
      if (!nom.v || !pre.v) { ecrire('Veuillez saisir le nom et le prénom du récoltant.', 'Il manque un champ de saisie remplie.'); return; }
      const n = maj(nom.v) + ' ' + maj(pre.v);
      if (base.recoltants.some(r => r.nom === n)) { ecrire('Ce récoltant existe déjà dans la base de données.'); return; }
      base.recoltants.push({ id: base.recoltants.length + 1, nom: n, actif: 1 }); l.items = base.recoltants.map(r => r.nom);
      nom.v = pre.v = ''; nom.pos = pre.pos = nom.dec = pre.dec = 0; sauver(); ecrire('Récoltant enregistré avec succès !');
    }), bouton(430, 230, 140, 110, 'gestion-non', actif(0)), bouton(590, 230, 150, 110, 'gestion-oui', actif(1)), RET()] };
  };

  /* ---- Clavier à l'écran, au doigt seulement (le Raspberry Pi avait un vrai clavier) ---- */
  const TOUCHES = [...'AZERTYUIOP', ...'QSDFGHJKLM', ...'WXCVBN', '-', "'", 'É', '⌫'].map((c, i) => ({ c, x: 10 + (i % 10) * 78, y: 276 + Math.floor(i / 10) * 50, w: 78, h: 50 }))
    .concat([{ c: ' ', x: 10, y: 426, w: 624, h: 50 }, { c: 'OK', x: 634, y: 426, w: 146, h: 50 }]);
  const relief = (x, y, w, h, bas) => {
    g.fillStyle = '#292929'; g.fillRect(x, y, w, h);
    g.fillStyle = bas ? '#292929' : '#ccc'; g.fillRect(x + 1, y + 1, w - 3, h - 3);
    g.fillStyle = bas ? '#ff6347' : BOUTON; g.fillRect(x + 2, y + 2, w - 4, h - 4);
  };

  function dessiner() {
    if (!ecran || !img.fonds || !blanches) return;
    const n = ORDRE.indexOf(ecran.nom);
    g.drawImage(img.fonds, (n % 2) * W, (n >> 1) * H, W, H, 0, 0, W, H);
    if (ecran.nom === 'remplissage') [...chiffres].forEach((c, i) => piece('n' + c, 110 + i * 150, 80));
    if (ecran.nom === 'pasteurisation') [[40, 40], [180, 180], [325, 40], [467, 180], [610, 40]].forEach(([x, y], i) => g.drawImage(img.cadrans, (temp[i] % 10) * 160, Math.floor(temp[i] / 10) * 160, 160, 160, x, y, 160, 160));
    const dessus = !appui && !menu && !message && souris;
    for (const e of ecran.els) {
      if (e.t === 'b' && appui?.e === e) piece(e.image, e.x, e.y);
      if (e.t === 'l') {
        if (menu?.e === e) piece('fleche-d', e.x + e.w - 130, e.y);
        else if (dessus && dans(e, souris)) piece('fleche-h', e.x + e.w - 130, e.y);
        if (e.items.length) { const s = e.items[e.i], c = e.x + (e.w - 130) / 2; coupe(e.x + 2, e.y, e.w - 134, e.h, () => texte(s, Math.floor(c - largeur(s, 12) / 2), e.y + 71, 12)); }
      }
      if (e.t === 'c') {
        const lb = e.p === 'r' ? 66 : 40;
        [e.x, e.x + e.w - lb].forEach((x, i) => {
          const etat = appui?.e === e ? (appui.sens === (i ? 1 : -1) ? 'd' : '') : dessus && dans({ x, y: e.y, w: lb, h: e.h }, souris) ? 'h' : '';
          if (etat) piece(e.p + (i ? '2' : '') + '-' + etat, x, e.y);
        });
        const s = String(e.v); texte(s, Math.floor(e.c - largeur(s, 24) / 2), e.y + (e.h === 130 ? 76 : 61), 24);
      }
      if (e.t === 'i') {
        const av = largeur([...e.v].slice(0, e.pos).join(''), 10), lg = e.w - 8;
        if (av - e.dec > lg) e.dec = av - lg; if (av < e.dec) e.dec = av;
        const cy = e.y + e.h / 2;
        coupe(e.x + 3, e.y + 2, e.w - 5, e.h - 4, () => {
          texte(e.v, e.x + 3 - e.dec, cy + 5, 10);
          if (focus === e) { g.fillStyle = '#00f'; g.fillRect(e.x + 3 + av - e.dec, cy - 8, 2, 16); }
        });
      }
    }
    if (menu) {
      const m = menu, d = (p, sx, sy, sw, sh, x, y, w, h) => { const q = DONNEES.pieces[p]; g.drawImage(img.pieces, q[0] + sx, q[1] + sy, sw, sh, x, y, w, h); };
      const ligne = (p, sy, sh, y) => { d(p, 0, sy, 9, sh, m.x, y, 9, sh); d(p, 20, sy, 1, sh, m.x + 9, y, m.w - 18, sh); d(p, 159, sy, 9, sh, m.x + m.w - 9, y, 9, sh); };
      ligne('liste', 0, 2, m.y);
      m.e.items.forEach((s, i) => { ligne(i === m.i ? 'listeh' : 'liste', 30, 28, m.y + 2 + i * 28); texte(s, m.x + 10, m.y + 22 + i * 28, 12, i === m.i); });
      ligne('liste', 58, 2, m.y + m.h - 2);
    }
    if (clavier) {
      g.fillStyle = FOND; g.fillRect(0, 268, W, 212); g.fillStyle = '#000'; g.fillRect(0, 268, W, 1);
      TOUCHES.forEach(t => {
        relief(t.x, t.y, t.w - 2, t.h - 2, appui?.touche === t);
        if (t.c === '⌫') { g.fillStyle = '#000'; g.beginPath(); g.moveTo(t.x + 22, t.y + 24); g.lineTo(t.x + 38, t.y + 14); g.lineTo(t.x + 38, t.y + 34); g.fill(); g.fillRect(t.x + 38, t.y + 22, 16, 4); }
        else { const c = t.c; texte(c, Math.floor(t.x + (t.w - 2) / 2 - largeur(c, 24) / 2), t.y + 34, 24); }
      });
    }
    if (message) {
      // aux couleurs de l'interface : fond bleu, cadre noir coupé par le titre, bouton de validation de l'administration
      const [titre, ...l] = message.l, t = largeur(titre, 24);
      g.fillStyle = '#000'; g.fillRect(159, 123, 482, 234); g.fillStyle = FOND; g.fillRect(160, 124, 480, 232);
      g.strokeStyle = '#000'; g.lineWidth = 1; g.strokeRect(180.5, 154.5, 439, 181);
      g.fillStyle = FOND; g.fillRect(Math.floor(400 - t / 2) - 16, 150, t + 32, 10);
      [0, 1].forEach(d => texte(titre, Math.floor(400 - t / 2) + d, 163, 24));      // en gras, comme les autres titres
      l.forEach((s, i) => texte(s, Math.floor(400 - largeur(s, 12) / 2), (l.length > 1 ? 204 : 215) + i * 24, 12));
      if (message.appui) piece('admin-ok', OK_MSG.x, OK_MSG.y);
      else g.drawImage(img.fonds, 220, 2 * H + 180, OK_MSG.w, OK_MSG.h, OK_MSG.x, OK_MSG.y, OK_MSG.w, OK_MSG.h);   // le même bouton, au repos (écran Administration)
    }
    rendre();
  }
  const coupe = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  const dans = (e, p) => p && p[0] >= e.x && p[0] < e.x + e.w && p[1] >= e.y && p[1] < e.y + e.h;

  /* ---- Souris et doigt ---- */
  const ligneMenu = p => { const i = Math.floor((p[1] - menu.y - 2) / 28); return p[0] >= menu.x && p[0] < menu.x + menu.w && i >= 0 && i < menu.e.items.length ? i : -1; };
  const pas = (e, s) => { const v = Math.max(e.min, Math.min(e.max, e.v + s)); if (v !== e.v) { e.v = v; e.action?.(); } };
  let repete = 0;
  const OK_MSG = { x: 325, y: 256, w: 150, h: 60 };
  function bas(p) {
    souris = p;
    if (message) { message.appui = dans(OK_MSG, p); dessiner(); return; }
    if (menu) { menu.i = ligneMenu(p); menu.neuf = false; if (menu.i < 0) menu.ferme = true; dessiner(); return; }
    if (clavier && p[1] >= 268) { const t = TOUCHES.find(k => dans(k, p)); if (t) { appui = { touche: t }; dessiner(); } return; }
    const e = ecran.els.find(k => dans(k, p));
    if (!e) return;
    if (e.t === 'b') appui = { e };
    if (e.t === 'l' && e.items.length) {
      const w = Math.max(...e.items.map(s => largeur(s, 12))) + 20, h = e.items.length * 28 + 4;
      menu = { e, i: -1, neuf: true, w, h, x: Math.max(0, e.x + e.w - w), y: Math.max(0, Math.min(H - h, e.y + e.h)) };
    }
    if (e.t === 'c') {
      const lb = e.p === 'r' ? 66 : 40, sens = p[0] < e.x + lb ? -1 : p[0] >= e.x + e.w - lb ? 1 : 0;
      if (sens) { appui = { e, sens }; pas(e, sens); let d = 600; const suite = () => { pas(e, sens); dessiner(); d = Math.max(50, d * .6); repete = setTimeout(suite, d); }; repete = setTimeout(suite, d); }
    }
    if (e.t === 'i') {
      focus = e; const l = [...e.v]; let x = e.x + 3 - e.dec, i = 0;
      while (i < l.length && x + largeur(l[i], 10) / 2 < p[0]) x += largeur(l[i++], 10);
      e.pos = i; clavier = e.clavier && doigt ? e.clavier : null;
    }
    dessiner();
  }
  function bouge(p) { souris = p; if (menu) { const i = ligneMenu(p); if (i !== menu.i) { menu.i = i; dessiner(); } } else dessiner(); }
  function haut(p) {
    clearTimeout(repete);
    if (message) { if (message.appui && dans(OK_MSG, p)) message = null; else message.appui = false; dessiner(); return; }
    if (menu) {
      const i = ligneMenu(p), m = menu;
      if (i >= 0) { menu = null; m.e.i = i; m.e.action?.(); } else if (!m.neuf || m.ferme) menu = null; else m.neuf = false;
      dessiner(); return;
    }
    const a = appui; appui = null;
    if (a?.touche) { if (dans(a.touche, p)) frappe(a.touche.c); }
    else if (a?.e.t === 'b' && dans(a.e, p)) a.e.action?.();
    dessiner();
  }
  function frappe(c) {
    if (c === 'OK') { clavier = null; return; }
    if (!focus) return;
    const l = [...focus.v];
    if (c === '⌫') { if (focus.pos) l.splice(--focus.pos, 1); }
    else l.splice(focus.pos++, 0, c);
    focus.v = l.join('');
  }
  function touche(e) {
    if (e.key === 'Escape') { if (menu || message) { menu = message = null; dessiner(); } else fermer(); e.preventDefault(); return; }
    if (message) { if (e.key === 'Enter') { message = null; dessiner(); } return; }
    if (menu) {
      const n = menu.e.items.length;
      if (e.key === 'ArrowDown') menu.i = (menu.i + 1) % n; else if (e.key === 'ArrowUp') menu.i = (menu.i + n - (menu.i < 0 ? 0 : 1)) % n;
      else if (e.key === 'Enter' && menu.i >= 0) { const m = menu; menu = null; m.e.i = m.i; m.e.action?.(); } else return;
      e.preventDefault(); dessiner(); return;
    }
    if (!focus || e.ctrlKey || e.metaKey) return;
    const l = [...focus.v], ch = ecran.els.filter(o => o.t === 'i');
    if (e.key.length === 1) { const M = e.key.toUpperCase(); if (M.length === 1 && DONNEES.lettres[10][M.codePointAt(0)]) { l.splice(focus.pos++, 0, M);   /* toujours en majuscules */ focus.v = l.join(''); } }
    else if (e.key === 'Backspace') { if (focus.pos) { l.splice(--focus.pos, 1); focus.v = l.join(''); } }
    else if (e.key === 'Delete') { l.splice(focus.pos, 1); focus.v = l.join(''); }
    else if (e.key === 'ArrowLeft') focus.pos = Math.max(0, focus.pos - 1);
    else if (e.key === 'ArrowRight') focus.pos = Math.min(l.length, focus.pos + 1);
    else if (e.key === 'Home') focus.pos = 0; else if (e.key === 'End') focus.pos = l.length;
    else if (e.key === 'Tab' || e.key === 'Enter') focus = ch[(ch.indexOf(focus) + (e.shiftKey ? ch.length - 1 : 1)) % ch.length];
    else return;
    e.preventDefault(); dessiner();
  }

  /* ---- L'écran apparaît dans la page, à la place des pommes, et garde toujours ses proportions.
     Ordinateur : à sa taille d'origine (réduit seulement si la fenêtre est trop petite). Au doigt : toute la largeur de l'écran, bord à bord ---- */
  const scene = document.getElementById('cid-scene'), vue = scene.querySelector('canvas'), croix = scene.querySelector('.cid-fermer'), tete = document.querySelector('.cid-head'), v = vue.getContext('2d');
  const gros = document.createElement('canvas'), gg = gros.getContext('2d');
  let ech = 1, doigt = matchMedia('(pointer:coarse)').matches, ouvert = false;
  function placer() {
    if (!ouvert) return;
    tete.style.removeProperty('min-height');
    const L = scene.clientWidth, HH = scene.clientHeight, tactile = !matchMedia('(hover: hover) and (pointer: fine)').matches;
    // l'interface est au centre, le terminal juste en dessous, de la même largeur (au moins 84 px de haut)
    ech = tactile ? Math.min(1, L / W, (HH - 88) / H) : Math.min(1, (L - 2 * (innerWidth > 820 ? 130 : 16)) / W, (HH - 232) / H);
    const d = devicePixelRatio || 1;
    vue.width = Math.round(W * ech * d); vue.height = Math.round(H * ech * d);
    vue.style.width = vue.width / d + 'px'; vue.style.height = vue.height / d + 'px';
    vue.style.top = HH / 2 + 'px';
    const large = innerWidth <= 820, haut = HH / 2 + vue.height / d / 2 + (large ? 0 : 12), marge = large ? 16 : 20;
    const h = Math.max(84, Math.min(large ? 240 : 170, HH - haut - marge));
    term.style.top = haut + 'px'; term.style.width = vue.style.width; term.style.height = h + 'px';
    if (haut + h + marge > HH + 1) tete.style.setProperty('min-height', haut + h + marge + 'px', 'important');   // téléphone à l'horizontale : la page s'allonge pour lui faire une place
    rendre();
  }
  function rendre() {                                                // agrandi en pixels nets, puis réduit à la taille exacte : ni flou ni lignes inégales
    if (!ouvert || !vue.width) return;
    const k = Math.max(1, Math.ceil(vue.width / W - .001));
    if (vue.width === W * k) { v.imageSmoothingEnabled = false; v.drawImage(toile, 0, 0, vue.width, vue.height); return; }
    if (gros.width !== W * k) { gros.width = W * k; gros.height = H * k; }
    gg.imageSmoothingEnabled = false; gg.drawImage(toile, 0, 0, W * k, H * k);
    v.imageSmoothingEnabled = true; v.imageSmoothingQuality = 'high'; v.drawImage(gros, 0, 0, vue.width, vue.height);
  }
  const point = e => {
    const r = vue.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  };
  let actif = null;
  scene.addEventListener('pointerdown', e => {
    if (e.target === croix || croix.contains(e.target) || term.contains(e.target) || !ecran || e.button) return;
    e.preventDefault(); if (actif !== null) return;
    doigt = e.pointerType !== 'mouse'; actif = e.pointerId; try { vue.setPointerCapture(actif); } catch (_) {}
    bas(point(e));
  });
  scene.addEventListener('pointermove', e => { if (ecran && (actif === null || e.pointerId === actif)) bouge(point(e)); });
  scene.addEventListener('pointerup', e => { if (e.pointerId === actif) { actif = null; haut(point(e)); } });
  scene.addEventListener('pointercancel', e => { if (e.pointerId === actif) { actif = null; clearTimeout(repete); appui = null; dessiner(); } });
  scene.addEventListener('pointerleave', () => { if (ecran && actif === null) { souris = null; if (!menu) dessiner(); } });
  vue.addEventListener('pointerleave', () => { if (ecran && actif === null) { souris = null; if (!menu) dessiner(); } });
  scene.addEventListener('contextmenu', e => e.preventDefault());
  scene.addEventListener('touchmove', e => { if (!term.contains(e.target)) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (ouvert && !document.body.matches('.menu-open, .search-open') && !e.target.closest?.('input, textarea')) touche(e); }, true);
  addEventListener('resize', placer);
  new ResizeObserver(placer).observe(scene);

  let avant = null;
  async function lancer() {
    if (ouvert) return;
    ouvert = true; avant = document.activeElement;
    if (scene.parentNode !== tete) tete.append(scene);
    tete.classList.add('joue');                                      // les pommes disparaissent
    scene.hidden = false;
    placer(); vue.focus({ preventScroll: true });
    try { await charger(); } catch (_) { fermer(); return; }
    if (!ecran) { ecrire('$ ./interface'); ouvrir(accueil()); }
    placer(); dessiner(); scene.classList.add('pret');
    clearInterval(horloge); let demi = 0;
    horloge = setInterval(() => { if (++demi % 2 === 0) { seconde(); if (ecran.nom === 'pasteurisation') capteurs(); } if (ecran.nom === 'pasteurisation') dessiner(); else if (ecran.nom === 'remplissage') afficher(); }, 500);
  }
  function fermer() {
    if (!ouvert) return;
    ouvert = false; tete.style.removeProperty('min-height'); clearInterval(horloge); clearTimeout(repete); appui = menu = clavier = null; actif = null; souris = null;
    scene.hidden = true; scene.classList.remove('pret'); tete.classList.remove('joue');
    // le bouton des pommes reprend le clavier, sans dessiner son cadre (Échap compte comme une touche : le navigateur l'afficherait)
    if (avant && avant !== document.body) { avant.classList.add('sans-cadre'); avant.addEventListener('blur', e => e.target.classList.remove('sans-cadre'), { once: true }); avant.focus({ preventScroll: true }); }
  }
  croix.addEventListener('click', fermer);
  addEventListener('load', () => charger().catch(() => {}));
  window.Cidrerie = { lancer, fermer, toile, test: { fixer: (t, n) => { temp = t; total = n; clearInterval(horloge); afficher(); dessiner(); }, base } };
})();
