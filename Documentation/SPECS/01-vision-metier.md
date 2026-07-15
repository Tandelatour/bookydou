# 01 - Vision Métier

## Produit

Bookydou est une application de gestion de bibliothèque personnelle.

L'objectif est de permettre à un utilisateur de gerer ses livres, de les organiser en collections, et de suivre facilement ce qu'il possede ou souhaite lire.

## Public cible

- Lecteurs qui veulent organiser leur bibliothèque personnelle.
- Utilisateurs qui veulent retrouver rapidement un livre par ISBN.
- Utilisateurs qui veulent classer leurs livres dans plusieurs collections.

## Promesse produit

Bookydou doit etre simple, clair et pratique :

- Ajouter un livre rapidement, idealement depuis un ISBN.
- Creer des collections personnelles.
- Ajouter un livre à une ou plusieurs collections.
- Marquer un livre comme lu ou non lu dans une collection.
- Marquer rapidement toute une collection comme lue.
- Enrichir les livres avec auteur(s), édition, genre(s) et note.
- Retrouver ses livres et collections sans friction.
- Proposer une interface en français et en anglais.

## Langues Et Textes

Bookydou doit etre pense dès le début pour deux langues :

- français ;
- anglais.

Regles attendues :

- les textes visibles par l'utilisateur doivent etre relus et corriges ;
- aucun texte d'interface ne doit rester code en dur dans les composants React ;
- les textes doivent passer par un systeme de traduction ;
- le français est la langue de depart ;
- l'anglais doit etre disponible comme seconde langue cible.

## Perimetre métier issu des anciens projets

L'ancien projet `bookdou` contenait déjà :

- inscription utilisateur ;
- connexion par login ou email ;
- stockage securise du mot de passe via hash ;
- création, modification, suppression et consultation de livres ;
- unicite de l'ISBN ;
- recherche de livre via Google Books a partir d'un ISBN ;
- formulaire manuel si les données ISBN sont incompletes ;
- création, modification, suppression logique et consultation de collections ;
- liaison entre livres et collections ;
- statut `lu` sur un livre dans une collection ;
- notion de dates de création, modification et suppression.

La version recente `bookydou` ajoute ou confirme :

- une gestion plus complete du compte utilisateur : déconnexion, modification du profil, changement de mot de passe et suppression logique ;
- une entite `Auteur` distincte, avec prenom, nom, date de naissance et date de deces ;
- une relation plusieurs-a-plusieurs entre livres et auteurs ;
- une entite `Edition` rattachee aux livres ;
- une note numerique sur le livre ;
- des actions de lecture dans une collection : marquer un livre lu, marquer un livre non lu, inverser son etat, marquer tous les livres comme lus ;
- une cible de base existante MySQL/MariaDB.

## Hors perimetre initial

Ces sujets ne sont pas prioritaires pour la premiere version :

- reseau social ou partage public de bibliothèques ;
- recommandations automatiques ;
- scan de code-barres mobile natif ;
- paiement, abonnement ou boutique ;
- gestion fine des roles administrateur.

