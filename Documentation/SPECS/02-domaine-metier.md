# 02 - Domaine Metier

## Utilisateur

Un utilisateur represente une personne inscrite sur Bookydou.

Donnees principales :

- email unique ;
- login unique ;
- mot de passe stocke uniquement sous forme de hash ;
- nom et prenom optionnels ;
- image de profil optionnelle ;
- dates de creation, modification et suppression.

Regles metier :

- un utilisateur peut se connecter avec son email ou son login ;
- un email ne peut appartenir qu'a un seul compte ;
- un login ne peut appartenir qu'a un seul compte ;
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

Un livre represente une oeuvre ajoutee dans la base Bookydou.

Donnees principales :

- ISBN unique ;
- titre ;
- auteur textuel ;
- auteurs structures optionnels ;
- editeur ;
- edition optionnelle ;
- note ;
- date de publication optionnelle ;
- description optionnelle ;
- image de couverture optionnelle ;
- genres optionnels ;
- dates de creation, modification et suppression.

Regles metier :

- l'ISBN doit etre unique dans la base ;
- l'ISBN doit contenir uniquement des chiffres ;
- l'ISBN doit faire entre 10 et 13 caracteres ;
- un livre peut etre cree depuis une recherche ISBN ;
- un livre peut etre cree manuellement si la recherche ISBN echoue ou retourne des donnees incompletes ;
- modifier un livre ne doit pas permettre de dupliquer un ISBN existant ;
- un livre peut etre rattache a une edition ;
- un livre peut etre rattache a plusieurs auteurs structures ;
- le champ auteur textuel doit rester supporte pour compatibilite avec l'ancien parcours Google Books ;
- la note est une information numerique portee par le livre.

Validations issues de `bookydou` :

- l'ISBN est obligatoire, numerique, entre 10 et 13 caracteres ;
- le titre est obligatoire, entre 1 et 100 caracteres ;
- l'auteur textuel est obligatoire, entre 1 et 80 caracteres.

## Auteur

Un auteur represente une personne associee a un ou plusieurs livres.

Donnees principales :

- nom ;
- prenom optionnel ;
- date de naissance optionnelle ;
- date de deces optionnelle ;
- livres associes.

Regles metier :

- un livre peut avoir plusieurs auteurs ;
- un auteur peut etre associe a plusieurs livres ;
- le nom de l'auteur est obligatoire ;
- les dates de naissance et de deces sont optionnelles.

## Edition

Une edition represente une maison ou information d'edition rattachee a un livre.

Donnees principales :

- nom ;
- livres associes.

Regles metier :

- une edition peut etre rattachee a plusieurs livres ;
- un livre peut avoir zero ou une edition structuree ;
- le champ `Editeur` textuel du livre reste conserve pour compatibilite avec l'ancien modele.

## Collection

Une collection represente un groupe personnel de livres appartenant a un utilisateur.

Donnees principales :

- nom ;
- description optionnelle ;
- proprietaire utilisateur ;
- dates de creation, modification et suppression.

Regles metier :

- une collection appartient a un seul utilisateur ;
- un utilisateur peut avoir plusieurs collections ;
- seules les collections non supprimees doivent etre visibles dans l'interface courante ;
- la suppression d'une collection est logique : on renseigne une date de suppression au lieu de supprimer physiquement la ligne.

## Livre Dans Collection

Cette relation represente l'ajout d'un livre dans une collection.

Donnees principales :

- collection ;
- livre ;
- statut `lu` ;
- dates de creation, modification et suppression.

Regles metier :

- un meme livre ne doit pas etre ajoute deux fois dans la meme collection ;
- un livre peut exister dans plusieurs collections ;
- le statut `lu` est propre a la collection, pas au livre global ;
- l'ajout d'un livre dans une collection doit verifier que la collection appartient bien a l'utilisateur connecte ;
- l'utilisateur peut marquer un livre comme lu dans une collection ;
- l'utilisateur peut marquer un livre comme non lu dans une collection ;
- l'utilisateur peut inverser l'etat lu/non lu d'un livre dans une collection ;
- l'utilisateur peut marquer tous les livres d'une collection comme lus.

## Genre

Un genre permet de classer les livres.

Donnees principales :

- libelle ;
- liste des livres associes.

Regles metier :

- un livre peut avoir plusieurs genres ;
- un genre peut etre associe a plusieurs livres ;
- les genres sont secondaires pour le MVP, mais le modele doit pouvoir les accueillir proprement.

## Parcours principaux

### Inscription

L'utilisateur cree un compte avec email, login, mot de passe et confirmation du mot de passe.

Le systeme verifie :

- validite de l'email ;
- unicite de l'email ;
- unicite du login ;
- correspondance mot de passe / confirmation ;
- hash du mot de passe avant stockage.

### Connexion

L'utilisateur se connecte avec son login ou son email, puis son mot de passe.

Le systeme verifie le hash du mot de passe et retourne une session/API auth valide pour le front.

### Deconnexion

L'utilisateur connecte peut terminer sa session.

Dans la refonte API, le front devra supprimer son etat d'authentification et invalider ou oublier le jeton selon la strategie retenue.

### Modification Du Compte

L'utilisateur peut modifier les informations de son propre compte.

Le systeme :

- verifie que l'utilisateur est connecte ;
- verifie que l'identifiant modifie correspond a l'utilisateur connecte ;
- conserve la date de creation ;
- met a jour la date de modification ;
- ne remplace le mot de passe que si un changement de mot de passe est demande et valide.

### Suppression Du Compte

L'utilisateur peut supprimer son compte.

Le systeme :

- verifie que l'utilisateur est connecte ;
- verifie que l'identifiant supprime correspond a l'utilisateur connecte ;
- renseigne une date de suppression ;
- deconnecte l'utilisateur apres suppression logique.

### Ajout D'un Livre Par ISBN

L'utilisateur saisit un ISBN.

Le systeme :

- cherche d'abord si le livre existe deja dans Bookydou ;
- si oui, le propose directement a l'utilisateur ;
- si non, interroge un fournisseur de donnees bibliographiques ;
- si les donnees sont completes, cree le livre ;
- si les donnees sont incompletes, ouvre un formulaire pre-rempli ;
- si aucun livre n'est trouve, propose une creation manuelle.

### Ajout D'un Livre A Une Collection

L'utilisateur choisit une collection et un livre.

Le systeme :

- verifie que l'utilisateur possede la collection ;
- verifie que le livre existe ;
- verifie que le livre n'est pas deja dans cette collection ;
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
