# 04 - MVP Et Mise En Prod

## MVP Fonctionnel

La premiere version doit permettre :

- inscription ;
- connexion ;
- deconnexion ;
- consultation du profil ;
- modification du profil ;
- changement de mot de passe ;
- suppression logique du compte ;
- creation d'une collection ;
- modification d'une collection ;
- suppression logique d'une collection ;
- liste des collections de l'utilisateur connecte ;
- ajout d'un livre par ISBN ;
- creation manuelle d'un livre ;
- livre avec ISBN, titre, auteur textuel, editeur, edition optionnelle, note optionnelle, date de publication, description et image optionnelle ;
- modele pret pour auteurs structures et relation livre-auteur ;
- consultation des details d'un livre ;
- ajout d'un livre dans une collection ;
- prevention des doublons dans une collection ;
- statut lu/non lu dans une collection ;
- action pour marquer un livre lu ;
- action pour marquer un livre non lu ;
- action pour inverser l'etat lu/non lu ;
- action pour marquer tous les livres d'une collection comme lus ;
- interface disponible en francais et en anglais ;
- textes d'interface corriges et centralises dans le systeme de traduction.

## MVP Technique

La premiere base technique doit inclure :

- solution backend C# ASP.NET Core Web API ;
- projet frontend React avec Vite et TypeScript ;
- composants React en `.tsx`, sans nouveaux fichiers `.jsx` ;
- systeme i18n client avec langues `fr` et `en` ;
- MySQL/MariaDB ;
- migrations EF Core ;
- Swagger en local ;
- authentification par jeton ;
- configuration locale sans secret commite ;
- README de lancement local.

La phase de cadrage technique doit aussi confirmer :

- le mode d'acces reel a la base existante, car deux noms historiques apparaissent : `u288085659_bddbookydou` et `u288085659_bookydouBdd` ;
- les parametres de connexion applicatifs distincts de l'URL d'administration Hostinger ;
- la strategie de migration ou de reprise du schema existant.

## Qualite Attendue

Avant mise en production :

- endpoints critiques testes ;
- validation des formulaires cote API ;
- messages d'erreur exploitables par le front ;
- verification que les textes visibles existent en francais et en anglais ;
- verification qu'aucun texte important ne reste code en dur dans les composants front ;
- verification des licences des dependances ;
- aucun secret dans le depot ;
- parcours utilisateur principal teste manuellement de bout en bout.

## Mise En Production Visee

La cible de production doit rester simple pour une premiere version.

Options compatibles :

- frontend heberge sur une plateforme statique compatible React ;
- API hebergee sur une plateforme supportant .NET ;
- MySQL manage ;
- variables d'environnement configurees cote hebergeur.

La strategie exacte d'hebergement sera choisie plus tard selon le budget, la simplicite et les limites gratuites ou payantes disponibles.
