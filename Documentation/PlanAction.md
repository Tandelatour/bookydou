# Plan D'action Bookydou

Ce plan decoupe le developpement de `alpha-bookydou` en phases livrables.

Il part de l'etat actuel :

- `bookydou-api` existe avec une API ASP.NET Core minimale et un endpoint `/health`.
- `bookydou-client` existe avec React/Vite, Mantine, lucide-react et l'identite visuelle Bookydou.
- Les specs metier sont documentees dans `Documentation/SPECS`.
- Le client doit migrer vers TypeScript, i18n francais/anglais, et composants `.tsx`.

## Phase 0 - Cadrage Et Nettoyage Initial

Objectif : verrouiller la base de travail avant d'ajouter du metier.

Travail a faire :

- initialiser un depot git si ce n'est pas encore fait ;
- verifier que `.gitignore` couvre bien `bin/`, `obj/`, `node_modules/`, `dist/`, `.env`, logs et fichiers IDE ;
- nettoyer les artefacts inutiles restants dans le client et l'API ;
- confirmer l'usage de Yarn cote client ;
- verifier que `dotnet build` et `yarn build` passent ;
- verifier que les docs de demarrage sont a jour.

Definition of done :

- le projet se lance localement ;
- aucune dependance ou asset template inutile n'est conserve ;
- la documentation indique les commandes correctes ;
- le depot est pret a recevoir des commits propres.

## Phase 1 - Migration Front TypeScript Et i18n

Objectif : rendre le front plus propre avant de construire les vrais ecrans.

Travail a faire :

- ajouter TypeScript au client React ;
- renommer `src/App.jsx` en `src/App.tsx` ;
- renommer `src/main.jsx` en `src/main.tsx` ;
- ajouter les types/configurations necessaires : `tsconfig`, types React, config Vite si besoin ;
- corriger les imports et scripts pour compiler en TypeScript ;
- installer et configurer une bibliotheque i18n compatible usage commercial ;
- creer les fichiers de traduction `fr` et `en` ;
- deplacer tous les textes visibles existants dans les traductions ;
- corriger les textes francais avant integration ;
- ajouter un mecanisme simple de selection de langue.

Definition of done :

- plus aucun fichier UI actif en `.jsx` ;
- `yarn build` et `yarn lint` passent ;
- l'interface actuelle existe en francais et en anglais ;
- aucun texte visible important n'est code en dur dans les composants.

## Phase 2 - Fondations API, Configuration Et Base De Donnees

Objectif : connecter proprement l'API a MySQL/MariaDB sans exposer de secrets.

Travail a faire :

- installer les packages EF Core MySQL/MariaDB adaptes ;
- definir une configuration BDD lue depuis `User Secrets` en local ;
- ajouter un exemple de configuration sans secret ;
- confirmer le vrai nom de base a utiliser entre `u288085659_bddbookydou` et `u288085659_bookydouBdd` ;
- confirmer l'hote applicatif reel de la base, distinct de l'URL d'administration Hostinger ;
- creer le `DbContext` Bookydou ;
- configurer la chaine de connexion depuis `Database:Host`, `Database:Port`, `Database:Name`, `Database:Username`, `Database:Password` ;
- ajouter un endpoint technique de verification BDD en developpement seulement ou une verification au demarrage ;
- documenter les commandes `dotnet user-secrets`.

Definition of done :

- aucun secret n'est commite ;
- l'API peut demarrer avec ou sans base selon le mode choisi ;
- la connexion BDD fonctionne localement avec `User Secrets` ;
- la strategie MySQL/MariaDB est confirmee.

## Phase 3 - Modele Domaine Et Persistance

Objectif : construire le modele metier de base dans l'API.

Travail a faire :

- creer les entites `Utilisateur`, `Livre`, `Auteur`, `Edition`, `Genre`, `Collection`, `CollectionLivre` ;
- modeliser les relations `LivreAuteur`, `GenreLivre` et `CollectionLivre` ;
- ajouter les contraintes d'unicite sur email, login et ISBN ;
- ajouter les dates de creation, modification et suppression ;
- ajouter la note sur `Livre` ;
- conserver le champ auteur textuel pour compatibilite avec Google Books ;
- configurer la suppression logique pour utilisateurs et collections ;
- creer les migrations EF Core ;
- verifier le schema genere.

Definition of done :

- les migrations creent le schema attendu ;
- les relations plusieurs-a-plusieurs sont fonctionnelles ;
- les contraintes importantes sont portees par la base ;
- le modele couvre les specs de domaine.

## Phase 4 - Authentification Et Compte Utilisateur

Objectif : permettre a un utilisateur de creer et gerer son compte.

Travail a faire :

- implementer l'inscription ;
- hasher les mots de passe ;
- verifier unicite email/login ;
- implementer la connexion par email ou login ;
- retourner un jeton d'authentification ;
- implementer la deconnexion cote client ;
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

Objectif : reconstruire le coeur bibliotheque.

Travail a faire :

- creer les endpoints de livres : liste, details, creation, modification, suppression ;
- ajouter la creation manuelle de livre ;
- valider ISBN, titre, auteur textuel et unicite ISBN ;
- ajouter la recherche ISBN via fournisseur bibliographique ;
- stocker la cle API externe hors depot ;
- gerer le cas livre deja existant ;
- gerer le cas donnees API incompletes avec formulaire pre-rempli ;
- rattacher un livre a une edition ;
- preparer le rattachement a plusieurs auteurs ;
- exposer les genres si utiles pour le MVP.

Definition of done :

- un livre peut etre ajoute manuellement ;
- un livre peut etre recherche par ISBN ;
- aucun doublon ISBN n'est possible ;
- les erreurs de recherche ISBN sont claires ;
- les donnees Google Books ou fournisseur equivalent ne cassent pas le modele.

## Phase 6 - Collections Et Suivi De Lecture

Objectif : permettre a l'utilisateur d'organiser ses livres.

Travail a faire :

- creer les endpoints de collections : liste, details, creation, modification, suppression logique ;
- filtrer les collections par utilisateur connecte ;
- ajouter un livre a une collection ;
- empecher les doublons dans une meme collection ;
- marquer un livre comme lu ;
- marquer un livre comme non lu ;
- inverser l'etat lu/non lu ;
- marquer tous les livres d'une collection comme lus ;
- verifier le proprietaire pour toutes les operations collection.

Definition of done :

- l'utilisateur voit uniquement ses collections ;
- les collections supprimees logiquement ne sont plus visibles ;
- le statut lu/non lu fonctionne par collection ;
- les actions de lecture ne peuvent pas agir sur les collections d'un autre utilisateur.

## Phase 7 - Ecrans Front MVP

Objectif : brancher le front React sur les parcours principaux.

Travail a faire :

- creer le shell applicatif avec navigation connecte/non connecte ;
- creer les pages inscription, connexion et profil ;
- creer les pages collections : liste, details, creation, edition, suppression ;
- creer les pages livres : recherche ISBN, creation manuelle, details, edition ;
- creer les composants de formulaire avec validation et messages traduits ;
- brancher les appels API ;
- gerer les etats chargement, erreur et succes ;
- ajouter la selection de langue francais/anglais ;
- conserver la charte graphique Bookydou.

Definition of done :

- les parcours MVP sont utilisables depuis l'interface ;
- les textes sont traduits en francais et anglais ;
- l'interface reste responsive ;
- les erreurs API sont affichees proprement.

## Phase 8 - Qualite, Tests Et Robustesse

Objectif : stabiliser avant mise en production.

Travail a faire :

- ajouter tests unitaires API sur validations et services critiques ;
- ajouter tests d'integration API sur auth, livres et collections ;
- ajouter tests front sur composants ou parcours critiques si l'outillage est retenu ;
- verifier les licences des dependances ;
- verifier qu'aucun secret n'est commite ;
- verifier les builds API/client ;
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

- choisir l'hebergement API compatible .NET ;
- choisir l'hebergement front statique ;
- choisir ou confirmer la base MySQL/MariaDB managee ;
- configurer les variables d'environnement de production ;
- configurer CORS production ;
- definir les URLs API/front ;
- generer un build client de production ;
- publier l'API ;
- verifier l'endpoint `/health` et la connexion BDD ;
- tester les parcours principaux en environnement deploye.

Definition of done :

- le front est accessible en ligne ;
- l'API est accessible en ligne ;
- la base est connectee sans secret commite ;
- inscription, connexion, ajout livre et collection fonctionnent en production.

## Ordre De Priorite Recommande

1. Phase 0 - Cadrage et nettoyage initial.
2. Phase 1 - Migration TypeScript et i18n.
3. Phase 2 - Fondations API et base de donnees.
4. Phase 3 - Modele domaine et persistance.
5. Phase 4 - Authentification et compte utilisateur.
6. Phase 5 - Livres et recherche ISBN.
7. Phase 6 - Collections et suivi de lecture.
8. Phase 7 - Ecrans front MVP.
9. Phase 8 - Qualite et tests.
10. Phase 9 - Production.

## Regle De Travail

Chaque phase doit etre traitee comme un lot fini :

- implementation ;
- verification locale ;
- mise a jour documentation si necessaire ;
- commit propre quand le depot git sera initialise.
