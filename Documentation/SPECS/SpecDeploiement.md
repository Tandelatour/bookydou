# Spécification de déploiement — Bookydou

## Objet et périmètre

Ce document conserve les décisions et les étapes de préparation du déploiement de production de Bookydou sur le VPS OVH. Le VPS est l'unique cible de production :

```text
GitLab CI/CD → Docker Compose → Caddy → Client React + API ASP.NET Core
                                      └→ MariaDB existante chez Hostinger
```

Un seul environnement est prévu à ce stade : la production. Aucune réinitialisation, suppression ou autre opération destructive ne doit être effectuée sur la base MariaDB existante sans validation explicite. Les migrations EF Core sont appliquées automatiquement à chaque déploiement, après sauvegarde (voir « Migrations automatiques ») ; une migration destructive reste soumise à validation explicite avant d'être poussée sur `main`.

## État de départ vérifié dans le dépôt

- L'API est une application ASP.NET Core ciblant `.NET 10`.
- Le client est une application React 19, TypeScript 7 et Vite 8, gérée avec Yarn 1.22.22.
- L'API utilise EF Core et Pomelo pour MariaDB ; la version attendue du serveur est `11.4.2-mariadb`.
- Les Dockerfiles, fichiers Docker Compose et pipeline GitLab sont préparés localement. Ils ne sont pas encore installés sur le VPS.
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
Caddy partagé (/opt/proxy, hors dépôt)
    ├── /api/*                  → bookydou-api:8080
    ├── /signin-google          → bookydou-api:8080
    ├── /signin-microsoft       → bookydou-api:8080
    └── toutes les autres URLs  → bookydou-client:80
                                      │
                                      └── MariaDB Hostinger via TLS si disponible
```

Le client est servi par Nginx dans son propre conteneur. Caddy reste le seul service à publier les ports `80` et `443` ; il est commun à tous les sites du VPS et ne fait pas partie de ce dépôt (voir « Proxy Caddy du VPS »). L'API, le client et MariaDB ne publient aucun port vers Internet.

Le premier domaine retenu est `bookydou.com`. Avant le démarrage de Caddy en production, son enregistrement DNS `A` doit viser `51.68.220.168`. Caddy obtiendra alors automatiquement le certificat TLS. `www.bookydou.com` redirige vers `bookydou.com`, qui est l'adresse unique du site.

Avant la mise en service, `bookydou.com` doit être vérifié puis dirigé vers le VPS uniquement après la validation fonctionnelle des conteneurs.

Le routage `/api/*` conserve le préfixe `/api`, car tous les controllers de l'API sont routés sur `api/...` (par exemple `api/auth`, `api/collections` et `api/health`). Les routes `/signin-google` et `/signin-microsoft` ne sont pas utilisées : l'authentification passe par Firebase.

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
| `.gitlab-ci.yml` | Contrôles, construction des images, publication au registre GitLab et déploiement automatique. |
| `infrastructure/migrations/appliquer-migrations.sh` | Sauvegarde de la base puis application des migrations manquantes, avant chaque démarrage de l'API. |
| `infrastructure/deploiement/deployer-bookydou.sh` | Seule commande root autorisée au compte de déploiement : téléchargement des images, démarrage et contrôle de santé. |
| `infrastructure/deploiement/*.exemple*` | Modèles sans secret de `appsettings.Production.json` et `client.env`. |
| `Documentation/SPECS/SpecDeploiement.md` | Présente spécification, état de migration et procédure de bascule. |

Depuis le 14 décembre 2026, la configuration de Caddy n'est plus dans ce dépôt : voir « Proxy Caddy du VPS ».

Audit du 21 octobre 2026, en lecture seule avec la clé du pipeline : la connexion non interactive de `deploy-bookydou` fonctionne ; ce compte n'a ni accès au socket Docker ni droit sudo ; `/opt/webapp/bookydou/config/` est vide ; `bookydou.com` vise encore `216.198.79.1`.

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
4. `deploiement_production` : étape automatique, lancée seulement après la réussite des étapes précédentes.

Depuis le 21 octobre 2026, le déploiement n'attend plus de validation manuelle : tant que l'application n'a pas atteint le MVP et qu'une seule personne travaille dessus, chaque push sur `main` qui passe les contrôles est mis en ligne. Une validation manuelle pourra être rétablie (`when: manual`) à l'arrivée des premiers utilisateurs.

Le déploiement se connecte au VPS avec une clé SSH dédiée, télécharge les images validées et exécute Docker Compose. Il ne construit pas le code sur le VPS.

Variables GitLab protégées utilisées par le pipeline :

| Variable | Contenu |
| --- | --- |
| `SSH_PRIVATE_KEY` | Clé privée `bookydou_gitlab_ci_ed25519`, sans phrase secrète (type fichier ou texte). |
| `SSH_KNOWN_HOSTS` | Empreintes du VPS, issues de `ssh-keyscan 51.68.220.168` (type fichier ou texte). |
| `DEPLOY_USER` | `deploy-bookydou`. |
| `DEPLOY_HOST` | `51.68.220.168`. |
| `DEPLOY_PATH` | `/opt/webapp/bookydou` (utilisé par le test de connexion ; le script de déploiement fixe ce chemin lui-même). |

Le job `test_connexion_vps` s'exécute automatiquement sur `main`, sans aucun effet sur le VPS : il vérifie la connexion, la présence du dossier et de `compose.yaml`, puis le droit sudo limité. Le job `deploiement_production` en dépend.

### Accès Docker du compte de déploiement

`deploy-bookydou` n'appartient pas au groupe `docker` et ne doit pas y être ajouté : l'accès au socket Docker équivaut à un accès root au VPS. À la place, il peut exécuter une seule commande en root via sudo : `/usr/local/sbin/deployer-bookydou <sha>`, installée depuis `infrastructure/deploiement/deployer-bookydou.sh`.

- Le script n'accepte qu'un SHA de commit de 40 caractères et en déduit lui-même les images `registry.gitlab.com/tandelatour/alphabookydou/...` : aucune autre image ne peut être demandée.
- Le jeton temporaire du registre arrive sur l'entrée standard, est stocké dans une configuration Docker temporaire, puis supprimé.
- `compose.yaml`, `.env` et `config/` appartiennent à root : le compte de déploiement ne peut pas modifier les volumes ou les options des conteneurs.
- Après le démarrage, le script vérifie `/api/health` pendant 60 secondes et affiche les journaux de l'API en cas d'échec.
- Contrepartie : une évolution de `compose.yaml` se recopie manuellement sur le VPS avec le compte `ubuntu`.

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

## Installation unique sur le VPS (compte `ubuntu`)

Depuis Windows, à la racine du dépôt :

```sh
scp compose.yaml infrastructure/deploiement/deployer-bookydou.sh ubuntu@51.68.220.168:/tmp/
```

Puis sur le VPS, connecté en `ubuntu` :

```sh
# Script de déploiement et droit sudo limité à ce seul script.
sudo sh -c "tr -d '\r' < /tmp/deployer-bookydou.sh > /usr/local/sbin/deployer-bookydou"
sudo chown root:root /usr/local/sbin/deployer-bookydou && sudo chmod 0755 /usr/local/sbin/deployer-bookydou
echo 'deploy-bookydou ALL=(root) NOPASSWD: /usr/local/sbin/deployer-bookydou' | sudo tee /etc/sudoers.d/deployer-bookydou
sudo chmod 0440 /etc/sudoers.d/deployer-bookydou && sudo visudo -cf /etc/sudoers.d/deployer-bookydou

# Dossier Bookydou repris par root ; config/ illisible par les autres comptes.
sudo chown -R root:root /opt/webapp/bookydou && sudo chmod 0755 /opt/webapp/bookydou
sudo install -o root -g root -m 0644 /tmp/compose.yaml /opt/webapp/bookydou/compose.yaml
sudo chmod 0700 /opt/webapp/bookydou/config

# Configuration de production (modèles dans infrastructure/deploiement/).
sudo nano /opt/webapp/bookydou/config/appsettings.Production.json   # puis chmod 0644
sudo nano /opt/webapp/bookydou/config/client.env                    # puis chmod 0600
```

`appsettings.Production.json` doit rester lisible par l'utilisateur non privilégié du conteneur API (droits `0644`) ; c'est le dossier `config/` en `0700` qui le protège sur le VPS.

Côté Hostinger, l'accès MySQL distant doit autoriser l'adresse `51.68.220.168`. Les migrations EF Core ne sont jamais appliquées au démarrage de l'API : elles le sont par le service `migrations` décrit ci-dessous.

## Migrations automatiques

Décidé le 25 octobre 2026 avec l'utilisateur : chaque déploiement applique automatiquement les migrations EF Core manquantes, après une sauvegarde de la base.

- L'image `bookydou-api:<sha>-migrations` est construite depuis le même Dockerfile (`--target migrations`). Elle contient l'API, un bundle EF Core (`/app/efbundle`), `mariadb-dump` et `jq`. Elle n'est reliée à aucun réseau public et ne publie aucun port.
- Le bundle crée le `DbContext` par `Donnees/BookydouDbContextFactory.cs`, sans démarrer l'API : il se construit donc dans GitLab sans configuration Firebase ni secret. Il lit `appsettings.json`, `appsettings.{ASPNETCORE_ENVIRONMENT}.json`, les secrets utilisateur en local et les variables d'environnement.
- Le service `migrations` de `compose.yaml` exécute `infrastructure/migrations/appliquer-migrations.sh` puis s'arrête. Il lit les identifiants dans le même `appsettings.Production.json` que l'API, monté en lecture seule.
- Le script sauvegarde d'abord toute la base, compressée, dans le volume `bookydou_sauvegardes_base_bookydou`. Les dix sauvegardes les plus récentes sont conservées. Si la sauvegarde échoue, aucune migration n'est appliquée.
- L'API et le client dépendent de la réussite de ce service (`service_completed_successfully`). Si une migration échoue, `docker compose up` s'arrête, les anciens conteneurs restent en service et le job GitLab échoue.
- MySQL et MariaDB valident chaque modification de structure immédiatement : une migration interrompue n'est pas annulée. La sauvegarde sert alors à la restauration.
- Une migration doit rester compatible avec la version précédente du code, qui tourne encore pendant son application et en cas de retour arrière. On ajoute d'abord (colonne, table, valeur facultative) ; on ne supprime ou ne renomme qu'à un déploiement ultérieur, une fois le code qui s'en sert retiré.

Commandes utiles sur le VPS, connecté en `ubuntu` :

```sh
# Journal de la dernière exécution des migrations.
sudo docker compose -f /opt/webapp/bookydou/compose.yaml logs migrations

# Liste des sauvegardes.
sudo docker run --rm -v bookydou_sauvegardes_base_bookydou:/sauvegardes alpine ls -lh /sauvegardes
```

## Proxy Caddy du VPS

Depuis le 14 décembre 2026, Caddy est un projet Docker Compose indépendant, installé dans `/opt/proxy` et commun à tous les sites du VPS :

- `/opt/proxy/compose.yaml` : le service Caddy, relié au réseau externe `web` ;
- `/opt/proxy/Caddyfile` : charge tous les fichiers `sites/*.caddy` ;
- `/opt/proxy/sites/bookydou.caddy` : routage de `bookydou.com` et `www.bookydou.com`.

Le déploiement de Bookydou ne touche jamais à ce dossier. Le proxy joint l'API et le client par leurs alias `bookydou-api` et `bookydou-client` sur le réseau `web` : ces deux noms doivent être conservés dans `compose.yaml`.

Après une modification du routage, connecté en `ubuntu` :

```sh
sudo docker exec proxy-caddy-1 caddy validate --config /etc/caddy/Caddyfile
sudo docker exec proxy-caddy-1 caddy reload --config /etc/caddy/Caddyfile
```

Avant octobre 2026, le site était servi sur `www.bookydou.com`. Les versions installées à cette époque restent affichées depuis la mémoire du navigateur et ne peuvent plus se connecter : un navigateur refuse de mettre à jour un service worker à travers une redirection. `infrastructure/proxy/corriger-www.sh`, à lancer une fois sur le VPS avec `sudo`, fait servir par `www` un fichier `sw.js` qui retire ces versions et ouvre `bookydou.com`. Il sauvegarde la configuration et la rétablit en cas d'erreur.

Les certificats sont conservés dans le volume `infrastructure_caddy_data`, créé par l'ancienne installation : ne pas le supprimer.

## Bascule Caddy et DNS

Procédure réalisée le 21 octobre 2026, conservée pour historique. Le dossier `/opt/webapp/infrastructure/caddy` et le conteneur `infrastructure-caddy-1` cités ici ont été remplacés par `/opt/proxy` et `proxy-caddy-1`.

1. Pousser sur `main`, puis vérifier que `test_connexion_vps` et `deploiement_production` réussissent. Le script confirme `/api/health` depuis le réseau Docker.
2. Vérifier le client sans DNS : `docker exec infrastructure-caddy-1 wget -qO- http://bookydou-client/ | head`.
3. Abaisser le TTL DNS de `bookydou.com`, qui vise encore `216.198.79.1`, puis le faire pointer vers `51.68.220.168`.
4. Dès la propagation, remplacer le Caddyfile : `sudo cp /opt/webapp/infrastructure/caddy/Caddyfile /opt/webapp/infrastructure/caddy/Caddyfile.precedent`, copier `/tmp/Caddyfile` à sa place, puis `docker exec infrastructure-caddy-1 caddy reload --config /etc/caddy/Caddyfile`. Caddy obtient alors le certificat HTTPS.
5. Vérifier que `bookydou.com` figure dans les domaines autorisés de Firebase Authentication, puis tester l'accueil, la connexion, les collections et la PWA.

Retour arrière : restaurer `Caddyfile.precedent` puis recharger Caddy, et rétablir l'ancien DNS. Pour revenir à des images précédentes : `sudo cp /opt/webapp/bookydou/.env.precedent /opt/webapp/bookydou/.env` puis `sudo docker compose -f /opt/webapp/bookydou/compose.yaml up -d`.

## Surveillance de la production

- `GET /api/health` vérifie seulement que l'API répond. Le script de déploiement l'utilise : un problème de base ne bloque donc pas un déploiement.
- `GET /api/health/database` vérifie en plus la connexion à la base (délai maximal de 5 secondes). Il répond `200 {"status":"ok"}` si tout va bien, `503 {"status":"indisponible"}` sinon. En production, la cause précise n'est pas renvoyée : elle est écrite dans les journaux de l'API (`docker compose logs api` sur le VPS).
- Une sonde externe gratuite (UptimeRobot) interroge `https://bookydou.com/api/health/database` toutes les 5 minutes et envoie un e-mail en cas de panne. Elle ne consomme aucune minute GitHub Actions.

## Prochaine reprise

1. Corriger l'alerte de sécurité `Microsoft.OpenApi` avant d'activer le pipeline de production.
2. Réaliser l'installation unique sur le VPS décrite ci-dessus.
3. Créer `appsettings.Production.json` et `client.env`, exclusivement sur le VPS.
4. Lancer le premier déploiement, puis la bascule Caddy et DNS.
