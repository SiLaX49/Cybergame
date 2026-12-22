# Cyber Réflexes

**Jouer : [silax49.github.io/Cybergame](https://silax49.github.io/Cybergame/)**

Jeu web gratuit de sensibilisation aux risques numériques, de la 6e à la Terminale. Sans compte ni installation,
jouable hors ligne. Aucune donnée ne quitte l’appareil.

## Commandes

| Commande | Rôle |
|---|---|
| `npm install` | Installer les dépendances (Node 22) |
| `npm run dev` | Serveur de développement |
| `npm test` | Tests unitaires et tests du contenu |
| `npm run test:e2e` | Tests de bout en bout et d’accessibilité (Playwright) |
| `npm run lint` / `npm run typecheck` | Qualité du code |
| `npm run build` | Site statique dans `dist/` |

Variable optionnelle `VITE_CONTACT_URL` : lien « Signaler une erreur » de l’espace enseignants.

## Archipel

`/carte` est un archipel : chaque île est un thème. Les six premières suivent le chemin conseillé, les îles calmes
(« Île de l’entraide », « Île du phare ») sont dans le lagon, hors du chemin. Chaque île mène à `/ile/:theme`, qui liste
ses missions. La progression (missions terminées, île complétée) est calculée à partir de la sauvegarde par
`src/archipel/progression.ts`, sans rien stocker de plus. Le bouton « Vue liste » affiche l’ancienne grille de missions ;
le choix est mémorisé dans `reglages.vueCarte`.

## Tableau de bord, défis et octets (refonte V2)

Le menu du haut mène à l’accueil, aux parcours (`/carte`), aux défis (`/defis`) et au profil (`/profil`) ; la pastille
dorée affiche la réserve d’octets. Une fois le niveau et le mode choisis, l’accueil devient un tableau de bord : l’agent·e
(le personnage de l’élève en uniforme), l’île en cours avec sa progression et ses missions, le bouton « Lancer le défi du
jour », les objectifs du jour et le classement de tes îles (contre toi-même : aucun autre joueur, aucune donnée ne sort).

**Octets.** La monnaie du jeu, calculée par `src/engine/octets.ts` en fin de mission. Le barème récompense le bon
réflexe, mais aussi l’erreur réparée (geste de récupération, route de réparation) ou retentée, presque autant. Seul le
meilleur gain de chaque mission est gardé (`octets` dans la sauvegarde) : rejouer ne rapporte que l’amélioration. Les
thèmes sensibles ne rapportent pas d’octets. Le défi du jour (`src/engine/portefeuille.ts`, tirage stable selon la date,
hors rappels et thèmes sensibles) ajoute un bonus une fois par jour. La boutique du profil (`src/profil/boutique.ts`)
vend des titres et des écussons ; la réserve vaut gains + défis − achats. Tout reste dans `localStorage`, sans serveur.

## Écrire une mission

Une mission est un fichier YAML dans `content/missions/<thème>/<id>.yaml`. Le schéma complet est dans
`src/content/schema.ts`. Le build **refuse** un fichier invalide et indique le fichier, le champ et la règle en cause.
Après avoir ajouté un fichier, relancer `npm run dev`.

Règles principales :
- 3 objectifs maximum ; 3 ou 4 scénarios à déjouer et 1 mini-jeu par mission classique (parcours : voir plus bas).
- `competences.crcn` : une ou plusieurs des 16 compétences du CRCN (`1.1` à `5.2`, liste et intitulés dans
  `src/content/crcn.ts`). C’est le cadre que PIX évalue ; la fiche enseignant affiche chaque compétence avec son intitulé.
- Mini-jeux disponibles : `tri`, `repere`, `motdepasse` (objectif `solide` ou `tres-solide`, mots `interdits`),
  `confidentialite` (3 à 8 réglages, au moins un à changer), `verification` (publication, 2 à 5 pistes d’enquête,
  verdict `fiable` / `douteux` / `faux`), `permissions` (1 à 3 applis, 2 à 5 permissions chacune). Le schéma de chacun est
  dans `src/content/schema.ts`.
- Jeux ludiques (moins de lecture, un geste à la place d’un choix rédigé ; titre affiché dans `src/minigames/titres.ts`) :
  - `telephone` (téléphone jouable) : 2 à 5 `messages` ; l’élève touche le `lien` pour voir son adresse `reel`, puis
    ouvre, supprime, bloque, signale ou montre à un adulte. Un message `piege` a une `reparation`, proposée s’il l’a ouvert ;
  - `chasse` (chasse aux pièges) : un message, ses `pieges` (passages à toucher) et des `leurres` (passages normaux) ;
    chaque passage figure dans le `texte`, sans chevauchement ;
  - `swipe` (arnaque ou pas) : 4 à 12 `cartes` d’une ligne envoyées à `gauche` ou à `droite` (doigt, boutons ou flèches) ;
  - `rush` (boîte aux lettres) : 4 à 10 `messages` avec la `bonne` action (`ouvrir`, `supprimer`, `signaler`) ; un
    message à ne pas ouvrir a une `reparation`. Avec le chrono, un message arrive toutes les 5 s ;
  - `coffre` (coffre-fort) : des `blocs` à assembler, dont des blocs `perso` (prénom, date) à éviter, et un `objectif` ;
    3 blocs non personnels doivent suffire (testé) ;
  - `videur` : même config que `permissions`, chaque badge se décide d’un geste avec un retour immédiat ;
  - `puzzle` (identité) : des `pieces` (collège, rue…) et des `publications` qui en donnent ou non ; supprimer une
    publication répare en partie ;
  - `loupe` : une `image` dessinée (`src/minigames/loupe-images.ts`, zones au libellé neutre), sa `description` pour qui
    ne la voit pas, et chaque zone décrite (`anomalie` ou non) ;
  - `cercle` (cercle de confiance, thèmes sensibles) : une `situation` et des `personnes` ; ni chrono ni score affiché.
    Pas encore utilisé : il attend une mission sensible relue.
- Faux écran (`ecran.app`) : `sms`, `chat`, `social` (`certifie`, `abonnes`, `bio`, `media`, `stats`, `commentaires`),
  `mail` (`adresse`, `sujet`, `pieceJointe`), `web` (`url`, sans `url` pour l’écran d’une appli). Chaque message peut avoir
  une `heure` (HH:MM) et un `apercu` de lien ; les liens sont repérés automatiquement dans le texte.
- Chaque choix `bon` ou `risque` a un `geste` (ce que le téléphone montre quand on le choisit : `ouvrir-lien`, `bloquer`…) ;
  le geste `repondre` exige une `reponse`, le message envoyé. La liste est dans `src/content/schema.ts` (`GESTES`).
- Chaque scénario a un choix `aide` (« Je demande de l’aide… »), au moins un indice pertinent et un `aRetenir`.
- Chaque scénario avec un choix `risque` a un bloc `pourquoi` : 3 ou 4 leviers (`content/leviers.yaml`), chacun avec
  `truc` (comment l’arnaqueur a joué sur ce levier ici) et `parade` (le geste à faire la prochaine fois).
- Le texte du choix `risque` est la vraie pensée d’un ado, qui tente vraiment : jamais une évidence.
- Situation fiable (`fiable: true`) : un message vrai, sans danger, ni `pourquoi` ni `recuperation` ; le choix `risque` y
  est d’en faire trop (bloquer, signaler, accuser) ou de passer à côté. Les missions classiques 6e et 5e – 3e hors thèmes
  sensibles en ont 2 sur 5 scénarios (40 %), jamais en premier ; aucune ne demande d’argent, de code ni de mot de passe.
- Actions de récupération (`recuperation.action`) : notamment `prevenir-contacts` et `corriger-partage`
  (« Préviens que c’était faux », pour une fausse info partagée) ; la liste complète est dans `src/content/schema.ts`.
- `recuperation.siChoix` ne cite que des choix `risque` ou `bon`, jamais le choix `aide`.
- Marques **fictives** uniquement dans les faux écrans (un test le vérifie).
- 6e : `texteSimple`, `consequenceSimple` (choix risqués) et `aRetenirSimple` obligatoires.
- Thème sensible : `fiche.siRevelation` obligatoire (3018, 119 et 3114 cités), bloc `relecture` obligatoire, et
  relecture interne renforcée avant publication (voir « Thèmes sensibles »).
- Ton : tutoiement, jamais culpabilisant, une conséquence réaliste et toujours une action possible.

Exemple de référence : `content/missions/phishing/p-6e-colis.yaml`.

### Faux téléphone

Chaque scénario s’affiche dans une scène (`src/phone/SceneTelephone.vue`, qui reçoit un objet `Scene` défini dans
`src/phone/scene.ts`) : le téléphone à gauche, un panneau à droite avec la question, les choix A, B, C, puis la suite.
Le scénario démarre sur l’écran verrouillé : toucher la notification ouvre l’appli, et les choix n’apparaissent qu’à ce
moment, une fois le message lu. Depuis l’appli, l’écran d’accueil montre les autres applis, inactives.

Règles d’écriture :
- `ecran.appNom` : nom d’une appli du registre `src/phone/applis.ts` (tableau ci-dessous), aussi pour les
  notifications d’un fil. Chaque marque a sa coque (`src/phone/marques/`) ; une page web (`app: web`) s’ouvre toujours
  dans le Navigateur, sauf les fiches du Magasin d’applis.
- `ecran.notification` (facultatif) : texte de la notification d’entrée sur l’écran verrouillé. Sans lui, la
  notification reprend le début du premier message du contact (60 caractères au plus).
- `boutons` (pages web) : 1 à 4 libellés de boutons, affichés inertes sous le texte de la page. Ne plus écrire de bouton
  simulé « [Libellé] » dans le texte (un test le vérifie).
- `reaction` (choix d’un scénario) : message du contact juste après le choix, en bulle. Obligatoire pour chaque choix
  `bon` ou `risque`, sauf le geste `bloquer` (le contact ne peut plus écrire) ; le choix `aide` n’en a pas (le téléphone
  est posé). `reactionSimple` : la même réaction en lecture simplifiée.
- `passage` (chaque indice) : texte exact à surligner dans l’écran. Il doit figurer **mot pour mot** dans un texte
  que le téléphone surligne (`textesLus`, `src/phone/ordreLecture.ts` : contact, sujet, adresse, domaine ou chemin de
  l’URL, messages, boutons, bio, média, commentaires), en lecture normale et en lecture simplifiée (`texteSimple`) : un
  test le vérifie. Le nom de l’appli, les aperçus de lien, l’URL entière et l’auteur d’un commentaire ne comptent pas.
  Les indices sont numérotés ①, ②… dans l’ordre de lecture du téléphone (en-tête, puis corps de
  haut en bas, `src/phone/ordreLecture.ts`), pas dans l’ordre du fichier ; « Ce qui devait t’alerter » reprend les mêmes
  numéros.

| `appNom` | Évoque (documentation seulement) |
|---|---|
| `SnapTalk` | Snapchat, Instagram |
| `ChatCord` | Discord |
| `StreamTube` | YouTube, TikTok |
| `Revendo` | Vinted, Leboncoin |
| `GameBox`, `GameBox Chat` | Roblox, Fortnite |
| `BanqueNova` | une appli bancaire |
| `Mon Collège`, `Mon Lycée` | l’ENT |
| `Messages` | les SMS |
| `Mail` | Gmail, Apple Mail |
| `Navigateur` | Chrome, Safari |
| `Magasin d’applis` | App Store, Play Store |
| `Météo` | une appli météo |

Les vraies marques de la colonne de droite ne servent qu’à guider l’écriture : elles n’apparaissent jamais dans le
texte visible du jeu.

Pour revoir un faux écran hors mission : page `/#/atelier-telephone` (filtre par type d’écran et par marque, mode,
animations, entrée par notification, indice joué, rejouer la séquence, réinitialiser).

### Parcours de l’île (6e)

Une mission `format: parcours` est une traversée d’île : 4 à 6 étapes `type: lieu` (et au plus un mini-jeu, deux au lycée), sans faux
écran ni étape « indices ». Chaque lieu a un nom (`lieu`), un décor dessiné (`decor`, liste `DECORS` dans
`src/content/schema.ts`), un récit à la 2e personne (`guide`, et `guideSimple` en 6e), une question et des choix avec
leur `reaction` (`reactionSimple` pour les choix risqués en 6e). Les règles des scénarios s’appliquent : choix `aide`
(qui commence par « Je demande de l’aide »), bloc `pourquoi`, `aRetenir`, récupération sur au moins 2 lieux. Les
citations « … » d’un `truc` doivent figurer dans le récit. Un décor différent par lieu.

Exemple de référence : `content/missions/comptes/c-6e-parcours.yaml`.

Chaque choix de lieu a un `court` (6e et 5e – 3e, testé) : l’action seule, 8 mots au plus, sans point final, affichée
sur le bouton. La phrase entière (`texte`) reste dans la fiche, le Plan B et derrière « Lire les réponses en entier ».
Dans un scénario, le choix s’affiche comme un geste (icône et verbe du `geste`, liste `LIBELLES_GESTES` dans
`src/phone/gestes.ts`), avec la bulle `reponse` pour « Répondre » et le `texte` seulement si deux choix ont le même geste.

Règle de progression : l’élève n’avance d’une plateforme que sur un choix `bon` ou `aide`. Après un piège, il voit
le pourquoi, la réaction et le geste de récupération éventuel, puis il reste sur le même lieu et réessaie, le choix
risqué déjà essayé étant barré. Au premier parcours, l’élève choisit son personnage (conservé ensuite, modifiable dans
les réglages) ; la mission s’affiche sur une île propre à son thème, où le personnage saute de plateforme en
plateforme jusqu’à l’objet à gagner. Un parcours dont le thème n’a pas d’île garde la progression classique, sans
personnage ni scène.

Règles d’écriture propres à cette progression :
- la `reaction` d’un choix risqué ne suggère jamais de passer à la suite (« tu continues ta route… ») : l’élève reste
  sur place et va réessayer ; elle peut en revanche évoquer le nouvel essai ;
- le choix piège ne doit pas se reconnaître à sa forme (longueur, ton, ponctuation, justification) : les bons choix
  sont justifiés, les choix risqués le sont parfois aussi ;
- « Réflexe vérif » exige qu’aucun piège n’ait été essayé dans aucun lieu, même un lieu ensuite passé ;
- le retour en arrière est présenté à l’élève comme un jeu : « Dans la vraie vie, on ne revient pas en arrière ; ici,
  tu peux rejouer ce moment. », puis « Retour au même moment : essaie un autre choix. ».

### Parcours à routes (5e – 3e et lycée)

Les parcours 5e – 3e et lycée (un par île et par tranche) proposent trois routes qui se rejoignent au dernier lieu : deux
bonnes routes et une route de réparation. Le format reste
`format: parcours` ; l’enchaînement se décrit avec `suite`, un identifiant d’étape accepté sur un lieu ou sur l’un de ses
choix. Une route est la suite d’étapes suivie de la première à la dernière étape du fichier, en suivant les `suite`.

Règles :
- une seule bifurcation : le choix `bon` et le choix `aide` d’un même lieu ont chacun un `suite` différent ; un choix
  `risque` fait rester sur place et réessayer, sauf le choix qui ouvre une route de réparation (ci-dessous) ;
- `suite` n’existe pas sur un mini-jeu, qui enchaîne toujours sur l’étape suivante du fichier ;
- en 5e – 3e, chaque parcours a un jeu ludique juste avant le dernier lieu, commun aux trois routes : les routes qui ne
  passent pas par lui dans l’ordre du fichier y renvoient avec `suite` ;
- au lycée, deux mini-jeux différents se suivent avant le dernier lieu : le tri « le bon recours », puis un jeu ludique.
  Le jeu ludique ne nomme aucun dispositif : les recours restent dans le tri, sourcé par le dossier de recherche ;
- toutes les routes ont la même longueur (4 à 6 lieux, 5 en pratique), avec un décor différent par lieu ;
- aucune route n’est présentée comme meilleure : toutes terminent la mission et gagnent l’objet de l’île. L’écran de
  fin indique la route prise et propose de rejouer pour découvrir les autres.

Route de réparation (parcours 5e – 3e et lycée, numéro 3c) : la bifurcation a trois choix, `bon`, `aide` et un choix `risque` qui porte lui
aussi un `suite`. Ce choix risqué ouvre une troisième route, celle de la réparation : après la réaction « Tu avances
quand même. », l'élève peut « Réessayer » ou « Continuer » vers des lieux propres à cette route. Règles propres à cette
route :
- `suite` n'est autorisé sur un choix `risque` que sur le lieu de bifurcation ; ailleurs, un choix risqué fait toujours
  rester sur place et réessayer ;
- les trois routes ont la même longueur et se rejoignent au dernier lieu ; la route de réparation n'est ni punie ni
  récompensée davantage : l'écran de fin dit « Tu as fait une erreur et tu l'as réparée : c'est aussi un réflexe. » et
  propose « Rejouer pour découvrir les autres routes » ;
- les lieux de réparation montrent les gestes dans l'ordre (les gestes de réparation propres à l'incident, dans l'ordre).

Le contenu lycée s'appuie sur le dossier de recherche `docs/recherche/2026-10-24-dossier-lycee.md` : chaque fait,
dispositif et formulation juridique y est sourcé. Les parcours lycée « vie privée » et « appareils » ont été
relus par l’équipe le 2026-10-28 et sont publiés.

Les routes sont calculées et vérifiées dans `src/engine/routes.ts` (longueur égale, bifurcation unique, cibles
valides), puis par `tests/unit/node/content-real.test.ts` sur le vrai contenu. Parcours de bout en bout :
`tests/e2e/parcours-routes.spec.ts`. Ces parcours correspondent aux numéros 3a, 3b et 3c du plan B.
Exemples de référence : `content/missions/phishing/p-college-parcours.yaml` (5e – 3e) et `content/missions/phishing/p-lycee-parcours.yaml` (lycée, avec le mini-jeu « tri » sur chaque route).

## Thèmes sensibles

Les thèmes marqués `sensible: true` dans `content/themes.yaml` (cyberharcèlement, rencontres en ligne) affichent un
avertissement avant de commencer, un bandeau d’aide permanent (3018…) et un bouton « Passer ce scénario ». Le
chronomètre du tri n’y tourne jamais.

**Statut de relecture.** Chaque mission d’un thème sensible porte un bloc obligatoire dans son YAML ; toute autre mission peut aussi l’avoir (par exemple une mission lycée à faire relire) :

```yaml
relecture:
  statut: a-relire        # a-relire | relue-interne | relue-association
  par: Équipe Cyber Réflexes ; relecture protection de l’enfance   # obligatoire sauf a-relire
  date: 2026-10-20                                   # obligatoire sauf a-relire
```

**Brouillons visibles en local, cachés en ligne.** Toute mission au statut `a-relire`, sensible ou non, est incluse avec un bandeau
« Brouillon » (en tête de mission, sur la fiche enseignant et sur la version papier) dans `npm run dev` et dans un build avec `VITE_BROUILLONS=1` (c’est celui des tests E2E). Elle est
exclue de `npm run build`, donc du site publié : le thème reste « Bientôt disponible » tant qu’il n’a aucune mission
publiable. Une mission sans bloc `relecture` (hors thème sensible) est publiée normalement. Le contrôle de production n’est pas dans `npm run test:e2e` (qui tourne sur le build avec brouillons) : c’est
la CI qui exécute, après le build de production, `npx tsx scripts/verifier-publication.ts`. Ce script échoue si
l’identifiant d’un brouillon se retrouve dans `dist/assets/*.js`, ou si la liste des brouillons à bloquer ne correspond
pas aux missions `a-relire` relues directement dans les YAML. En local : `npm run build`, puis le même script.
Les tests de contenu chargent toujours tous les brouillons.

**Les 3 verrous de la relecture interne** (une mission passe à `relue-interne` quand ils sont tous passés) :
1. les tests automatiques sont verts (formules culpabilisantes, 3018, vocabulaire explicite, rôles, récupérations…) ;
2. une relecture « protection de l’enfance » dédiée est faite, et toutes ses remarques sont traitées ;
3. une relecture humaine par l’équipe, si possible aussi par un enseignant, un ou une CPE ou un infirmier scolaire, à
   partir de la fiche enseignant imprimable et de l’export ci-dessous.

**Exporter pour la relecture.** `npm run export:relecture` écrit un fichier Markdown par mission sensible ou `a-relire` dans
`dist-relecture/` (option `--toutes` pour toutes les missions). Chaque fichier se termine par une annexe avec les textes
affichés autour des étapes : avertissement, numéros d’aide du thème, texte complet des gestes de récupération utilisés,
leviers avec leur parade (dont « Autre chose »), textes de fin de mission. Ces textes viennent de
`src/recovery/textes.ts` et `src/mission/textesSensibles.ts`, lus aussi par le jeu. Ce dossier n’est pas versionné.

**Passer une mission en `relue-interne`.** Dans son YAML, remplacer le bloc par :

```yaml
relecture:
  statut: relue-interne
  par: Équipe Cyber Réflexes ; relecture protection de l’enfance
  date: 2026-10-20
```

puis lancer `npm test` et `npm run test:e2e` : la mission est alors incluse dans le build publié (sans bandeau
« Brouillon »). Les tests E2E des brouillons (`tests/e2e/sensibles.spec.ts`) passent par `VITE_BROUILLONS=1`, qui reste
actif dans `playwright.config.ts`. Quand une mission est relue, retirer d’abord son identifiant de la liste `MISSIONS` de ce fichier ou adapter l’assertion du bandeau « Brouillon ».

## Design et accessibilité

- **Jetons** : les couleurs, rayons, ombres et la durée d’animation vivent dans `src/styles/palette.ts` (valeurs) et `src/styles/tokens.css` (variables CSS). Il faut modifier les deux ; `tests/unit/palette.test.ts` vérifie qu’ils concordent.
- **Contrastes** : `npm test` contrôle les rapports de contraste (≥ 4,5:1 pour le texte, ≥ 3:1 pour les composants et le focus), en clair comme en sombre.
- **Briques** : les classes communes (boutons, cartes, encadrés, choix…) sont dans `src/styles/composants.css`.
- **Hulotte et l’agent·e** : la mascotte Hulotte (`expression` selon l’état) et l’agent·e du tableau de bord (`AgenteCyber`, aux couleurs du personnage choisi) sont décoratives (`aria-hidden`) et toujours accompagnée d’un texte ; `PastilleTheme` affiche l’icône et la couleur d’un thème.
- **Pas de couleur en dur** dans les `<style>` des `.vue` : utiliser `var(--…)` (vérifié par `tests/unit/styles-sans-hex.test.ts`). Seuls les dessins SVG du `<template>` et `print.css` gardent des couleurs littérales.
- **Thème** : bleu nuit (sombre) par défaut depuis la refonte V2, modifiable dans Réglages › Thème (Automatique, Clair, Sombre) ; l’attribut `data-theme` sur `<html>` porte le choix. Réglage « Animations » et `prefers-reduced-motion` coupent toutes les transitions.
- **Audit** : `tests/e2e/a11y.spec.ts`, `tests/e2e/theme.spec.ts` et `tests/e2e/refonte-v2.spec.ts` (tableau de bord, défis et profil en clair et en sombre) lancent axe sur les écrans principaux.

## Déploiement

Le site est publié sur GitHub Pages par `.github/workflows/ci.yml` à chaque push sur `main`, une fois lint,
types, tests unitaires, tests du contenu et tests E2E passés.

Première mise en place :
1. Créer le dépôt sur GitHub et pousser la branche `main`.
2. Dans *Settings → Pages*, choisir *Source : GitHub Actions*.
3. (Optionnel) Dans *Settings → Secrets and variables → Actions → Variables*, ajouter `VITE_CONTACT_URL`
   (par exemple l’URL des issues du dépôt), puis l’exposer au build dans le workflow si besoin.
