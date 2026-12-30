# Conventions De Developpement

Ce document decrit les conventions de travail et de nommage du projet `alpha-bookydou`.

## Objectif

Rendre le code plus lisible, plus homogene et plus facile a faire evoluer sans devoir rappeler les memes attentes a chaque modification.

## Regles de structure

- Une classe ne doit pas depasser 350 lignes.
- Si ce seuil doit etre depasse, la justification doit etre explicite avant la modification.
- Une methode doit avoir une responsabilite claire.
- Quand une unite devient trop grosse, preferer l'extraction dans un service, un composant, un helper ou un module dedie.

## Regles Frontend

- Le client React doit utiliser TypeScript.
- Les composants React doivent etre en `.tsx`.
- Les nouveaux composants ne doivent plus etre crees en `.jsx`.
- Les textes visibles par l'utilisateur doivent passer par le systeme i18n.
- Les textes doivent exister au minimum en francais et en anglais.
- Les textes ajoutes doivent etre corriges avant integration.

## Regles de nommage

- Les noms doivent etre explicites et en francais quand cela reste naturel dans la technologie utilisee.
- Eviter les noms vagues comme `data`, `value`, `item`, `tmp`, `test` ou `manager` sans precision metier.
- Eviter les abreviations non evidentes.
- Exceptions de nommage acceptees pour les acronymes techniques courants : `Id`, `URL`, `API`, `DTO`, `HTML`, `CSS`.

## Erreurs et bugs

- Se demander d'abord si l'état qui provoque l'erreur est légitime. S'il est incohérent, corriger ce qui l'a produit, puis réparer les données déjà abîmées. S'il est légitime, ajouter une garde.
- Un `?.`, un `catch` large ou une valeur par défaut posés sans cette analyse cachent le bug.
- Aucune exception avalée sans trace : l'écrire dans les journaux, la transmettre à l'appelant, ou expliquer en commentaire pourquoi elle est sans conséquence.
- Journaux : un modèle de message et des propriétés nommées, sans texte concaténé. Avertissement pour un cas anormal mais prévu, erreur pour ce qui demande une action.
- À l'écran, le refus d'une action est toujours visible, et affiché une seule fois. L'échec d'un chargement secondaire peut rester discret si l'écran reste utilisable.

| Situation | Réponse de l'API |
| --- | --- |
| Saisie ou identifiant invalide | 400, avec un message utile |
| Ressource introuvable | 404, jamais 500 |
| Conflit avec l'état actuel | 409 |
| Réglage ou donnée interne manquante | Exception explicite, pas de 404 qui cacherait le problème |
| Catalogue ou service extérieur en panne | 5xx, ou résultat signalé comme incomplet |

## Données et migrations

- Ne plus modifier ni renommer une migration déjà fusionnée : en créer une nouvelle.
- Une migration reste compatible avec la version précédente du code, qui tourne encore pendant le déploiement.
- Une migration de données donne le même résultat si elle est rejouée, même après un arrêt à mi-chemin. Compter avant, en lecture seule, les lignes qu'elle refuserait.
- Nouvelle colonne : la reporter partout où l'objet est copié ou exporté. Nouveau filtre : vérifier les lignes où la colonne vaut `NULL`.
- Requêtes : ne lire que les champs utiles et éviter une requête par ligne affichée.

## Sécurité

- L'identité vient du jeton de connexion, jamais du contenu de la demande.
- Les droits sont contrôlés par l'API à chaque point d'entrée ; masquer un bouton ne suffit pas.
- Les saisies sont validées par l'API et leur taille est bornée.
- Une clé secrète reste dans la configuration versionnée avec une valeur vide. Un secret publié par erreur est révoqué, pas seulement effacé.

## Vérifications avant une pull request

- Compilation, format, lint et types sont lancés, sans nouvel avertissement. La CI lance ensuite les tests existants.
- Un écran modifié est regardé dans un vrai navigateur, au format téléphone et ordinateur.
- Quand un contrat de l'API change, garder l'ancien le temps d'une version : une application déjà ouverte l'appelle encore.
- Une dépendance ne s'ajoute que pour un besoin réel, après contrôle de sa licence et de sa maintenance.
- La liste de relecture est dans `.github/pull_request_template.md`. Un problème qu'elle aurait pu éviter y ajoute une ligne.

## Regles de collaboration

- Si une consigne du projet entre en conflit avec une contrainte technique, il faut expliquer le compromis retenu.
- Si une regle ne peut pas etre automatisee proprement, elle reste tout de meme une convention de revue et de contribution.
- Toute nouvelle regle partagee pour le projet doit etre ajoutee a ce document et, si besoin, a `AGENTS.md`.
- Toute evolution qui change une fonctionnalite MVP doit mettre a jour `Documentation/SuiviMvp.md` dans la meme intervention.
- Une case du suivi MVP ne doit etre cochee qu'apres verification fonctionnelle reelle ou validation explicite de l'utilisateur.

## Application

- `AGENTS.md` porte les consignes à suivre par tous, développeurs et assistants. `CLAUDE.md` y renvoie pour Claude Code.
- Ce document sert de reference lisible pour le projet.
- Les controles automatiques pourront etre ajoutes ensuite pour les regles techniquement verifiables.
