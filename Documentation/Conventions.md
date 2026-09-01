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

## Regles de collaboration

- Si une consigne du projet entre en conflit avec une contrainte technique, il faut expliquer le compromis retenu.
- Si une regle ne peut pas etre automatisee proprement, elle reste tout de meme une convention de revue et de contribution.
- Toute nouvelle regle partagee pour le projet doit etre ajoutee a ce document et, si besoin, a `AGENTS.md`.
- Toute evolution qui change une fonctionnalite MVP doit mettre a jour `Documentation/SuiviMvp.md` dans la meme intervention.
- Une case du suivi MVP ne doit etre cochee qu'apres verification fonctionnelle reelle ou validation explicite de l'utilisateur.

## Application

- `AGENTS.md` porte les consignes operatoires pour Codex.
- Ce document sert de reference lisible pour le projet.
- Les controles automatiques pourront etre ajoutes ensuite pour les regles techniquement verifiables.
