#!/bin/sh
# Seule commande que deploy-bookydou peut exécuter en root via sudo.
# Installation : /usr/local/sbin/deployer-bookydou, propriétaire root:root, droits 0755.
#
# Usage : printf '%s\n%s' "$GITHUB_ACTOR" "$GITHUB_TOKEN" | sudo -n deployer-bookydou <sha-du-commit>
# Le jeton du registre est lu sur l'entrée standard ; il n'apparaît ni dans les
# arguments ni dans les journaux, et il est supprimé à la fin du script.
set -eu
umask 077

REPERTOIRE_BOOKYDOU=/opt/webapp/bookydou
REGISTRE=ghcr.io
DEPOT_IMAGES=ghcr.io/tandelatour/bookydou

arreter() {
  echo "deployer-bookydou : $1" >&2
  exit 1
}

# Seul un SHA de commit est accepté : impossible de demander une autre image.
[ "$#" -eq 1 ] || arreter "un seul argument attendu (SHA du commit)."
printf '%s' "$1" | grep -Eqx '[0-9a-f]{40}' || arreter "SHA de commit invalide."
[ -t 0 ] && arreter "le jeton du registre doit être transmis sur l'entrée standard."

IFS= read -r UTILISATEUR_REGISTRE || arreter "utilisateur du registre absent."
printf '%s' "$UTILISATEUR_REGISTRE" | grep -Eqx '[A-Za-z0-9][A-Za-z0-9-]*' || arreter "utilisateur du registre invalide."

API_IMAGE="$DEPOT_IMAGES/bookydou-api:$1"
CLIENT_IMAGE="$DEPOT_IMAGES/bookydou-client:$1"

# Configuration Docker temporaire : le jeton ne reste pas dans /root/.docker.
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT INT TERM

cd "$REPERTOIRE_BOOKYDOU"
[ -f compose.yaml ] || arreter "compose.yaml absent de $REPERTOIRE_BOOKYDOU."
[ -f config/appsettings.Production.json ] || arreter "config/appsettings.Production.json absent."
[ -f config/client.env ] || arreter "config/client.env absent."

docker login --username "$UTILISATEUR_REGISTRE" --password-stdin "$REGISTRE"

export BOOKYDOU_API_IMAGE="$API_IMAGE"
export BOOKYDOU_CLIENT_IMAGE="$CLIENT_IMAGE"
docker compose pull

# Les images courantes sont conservées pour les redémarrages manuels par ubuntu.
[ -f .env ] && cp .env .env.precedent
printf 'BOOKYDOU_API_IMAGE=%s\nBOOKYDOU_CLIENT_IMAGE=%s\n' "$API_IMAGE" "$CLIENT_IMAGE" > .env
chmod 644 .env

docker compose up -d --remove-orphans

# L'API est contrôlée depuis le conteneur client, qui dispose de wget.
for tentative in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if docker compose exec -T client wget -q -O /dev/null http://bookydou-api:8080/api/health; then
    echo "deployer-bookydou : déploiement de $1 opérationnel."
    exit 0
  fi
  sleep 5
done

docker compose ps
docker compose logs --tail 50 api
arreter "l'API ne répond pas sur /api/health après 60 secondes."
