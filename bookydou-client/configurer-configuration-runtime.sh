#!/bin/sh
set -eu

envsubst '${VITE_FIREBASE_API_KEY} ${VITE_FIREBASE_AUTH_DOMAIN} ${VITE_FIREBASE_PROJECT_ID} ${VITE_FIREBASE_APP_ID}' \
  < /usr/share/nginx/html/configuration-runtime.template.js \
  > /usr/share/nginx/html/configuration-runtime.js
