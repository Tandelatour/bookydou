# Suivi MVP Bookydou

Audit realise le 23 aout 2026 a partir des specs du dossier `Documentation/SPECS` et de l'etat actuel du depot `alpha-bookydou`.

Ce document sert de tableau de bord simple.

- `[x]` : present et coherent dans le code a la date de l'audit.
- `[ ]` : reste a faire, a arbitrer, ou a valider fonctionnellement.

## Lecture rapide

Le MVP fonctionnel est deja tres avance. Les grands parcours metier sont presents cote API et cote client.

Le reste a faire se concentre surtout sur :

- la validation fonctionnelle de bout en bout ;
- quelques ecarts entre la spec technique et l'implementation actuelle ;
- la finition i18n et messages d'erreur ;
- la stabilisation finale avant mise en production.

## Deja en place dans le code

### Compte utilisateur

- [ ] Inscription utilisateur par Firebase Authentication (configuration et validation fonctionnelle à effectuer).
- [ ] Connexion utilisateur par Firebase Authentication (configuration et validation fonctionnelle à effectuer).
- [ ] Déconnexion côté client Firebase (validation fonctionnelle à effectuer).
- [x] Consultation du profil.
- [x] Modification du profil.
- [ ] Modification du mot de passe depuis Firebase Authentication (parcours à finaliser après configuration Firebase).
- [x] Suppression logique du compte.
- [x] Image de profil.
- [ ] Connexion Google par Firebase Authentication (configuration et validation fonctionnelle à effectuer).

### Protection contre les robots

- [ ] Limites de débit de l'API : création de compte et installations comptées par adresse internet ; recherche de livres et de séries, envois d'images, invitations et propositions de logins comptés par compte ; limite générale très large sur tout le reste. Au-delà, l'API répond 429 avec le délai d'attente et un message en français. Les valeurs sont dans `bookydou-api/Configuration/LimitationRequetes.cs` (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Contrôle anti-robot à l'inscription par e-mail (Cloudflare Turnstile, le plus souvent invisible), vérifié par le serveur. Actif seulement quand `AntiRobot:CleSite` et `AntiRobot:CleSecrete` sont renseignées dans `appsettings.Production.json` ; la connexion Google n'est pas concernée (implémenté le 30 décembre 2026, clés à créer et validation fonctionnelle à effectuer).

### Administration privée

- [ ] Consultation des utilisateurs et livres récents réservée aux UID Firebase configurés (implémentée, validation fonctionnelle à effectuer).
- [ ] Tickets : depuis le menu du compte, « Signaler ou proposer » permet à une personne connectée d'envoyer un problème ou une idée et de suivre le statut de ses messages ; l'administration liste les tickets à traiter ou clos et permet de changer leur statut (Nouveau, En cours, Terminé, Refusé) ; vingt envois au plus par personne sur vingt-quatre heures ; les tickets sont supprimés avec le compte. Migration `AjouterTickets` (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).

### Livres

- [x] Creation manuelle d'un livre.
- [x] Recherche de livre par ISBN / terme avec suggestions.
- [ ] Classement multi-fournisseurs des éditions par pertinence, langue et complétude des métadonnées.
- [ ] Recherche par titre ou auteur élargie : livres déjà enregistrés dans Bookydou d'abord, catalogue de la BnF pour les éditions françaises (recherches complètes), Open Library et Google Books interrogés en parallèle avec une seconde tentative si Google Books est en panne passagère, couverture reprise d'une autre source pour le même ISBN, fiches de lecture placées après l'œuvre, résultats des sources extérieures mémorisés douze heures ; seuls les cinq meilleurs résultats sont affichés d'abord, la suite avec « Voir plus de résultats » ; ISBN d'édition française (978-2, 979-10) toujours vérifié auprès de la BnF pour l'éditeur et la date ; faute d'une lettre tolérée dans les résultats Google Books et Open Library ; message explicite quand un numéro saisi n'est pas un ISBN valide (implémenté le 22 octobre 2026, validation fonctionnelle à effectuer).
- [ ] Recherche par série : taper un nom de série (« les strompf », « seigneur des anneaux ») affiche tous ses tomes dans l'ordre, ceux déjà dans la collection choisie étant cochés d'avance (même ISBN, même série et même numéro, ou même titre) ; les tomes manquants se cochent un par un ou tous d'un coup et s'ajoutent en une fois ; les fautes d'orthographe sont corrigées pour environ 390 séries courantes, proposées aussi pendant la frappe ; tomes trouvés à la BnF (séries et numéros exacts des notices détaillées), dans Open Library et dans Google Books, chaque demande annonçant le logiciel qui la fait, faute de quoi la BnF refuse de répondre ; livres d'un autre auteur écartés, rééditions d'une même série réunies, titre du tome pris chez l'éditeur principal ; « Léonard le génie » retrouve la série « Léonard » ; un numéro absent des catalogues est signalé sous la liste, jamais proposé comme un livre ; si la BnF tarde (parfois plus de trente secondes), sa réponse est attendue en arrière-plan : les premiers tomes s'affichent puis la liste se complète toute seule ; tri des collections tenant compte des nombres (tome 2 avant tome 10) (implémenté le 29 décembre 2026, Open Library et BnF vérifiés avec de vraies recherches, Google Books à vérifier en production ; listes incomplètes et faux tomes corrigés le 30 décembre 2026 : les numéros absents sont redemandés à la BnF, les romans et leur adaptation du même nom (« La Tour sombre ») forment deux listes, essai sur 92 séries ; validation fonctionnelle à effectuer).
- [ ] Livres connus d'abord : le classement tient compte des lecteurs, notes et éditions recensés par Open Library, montre une ligne par œuvre avec une édition française de librairie, et range les résultats confidentiels derrière « Voir … résultats de plus » (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Affichage « Par saga » d'une collection : livres réunis par saga (d'après le titre, le tome, l'ISBN ou les séries déjà connues), nombre de tomes possédés et numéros manquants visibles sans ouvrir la saga, tomes manquants ajoutables un par un, filtre « Sagas incomplètes », liste des manquants à partager (téléphone) ou à copier (ordinateur) ; les sagas encore inconnues sont cherchées une par une dans les catalogues pendant que l'écran est ouvert ; les hors-série « tome 0 » et les tomes pas encore parus ne comptent pas comme manquants ; un livre possédé est reconnu même si son titre porte l'édition, le traducteur ou la série (implémenté le 30 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Séries gardées en base trente jours pour un affichage immédiat, et séries courantes préparées d'avance en production, une par une. Migration `AjouterSeriesMemorisees` (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Sur téléphone, glisser un tome vers la droite le coche et vers la gauche le passe (non coché) ; un long glissement à gauche marque pour retrait un tome déjà dans la collection affichée, sauf en lecture seule ; rien n'est enregistré avant le bouton du bas, qui annonce les ajouts et les retraits (« Ajouter 2, retirer 1 ») (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Parcours d'ajout allégé : scanner, recherche et saisie libre visibles d'emblée, puis « Vérifier et enregistrer » avec, sur téléphone, le bouton d'enregistrement toujours visible ; le titre n'est plus répété sous l'en-tête (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Tolérance aux fautes, variantes de tome et affichage des suggestions sans ISBN.
- [x] Reutilisation d'un livre existant si l'ISBN est deja connu.
- [x] Consultation du detail d'un livre.
- [ ] Fiche livre refaite d'après les maquettes du 25 octobre 2026 : sur téléphone, tout tient sur un écran (couverture, titre, auteur, éditeur · édition · tome · année, ISBN, note en étoiles modifiable d'un appui, interrupteur Non lu / Lu, résumé coupé qui s'ouvre en entier dans un panneau) et les actions « Modifier le livre », « Ajouter à une autre collection » et « Retirer de la collection » sont dans un panneau ouvert par « … » dans l'en-tête ; sur ordinateur, deux colonnes avec couverture, lecture et note à gauche, titre, résumé complet, détails et collection à droite ; les champs vides ne sont plus affichés ; le retrait demande une confirmation (implémenté le 25 octobre 2026, validation fonctionnelle à effectuer).
- [x] Modification d'un livre.
- [ ] Notes personnelles : chaque personne a sa propre note sur un livre, la même dans toutes ses collections, y compris en rôle Lecture ; les notes existantes sont recopiées pour le propriétaire et les membres des collections qui contiennent le livre (migration `AjouterNotesPersonnelles`, l'ancienne colonne `Livres.Note` est conservée sans être utilisée) (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Droits de modification des fiches : la fiche et la couverture d'un livre ne sont modifiables que si toutes les collections actives qui le contiennent sont à soi ou partagées avec soi en Enrichissement ou Gestion ; les administrateurs gardent l'accès ; sinon les actions « Modifier » disparaissent et un message l'explique (implémenté le 29 décembre 2026, validation fonctionnelle à effectuer).
- [ ] Import d'une image de couverture JPG, PNG ou WebP depuis la création ou la modification d'un livre (implémenté, validation fonctionnelle à effectuer).
- [x] Champs MVP presents : ISBN, titre, auteur textuel, editeur, edition, tome, note, date de publication, description, image.
- [ ] ISBN facultatif : un livre sans ISBN (ancien, BD, édition privée) peut être créé et ajouté, depuis la saisie manuelle comme depuis une suggestion ; l'unicité reste vérifiée quand l'ISBN est renseigné. Migration `RendreIsbnFacultatif` appliquée par le service de migrations au premier déploiement qui l'inclut (implémenté le 22 octobre 2026, validation fonctionnelle à effectuer).
- [ ] Ajout de livres en série : bouton « Ajouter et continuer » qui reste sur l'écran, confirme l'ajout avec un lien vers la collection et rouvre le scanner si le livre venait du scanner (implémenté le 22 octobre 2026, validation fonctionnelle à effectuer).
- [ ] Saisie manuelle allégée : titre, auteur, tome, ISBN facultatif et couverture visibles, autres champs dans « Plus de détails », année de publication au lieu d'une date en texte libre (implémenté le 22 octobre 2026, validation fonctionnelle à effectuer).
- [ ] Corrections de l'écran d'ajout : message « Aucun résultat. » quand la recherche ne trouve rien, ajout d'un livre existant protégé contre le double clic, couverture importée retrouvée sans dépendre de l'ISBN et signalée en cas d'échec, sélecteur de collection chargé une seule fois, année seule ou date vide acceptées par le serveur à la création comme à la modification, classement de la recherche par titre corrigé (un mot du titre présent par hasard dans un nom d'éditeur ne fait plus passer ses livres devant ; un titre qui contient tous les mots cherchés passe en tête) (implémenté le 22 octobre 2026, validation fonctionnelle à effectuer).
- [x] Unicite de l'ISBN cote base et cote API.
- [x] Modele pret pour `Auteur`, `Edition`, `Genre` et relations associees.

### Collections

- [x] Creation d'une collection.
- [x] Liste des collections de l'utilisateur connecte.
- [x] Detail d'une collection.
- [x] Suppression logique d'une collection.
- [x] Collection par defaut.
- [x] Ajout d'un livre dans une collection.
- [ ] Choix de la collection et création rapide depuis l'écran d'ajout d'un livre.
- [x] Prevention des doublons dans une collection.
- [x] Statut lu / non lu par collection.
- [x] Mise a jour de lecture unitaire.
- [x] Mise a jour de lecture en masse sur plusieurs livres.
- [x] Retrait d'un ou plusieurs livres d'une collection.
- [x] Partage d'une collection par invitation entre utilisateurs.
- [x] Rôles de partage : lecture, enrichissement et gestion.
- [x] Statut de lecture indépendant pour chaque membre.
- [ ] Validation fonctionnelle complète du partage entre deux comptes.
- [ ] Vue centralisée « Partager » avec sélection d'une collection gérée.
- [ ] Suggestions d'utilisateurs par préfixe de login.
- [ ] Blocage explicite des membres et invitations déjà en attente.

### Navigation et partage contextuels

- [ ] Refonte responsive mobile Pixel 7 avec navigation basse PWA à trois entrées et prise en compte des zones sûres Android.
- [ ] Navigation centrée sur les livres avec ouverture directe de la collection principale.
- [ ] Accès direct à la bibliothèque depuis le logo et le bouton « Ma bibliothèque ».
- [ ] Sélecteur de collection et gestion contextuelle depuis une collection ouverte.
- [ ] Notifications d’invitations intégrées au menu du profil.
- [ ] Chargements réseau dédupliqués et scanner ISBN chargé à la demande.
- [ ] Requêtes de collections séparées pour limiter les jointures coûteuses.
- [ ] Mémorisation du mode d’affichage des livres par utilisateur.
- [ ] Barre de navigation basse affichée sur tout téléphone, dans le navigateur comme dans l’application installée (implémentée le 21 octobre 2026, validation sur appareil à effectuer).
- [ ] En-tête qui reste visible au défilement sur mobile, effets de survol réservés à la souris et textes de navigation agrandis (implémenté, validation sur appareil à effectuer).
- [ ] Confirmations de retrait de livres et de départ d’une collection partagée dans une fenêtre intégrée au site (implémenté, validation fonctionnelle à effectuer).
- [ ] Passe d'amélioration sur téléphone du 29 décembre 2026 : la bibliothèque défile avec la page entière et se rouvre là où on l'avait laissée ; les filtres s'ouvrent depuis le bas avec le nombre de livres trouvés ; le bouton « + » ajoute à la collection ouverte (sauf en rôle Lecture) ; une collection vide propose « Ajouter un livre » ; les cartes de « Mes collections » sont plus courtes et s'ouvrent d'un appui ; les champs font au moins 16 px pour éviter le zoom de l'iPhone ; les zones d'appui sont agrandies ; les formulaires occupent toute la largeur ; la fenêtre de suppression n'est plus transparente (implémentée, validation sur téléphone à effectuer).
- [ ] Interface allégée sur téléphone d'après les retours du 29 décembre 2026 : dans la bibliothèque, les cases sont masquées, un appui ouvre la fiche, un appui long ou « Sélectionner » dans le menu commence la sélection et ses actions remplacent la barre basse ; couvertures plus grandes, titres sur deux lignes, filtres rapides Tous / À lire / Lus et tri par titre, auteur, ajout récent ou note ; le panneau des filtres montre d'abord statut, genre et auteur, le reste sous « Filtres avancés » ; bandeau jaune-vert conservé en version compacte à la demande de l'utilisateur, fond crème et vert `#526D3E` pour les actions ; la fiche affiche aussi les détails et les collections du livre ; pendant une modification, la navigation est masquée, « Enregistrer les modifications » reste visible, les champs secondaires sont repliés et quitter sans enregistrer demande une confirmation. Le nouveau formulaire de modification et sa confirmation concernent aussi l'ordinateur (implémenté, validation sur téléphone à effectuer).
- [ ] Couleur de la barre du téléphone accordée au thème clair ou sombre choisi (implémenté, validation sur appareil à effectuer).
- [x] Vue liste de la bibliothèque refaite avec le tableau Mantine : en-tête fixe, tri par colonne, pastille de lecture en un clic, modification directe au clavier façon tableur, sélection de plage avec Maj, affichage compact sur téléphone (implémenté le 21 octobre 2026, validé par l’utilisateur le 22 octobre 2026 pour la bêta).
- [x] Vue cartes de la collection : ouverture du livre en un seul clic ou appui, couverture de remplacement de couleur unie, choisie dans une gamme de huit teintes et toujours la même pour un livre donné (aussi dans les miniatures de la liste), pour les livres sans image ou dont l'image ne charge pas, titres et auteurs agrandis selon la taille de texte choisie sans changer la taille des cartes, message quand aucun livre ne correspond à la recherche ou aux filtres (implémenté et validé par l’utilisateur le 22 octobre 2026 pour la bêta).
- [x] En-tête de collection compact sur ordinateur : nombre de livres à côté du titre, puis une seule barre regroupant l'ajout de livre, la recherche, les filtres, les colonnes, les options, le choix d'affichage et le menu de la collection ; le tableau prend la hauteur de ses livres et défile à l'intérieur au-delà de l'écran, pour laisser le pied de page visible (implémenté et validé par l’utilisateur le 22 octobre 2026 pour la bêta).
- [x] Pied de page compact sur ordinateur, tenu sur une seule ligne : identité, liens, thème et langue (implémenté et validé par l’utilisateur le 22 octobre 2026 pour la bêta).

### Fondations techniques

- [ ] Ouverture instantanée de la PWA : le compte, la liste des collections et les cinq dernières collections ouvertes sont conservés sur le téléphone, affichés immédiatement au lancement puis mis à jour en arrière-plan ; les requêtes du lancement partent en parallèle au lieu de s'enchaîner ; après une modification, la collection renvoyée par le serveur remplace l'ancienne sans nouveau chargement ; une coupure réseau n'affiche plus d'écran d'erreur quand un compte est déjà connu ; tout est effacé à la déconnexion et au changement de compte (implémenté le 25 octobre 2026, validation sur téléphone à effectuer).
- [ ] Réduction des rechargements PWA : cache mémoire des lectures livres/collections pendant deux minutes, requêtes simultanées dédupliquées, invalidation après écriture et changement de compte ; cache des couvertures publiques Google Books/Open Library (implémenté, validation fonctionnelle sur appareil à effectuer).

- [x] Backend ASP.NET Core Web API.
- [x] Front React + Vite + TypeScript.
- [x] Composants React en `.tsx`.
- [x] i18n client avec `fr` et `en`.
- [x] Migrations EF Core.
- [x] Swagger / OpenAPI en developpement.
- [x] README de lancement local.
- [x] Socle PWA : manifeste, installation en mode autonome et service worker pour le cache de l'application.
- [ ] Bandeau « Une nouvelle version de Bookydou est disponible » avec un bouton « Mettre à jour » qui active la nouvelle version et recharge l'application sans devoir la fermer ; vérification à chaque retour dans l'application et toutes les 30 minutes ; bandeau masquable avec « Plus tard » ; au-dessus de la barre basse sur téléphone, en bas à droite sur ordinateur (implémenté le 25 octobre 2026 ; visible à partir du déploiement suivant celui qui l'installe ; validation sur téléphone à effectuer).
- [ ] Stratégie PWA versionnée et démarrage direct sur la dernière collection (implémentée, validation fonctionnelle sur appareils et après déploiement à effectuer).
- [x] Périmètre fonctionnel V1 de la PWA documenté dans `Documentation/ScopePwa.md`.
- [ ] Point d’entrée « Installer l’application Bookydou » présent sur la page d’accueil, y compris sur ordinateur pour signaler la version téléphone (implémenté, validation fonctionnelle à effectuer). Depuis le 25 octobre 2026, l’onglet Android affiche toujours le bouton « Installer l’application » : il lance l’installation quand le navigateur la propose, sinon il affiche les trois étapes à suivre ; une application déjà installée est détectée sur Chrome Android et un message invite alors à l’ouvrir depuis l’écran d’accueil (validation sur téléphone à effectuer).
- [x] `yarn build` OK au 23 aout 2026.
- [x] `yarn lint` OK au 23 aout 2026.

### Automatisation et mise en production

- [x] Pipeline GitLab ajouté pour les validations client/API, la construction des images et les contrôles de sécurité.
- [x] Déploiement staging automatique depuis `dev` avec vérification de `/api/health`.
- [x] Déploiement production manuel depuis `main`.
- [ ] Procédure de retour arrière VPS à valider après le premier déploiement.
- [ ] Migrations de base appliquées automatiquement à chaque déploiement par un service dédié, après une sauvegarde complète de la base (dix sauvegardes conservées) ; l'API et le site ne sont remplacés que si la migration réussit (implémenté le 25 octobre 2026 ; `compose.yaml` à recopier sur le VPS, puis validation au premier déploiement, qui appliquera `RendreIsbnFacultatif`).
- [x] Variables et secrets de déploiement documentés sans secret commité.
- [x] Rôles et limites des agents documentés : branches et Merge Requests uniquement.
- [ ] Configurer les variables GitLab et protéger effectivement les branches dans le projet distant.
- [ ] Valider fonctionnellement le déploiement staging puis production.

## Reste a faire avant de considerer le MVP comme pret

### Ecarts fonctionnels visibles


### Confort non bloquant

- [ ] Ajouter un point d'entree clair dans l'interface pour modifier une collection si ce besoin est confirme.
- [ ] Valider fonctionnellement la différence visuelle entre les vues compacte et confort des livres, avec un affichage confort limité au titre et à l’auteur.

### Ecarts par rapport aux specs techniques

- [ ] Authentification par jeton Firebase vérifié par l’API ; la validation fonctionnelle dépend de la configuration du projet Firebase.
- [ ] Finaliser la strategie de base de donnees de production : vrai nom de base, vrai hote applicatif, configuration cible et strategie de migration/reprise.

### i18n et messages utilisateur

- [ ] Sortir les messages d'erreur encore codes en dur dans `bookydou-client/src/services/*.ts` vers l'i18n.
- [ ] Verifier qu'aucun texte utilisateur important ne reste hors des fichiers de traduction.
- [ ] S'assurer que les messages d'erreur API restent exploitables et traduisibles cote client.

### Stabilisation technique

- [ ] Refaire un `dotnet build` propre sans executable verrouille.
- [ ] Corriger l'alerte de vulnerabilite sur `Microsoft.OpenApi` 2.0.0 relevee au build.
- [ ] Verifier la configuration CORS et variables d'environnement de production.
- [ ] Valider fonctionnellement l'installation PWA et l'ouverture en mode autonome sur les navigateurs cibles.

## Validation fonctionnelle a cocher au fil de l'eau

### Parcours principaux

- [ ] Inscription puis connexion avec un nouveau compte.
- [ ] Deconnexion puis reconnexion avec le meme compte.
- [ ] Consultation puis modification du profil.
- [ ] Changement de mot de passe Firebase puis reconnexion avec le nouveau mot de passe.
- [ ] Suppression logique du compte.

### Parcours collections

- [ ] Creation d'une collection.
- [ ] Modification d'une collection depuis un acces visible dans l'interface.
- [ ] Suppression logique d'une collection.
- [ ] Definition d'une collection par defaut.
- [ ] Consultation de la liste de ses collections uniquement.

### Parcours livres

- [ ] Recherche ISBN qui retourne un livre existant.
- [ ] Recherche ISBN qui retourne une suggestion pre-remplie.
- [ ] Recherche textuelle tolérante aux accents, variantes de tome et fautes mineures.
- [ ] Classement de l’édition française la plus pertinente pour une série connue.
- [ ] Affichage d’une suggestion sans ISBN avec bascule vers la saisie manuelle.
- [ ] Creation manuelle d'un livre.
- [ ] Consultation du detail d'un livre.
- [ ] Modification d'un livre.

### Parcours lecture en collection

- [ ] Ajout d'un livre a une collection.
- [ ] Choix d'une autre collection ou création d'une collection depuis l'ajout d'un livre.
- [ ] Refus d'un doublon dans la meme collection.
- [ ] Marquage d'un livre comme lu.
- [ ] Marquage d'un livre comme non lu.
- [ ] Inversion de l'etat lu / non lu depuis l'interface.
- [ ] Marquage en masse sur plusieurs livres.
- [ ] Marquage de toute une collection comme lue.
- [ ] Retrait d'un livre de la collection.

## Notes d'audit

- Optimisation du 9 septembre 2026 : les anciens caches de services sont remplacés par un cache mémoire commun, limité à 60 réponses pour les listes et détails de collections et les détails de livres. Les erreurs HTTP, recherches et requêtes annulables ne sont pas mémorisées. Toute écriture invalide le cache avant et après son exécution ; une réponse antérieure ne peut pas le repeupler après invalidation. Le cache est vidé au changement de compte. Une réponse reste réutilisable pendant deux minutes après sa réception ; les changements réalisés ailleurs sont récupérés lors d'une nouvelle lecture après expiration. Aucun rafraîchissement périodique n'est ajouté. Les données privées ne sont pas persistées et leur consultation hors connexion reste hors périmètre.
- Les couvertures publiques Google Books et Open Library disposent d'un cache PWA distinct, limité à 24 images et sept jours, avec affichage depuis le cache et vérification réseau en arrière-plan. Cette limite tient compte du coût de stockage des réponses opaques. Les images privées de l'API sont exclues ; le décodage des couvertures est asynchrone. La validation fonctionnelle et la mesure des gains sur téléphone restent à effectuer.
- Vérifications du 9 septembre 2026 pour cette optimisation : `yarn build`, `yarn lint` et le contrôle TypeScript du code de production (`tsc --noEmit`, fichiers de test exclus) réussissent. Aucun test n’a été lancé ou modifié. Le build précache 85 ressources, soit environ 3,06 Mio : une installation ou mise à jour télécharge encore les ressources nouvelles, mais leur réutilisation est déjà prévue par le worker existant.
- Correctif PWA du 9 septembre 2026 : l’URL enregistrée par le client (`/sw.js`), le worker généré et la règle Nginx utilisent désormais le même nom. Cela évite qu’un worker ancien continue de servir un HTML qui référence des assets supprimés après un déploiement. Les images PNG statiques sont également incluses dans le précache. La validation après déploiement et actualisation reste à effectuer.
- Référence technique : [Workbox — cache des ressources et réponses opaques](https://developer.chrome.com/docs/workbox/caching-resources-during-runtime). La stratégie des couvertures maintient une vérification réseau en arrière-plan ; elle accélère leur affichage sans supprimer toutes les requêtes d'images. Conserver les collections après fermeture complète de l'application nécessiterait une persistance privée et une stratégie de synchronisation supplémentaires, hors du périmètre hors connexion V1 actuel.

- Le 25 octobre 2026, l'en-tête mobile n'affiche plus « Mes collections » à l'intérieur d'une collection ; il reste affiché sur la liste des collections. Dans une collection, sur téléphone, le nom de la collection, son nombre de livres et son menu sont placés dans l'en-tête, à la place de la ligne de titre de la page : toucher le nom ouvre la liste des collections pour en changer directement, avec les accès « Gérer mes collections » et « Créer une collection ». Sur téléphone, l'en-tête se masque quand on fait défiler vers le bas et réapparaît dès qu'on remonte (sauf si le menu du profil est ouvert, et sans animation si les animations réduites sont demandées). La validation sur téléphone reste à effectuer.
- Choix du 25 octobre 2026, demandé par l'utilisateur pour la rapidité de la PWA : contrairement à la note du 9 septembre, certaines données privées sont désormais conservées sur l'appareil (`localStorage`, service `memoireLocale`) : le profil connecté, la liste des collections et les cinq dernières collections ouvertes. Elles servent uniquement au premier affichage et sont toujours remplacées par la réponse de l'API. Elles sont effacées à la déconnexion, à la suppression du compte, à l'expiration de la session et au changement de compte Firebase. Ce n'est pas un mode hors connexion : sans réseau, la dernière version s'affiche avec un message d'erreur, et aucune modification n'est possible.

## Suites prévues après le MVP

- [ ] Étudier la consultation hors connexion, la synchronisation différée et les notifications push après validation du périmètre V1 PWA.
- [ ] Remplacer la configuration PWA reposant sur `inlineDynamicImports`, option désormais dépréciée par Vite, par son équivalent recommandé lors de la prochaine mise à niveau de l’outillage.

- L’authentification locale par cookie et les mots de passe MariaDB ont été remplacés par Firebase Authentication. L’API vérifie les jetons Firebase et associe leur `uid` aux profils Bookydou. Aucune migration de comptes n’est prévue, conformément au choix de repartir sans utilisateurs déployés.
- Les droits de collection sont appliqués par l’API : un membre en lecture consulte seulement (il peut tout de même cocher lu / non lu pour lui-même, ce statut étant personnel), un membre en enrichissement peut ajouter ou retirer un livre de la collection, et seul un gestionnaire peut supprimer la collection ou gérer son partage. La validation fonctionnelle entre deux comptes reste à effectuer.
- La suppression d’un compte masque ses collections, retire ses accès partagés et ses états de lecture, annule ses invitations en attente et efface son profil. Une reconnexion avec la même identité Firebase crée un nouveau compte Bookydou vide avec une bibliothèque par défaut ; les anciennes données ne sont pas restaurées.
- L’historique EF Core conserve les migrations incrémentales déjà appliquées, jusqu’à `20260909101655_RemplacerAuthentificationParFirebase`, qui reflète le modèle courant. Leur application à une base locale reste conditionnée à la configuration locale de MariaDB ; aucune base distante n’est visée.
- La migration `20260909101655_RemplacerAuthentificationParFirebase` a été appliquée à la base configurée le 9 septembre 2026.
- La base configurée a été recréée vierge le 9 septembre 2026, puis reconstruite intégralement par la chaîne de migrations EF Core. Les données Bookydou antérieures ne sont pas conservées.

- La refonte mobile PWA est intégrée au shell client ; sa validation fonctionnelle sur Pixel 7 reste à effectuer.
- La proposition d’installation de l’application est aussi visible sur ordinateur afin de signaler l’existence de la version téléphone ; sa validation fonctionnelle reste à effectuer.
- Le lancement de la PWA pointe désormais vers l’espace utilisateur ; une session valide évite l’écran de connexion et une session absente y est redirigée ; la validation fonctionnelle sur appareil reste à effectuer.
- Le cache PWA est désormais généré à partir des ressources versionnées du build. Une mise à jour attend la fermeture de la session avant son activation, afin de ne pas mélanger les fichiers de deux déploiements ni provoquer de flash. Les appels API privés ne sont pas mis en cache ; hors connexion, seul le shell applicatif déjà installé reste disponible. Le démarrage donne priorité à la dernière collection mémorisée, puis à la collection par défaut. La validation fonctionnelle sur appareil, en mode avion et après un déploiement reste à effectuer.
- L’écran de lancement natif de la PWA utilise désormais le même fond jaune Bookydou que l’écran de chargement applicatif ; la validation visuelle après installation ou mise à jour reste à effectuer.
- Un écran de démarrage HTML reprend immédiatement le visuel de chargement Bookydou avant le chargement de React et de ses styles ; la validation visuelle après déploiement reste à effectuer.
- Le serveur frontend compresse les ressources textuelles et applique des en-têtes de cache distincts aux assets Vite hashés, au service worker, au manifeste et aux visuels statiques ; la validation en production reste à effectuer.
- Sur mobile, le pied de page est remplacé par un menu d’informations dans l’en-tête, avec les liens utiles, la langue et le thème.
- La mémorisation de session est activée par défaut à la connexion et à l’inscription afin d’éviter les déconnexions à la relance de la PWA ; elle reste désactivable par l’utilisateur.
- L’écran de connexion mobile utilise désormais une largeur centrée et adaptée au téléphone, sans visuel desktop inutile.
- Les chargements de vues utilisent désormais l’écran Bookydou unifié avec logo et animation, y compris sur mobile.
- Les transitions entre les vues ne déclenchent plus l’écran de chargement plein écran ; celui-ci reste réservé aux chargements réellement bloquants.
- Les écrans de chargement des vues attendent désormais brièvement avant de s’afficher afin d’éviter les flashs lors des réponses rapides ou déjà en cache ; les chargements bloquants restent immédiats.
- Le délai des chargements non bloquants est fixé à 400 ms afin que les chargements de vues et les actions rapides ne provoquent plus de flash plein écran ; les restaurations de session et redirections restent signalées immédiatement.
- Les détails des livres et des collections sont conservés brièvement en mémoire et invalidés après modification afin de réduire les requêtes répétées lors de la navigation.
- La connexion mobile présente désormais le logo Bookydou au-dessus d’un titre remonté et mieux hiérarchisé.
- L’interface mobile utilise un fond unifié, une connexion sans entête et un menu de profil plein écran.
- L’ajout de livre n’affiche plus de sur-titre ni de surface de sélection encadrée sur mobile ; la modal de suppression utilise un overlay allégé.
- Les sur-titres ont été retirés de l’ensemble des vues et composants concernés.
- Les titres des vues, cartes, tableaux et menus sont harmonisés en vert clair dans le thème sombre.
- Une icône PWA dédiée au téléphone, avec les livres réduits et centrés, est utilisée pour Android et iPhone.
- L'écran de chargement affiche désormais le symbole Bookydou, son nom dessous puis l'animation SVG du livre, sur un fond jaune Bookydou ; il est rendu au-dessus de toute l'application et conserve un repli accessible lorsque les animations réduites sont demandées.
- Les bannières sans cadre des pages publiques n’affichent plus de panneau blanc derrière leurs titres, notamment sur les pages « À propos » et « Histoire de Bookydou ».
- Les surfaces visuelles des pages ont été harmonisées : les panneaux blancs superflus sont supprimés, les cartes de collection conservent une surface légère et les éléments fonctionnels gardent leur contraste.
- L'écran de chargement n'anime désormais que le mouvement des pages ; le logo, les points et les effets d'ombre ont été retirés.
- Sur mobile, le bouton profil ouvre un menu détaillé plein écran, adapté à la navigation tactile.
- Le menu mobile du profil distingue désormais clairement les actions principales, les liens d’information et les réglages.
- La navigation basse mobile est rendue hors du conteneur animé afin de rester fixe pendant le défilement des vues.
- Dans la bibliothèque mobile, l’action d’ajout du haut est retirée au profit de l’action centrale de la navigation basse.
- L’en-tête de la bibliothèque mobile affiche le titre et son nombre de livres, puis le menu contextuel ; les choix d’affichage sont regroupés dans le menu des options de la liste.
- Les photos de profil stockées par l'API génèrent désormais une URL complète sous `/api` et sont chargées avec les identifiants nécessaires.
- Le mode tableur de la bibliothèque est désormais adapté au mobile : recherche pleine largeur, actions compactes, colonnes essentielles et hauteur ajustée au contenu.
- Le tableau mobile ne fige plus ses colonnes, afin d’éviter une boucle de rendu sur les écrans compacts.
- Le parcours mobile d'ajout de livre est structuré en trois étapes visuelles : rechercher, vérifier puis ajouter ; les résultats affichent clairement la couverture, le titre et l'auteur.
- La restauration de session distingue désormais une session réellement expirée d'une erreur réseau temporaire, et les tailles typographiques mobiles s'appuient davantage sur la taille système.
- Les vues privées mobiles utilisent désormais une transition directionnelle courte selon la position de la navigation (bibliothèque à gauche, ajout au centre, collections à droite), tandis que les écrans publics, de chargement et les modales restent instantanés.
- La navigation basse de la PWA est désormais portée par le conteneur de routes persistant : elle reste fixe en bas du viewport pendant le défilement et les transitions entre vues privées. La validation fonctionnelle sur appareil reste à effectuer.
- La navigation basse n’ouvre plus à nouveau une vue déjà active ; l’ajout de livre actif est signalé par la couleur de son bouton, sans encadré de sélection. La validation fonctionnelle sur appareil reste à effectuer.
- L’interface distingue désormais trois contextes d’affichage : PWA mobile avec navigation basse persistante, navigateur mobile avec en-tête compact, et ordinateur avec navigation et pied de page complets. La validation fonctionnelle sur les appareils cibles reste à effectuer.
- La modal de scan ISBN est désormais compactée sur mobile : l’aperçu caméra est moins haut et les actions, dont la validation du scan, restent visibles sans défilement. La validation fonctionnelle sur appareil reste à effectuer.

- Le build client passe.
- Un audit de performance a réduit le chargement initial des vues : les écrans sont désormais chargés à la demande, les visuels secondaires de l’accueil n’apparaissent qu’à l’approche de leur zone et le cache PWA répond immédiatement pour les ressources déjà disponibles. La liste des collections API ne charge plus les fiches livres complètes ; elle récupère uniquement les compteurs nécessaires. La validation fonctionnelle complète reste à effectuer.
- Les photographies et aperçus du site sont publiés en WebP redimensionné ; les sources JPG et PNG restent conservées hors du dossier public afin de ne pas alourdir le déploiement. La validation visuelle reste à effectuer.
- Les recherches de livres sont journalisées au format JSONL dans `bookydou-api/logs/recherches-livres.jsonl` pour faciliter l'analyse fonctionnelle ; le dossier `logs/` reste exclu du dépôt.
- Le journal des recherches contient désormais le diagnostic de chaque fournisseur interrogé, sans enregistrer la clé Google Books.
- La BnF est utilisée comme fournisseur de secours pour les recherches par ISBN exact lorsque Google Books et Open Library ne renvoient aucune suggestion.
- Le classement textuel prend désormais en compte l'éditeur, la langue, la couverture des mots, les variantes singulier/pluriel et les fautes mineures ; la sélection automatique est désactivée lorsque le résultat est ambigu.
- Le lint client passe.
- La suite de tests client Vitest est configurée et couvre la session, les routes protégées, l’écran de chargement et les caches livres/collections ; les 11 tests passent.
- La page d’accueil contient désormais les métadonnées de partage Open Graph et Twitter Card, avec une image d’aperçu Bookydou, un titre et une description dédiés.
- L’invitation d’installation mobile est désormais accessible depuis la page d’accueil sur tout navigateur non installé ; le bouton d’installation apparaît lorsque le navigateur le permet, sinon les instructions restent visibles.
- L’événement d’installation PWA est désormais capté dès le chargement du client afin que le bouton mobile reste disponible. Les installations confirmées sont comptées une seule fois par installation locale, avec une distinction de plateforme ; la validation fonctionnelle sur appareils reste à effectuer.
- L’encadré d’installation PWA présente désormais deux onglets : Android avec le bouton d’installation du navigateur, et Apple avec les étapes Safari pour l’ajout à l’écran d’accueil.
- Les onglets d’installation PWA utilisent désormais les icônes de marque Android et Apple fournies par `@icons-pack/react-simple-icons`.
- Sur mobile, l’encadré d’installation PWA est affiché avant les contenus de l’accueil ; sur ordinateur, il reste en bas de la page.
- La migration `20260904155341_AjouterComptageInstallationsPwa` a été appliquée à la base configurée en Release le 4 septembre 2026.
- La page de connexion attend désormais la vérification initiale de session avant de s’afficher : une session encore valide ouvre directement la bibliothèque, sans montrer brièvement le formulaire de connexion.
- Au lancement de la PWA, la vue et les données de la collection cible sont préchargées en parallèle après la restauration de session. Un unique écran de démarrage reste affiché pendant cet aiguillage afin d’éviter une succession de flashs visuels.
- Dans le parcours d’ajout mobile, le scan par caméra est désormais l’action principale. Le choix de collection est déplacé au niveau du livre trouvé, juste avant son ajout, afin de ne pas alourdir la première étape.
- Dans la navigation PWA, l’état actif du bouton central d’ajout est désormais indiqué par une teinte légère sur le bouton lui-même, sans encadré rectangulaire autour.
- L’animation de chargement plein écran est désormais réservée à la restauration initiale de session. Les chargements de contenus, formulaires et connexion conservent l’écran courant avec un indicateur discret.
- L’encadré d’installation PWA ne peut plus être fermé et reste affiché tant que l’application n’est pas installée.
- Sur ordinateur, l’encadré d’installation PWA intègre désormais en grand un téléphone présentant la bibliothèque Bookydou ; il est masqué sur mobile pour conserver un accès direct à l’installation.
- Le téléphone de l’encadré d’installation PWA est désormais affiché sans fond décoratif.
- Le téléphone affiché dans l’encadré d’installation PWA utilise le visuel PNG source fourni, conservé sans modification et avec sa transparence.
- L’encadré d’installation sur ordinateur met désormais le téléphone en scène dans un format équilibré, avec une légère inclinaison, une ombre et un décor vert discret, sans modifier le visuel source.
- Le contenu d’installation sur ordinateur est désormais intégré directement au fond de l’encadré, sans panneau blanc secondaire.
- Le fond global de l’encadré d’installation sur ordinateur est transparent ; le panneau de texte et d’actions reprend un fond blanc. Le téléphone et son ombre sont affichés en entier.
- La typographie du panneau d’installation sur ordinateur est agrandie afin de rester cohérente avec le reste de l’interface.
- Le rectangle décoratif derrière le téléphone a été retiré de l’encadré d’installation sur ordinateur.
- L’image transparente `livreFond` est remise en grand derrière le téléphone dans l’encadré d’installation.
- Le téléphone et le livre décoratif ont été réduits pour retrouver un équilibre visuel dans l’encadré.
- Les dimensions précédentes du téléphone et du livre décoratif sont rétablies.
- Le cercle vert décoratif est agrandi et décalé derrière le téléphone et le livre.
- L’opacité du cercle vert décoratif est renforcée pour améliorer sa visibilité.
- La partie droite de l’encadré d’installation est désormais plus large et plus lisible, avec un titre agrandi.
- L’accueil utilise désormais deux familles typographiques cohérentes : Afacad pour les textes et EB Garamond pour les titres.
- Le titre de l’encadré PWA de l’accueil utilise désormais la même police de titre que les autres titres de la page.
- Le bouton d’installation est légèrement décalé pour respirer davantage sous le texte.
- Dans le navigateur mobile, l’encadré d’installation est désormais placé juste sous le premier bloc d’accueil.
- L’illustration du téléphone et du livre reste désormais visible dans l’encadré mobile, avec un format adapté à la largeur du téléphone.
- Le téléphone de l’encadré mobile est légèrement incliné pour reprendre le traitement visuel de la version ordinateur.
- Les onglets Android et Apple ainsi que leurs libellés sont agrandis pour une meilleure lisibilité.
- Les textes des onglets d’installation sont étoffés avec les étapes Apple et une solution manuelle Android lorsque le navigateur ne propose pas directement le bouton.
- Le livre ouvert décoratif est agrandi davantage derrière le téléphone.
- La recherche par ISBN filtre désormais strictement les éditions ne contenant pas l'ISBN demandé chez les fournisseurs externes ; la validation fonctionnelle reste à effectuer.
- Le build API n'a pas pu etre valide proprement pendant l'audit car `Bookydou.Api.exe` etait verrouille par un processus deja lance.
- Le depot contient deja des modifications locales non liees a ce document ; ce suivi ne les modifie pas.
- La migration `20260826220000_AjouterImageCouvertureLivre` a ete appliquee a la base locale le 26 aout 2026 ; toute evolution du modele doit desormais suivre la procedure documentee dans le guide de demarrage.
- La configuration Firebase publique du client est générée au démarrage du conteneur client afin que les variables `VITE_FIREBASE_*` soient disponibles malgré la compilation Vite ; la validation fonctionnelle en production reste à effectuer.
- L’observation initiale de Firebase Authentication reste active en développement avec React Strict Mode, afin que l’écran de connexion soit affiché après la restauration de session ; la validation fonctionnelle reste à effectuer.
- La restauration initiale de session avant l’affichage de la connexion utilise l’écran de chargement plein écran au fond uni Bookydou ; la validation visuelle reste à effectuer.
- Le pipeline GitLab de production cible le VPS OVH ; sa mise en service dépend de la configuration du projet GitLab, du registre, de la clé SSH et des variables protégées.
- Les clés de protection des données sont persistées dans MariaDB ; la migration a été appliquée à la base de production.
- Le 21 octobre 2026, les évolutions de `main` ont été intégrées à `dev`. Le VPS OVH est l'unique cible de déploiement ; les anciens artefacts de déploiement ont été retirés du dépôt.
- Le 21 octobre 2026, les mocks des tests client ont été adaptés à Firebase après l'échec du pipeline GitLab ; la validation du correctif est en attente du nouveau pipeline.
- Le 21 octobre 2026, les tests API et client ont été rendus manuels et non bloquants dans GitLab CI/CD, conformément au fonctionnement MVP. Ils seront réactivés comme contrôles obligatoires avant la sortie de cette phase.
- Le 21 octobre 2026, la construction Docker de l'API a été adaptée pour restaurer NuGet via le réseau du service Docker après une expiration répétée sur le réseau isolé de BuildKit ; la validation est en attente du pipeline GitLab.
- Le 21 octobre 2026, le déploiement GitLab a été préparé pour utiliser une clé SSH et des empreintes de serveur stockées comme secrets de type fichier, puis pour ouvrir une session temporaire au Container Registry sur le VPS avant le téléchargement des images privées. La mise en service reste conditionnée à la création de ces secrets et à la configuration applicative hors dépôt.
- Le 21 octobre 2026, la clé SSH dédiée a été testée vers `ubuntu@51.68.220.168` : le VPS reconnaît sa clé publique, mais la clé privée locale est protégée par une phrase secrète. La validation non interactive et le futur job GitLab restent donc bloqués tant qu'une clé utilisable par le job (sans phrase secrète, ou avec une gestion explicite de celle-ci) n'est pas choisie.
- Le 21 octobre 2026, la clé `bookydou_gitlab_ci_ed25519` se connecte sans interaction au compte `deploy-bookydou`. Le pipeline utilise désormais `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, `DEPLOY_USER`, `DEPLOY_HOST` et `DEPLOY_PATH`, ajoute un test de connexion sans effet et déploie via un script root unique autorisé par sudo, sans ajout au groupe `docker`. Le routage Caddy conserve désormais le préfixe `/api` attendu par les controllers. Le premier déploiement attend l'installation de ce script, la configuration de production sur le VPS et l'accord explicite pour la mise en production.
- Le 21 octobre 2026, le premier déploiement sur le VPS a réussi (commit `c5d0f07`) : l'API répond sur `/api/health`, le client est servi avec sa configuration Firebase, et la connexion en lecture à MariaDB Hostinger est confirmée (16 tables, migrations de la base identiques à celles du code). Le même jour, le DNS de `bookydou.com` et `www.bookydou.com` a été basculé vers `51.68.220.168` et le Caddyfile activé (ancienne version conservée dans `Caddyfile.precedent`) : HTTPS est actif avec des certificats Let's Encrypt, `www` et HTTP redirigent vers `https://bookydou.com`, l'API répond sur `/api/health`. La validation fonctionnelle par l'utilisateur (connexion, collections, PWA) reste à faire, puis la suppression de l'accès MySQL distant `%` chez Hostinger.
- La page d’accueil révèle désormais ses sections au défilement, avec des apparitions échelonnées, des survols renforcés et une prise en charge de la préférence de réduction des animations.
- Le 22 octobre 2026, le tableau des livres d’une collection propose trois tailles de texte (Standard, Grande, Très grande) ; la taille Standard est agrandie. La validation visuelle reste à effectuer.
- Le 22 octobre 2026, sur ordinateur, les colonnes du tableau des livres se règlent en glissant le bord droit de leur en-tête (double clic pour revenir à la largeur d’origine) ; les largeurs sont mémorisées dans le navigateur. Une colonne couverture élargie agrandit les couvertures. Le tableau occupe désormais une zone de hauteur fixe dans laquelle on fait défiler les livres. La validation visuelle reste à effectuer.
- Le 29 décembre 2026, une passe technique a corrigé : l'affichage des couvertures et photos de profil envoyées par les utilisateurs (illisibles depuis le passage à Firebase), l'inscription bloquée après un login déjà pris, la réinscription impossible après une suppression de compte, le tableau de bord d'administration en erreur, la mémorisation de recherches de livres incomplètes et les accents de l'export CSV dans Excel. L'ouverture d'une collection ne charge plus les images stockées en base. La validation fonctionnelle en production reste à effectuer.
