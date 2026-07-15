# 02 - Domaine Métier

## Utilisateur

Un utilisateur represente une personne inscrite sur Bookydou.

Données principales :

- email unique ;
- login unique ;
- mot de passe stocke uniquement sous forme de hash ;
- nom et prenom optionnels ;
- image de profil optionnelle ;
- dates de création, modification et suppression.

Regles métier :

- un utilisateur peut se connecter avec son email ou son login ;
- un email ne peut appartenir qu'à un seul compte ;
- un login ne peut appartenir qu'à un seul compte ;
- le mot de passe en clair ne doit jamais etre stocke ;
- l'utilisateur peut se deconnecter ;
- l'utilisateur peut modifier son compte ;
- l'utilisateur peut changer son mot de passe depuis son compte ;
- la suppression d'un compte est logique : on renseigne une date de suppression ;
- les listes courantes ne doivent afficher que les utilisateurs non supprimes.

Validations issues de `bookydou` :

- l'email est obligatoire et doit respecter un format email ;
- le login est obligatoire, commence par une lettre, contient lettres, chiffres, points ou tirets, et se termine par une lettre ou un chiffre ;
- le mot de passe est obligatoire et doit faire entre 6 et 50 caracteres ;
- la confirmation du mot de passe doit correspondre ;
- nom et prenom sont optionnels, mais doivent respecter un format alphabetique s'ils sont renseignes.

## Livre

Un livre represente une œuvre ajoutee dans la base Bookydou.

Données principales :

- ISBN unique ;
- titre ;
- auteur textuel ;
- auteurs structures optionnels ;
- editeur ;
- édition optionnelle ;
- note ;
- date de publication optionnelle ;
- description optionnelle ;
- image de couverture optionnelle ;
- genres optionnels ;
- dates de création, modification et suppression.

Regles métier :

- l'ISBN doit etre unique dans la base ;
- l'ISBN doit contenir uniquement des chiffres ;
- l'ISBN doit faire entre 10 et 13 caracteres ;
- un livre peut etre cree depuis une recherche ISBN ;
- un livre peut etre cree manuellement si la recherche ISBN echoue ou retourne des données incompletes ;
- modifier un livre ne doit pas permettre de dupliquer un ISBN existant ;
- un livre peut etre rattache à une édition ;
- un livre peut etre rattache a plusieurs auteurs structures ;
- le champ auteur textuel doit rester supporte pour compatibilite avec l'ancien parcours Google Books ;
- la note est une information numerique portée par le livre.

Validations issues de `bookydou` :

- l'ISBN est obligatoire, numerique, entre 10 et 13 caracteres ;
- le titre est obligatoire, entre 1 et 100 caracteres ;
- l'auteur textuel est obligatoire, entre 1 et 80 caracteres.

## Auteur

Un auteur represente une personne associee à un ou plusieurs livres.

Données principales :

- nom ;
- prenom optionnel ;
- date de naissance optionnelle ;
- date de deces optionnelle ;
- livres associes.

Regles métier :

- un livre peut avoir plusieurs auteurs ;
- un auteur peut etre associe a plusieurs livres ;
- le nom de l'auteur est obligatoire ;
- les dates de naissance et de deces sont optionnelles.

## Édition

Une édition represente une maison ou information d'édition rattachee à un livre.

Données principales :

- nom ;
- livres associes.

Regles métier :

- une édition peut etre rattachee a plusieurs livres ;
- un livre peut avoir zero ou une édition structuree ;
- le champ `Editeur` textuel du livre reste conserve pour compatibilite avec l'ancien modele.

## Collection

Une collection represente un groupe personnel de livres appartenant à un utilisateur.

Données principales :

- nom ;
- description optionnelle ;
- proprietaire utilisateur ;
- dates de création, modification et suppression.

Regles métier :

- une collection appartient à un seul utilisateur ;
- un utilisateur peut avoir plusieurs collections ;
- seules les collections non supprimees doivent etre visibles dans l'interface courante ;
- la suppression d'une collection est logique : on renseigne une date de suppression au lieu de supprimer physiquement la ligne.

## Livre Dans Collection

Cette relation represente l'ajout d'un livre dans une collection.

Données principales :

- collection ;
- livre ;
- statut `lu` ;
- dates de création, modification et suppression.

Regles métier :

- un même livre ne doit pas etre ajoute deux fois dans la même collection ;
- un livre peut exister dans plusieurs collections ;
- le statut `lu` est propre à la collection, pas au livre global ;
- l'ajout d'un livre dans une collection doit vérifier que la collection appartient bien à l'utilisateur connecté ;
- l'utilisateur peut marquer un livre comme lu dans une collection ;
- l'utilisateur peut marquer un livre comme non lu dans une collection ;
- l'utilisateur peut inverser l'etat lu/non lu d'un livre dans une collection ;
- l'utilisateur peut marquer tous les livres d'une collection comme lus.

## Genre

Un genre permet de classer les livres.

Données principales :

- libelle ;
- liste des livres associes.

Regles métier :

- un livre peut avoir plusieurs genres ;
- un genre peut etre associe a plusieurs livres ;
- les genres sont secondaires pour le MVP, mais le modele doit pouvoir les accueillir proprement.

## Parcours principaux

### Inscription

L'utilisateur cree un compte avec email, login, mot de passe et confirmation du mot de passe.

Le systeme vérifie :

- validite de l'email ;
- unicite de l'email ;
- unicite du login ;
- correspondance mot de passe / confirmation ;
- hash du mot de passe avant stockage.

### Connexion

L'utilisateur se connecte avec son login ou son email, puis son mot de passe.

Le systeme vérifie le hash du mot de passe et retourne une session/API auth valide pour le front.

### Déconnexion

L'utilisateur connecté peut terminer sa session.

Dans la refonte API, le front devra supprimer son etat d'authentification et invalider ou oublier le jeton selon la stratégie retenue.

### Modification Du Compte

L'utilisateur peut modifier les informations de son propre compte.

Le systeme :

- vérifie que l'utilisateur est connecté ;
- vérifie que l'identifiant modifie correspond à l'utilisateur connecté ;
- conserve la date de création ;
- met à jour la date de modification ;
- ne remplace le mot de passe que si un changement de mot de passe est demande et valide.

### Suppression Du Compte

L'utilisateur peut supprimer son compte.

Le systeme :

- vérifie que l'utilisateur est connecté ;
- vérifie que l'identifiant supprime correspond à l'utilisateur connecté ;
- renseigne une date de suppression ;
- deconnecte l'utilisateur après suppression logique.

### Ajout D'un Livre Par ISBN

L'utilisateur saisit un ISBN.

Le systeme :

- cherche d'abord si le livre existe déjà dans Bookydou ;
- si oui, le propose directement à l'utilisateur ;
- si non, interroge un fournisseur de données bibliographiques ;
- si les données sont completes, cree le livre ;
- si les données sont incompletes, ouvre un formulaire pre-rempli ;
- si aucun livre n'est trouve, propose une création manuelle.

### Ajout D'un Livre A Une Collection

L'utilisateur choisit une collection et un livre.

Le systeme :

- vérifie que l'utilisateur possede la collection ;
- vérifie que le livre existe ;
- vérifie que le livre n'est pas déjà dans cette collection ;
- ajoute la relation avec `lu = false` par defaut.

### Consultation Des Collections

L'utilisateur voit uniquement ses collections non supprimees.

Chaque collection peut afficher :

- nom ;
- description ;
- liste des livres ;
- statut lu/non lu pour chaque livre.

### Suivi De Lecture Dans Une Collection

Depuis le detail d'une collection, l'utilisateur peut :

- marquer un livre comme lu ;
- marquer un livre comme non lu ;
- inverser l'etat lu/non lu d'un livre ;
- marquer tous les livres de la collection comme lus.

### Modification Et Suppression

L'utilisateur peut modifier ses collections et son compte.

La suppression d'une collection est logique. Les livres globaux ne doivent pas etre supprimes automatiquement lorsqu'une collection est supprimee.

