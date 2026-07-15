# 03 - Contraintes Techniques

## Architecture cible

Bookydou doit etre reconstruit avec une separation claire :

- backend API en C# ;
- frontend en React ;
- base de données relationnelle ;
- configuration par variables d'environnement ;
- aucune cle secrete en dur dans le code.

## Backend

Stack cible :

- C# ;
- ASP.NET Core Web API ;
- Entity Framework Core ;
- MySQL/MariaDB ;
- OpenAPI/Swagger en développement ;
- authentification par jeton plutot que session MVC.

Contraintes :

- les controles d'acces doivent etre faits cote API ;
- les endpoints utilisateur ne doivent jamais exposer le hash du mot de passe ;
- les operations liees aux collections doivent toujours vérifier le proprietaire ;
- les operations liees au compte doivent toujours vérifier que l'utilisateur agit sur son propre compte ;
- les erreurs API doivent etre lisibles par le front ;
- les dates de création, modification et suppression doivent etre gerees de maniere coherente.

## Frontend

Stack cible :

- React ;
- TypeScript ;
- Vite ;
- lucide-react pour les icones ;
- CSS moderne ou bibliothèque UI open source compatible commerce, a choisir au moment de l'implementation ;
- bibliothèque i18n open source compatible usage commercial ;
- interface responsive desktop et mobile.

Contraintes :

- le client doit migrer vers TypeScript ;
- les composants React doivent etre en `.tsx` ;
- les nouveaux fichiers UI ne doivent plus etre crees en `.jsx` ;
- le front consomme uniquement l'API ;
- aucune logique de securite critique ne doit dependre seulement du front ;
- les formulaires doivent afficher clairement les erreurs de validation ;
- les parcours principaux doivent etre rapides : inscription, connexion, ajout ISBN, ajout en collection ;
- les textes visibles doivent passer par l'i18n, avec français et anglais ;
- les textes existants doivent etre corriges avant d'etre integres dans les fichiers de traduction.

## Internationalisation

Langues ciblees :

- `fr` : langue par defaut ;
- `en` : seconde langue supportee.

Contraintes i18n :

- ne pas stocker de textes utilisateur directement dans les composants ;
- organiser les traductions par domaine fonctionnel ou page ;
- prevoir les messages de validation et d'erreur API dans le systeme de traduction cote client ;
- garder des cles de traduction explicites et stables ;
- permettre le changement de langue depuis l'interface quand le shell applicatif sera pret.

## Open Source Et Usage Commercial

Toutes les technologies et dependances ajoutees au projet doivent etre compatibles avec un usage commercial.

Licences a privilegier :

- MIT ;
- Apache-2.0 ;
- BSD ;
- ISC.

Licences a eviter sans decision explicite :

- GPL ;
- AGPL ;
- SSPL ;
- licences non commerciales ;
- dependances dont la licence est absente ou ambigue.

Les APIs externes, comme un fournisseur de données de livres, doivent etre traitees separement des dependances open source. Leur usage, leurs limites et leurs conditions commerciales devront etre verifies avant mise en production.

## Secrets Et Configuration

Interdit :

- cle API en dur ;
- mot de passe de base en dur ;
- chaine de connexion commitee ;
- secret JWT commite.

Attendu :

- `User Secrets` .NET pour les secrets locaux de l'API ;
- `.env` local non commite pour les autres besoins locaux ;
- variables d'environnement en production ;
- exemple de configuration sans secret ;
- documentation claire pour lancer le projet.

## Base De Données

Contexte actuel fourni pour la reconstruction :

- une base existante MySQL/MariaDB identifiee dans la version recente `bookydou` ;
- un ancien nom de base documente : `u288085659_bddbookydou` ;
- un nom de base observe dans le contexte EF recent : `u288085659_bookydouBdd` ;
- un acces d'administration via l'interface Hostinger :
  `https://auth-db1045.hstgr.io/index.php?route=/database/structure&db=u288085659_bddbookydou` ;
- une information d'hébergement visible dans l'interface : `127.0.0.1:3306`.

Contraintes de cadrage :

- la cible technique de l'API doit etre compatible MySQL ;
- la cible doit aussi etre compatible MariaDB si la base Hostinger reste en MariaDB ;
- la chaine de connexion applicative reelle devra etre confirmee avant implementation, car deux noms de base historiques apparaissent ;
- la valeur `127.0.0.1:3306` ne doit pas etre supposee valide depuis le poste de développement sans vérification ;
- aucun identifiant, mot de passe ou secret de connexion ne doit etre commite dans le depot ;
- le login admin MySQL et le mot de passe MySQL doivent etre stockes en `User Secrets` en local ;
- les acces base doivent passer par configuration externe.

La base doit supporter :

- utilisateurs ;
- livres ;
- auteurs ;
- éditions ;
- collections ;
- relation collection-livre ;
- relation livre-auteur ;
- genres ;
- relation genre-livre ;
- note sur les livres ;
- dates de création, modification, suppression ;
- contraintes d'unicite sur email, login et ISBN.

La suppression logique doit etre privilegiee pour les utilisateurs et collections. La suppression physique reste possible pour certaines données techniques, mais doit etre decidee explicitement.

