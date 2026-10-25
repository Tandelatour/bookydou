#!/bin/bash
# Exécuté une seule fois à chaque déploiement, avant le démarrage de l'API.
# 1. Sauvegarde complète de la base (MySQL n'annule pas une migration interrompue).
# 2. Application des seules migrations EF Core manquantes.
# Toute erreur arrête le script : l'API n'est alors pas remplacée.
set -euo pipefail
umask 077

CONFIGURATION=/app/appsettings.Production.json
DOSSIER_SAUVEGARDES=/sauvegardes
NOMBRE_SAUVEGARDES_CONSERVEES=10

arreter() {
  echo "migrations : $1" >&2
  exit 1
}

lire_configuration() {
  jq -er "$1" "$CONFIGURATION" || arreter "valeur $1 absente de $CONFIGURATION."
}

[ -r "$CONFIGURATION" ] || arreter "$CONFIGURATION illisible."

HOTE="$(lire_configuration '.Database.Host')"
PORT="$(jq -r '.Database.Port // 3306' "$CONFIGURATION")"
BASE="$(lire_configuration '.Database.Name')"
UTILISATEUR="$(lire_configuration '.Database.Username')"
# @json échappe guillemets et barres obliques inverses pour le fichier d'options.
MOT_DE_PASSE_ECHAPPE="$(jq -er '.Database.Password | @json' "$CONFIGURATION")"

# Les identifiants passent par un fichier temporaire : ils n'apparaissent pas dans la liste des processus.
FICHIER_IDENTIFIANTS="$(mktemp)"
trap 'rm -f "$FICHIER_IDENTIFIANTS"' EXIT INT TERM
printf '[client]\nhost=%s\nport=%s\nuser=%s\npassword=%s\n' \
  "$HOTE" "$PORT" "$UTILISATEUR" "$MOT_DE_PASSE_ECHAPPE" > "$FICHIER_IDENTIFIANTS"

HORODATAGE="$(date -u +%Y%m%dT%H%M%SZ)"
FICHIER_SAUVEGARDE="$DOSSIER_SAUVEGARDES/bookydou-$HORODATAGE.sql.gz"

echo "migrations : sauvegarde de la base vers $FICHIER_SAUVEGARDE."
mariadb-dump --defaults-extra-file="$FICHIER_IDENTIFIANTS" \
  --single-transaction --routines --triggers --no-tablespaces \
  "$BASE" | gzip > "$FICHIER_SAUVEGARDE.partiel"
mv "$FICHIER_SAUVEGARDE.partiel" "$FICHIER_SAUVEGARDE"

# Seules les sauvegardes les plus récentes sont conservées.
ls -1t "$DOSSIER_SAUVEGARDES"/bookydou-*.sql.gz \
  | tail -n +"$((NOMBRE_SAUVEGARDES_CONSERVEES + 1))" \
  | xargs -r rm -f

echo "migrations : application des migrations manquantes."
cd /app
/app/efbundle
echo "migrations : base à jour."
