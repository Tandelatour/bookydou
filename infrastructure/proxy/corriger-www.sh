#!/bin/sh
# À lancer une seule fois sur le VPS : sudo sh corriger-www.sh
# Les anciennes versions de Bookydou installées sur www.bookydou.com restent affichées depuis la
# mémoire du navigateur : elles ne suivent pas la redirection vers bookydou.com et ne peuvent
# plus se connecter. Ce script fait servir par www un fichier sw.js qui les retire.
# Toute erreur remet la configuration précédente ; les autres sites ne sont pas touchés.
set -eu

FICHIER="${FICHIER_SITE:-/opt/proxy/sites/bookydou.caddy}"
SAUVEGARDE="${FICHIER_SAUVEGARDE:-/opt/proxy/bookydou.caddy.avant-www}"
CONTENEUR=proxy-caddy-1
CONFIGURATION=/etc/caddy/Caddyfile

arreter() {
  echo "ARRÊT : $1" >&2
  exit 1
}

[ -f "$FICHIER" ] || arreter "$FICHIER est introuvable. Rien n'a été modifié."
if grep -q 'handle /sw.js' "$FICHIER"; then
  echo "La correction est déjà en place : rien à faire."
  exit 0
fi

NOUVEAU="$(mktemp)"
BLOC="$(mktemp)"
trap 'rm -f "$NOUVEAU" "$BLOC"' EXIT INT TERM

cat > "$BLOC" <<'FIN_DU_BLOC'
	# Les anciennes versions installées sur www viennent chercher ce fichier : il les retire
	# et envoie les pages ouvertes vers la bonne adresse.
	handle /sw.js {
		header Content-Type "text/javascript; charset=utf-8"
		header Cache-Control "no-store"
		respond `self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evenement) => evenement.waitUntil((async () => {
  for (const nom of await caches.keys()) await caches.delete(nom)
  await self.clients.claim()
  await self.registration.unregister()
  for (const page of await self.clients.matchAll({ type: 'window' })) {
    const adresse = new URL(page.url)
    page.navigate('https://bookydou.com' + adresse.pathname + adresse.search).catch(() => {})
  }
})()))
` 200
	}

	# Tout le reste va vers l'adresse unique du site.
	handle {
		redir https://bookydou.com{uri} permanent
	}
FIN_DU_BLOC

# Remplace uniquement la ligne de redirection écrite dans le bloc de www.
awk -v bloc="$BLOC" '
  /^www\.bookydou\.com[ \t]*\{/ { dans_www = 1 }
  dans_www && /^[ \t]*redir[ \t]+https:\/\/bookydou\.com\{uri\}/ {
    while ((getline ligne < bloc) > 0) print ligne
    remplacements++
    next
  }
  /^\}/ { dans_www = 0 }
  { print }
  END { exit remplacements == 1 ? 0 : 1 }
' "$FICHIER" > "$NOUVEAU" || arreter "la redirection de www n'a pas été reconnue. Rien n'a été modifié."

retablir() {
  cat "$SAUVEGARDE" > "$FICHIER"
  arreter "$1 L'ancienne configuration a été remise."
}

cp -p "$FICHIER" "$SAUVEGARDE"
cat "$NOUVEAU" > "$FICHIER"
docker exec "$CONTENEUR" caddy validate --config "$CONFIGURATION" >/dev/null 2>&1 \
  || retablir "la nouvelle configuration est refusée."
docker exec "$CONTENEUR" caddy reload --config "$CONFIGURATION" >/dev/null 2>&1 \
  || retablir "le rechargement a échoué."

echo "TERMINÉ : les anciennes versions sur www vont se retirer d'elles-mêmes."
