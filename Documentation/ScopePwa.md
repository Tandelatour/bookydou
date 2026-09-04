# Périmètre PWA Bookydou

## Objectif

Permettre aux utilisateurs d’installer l’application Bookydou sur leur téléphone depuis le site, puis de l’ouvrir dans une fenêtre dédiée comme une application mobile.

La PWA s’appuie sur l’application web existante. Elle ne constitue pas une application native distincte.

## Cible V1

- Appareils : Android et iPhone.
- Navigateurs prioritaires : Chrome sur Android et Safari sur iPhone.
- Déploiement : site accessible en HTTPS, notamment via Vercel.
- Interface : réutilisation de l’interface responsive mobile existante.
- Identité : nom et logo Bookydou existants, avec une icône dédiée au téléphone pour conserver une bonne lisibilité dans le lanceur mobile.

## Fonctionnalités incluses dans la V1

### Installation et lancement

- Fournir un manifeste PWA avec le nom, l’icône et les couleurs Bookydou.
- Ouvrir l’application en mode autonome, sans la barre d’adresse du navigateur.
- Afficher sur la page d’accueil un bouton ou une bannière discrète intitulée « Installer l’application Bookydou ».
- Déclencher l’installation depuis ce point d’entrée lorsque le navigateur le permet.
- Fournir une aide adaptée au navigateur lorsque l’installation automatique n’est pas disponible, notamment sur iPhone.
- Ne plus afficher automatiquement la proposition après sa fermeture par l’utilisateur.

### Utilisation de l’application

- Donner accès à toute l’application connectée depuis l’icône installée.
- Ouvrir directement l’espace utilisateur au lancement lorsque la session est encore valide, sinon afficher l’écran de connexion.
- Conserver la connexion lorsque la session est encore valide.
- Rediriger vers la connexion lorsque la session n’est plus valide.
- Conserver les parcours et l’interface mobile existants.
- Remplacer le pied de page mobile par un menu d’informations accessible depuis l’en-tête.

## Hors périmètre de la V1

Les fonctionnalités suivantes ne sont pas nécessaires pour la première version :

- consultation complète hors connexion ;
- synchronisation différée des modifications ;
- notifications push ;
- intégrations avancées avec les fonctions natives du téléphone ;
- publication obligatoire sur l’App Store ou le Play Store.

## Feuille de route post-V1

1. Valider les parcours d’installation et d’utilisation sur les navigateurs mobiles cibles.
2. Étudier la mise à disposition de certaines données en lecture hors connexion.
3. Ajouter, si le besoin est confirmé, la synchronisation des modifications et les notifications push.
4. Évaluer les intégrations natives selon les fonctionnalités réellement utiles aux utilisateurs.

## Critères de validation fonctionnelle

- L’application est installable depuis Chrome Android et Safari iPhone selon les possibilités de chaque navigateur.
- La page d’accueil propose clairement l’action « Installer l’application Bookydou ».
- L’icône et le nom affichés correspondent à Bookydou.
- L’application installée s’ouvre en mode autonome sur l’espace utilisateur si la session est valide, sinon sur l’écran de connexion.
- Après connexion, l’utilisateur arrive sur le tableau de bord sans changement de parcours.
- Une session expirée renvoie vers l’écran de connexion.
- La proposition d’installation est discrète et ne réapparaît pas automatiquement après fermeture.
- Les instructions d’installation affichées correspondent au navigateur utilisé.

## État

Le socle technique PWA est présent dans le client : manifeste, mode autonome, service worker et point d’entrée d’installation sur la page d’accueil. La validation fonctionnelle sur les appareils et navigateurs cibles reste à effectuer.
