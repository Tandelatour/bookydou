# Plan D'action Bookydou

Ce plan decoupe le développement de `alpha-bookydou` en phases livrables.

Il part de l'etat actuel :

- `bookydou-api` existe avec une API ASP.NET Core minimale et un endpoint `/health`.
- `bookydou-client` existe avec React/Vite, Mantine, lucide-react et l'identité visuelle de Bookydou.
- Les specs métier sont documentees dans `Documentation/SPECS`.
- Le client doit migrer vers TypeScript, l'i18n français/anglais et les composants `.tsx`.

## Phase 0 - Cadrage Et Nettoyage Initial

Objectif : verrouiller la base de travail avant d'ajouter des fonctionnalités métier.

Travail a faire :

- initialiser un depot git si ce n'est pas encore fait ;
- vérifier que `.gitignore` couvre bien `bin/`, `obj/`, `node_modules/`, `dist/`, `.env`, logs et fichiers IDE ;
- nettoyer les artefacts inutiles restants dans le client et l'API ;
- confirmer l'usage de Yarn cote client ;
- vérifier que `dotnet build` et `yarn build` passent ;
- vérifier que la documentation de démarrage est à jour.

Definition of done :

- le projet se lance localement ;
- aucune dependance ni aucun asset template inutile ne sont conserves ;
- la documentation indique les commandes correctes ;
- le depot est pret a recevoir des commits propres.

## Phase 1 - Migration Front TypeScript Et i18n

Objectif : rendre le front plus propre avant de construire les vrais écrans.

Travail a faire :

- ajouter TypeScript au client React ;
- renommer `src/App.jsx` en `src/App.tsx` ;
- renommer `src/main.jsx` en `src/main.tsx` ;
- ajouter les types et configurations necessaires : `tsconfig`, types React, config Vite si besoin ;
- corriger les imports et scripts pour compiler en TypeScript ;
- installer et configurer une bibliothèque i18n compatible usage commercial ;
- creer les fichiers de traduction `fr` et `en` ;
- deplacer tous les textes visibles existants dans les traductions ;
- corriger les textes en français avant integration ;
- ajouter un mecanisme simple de selection de langue.

Definition of done :

- plus aucun fichier UI actif en `.jsx` ;
- `yarn build` et `yarn lint` passent ;
- l'interface actuelle existe en français et en anglais ;
- aucun texte visible important n'est code en dur dans les composants.

## Phase 2 - Fondations API, Configuration Et Base De Données

Objectif : connecter proprement l'API a MySQL/MariaDB sans exposer de secrets.

Travail a faire :

- installer les packages EF Core MySQL/MariaDB adaptes ;
- definir une configuration BDD lue depuis `User Secrets` en local ;
- ajouter un exemple de configuration sans secret ;
- confirmer le vrai nom de base a utiliser entre `u288085659_bddbookydou` et `u288085659_bookydouBdd` ;
- confirmer l'hote applicatif reel de la base, distinct de l'URL d'administration de Hostinger ;
- creer le `DbContext` Bookydou ;
- configurer la chaine de connexion depuis `Database:Host`, `Database:Port`, `Database:Name`, `Database:Username`, `Database:Password` ;
- ajouter un endpoint technique de vérification de la BDD en développement seulement, ou une vérification au démarrage ;
- documenter les commandes `dotnet user-secrets`.

Definition of done :

- aucun secret n'est commite ;
- l'API peut demarrer avec ou sans base, selon le mode choisi ;
- la connexion BDD fonctionne localement avec `User Secrets` ;
- la stratégie MySQL/MariaDB est confirmee.

## Phase 3 - Modele Domaine Et Persistance

Objectif : construire le modele métier de base dans l'API.

Travail a faire :

- creer les entites `Utilisateur`, `Livre`, `Auteur`, `Edition`, `Genre`, `Collection`, `CollectionLivre` ;
- modeliser les relations `LivreAuteur`, `GenreLivre` et `CollectionLivre` ;
- ajouter les contraintes d'unicite sur l'email, le login et l'ISBN ;
- ajouter les dates de création, de modification et de suppression ;
- ajouter la note sur `Livre` ;
- conserver le champ auteur textuel pour compatibilite avec Google Books ;
- configurer la suppression logique pour utilisateurs et collections ;
- creer les migrations EF Core ;
- vérifier le schema genere.

Definition of done :

- les migrations creent le schema attendu ;
- les relations plusieurs-a-plusieurs sont fonctionnelles ;
- les contraintes importantes sont portees par la base ;
- le modele couvre les specs de domaine.

## Phase 4 - Authentification Et Compte Utilisateur

Objectif : permettre à un utilisateur de creer et de gerer son compte.

Travail a faire :

- implementer l'inscription ;
- hasher les mots de passe ;
- vérifier l'unicite de l'email et du login ;
- implementer la connexion par email ou par login ;
- retourner un jeton d'authentification ;
- implementer la déconnexion cote client ;
- implementer la consultation du profil ;
- implementer la modification du profil ;
- implementer le changement de mot de passe ;
- implementer la suppression logique du compte ;
- proteger les endpoints utilisateur.

Definition of done :

- un utilisateur peut s'inscrire, se connecter, se deconnecter ;
- il peut modifier uniquement son propre compte ;
- il peut supprimer logiquement son compte ;
- le hash du mot de passe n'est jamais expose par l'API ;
- les messages d'erreur sont exploitables et traduisibles cote client.

## Phase 5 - Livres, Auteurs, Editions Et Recherche ISBN

Objectif : reconstruire le cœur de la bibliothèque.

Travail a faire :

- creer les endpoints de livres : liste, details, création, modification et suppression ;
- ajouter la création manuelle d'un livre ;
- valider l'ISBN, le titre, l'auteur textuel et l'unicite de l'ISBN ;
- ajouter la recherche ISBN via un fournisseur bibliographique ;
- stocker la cle d'API externe hors du depot ;
- gerer le cas d'un livre déjà existant ;
- gerer le cas de données API incompletes avec un formulaire pre-rempli ;
- rattacher un livre à une édition ;
- preparer le rattachement a plusieurs auteurs ;
- exposer les genres si cela est utile pour le MVP.

Definition of done :

- un livre peut etre ajoute manuellement ;
- un livre peut etre recherche par ISBN ;
- aucun doublon ISBN n'est possible ;
- les erreurs de recherche ISBN sont claires ;
- les données de Google Books, ou d'un fournisseur equivalent, ne cassent pas le modele.

## Phase 6 - Collections Et Suivi De Lecture

Objectif : permettre à l'utilisateur d'organiser ses livres.

Travail a faire :

- creer les endpoints de collections : liste, details, création, modification et suppression logique ;
- filtrer les collections par utilisateur connecté ;
- ajouter un livre à une collection ;
- empecher les doublons dans une même collection ;
- marquer un livre comme lu ;
- marquer un livre comme non lu ;
- inverser l'etat lu/non lu ;
- marquer tous les livres d'une collection comme lus ;
- vérifier le proprietaire pour toutes les operations sur les collections.

Definition of done :

- l'utilisateur voit uniquement ses collections ;
- les collections supprimees logiquement ne sont plus visibles ;
- le statut lu/non lu fonctionne par collection ;
- les actions de lecture ne peuvent pas agir sur les collections d'un autre utilisateur.

## Phase 7 - Écrans Front MVP

Objectif : brancher le front React sur les parcours principaux.

Travail a faire :

- creer le shell applicatif avec une navigation adaptee selon que l'utilisateur est connecté ou non ;
- creer les pages inscription, connexion et profil ;
- creer les pages collections : liste, details, création, édition et suppression ;
- creer les pages livres : recherche ISBN, création manuelle, details et édition ;
- creer les composants de formulaire avec validation et messages traduits ;
- brancher les appels API ;
- gerer les etats de chargement, d'erreur et de succes ;
- ajouter la selection de langue français/anglais ;
- conserver la charte graphique Bookydou.

Definition of done :

- les parcours MVP sont utilisables depuis l'interface ;
- les textes sont traduits en français et anglais ;
- l'interface reste responsive ;
- les erreurs API sont affichees proprement.

## Phase 8 - Qualité, Tests Et Robustesse

Objectif : stabiliser le projet avant la mise en production.

Travail a faire :

- ajouter des tests unitaires API sur les validations et les services critiques ;
- ajouter des tests d'integration API sur l'auth, les livres et les collections ;
- ajouter des tests front sur les composants ou les parcours critiques si l'outillage est retenu ;
- vérifier les licences des dependances ;
- vérifier qu'aucun secret n'est commite ;
- vérifier les builds de l'API et du client ;
- tester manuellement les parcours principaux ;
- documenter les limites connues.

Definition of done :

- les builds passent ;
- les tests critiques passent ;
- aucun secret n'est detecte dans le depot ;
- les parcours principaux ont ete testes de bout en bout.

## Phase 9 - Preparation Production

Objectif : rendre Bookydou deployable.

Travail a faire :

- choisir un hébergement API compatible .NET ;
- choisir un hébergement front statique ;
- choisir ou confirmer la base MySQL/MariaDB managee ;
- configurer les variables d'environnement de production ;
- configurer CORS production ;
- definir les URLs de l'API et du front ;
- generer un build client de production ;
- publier l'API ;
- vérifier l'endpoint `/health` et la connexion à la BDD ;
- tester les parcours principaux en environnement deploye.

Definition of done :

- le front est accessible en ligne ;
- l'API est accessible en ligne ;
- la base est connectée sans secret commite ;
- l'inscription, la connexion, l'ajout de livre et la gestion des collections fonctionnent en production.

## Travaux Différés Après Le MVP

### Étudier Firebase Authentication

Objectif : évaluer puis, si le choix est confirmé, migrer la gestion des authentifications vers Firebase Authentication.

Travail à faire :

- comparer Firebase Authentication avec l'authentification actuelle par cookie/session et avec la cible par jeton décrite dans les specs ;
- choisir les fournisseurs à conserver : e-mail/mot de passe, Google et Microsoft ;
- définir la stratégie de migration des comptes existants et des mots de passe, sans exposer ni récupérer les hashes actuels ;
- définir la gestion des comptes liés, de la réinitialisation du mot de passe et de la suppression de compte ;
- définir le flux de vérification des jetons Firebase entre le client et l'API ;
- documenter les variables d'environnement, les domaines autorisés et les projets Firebase local/staging/production ;
- prévoir une phase de coexistence, une validation fonctionnelle complète et un plan de retour arrière avant bascule.

Cette évolution est hors périmètre du MVP. L'authentification actuelle reste la référence tant que l'étude et la migration ne sont pas validées.

## Ordre De Priorité Recommande

1. Phase 0 - Cadrage et nettoyage initial.
2. Phase 1 - Migration TypeScript et i18n.
3. Phase 2 - Fondations API et base de données.
4. Phase 3 - Modele domaine et persistance.
5. Phase 4 - Authentification et compte utilisateur.
6. Phase 5 - Livres et recherche ISBN.
7. Phase 6 - Collections et suivi de lecture.
8. Phase 7 - Écrans front MVP.
9. Phase 8 - Qualité et tests.
10. Phase 9 - Production.

## Règle De Travail

Chaque phase doit etre traitee comme un lot fini :

- implementation ;
- vérification locale ;
- mise à jour de la documentation si necessaire ;
- commit propre quand le depot git sera initialise.

