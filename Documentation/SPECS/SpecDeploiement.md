# Spécification de déploiement — Bookydou

## Objet et périmètre

Ce document conserve les décisions et les étapes de préparation du déploiement de production de Bookydou sur le VPS OVH. Le VPS est l'unique cible de production :

```text
GitLab CI/CD → Docker Compose → Caddy → Client React + API ASP.NET Core
                                      └→ MariaDB existante chez Hostinger
```

Un seul environnement est prévu à ce stade : la production. Aucun changement de schéma, réinitialisation, suppression ou autre opération destructive ne doit être effectué sur la base MariaDB existante sans validation explicite.

## État de départ vérifié dans le dépôt

- L'API est une application ASP.NET Core ciblant `.NET 10`.
- Le client est une application React 19, TypeScript 7 et Vite 8, gérée avec Yarn 1.22.22.
- L'API utilise EF Core et Pomelo pour MariaDB ; la version attendue du serveur est `11.4.2-mariadb`.
- Les Dockerfiles, fichiers Docker Compose, Caddyfile et pipeline GitLab sont préparés localement. Ils ne sont pas encore installés sur le VPS.
- Les fichiers suivis `appsettings.json` et `appsettings.Development.json` ne contiennent pas de valeur secrète renseignée.
- Un fichier `.env` local du client est présent et correctement ignoré par Git. Son contenu n'est pas audité ni recopié.
- Les tests client et API sont disponibles, mais restent facultatifs pendant le MVP afin de ne pas bloquer le déploiement.

## Audit de la configuration historique

L'audit porte sur les fichiers présents dans le dépôt.

- Aucun fournisseur de déploiement tiers n'est configuré dans le dépôt.
- Aucun fichier ou variable de configuration spécifique à une ancienne plateforme de déploiement n'est conservé.

Les paramètres de domaine, de DNS et de build sont administrés uniquement pour le VPS et GitLab CI/CD.

## Variables d'environnement réellement utilisées

### Client React

| Variable | Moment de lecture | Valeur de production cible | Rôle |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Build de l'image du client | `/api` | Préfixe des appels vers l'API, sur le même domaine que le site. |

Vite injecte cette variable lors du build : elle ne peut pas être modifiée après la construction de l'image. La valeur `/api` évite de publier une URL d'API distincte et permet aux cookies d'authentification de rester sur le même domaine.

### API ASP.NET Core

| Variable | Rôle |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT=Production` | Active la configuration de production. |
| `ASPNETCORE_URLS=http://+:8080` | Fait écouter l'API sur son port Docker interne. |
| `Database__Host`, `Database__Port`, `Database__Name`, `Database__Username`, `Database__Password`, `Database__ServerVersion` | Connexion MariaDB Hostinger. |
| `BooksProvider__ApiKey` | Clé éventuelle du fournisseur de livres. |
| `Authentication__Google__ClientId`, `Authentication__Google__ClientSecret` | Connexion Google, si activée. |
| `Authentication__Microsoft__ClientId`, `Authentication__Microsoft__ClientSecret` | Connexion Microsoft, si activée. |
| `ClientApp__BaseUrl` | URL publique du client, utilisée après une connexion externe. |
| `Cors__AllowedOrigins__0` | Origine autorisée si une requête inter-origine devient nécessaire. |

Les secrets seront conservés uniquement sur le VPS dans `/opt/webapp/bookydou/config/`, avec des permissions restreintes, jamais dans Git, les images Docker ou les journaux CI.

## Architecture de production cible

Le réseau Docker externe `web` relie les projets sans publier de port applicatif sur le VPS.

```text
Navigateur
    │ HTTPS : 443
    ▼
Caddy partagé (infrastructure)
    ├── /api/*                  → bookydou-api:8080
    ├── /signin-google          → bookydou-api:8080
    ├── /signin-microsoft       → bookydou-api:8080
    └── toutes les autres URLs  → bookydou-client:80
                                      │
                                      └── MariaDB Hostinger via TLS si disponible
```

Le client est servi par Nginx dans son propre conteneur. Caddy reste le seul service à publier les ports `80` et `443`. L'API, le client et MariaDB ne publient aucun port vers Internet.

Le premier domaine retenu est `bookydou.com`. Avant le démarrage de Caddy en production, son enregistrement DNS `A` doit viser `51.68.220.168`. Caddy obtiendra alors automatiquement le certificat TLS. `www.bookydou.com` n'est volontairement pas activé dans le premier Caddyfile : il pourra être ajouté avec une redirection vers le domaine racine après création de son enregistrement DNS.

Avant la mise en service, `bookydou.com` doit être vérifié puis dirigé vers le VPS uniquement après la validation fonctionnelle des conteneurs.

Le routage `/api/*` devra retirer le préfixe `/api` avant de transmettre la requête à l'API, car les routes actuelles de l'application commencent à la racine, par exemple `/auth`, `/livres` et `/health`.

L'API utilise Firebase pour l'authentification. Les en-têtes transmis par Caddy sont traités afin de reconnaître correctement HTTPS derrière le reverse proxy.

## État vérifié sur le VPS

Audit réalisé le 20 octobre 2026, sans modification du VPS :

- Docker est accessible par l'utilisateur `ubuntu` et le réseau Docker externe `web` existe.
- Le conteneur Caddy `infrastructure-caddy-1` est démarré et seul connecté au réseau `web`.
- Caddy publie les ports `80` et `443`, mais son Caddyfile actuel ne déclare que `:80` et sert la page statique de test montée depuis `/opt/webapp/infrastructure/caddy/site`.
- Le port `443` n'est donc pas encore utilisé par une configuration HTTPS, ce qui est normal avant la bascule de Bookydou.
- Les dossiers `/opt/webapp/bookydou/` et `/opt/webapp/bookydou/config/` existent et sont vides.
- La configuration Caddy actuelle et ses volumes doivent être conservés jusqu'au déploiement des conteneurs Bookydou. Le Caddyfile de production sera appliqué après préparation de l'API et du client, jamais par écrasement aveugle du Compose existant.

## Fichiers à préparer dans le dépôt

| Fichier | Responsabilité |
| --- | --- |
| `bookydou-api/Dockerfile` | Compilation .NET 10 puis image d'exécution minimale de l'API. |
| `bookydou-client/Dockerfile` | Build Vite avec `VITE_API_BASE_URL=/api`, puis service statique Nginx. |
| `bookydou-client/nginx.conf` | Sert le client compilé et délègue les routes applicatives à React Router. |
| `.dockerignore` | Exclut notamment `.env`, Git, dépendances locales, sorties de build et journaux des contextes Docker. |
| `compose.yaml` | Décrit les services Bookydou et leur connexion au réseau externe `web`, sans secret. |
| `.gitlab-ci.yml` | Contrôles, construction des images, publication au registre GitLab et déploiement manuel. |
| `infrastructure/caddy/Caddyfile` | Routage HTTPS de `bookydou.com` vers le client, l'API et les retours OAuth. |
| `infrastructure/caddy/compose.yaml` | Modèle de service Caddy partagé, relié au réseau Docker externe `web`. |
| `Documentation/SPECS/SpecDeploiement.md` | Présente spécification, état de migration et procédure de bascule. |

Les fichiers Caddy présents sur le VPS ont été vérifiés. Ils diffèrent volontairement du modèle local sur le nom du projet, l'image et les volumes existants. Ils ne doivent donc pas être remplacés par copie : le prochain intervenant doit fusionner le routage Bookydou dans la configuration réellement présente, en conservant les volumes, le montage `site` et `no-new-privileges`.

## Configuration hors dépôt sur le VPS

Le fichier `/opt/webapp/bookydou/config/appsettings.Production.json` contiendra la configuration de production, notamment les paramètres MariaDB, Firebase et l'administration. Il sera monté en lecture seule dans le conteneur API sous le nom `appsettings.Production.json`. Le fichier `/opt/webapp/bookydou/config/client.env` contient les variables publiques Firebase injectées au démarrage du conteneur client.

Exemple de structure, sans valeur secrète :

```json
{
  "Database": {
    "Host": "hôte-applicatif-hostinger",
    "Port": 3306,
    "Name": "nom-base-confirmé",
    "Username": "utilisateur-applicatif",
    "Password": "à-conserver-hors-du-dépôt",
    "ServerVersion": "11.4.2-mariadb"
  },
  "ClientApp": {
    "BaseUrl": "https://domaine-bookydou"
  },
  "Cors": {
    "AllowedOrigins": ["https://domaine-bookydou"]
  },
  "Firebase": {
    "ProjectId": "identifiant-projet-firebase"
  },
  "Administration": {
    "FirebaseUids": ["uid-firebase-administrateur"]
  }
}
```

Le fichier `client.env` contient uniquement les valeurs publiques `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` et `VITE_FIREBASE_APP_ID` du même projet Firebase. Il reste hors du dépôt.

Le vrai hôte applicatif, le vrai nom de base et les identifiants Hostinger doivent être confirmés avant la première connexion de l'API. L'URL d'administration Hostinger et `127.0.0.1` ne doivent pas être utilisés comme hôte de production sans cette confirmation.

## Pipeline GitLab CI/CD

Sur la branche `main`, le pipeline comportera les étapes suivantes :

1. `qualite` : lint du client et analyse/build de l'API.
2. `tests` : exécution manuelle et facultative des tests automatisés disponibles pendant le MVP.
3. `images` : construction et publication des images API et client dans le GitLab Container Registry.
4. `deploiement_production` : étape manuelle, disponible seulement après la réussite des étapes précédentes.

Le déploiement manuel se connectera au VPS avec une clé SSH dédiée, téléchargera les images validées et exécutera Docker Compose. Il ne construira pas le code sur le VPS. Les variables GitLab `SSH_PRIVATE_KEY_PRODUCTION` et `SSH_KNOWN_HOSTS_PRODUCTION` sont des variables de type fichier, masquées et protégées. `SSH_HOST_PRODUCTION` et `SSH_USER_PRODUCTION` sont des variables protégées. Le jeton temporaire du pipeline ouvre une session Docker sur le VPS afin de tirer les images privées du Container Registry ; aucun mot de passe du registre n'est enregistré dans le dépôt.

La construction de l'image API utilise le réseau du service Docker pour la restauration NuGet. Ce réglage évite l'expiration observée depuis le réseau isolé de BuildKit sur les runners GitLab partagés.

Vitest et sa commande Yarn sont configurés dans le client. Les tests seront rendus bloquants à la sortie de la phase MVP.

## Mise en service DNS et retour arrière

1. Préparer les images et fichiers Docker en local, puis les envoyer dans le registre GitLab après contrôles réussis.
2. Vérifier en lecture seule l'état réel de Caddy et du réseau `web` sur le VPS.
3. Créer la configuration de production hors dépôt et démarrer Bookydou sous une URL technique ou un domaine non encore basculé.
4. Vérifier manuellement l'accueil, l'inscription, la connexion Firebase, les appels `/api`, les images et la PWA, sans migration de base.
5. Modifier le DNS du domaine vers le VPS seulement après validation fonctionnelle.

En cas de problème après le changement DNS, le retour arrière consiste à rétablir une image Docker validée et à restaurer la configuration Caddy précédente. Aucune donnée MariaDB ne doit être modifiée pour réaliser ce retour arrière.

## Informations encore nécessaires

- L'hôte MariaDB accessible depuis le VPS, le nom de base à conserver et la disponibilité de TLS côté Hostinger.
- Les identifiants publics Firebase et l'UID Firebase du compte administrateur.

## Prochaine reprise

1. Corriger l'alerte de sécurité `Microsoft.OpenApi` avant d'activer le pipeline de production.
2. Créer les variables protégées GitLab : `SSH_PRIVATE_KEY_PRODUCTION` et `SSH_KNOWN_HOSTS_PRODUCTION` de type fichier, puis `SSH_HOST_PRODUCTION` et `SSH_USER_PRODUCTION`.
3. Créer `appsettings.Production.json` et `client.env`, exclusivement sur le VPS.
4. Construire les images dans GitLab, copier le Compose Bookydou sur le VPS, démarrer les conteneurs, puis fusionner le Caddyfile Bookydou dans la configuration existante.
5. Vérifier l'application, Firebase, les cookies et la PWA, puis seulement faire pointer le DNS de `bookydou.com` vers `51.68.220.168`.
