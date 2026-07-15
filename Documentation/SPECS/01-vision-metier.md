# 01 - Vision Metier

## Produit

Bookydou est une application de gestion de bibliotheque personnelle.

L'objectif est de permettre a un utilisateur de gerer ses livres, de les organiser en collections, et de suivre facilement ce qu'il possede ou souhaite lire.

## Public cible

- Lecteurs qui veulent organiser leur bibliotheque personnelle.
- Utilisateurs qui veulent retrouver rapidement un livre par ISBN.
- Utilisateurs qui veulent classer leurs livres dans plusieurs collections.

## Promesse produit

Bookydou doit etre simple, clair et pratique :

- Ajouter un livre rapidement, idealement depuis un ISBN.
- Creer des collections personnelles.
- Ajouter un livre a une ou plusieurs collections.
- Marquer un livre comme lu ou non lu dans une collection.
- Marquer rapidement toute une collection comme lue.
- Enrichir les livres avec auteur(s), edition, genre(s) et note.
- Retrouver ses livres et collections sans friction.
- Proposer une interface en francais et en anglais.

## Langues Et Textes

Bookydou doit etre pense des le debut pour deux langues :

- francais ;
- anglais.

Regles attendues :

- les textes visibles par l'utilisateur doivent etre relus et corriges ;
- aucun texte d'interface ne doit rester code en dur dans les composants React ;
- les textes doivent passer par un systeme de traduction ;
- le francais est la langue de depart ;
- l'anglais doit etre disponible comme seconde langue cible.

## Perimetre metier issu des anciens projets

L'ancien projet `bookdou` contenait deja :

- inscription utilisateur ;
- connexion par login ou email ;
- stockage securise du mot de passe via hash ;
- creation, modification, suppression et consultation de livres ;
- unicite de l'ISBN ;
- recherche de livre via Google Books a partir d'un ISBN ;
- formulaire manuel si les donnees ISBN sont incompletes ;
- creation, modification, suppression logique et consultation de collections ;
- liaison entre livres et collections ;
- statut `lu` sur un livre dans une collection ;
- notion de dates de creation, modification et suppression.

La version recente `bookydou` ajoute ou confirme :

- une gestion plus complete du compte utilisateur : deconnexion, modification du profil, changement de mot de passe et suppression logique ;
- une entite `Auteur` distincte, avec prenom, nom, date de naissance et date de deces ;
- une relation plusieurs-a-plusieurs entre livres et auteurs ;
- une entite `Edition` rattachee aux livres ;
- une note numerique sur le livre ;
- des actions de lecture dans une collection : marquer un livre lu, marquer un livre non lu, inverser son etat, marquer tous les livres comme lus ;
- une cible de base existante MySQL/MariaDB.

## Hors perimetre initial

Ces sujets ne sont pas prioritaires pour la premiere version :

- reseau social ou partage public de bibliotheques ;
- recommandations automatiques ;
- scan de code-barres mobile natif ;
- paiement, abonnement ou boutique ;
- gestion fine des roles administrateur.
