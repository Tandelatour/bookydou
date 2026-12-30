# Consignes de développement

Ce fichier définit les règles à appliquer par défaut pour toute intervention dans ce dépôt, par un développeur ou par un assistant (Codex, Claude Code ou autre). `CLAUDE.md` y renvoie : les règles ne s'écrivent qu'ici.

## Regles de travail

- Toujours repondre a l'utilisateur en français, dans un français correct et accentue.

- L'utilisateur ne realise pas de manipulation Git dans le terminal. Codex peut effectuer les commits et les pushes necessaires ; pour toute action qui doit rester manuelle cote utilisateur, privilegier l'interface Fork et donner des indications adaptees a celle-ci.
- L'utilisateur est debutant (serveur, Docker, GitHub, terminal). Quand une action lui revient, l'expliquer pas a pas : ou cliquer ou quoi taper exactement, dans quel logiciel ou quelle fenetre, ce que fait chaque etape et en quoi elle est utile, ce qu'il doit voir si tout va bien, et quoi faire sinon. Expliquer les termes techniques au moment ou ils apparaissent et numeroter les etapes.
- Ne pas lancer, ecrire, ajouter ou modifier des tests sans demande explicite de l'utilisateur.
- Pendant la phase MVP, privilegier la livraison fonctionnelle ; la phase de tests viendra plus tard sur demande explicite de l'utilisateur.
- A chaque evolution qui modifie le perimetre, l'etat ou la disponibilite d'une fonctionnalite MVP, mettre a jour `Documentation/SuiviMvp.md` dans la meme intervention.
- Ne cocher une fonctionnalite comme validee dans `Documentation/SuiviMvp.md` qu'apres verification fonctionnelle reelle ou validation explicite de l'utilisateur.

- Ne pas depasser 350 lignes pour une classe sauf necessite reelle.
- Si une classe doit depasser 350 lignes, prevenir avant la modification et expliquer pourquoi la decomposition n'est pas raisonnable.
- Utiliser des noms explicites et en français pour les variables, fonctions, methodes, classes, composants et fichiers quand le contexte le permet.
- Eviter les abreviations non evidentes. Exceptions acceptees : `Id`, `URL`, `API`, `DTO`, `HTML`, `CSS`.
- Favoriser des methodes courtes avec une responsabilite claire.
- Si une nouvelle demande entre en conflit avec ces règles ou avec le code existant, expliquer le compromis avant de continuer.
- Si une règle ne peut pas etre appliquee proprement pour des raisons techniques ou de compatibilite, le signaler explicitement.

## Méthode

Le détail est dans `Documentation/Conventions.md`, les mots du métier dans `Documentation/Glossaire.md`.

- Avant de coder : fixer l'objectif en une phrase, les critères de fin et ce qui ne doit pas changer.
- Un sujet par branche et par pull request. Un problème repéré à côté est signalé, pas corrigé d'office.
- Corriger la cause d'un bug, pas son symptôme. Après deux échecs identiques, changer d'approche.
- Ne jamais supprimer, ignorer ou assouplir un test existant pour faire passer la CI.
- Dire quelles commandes ont été lancées, avec leur résultat, et ce qui n'a pas pu être vérifié.
- Corriger dans la même intervention la documentation que le changement rend fausse. Signaler un écart entre la documentation et le code au lieu de choisir seul.
- Le dépôt est public : aucun secret ni donnée personnelle dans le code, la configuration, les journaux, les commits ou les pull requests.
- Ménager les minutes GitHub Actions : pas de tâche planifiée, de matrice ni de relance automatique.

## References projet

- Pour toute evolution du projet, se baser en priorite sur les repos `bookydou` et `bookdou` quand ils sont disponibles dans l'environnement de travail.
- Reprendre en priorite leur logique de code, leur decoupage fonctionnel, leur organisation des ecrans et leurs conventions metier lorsqu'elles restent pertinentes pour `alpha-bookydou`.
- Pour le front, prioriser un rendu visuel au plus pres des applications precedentes plutot qu'une reinterpretation libre.
- En cas d'ecart volontaire avec `bookydou` ou `bookdou`, expliquer clairement pourquoi l'ecart est necessaire.

## Conventions front

- Les pages front doivent etre pensees comme des `views`.
- Le decoupage des ecrans, dossiers et composants doit privilegier une structure proche des applications precedentes quand cela reste propre et maintenable.
- Lorsqu'un ecran existait deja dans `bookydou` ou `bookdou`, reprendre en priorite sa structure visuelle et son intention UX avant d'introduire un nouveau pattern.
- Dans les echanges avec l'utilisateur, privilegier le vocabulaire `TypeScript` et `TSX` pour les composants React ; eviter de parler de `JSX` si ce n'est pas necessaire.
- Tout texte visible cote client doit rester oriente utilisateur final ; ne jamais employer spontanement un vocabulaire technique, de developpement, d'architecture, d'API, de session, de branchement ou d'implementation dans les textes affiches sur le site.
- Ne jamais generer de texte de remplissage, de promesse produit, d'explication marketing ou de contenu editorial non demande explicitement par l'utilisateur.
- Si le contenu fonctionnel final d'un ecran n'est pas fourni, rester sobre et minimal dans les textes affiches, en evitant d'inventer des messages d'ambiance ou des explications speculatives.
- Tout texte visible en francais cote client doit etre redige dans un francais correct, avec orthographe, grammaire, conjugaison, ponctuation et accents soignes.
- Ne jamais laisser passer volontairement une faute de francais, une forme maladroite evidente ou un mot francais prive de ses accents lorsqu'il doit en avoir.

## Architecture cible stricte

- Toute nouvelle fonctionnalite doit respecter un rangement clair et previsible. Eviter les fichiers "fourre-tout" et les placements temporaires qui deviennent definitifs.
- Avant de creer une nouvelle arborescence, verifier si `bookydou` ou `bookdou` proposent deja un decoupage pertinent a reprendre.
- Si une structure existante doit etre contournee pour une raison technique, expliquer explicitement le compromis.

### Front

- Les ecrans applicatifs doivent vivre dans un dossier `views`.
- Les composants reutilisables doivent vivre dans un dossier `components`.
- Les appels HTTP, acces API et logique de communication externe doivent vivre dans un dossier `services`.
- Les types de transport et contrats d'echange doivent vivre dans un dossier `dto`.
- Les types metier front non lies directement au transport doivent vivre dans un dossier `modeles` ou `models`, en restant coherent dans tout le projet.
- Les traductions doivent vivre dans un dossier dedie `locales`.
- Les hooks React personnalises doivent vivre dans un dossier `hooks`.
- Les utilitaires partages doivent vivre dans un dossier `utils`.
- Les styles globaux doivent rester centralises ; eviter de disperser des fichiers CSS sans raison structurelle.
- Une `view` ne doit pas contenir toute la logique metier ou tous les sous-composants si l'ecran grossit ; extraire progressivement vers `components`, `services`, `hooks` et `dto`.
- Eviter les pages monolithiques ; si un ecran devient trop dense, decomposer sans casser la lisibilite globale.

### Back

- Les entites EF Core doivent vivre dans un dossier `Entites`.
- Les DTO doivent vivre dans un dossier `Dtos`.
- Les acces aux donnees et le `DbContext` doivent vivre dans un dossier `Donnees`.
- Les classes de configuration et options doivent vivre dans un dossier `Configuration`.
- Les controllers HTTP doivent vivre dans un dossier `Controllers`.
- Les services metier devront vivre dans un dossier `Services` des qu'une logique depasse clairement le controller ou le `DbContext`.
- Les validations specifiques devront vivre dans un dossier dedie quand elles commencent a se multiplier.
- Un controller ne doit pas absorber toute la logique metier ; il doit rester centre sur HTTP, orchestration simple et mapping.

### Rangement

- Ne pas melanger dans un meme dossier des responsibilities de nature differente sans justification claire.
- Ne pas creer de doublons de structure comme `service`, `services`, `apiServices`, `helpers`, `common` si un seul dossier cible suffit.
- Privilegier un seul nom de convention par role et s'y tenir dans tout le depot.
- Quand une fonctionnalite s'etend, preferer un decoupage stable des le debut plutot qu'un empilement de fichiers a plat.

## Assets graphiques

- Ne jamais modifier, reecrire, optimiser, remplacer ou regenerer un fichier SVG sans demande explicite et precise de l'utilisateur.
- Les SVG de logo Bookydou sont consideres comme des assets source sensibles.
- Meme si l'utilisateur demande une modification d'un SVG, reposer une question de confirmation avant toute modification du fichier SVG.
- La confirmation doit nommer le fichier SVG concerne et resumer exactement le changement prevu.
- Si une modification visuelle semble necessaire, proposer d'abord le changement et attendre une validation claire.
- Changer l'usage d'un SVG dans le code est autorise seulement si le SVG lui-même n'est pas modifie.

## Portee

- Ces règles s'appliquent à l'API, au client et à la documentation.
- En cas de doute, respecter ces consignes par defaut sans demander à l'utilisateur de les repeter.

